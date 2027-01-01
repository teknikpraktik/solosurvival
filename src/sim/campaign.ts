/**
 * Plays a campaign mission with a simple bot on a given network: the mission's own layout, goals, rules and time limit, from the same
 * functions the game uses. For comparing missions and levels with each other and for finding missions that cannot be finished. Not a
 * forecast of what a player experiences: the bot neither plans nor tires like a person. That needs field tests.
 */
import { layStages, trimCourse } from "@/campaign/prepare";
import { missionDurationS, missionObjectives, missionRules } from "@/campaign/setup";
import type { MissionDef } from "@/campaign/types";
import type { Difficulty } from "@/config/difficulty";
import { zombieLatLon } from "@/engine/core/movement";
import { networkDistances } from "@/engine/pathfinding/astar";
import { activeTarget, type ObjectiveSet } from "@/engine/objectives/objectives";
import { bearingDeg, haversineM, type LatLon } from "@/geo/geometry";
import { edgeLatLon, snapToGraph } from "@/geo/graph/graph";
import type { TrailGraph } from "@/geo/graph/types";
import { generateCourse } from "@/routes/course";
import type { RouteProposal } from "@/routes/types";
import { makeGoalBot, newBotStats } from "./bots";
import { simulateMatch, type MidEdgeCtx, type PlayerCtx, type SimResult } from "./runner";

/** Turns round when an infected is close in front, and stays in a zone that has to be held while nothing is near. */
function turnBack(c: MidEdgeCtx): boolean {
  const e = c.g.edges.get(c.pos.edgeId)!;
  const me = edgeLatLon(c.g, c.pos);
  const ahead = edgeLatLon(c.g, { edgeId: c.pos.edgeId, distM: Math.min(e.lengthM, Math.max(0, c.pos.distM + c.dir * 12)) });
  const heading = bearingDeg(me, ahead);
  let front = Infinity, near = Infinity;
  for (const z of c.state.zombies) {
    const p = zombieLatLon(c.g, z);
    const d = haversineM(me, p);
    near = Math.min(near, d);
    const off = Math.abs(((bearingDeg(me, p) - heading + 540) % 360) - 180);
    if (off < 50) front = Math.min(front, d);
  }
  if (front < 55) return near === front || front < 30;
  const t = c.state.objectives ? activeTarget(c.state.objectives) : undefined;
  if (t?.holdS && near > 60) {
    const r = t.radiusM ?? c.state.objectives!.radiusM;
    const d = haversineM(me, t);
    return d > r * 0.5 && d < r * 1.3 && haversineM(ahead, t) > d;
  }
  return false;
}

/** Keeps away from the infected until the way out opens, then goes there by the shortest way that no infected stands in. */
function exitBot(g: TrailGraph): (c: PlayerCtx) => number {
  let key = "", dist = new Map<string, number>();
  return (c) => {
    const zs = c.state.zombies.map((z) => zombieLatLon(g, z));
    const clear = (node: string) => zs.reduce((m, z) => Math.min(m, haversineM(z, g.nodes.get(node)!)), Infinity);
    const safest = c.options.reduce((b, o, i) => (clear(o.to) > clear(c.options[b].to) ? i : b), 0);
    const ex = c.state.extractionNodeId;
    if (!ex) return safest;
    if (ex !== key) { key = ex; dist = networkDistances(g, snapToGraph(g, g.nodes.get(ex)!, c.state.component)!); }
    const left = (i: number) => g.edges.get(c.options[i].edgeId)!.lengthM + (dist.get(c.options[i].to) ?? Infinity);
    const open = c.options.map((_, i) => i).filter((i) => clear(c.options[i].to) > 45);
    return open.length ? open.reduce((b, i) => (left(i) < left(b) ? i : b), open[0]) : safest;
  };
}

export interface MissionSim { result: SimResult; course: RouteProposal | null; durationS: number; objectives?: ObjectiveSet }

/** Null when the network has no room for the mission. */
export function simulateMission(g: TrailGraph, start: LatLon, m: MissionDef, difficulty: Difficulty, seed: number, paceFactor: number, opts: { gpsNoiseM?: number; destination?: LatLon } = {}): MissionSim | null {
  const l = m.layout;
  let course: RouteProposal | null = null;
  if (l.kind === "checkpoints" || l.kind === "stages") {
    const p = generateCourse(g, { start, activity: "walk", targetLengthM: l.courseLengthM, seed, count: 3 }).proposals[0];
    course = !p ? null : l.kind === "stages" ? layStages(p, start, l) : trimCourse(p, start, l.count, l.minCount);
    if (!course) return null;
  } else if (l.kind === "destination") {
    const to = opts.destination;
    if (!to) return null;
    const s = snapToGraph(g, to)!;
    const d = networkDistances(g, snapToGraph(g, start)!);
    const e = g.edges.get(s.edgeId)!;
    const lengthM = Math.min((d.get(e.from) ?? Infinity) + s.distM, (d.get(e.to) ?? Infinity) + e.lengthM - s.distM);
    course = { lengthM, waypoints: [{ id: "B", kind: "destination", ...to, nodeId: "", distM: lengthM }] } as unknown as RouteProposal;
  }
  const durationS = missionDurationS(m, { difficulty, durationS: 1800 }, course);
  const objectives = missionObjectives(m, course, difficulty);
  const result = simulateMatch({
    g, activity: "walk", difficulty, durationS, seed, start, mode: m.mode, objectives, paceFactor, gpsNoiseM: opts.gpsNoiseM,
    rulesPatch: missionRules(m, difficulty, durationS, course?.lengthM), midEdge: turnBack,
    strategy: "avoid", strategyFn: objectives ? makeGoalBot("planner", newBotStats()) : l.kind === "extraction" ? exitBot(g) : undefined,
  });
  return { result, course, durationS, objectives };
}
