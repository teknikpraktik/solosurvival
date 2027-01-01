/**
 * World events (campaign missions): things that happen on the map at a set time or when a goal is reached, beyond the steady growth of the
 * population. Reusable pieces, switched on only by `rules.world`; without it nothing here runs and no state is added.
 *
 * - A LURE is a sound source (siren, generator, voices) that the infected walk to instead of the player. It is real behaviour: they get a
 *   route to it, gather there and wander around it until it stops. An infected that comes close to the player (`noticeM`) hunts the player
 *   all the same. When several sources sound, the newest within hearing wins.
 * - A HORDE is a group that appears together, at the usual safe distance, behind the player, ahead, anywhere, or around a goal.
 * - ALERT ends stealth: with `rules.stealth` the infected patrol and only notice a player who comes near (or is given away by the periodic
 *   reveal); after the alert they hunt like in any other match.
 */
import type { Rules } from "@/config/game-rules";
import { haversineM, toLocal, type LatLon } from "@/geo/geometry";
import { edgeLatLon, snapToGraph } from "@/geo/graph/graph";
import type { EdgePos, TrailGraph } from "@/geo/graph/types";
import { applyRoute, planOpts } from "../ai/zombie-ai";
import { zombieLatLon } from "../core/movement";
import { rand } from "../core/rng";
import type { GameEvent, GameState, Zombie } from "../core/types";
import { planRoute } from "../pathfinding/astar";
import { findSpawn } from "../spawning/spawn";

export type WorldAction =
  /** `from`: behind the player (away from the goal), ahead (towards it), anywhere, or round a goal (by id). `speed`: factor of the base speed. */
  | { kind: "horde"; count: number; from: "behind" | "ahead" | "anywhere" | { target: string }; speed?: number }
  /**
   * A sound source at a goal (by id), or `offsetM` beyond it as seen from the player. `radiusM`: how far it is heard. `noticeM`: an infected
   * this close to the player ignores it. Missing `durationS` = until it is switched off or the match ends.
   */
  | { kind: "lure"; id: string; target: string; offsetM?: number; durationS?: number; radiusM: number; noticeM: number }
  | { kind: "lure_off"; id: string }
  | { kind: "alert" };

export interface WorldEvent {
  id: string;
  /** Game time (s), or a goal reached (by id) and `afterS` seconds after that. A goal the match does not have never fires. */
  at: { atS: number } | { reached: string; afterS?: number };
  do: WorldAction[];
}

export interface Lure { id: string; lat: number; lon: number; edgeId: string; distM: number; radiusM: number; noticeM: number; untilS?: number }

export interface WorldState {
  fired: string[];
  /** Sounding now, oldest first. */
  lures: Lure[];
  /** Stealth is over. */
  alert: boolean;
}

/** An infected that has noticed the player keeps hunting until it is this many times `noticeM` away. */
const NOTICE_EXIT = 1.6;
const REPLAN_S = 8;
const HORDE_MAX_M = 480;
const HORDE_MIN_M = 260;
const HORDE_SPREAD_M = 110;

const targetOf = (s: GameState, id: string) => s.objectives?.targets.find((t) => t.id === id);

function due(s: GameState, e: WorldEvent, t: number): boolean {
  if ("atS" in e.at) return t >= e.at.atS;
  const o = s.objectives;
  const id = e.at.reached;
  const i = o ? o.targets.findIndex((x) => x.id === id) : -1;
  return !!o && i >= 0 && i < o.index && t >= o.reachedAtS[i] + (e.at.afterS ?? 0);
}

/** Runs the events whose moment has come. */
export function stepWorld(g: TrailGraph, s: GameState, rules: Rules, t: number, events: GameEvent[]): void {
  if (!rules.world) return;
  const w = (s.world ??= { fired: [], lures: [], alert: !rules.stealth });
  for (let i = w.lures.length - 1; i >= 0; i--) if (t >= (w.lures[i].untilS ?? Infinity)) events.push({ type: "lure", id: w.lures.splice(i, 1)[0].id, on: false });
  for (const e of rules.world) {
    if (w.fired.includes(e.id) || !due(s, e, t)) continue;
    w.fired.push(e.id);
    for (const a of e.do) {
      if (a.kind === "alert") w.alert = true;
      else if (a.kind === "lure_off") {
        const i = w.lures.findIndex((l) => l.id === a.id);
        if (i >= 0) { w.lures.splice(i, 1); events.push({ type: "lure", id: a.id, on: false }); }
      } else if (a.kind === "lure") {
        const l = placeLure(g, s, a, t);
        if (l) { w.lures.push(l); events.push({ type: "lure", id: l.id, on: true }); }
      } else spawnHorde(g, s, rules, a, events);
    }
    events.push({ type: "world", id: e.id });
  }
}

function placeLure(g: TrailGraph, s: GameState, a: Extract<WorldAction, { kind: "lure" }>, t: number): Lure | null {
  const target = targetOf(s, a.target);
  if (!target) return null;
  let p: LatLon = target;
  if (a.offsetM) {
    // Beyond the goal: of the network points about that far from it, the one farthest from the player.
    let best = -Infinity;
    for (const e of g.edges.values()) {
      if (e.component !== s.component) continue;
      const n = g.nodes.get(e.to)!;
      const d = haversineM(target, n);
      if (d < a.offsetM * 0.75 || d > a.offsetM * 1.4) continue;
      const far = haversineM(s.player.position, n);
      if (far > best) { best = far; p = n; }
    }
  }
  const snap = snapToGraph(g, p, s.component);
  if (!snap) return null;
  const at = edgeLatLon(g, { edgeId: snap.edgeId, distM: snap.distM });
  return { id: a.id, lat: at.lat, lon: at.lon, edgeId: snap.edgeId, distM: snap.distM, radiusM: a.radiusM, noticeM: a.noticeM, ...(a.durationS !== undefined ? { untilS: t + a.durationS } : {}) };
}

function spawnHorde(g: TrailGraph, s: GameState, rules: Rules, a: Extract<WorldAction, { kind: "horde" }>, events: GameEvent[]): void {
  const playerPos = snapToGraph(g, s.player.position, s.component);
  if (!playerPos) return;
  const player = s.player.position;
  const base = { player, playerPos, component: s.component };
  const round = typeof a.from === "object" ? targetOf(s, a.from.target) : undefined;
  if (typeof a.from === "object" && !round) return;
  let centre: LatLon | null = round ?? null;
  for (let i = 0; i < a.count; i++) {
    const zombiePositions = s.zombies.map((z) => zombieLatLon(g, z));
    let at: EdgePos | null = null;
    if (!centre) {
      const goal = s.objectives ? s.objectives.targets[s.objectives.index] : undefined;
      const v = goal ? toLocal(player, goal) : null;
      const len = v ? Math.hypot(v.x, v.y) : 0;
      const sign = a.from === "behind" ? -1 : 1;
      const ahead = v && len > 1 && a.from !== "anywhere" ? { dx: (sign * v.x) / len, dy: (sign * v.y) / len, minCos: 0.4 } : undefined;
      const c = { ...base, zombiePositions, minDistanceM: HORDE_MIN_M, maxDistanceM: HORDE_MAX_M, minSpacingM: 20, tries: 600 };
      at = findSpawn(g, { ...c, ahead }, s) ?? findSpawn(g, c, s) ?? findSpawn(g, { ...c, maxDistanceM: undefined }, s);
      if (!at) { events.push({ type: "spawn_skipped" }); return; }
      centre = edgeLatLon(g, at);
    } else {
      // Near the group's centre, never near the player.
      for (const maxR of [HORDE_SPREAD_M, 2 * HORDE_SPREAD_M]) {
        at = findSpawn(g, { ...base, zombiePositions, minDistanceM: Math.min(HORDE_MIN_M, rules.spawnMinDistanceM), minSpacingM: 12, near: { p: centre, minR: 0, maxR } }, s);
        if (at) break;
      }
      if (!at) { events.push({ type: "spawn_skipped" }); continue; }
    }
    const z: Zombie = {
      id: `z${s.zombieCounter++}`, edgeId: at.edgeId, distanceAlongEdgeM: at.distM, speedMps: rules.zombieSpeedMps * (a.speed ?? 1), state: "patrol",
      dir: rand(s) < 0.5 ? 1 : -1, route: [], stateSinceS: s.elapsedSeconds, replanAtS: 0, tacticalAtS: Infinity, contactLostS: 0, canIntercept: false, pack: true,
    };
    s.zombies.push(z);
    // They come on top of the steady growth, they do not replace it.
    s.bonusZombies = (s.bonusZombies ?? 0) + 1;
    events.push({ type: "zombie_spawned", zombieId: z.id });
  }
  s.peakZombies = Math.max(s.peakZombies, s.zombies.length);
}

/** The sound source this infected follows now, or null (none in hearing, or the player is too close to ignore). */
export function lureFor(g: TrailGraph, s: GameState, z: Zombie, player: LatLon): Lure | null {
  const lures = s.world?.lures;
  if (!lures?.length) return null;
  const at = zombieLatLon(g, z);
  const d = haversineM(at, player);
  for (let i = lures.length - 1; i >= 0; i--) {
    const l = lures[i];
    if (haversineM(at, l) > l.radiusM) continue;
    return d <= l.noticeM * (z.lureId ? 1 : NOTICE_EXIT) ? null : l;
  }
  return null;
}

/** One step of an infected that follows a sound: a route to it, then wandering round it. */
export function followLure(g: TrailGraph, s: GameState, rules: Rules, z: Zombie, l: Lure, t: number): void {
  if (z.lureId !== l.id) {
    z.lureId = l.id;
    // Its own group from now on: it is never thinned out as a pile while (or after) the player watches it gather.
    z.pack = true;
    z.state = "investigate";
    z.stateSinceS = t;
    z.targetNodeId = undefined;
    z.meeting = undefined;
    z.replanAtS = t;
  }
  if (t < z.replanAtS) return;
  z.replanAtS = t + REPLAN_S + rand(s) * REPLAN_S;
  const r = planRoute(g, { edgeId: z.edgeId, distM: z.distanceAlongEdgeM }, { edgeId: l.edgeId, distM: l.distM }, z.speedMps, planOpts(g, rules, z.speedMps));
  if (r) applyRoute(z, r);
}

/** The sound is gone, or the player is too close: back to the ordinary AI, which notices the player by its own rules. */
export function leaveLure(z: Zombie, t: number): void {
  z.lureId = undefined;
  z.state = "patrol";
  z.stateSinceS = t;
  z.route = [];
  z.stopAtM = undefined;
  z.replanAtS = t;
  z.contactLostS = 0;
}
