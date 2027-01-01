import { describe, expect, it } from "vitest";
import { CAMPAIGNS } from "@/campaign";
import { DialogueQueue, lineMs, STORY_HOLD_MS, type RadioMessage } from "@/campaign/dialogue";
import { layStages } from "@/campaign/prepare";
import { missionDurationS, missionObjectives, missionRules } from "@/campaign/setup";
import type { MissionLayout } from "@/campaign/types";
import { resolveModeRules } from "@/config/modes";
import { createGame, stepGame } from "@/engine/core/engine";
import { zombieLatLon } from "@/engine/core/movement";
import type { GameEvent, GameState } from "@/engine/core/types";
import { createObjectives, signalArea, signalLevel, updateObjectives } from "@/engine/objectives/objectives";
import { haversineM, type LatLon } from "@/geo/geometry";
import { edgeLatLon } from "@/geo/graph/graph";
import { generateCourse } from "@/routes/course";
import { gridGraph } from "@/sim/test-graphs";
import type { Rules } from "@/config/game-rules";

const g = gridGraph(14, 14, 120);
const at = (edgeId: string, distM: number) => edgeLatLon(g, { edgeId, distM });
const start = at("r7:6", 60);
const game = (rules: Rules, targets: { id: string; lat: number; lon: number }[]) => createGame({
  g, config: { activity: "walk", difficulty: "normal", durationSeconds: 3000, areaId: "t", seed: 4, rulesVersion: "t", mode: "mission" }, rules, start,
  objectives: createObjectives(targets.map((t) => ({ ...t, kind: "checkpoint" as const }))),
}).state;
const rulesWith = (p: Partial<Rules>): Rules => ({ ...resolveModeRules("mission", "walk", "normal", 3000), initialZombies: 4, maxZombies: 4, growthPerMin: 0, ...p });
const run = (s: GameState, rules: Rules, seconds: number, pos: LatLon = start) => {
  const ev: GameEvent[] = [];
  for (let i = 0; i < seconds * 5; i++) ev.push(...stepGame(g, s, rules, { position: pos, quality: "ok", accuracyM: 5 }));
  return ev;
};
const mean = (s: GameState, p: LatLon) => s.zombies.reduce((n, z) => n + haversineM(zombieLatLon(g, z), p), 0) / s.zombies.length;

describe("world events (campaign only)", () => {
  const far = { id: "siren", ...at("r1:1", 0) };

  it("a sound draws the infected to it, and lets them go when it stops", () => {
    const rules = rulesWith({ world: [
      { id: "on", at: { atS: 1 }, do: [{ kind: "lure", id: "s", target: "siren", radiusM: 10_000, noticeM: 30 }] },
      { id: "off", at: { atS: 300 }, do: [{ kind: "lure_off", id: "s" }] },
    ] });
    const s = game(rules, [far]);
    const before = mean(s, far);
    const ev = run(s, rules, 290);
    expect(ev.filter((e) => e.type === "world").map((e) => e.type === "world" && e.id)).toEqual(["on"]);
    // 290 s at 5.6 km/h is about 450 m of street: that much nearer, or there.
    expect(mean(s, far)).toBeLessThan(before - 250);
    expect(s.zombies.every((z) => z.lureId === "s")).toBe(true);
    run(s, rules, 15);
    expect(s.zombies.every((z) => z.lureId === undefined)).toBe(true);
    const near = mean(s, start);
    run(s, rules, 90);
    expect(mean(s, start)).toBeLessThan(near); // back on the player's trail
  });

  it("an infected close to the player ignores the sound", () => {
    const rules = rulesWith({ initialZombies: 1, maxZombies: 1, world: [{ id: "on", at: { atS: 0 }, do: [{ kind: "lure", id: "s", target: "siren", radiusM: 10_000, noticeM: 60 }] }] });
    const s = game(rules, [far]);
    Object.assign(s.zombies[0], { edgeId: "r7:6", distanceAlongEdgeM: 20, route: [] });
    run(s, rules, 3);
    expect(s.zombies[0].lureId).toBeUndefined();
  });

  it("a horde arrives together, at a distance, and only once; a goal the match does not have never fires anything", () => {
    const rules = rulesWith({ world: [
      { id: "horde", at: { atS: 2 }, do: [{ kind: "horde", count: 5, from: "behind" }] },
      { id: "never", at: { reached: "nowhere" }, do: [{ kind: "horde", count: 50, from: "anywhere" }] },
    ] });
    const s = game(rules, [far]);
    const n = s.zombies.length;
    run(s, rules, 2.4);
    const pack = s.zombies.filter((z) => z.pack);
    expect(pack).toHaveLength(5);
    for (const z of pack) expect(haversineM(zombieLatLon(g, z), start)).toBeGreaterThan(200);
    run(s, rules, 20);
    expect(s.zombies.filter((z) => z.pack)).toHaveLength(5);
    expect(s.zombies.length).toBeLessThanOrEqual(n + 5);
    expect(s.world!.fired).toEqual(["horde"]);
  });

  it("stealth: nobody hunts a player who keeps away, until an alarm", () => {
    const rules = rulesWith({ stealth: true, spreadStart: true, startMinDistanceM: 350, world: [{ id: "alarm", at: { atS: 60 }, do: [{ kind: "alert" }] }] });
    const s = game(rules, [far]);
    s.zombies = s.zombies.filter((z) => haversineM(zombieLatLon(g, z), start) > 300);
    const ev = run(s, rules, 30);
    expect(ev.some((e) => e.type === "zombie_detected")).toBe(false);
    run(s, rules, 32);
    expect(s.world!.alert).toBe(true);
    const then = mean(s, start);
    run(s, rules, 60);
    expect(mean(s, start)).toBeLessThan(then);
  });

  it("the state can be saved and read back as JSON without losing a sound that has no end", () => {
    const rules = rulesWith({ world: [{ id: "on", at: { atS: 1 }, do: [{ kind: "lure", id: "s", target: "siren", radiusM: 10_000, noticeM: 30 }] }] });
    const s = game(rules, [far]);
    run(s, rules, 5);
    const back = JSON.parse(JSON.stringify(s)) as GameState;
    back.zombies.forEach((z, i) => { z.tacticalAtS ??= s.zombies[i].tacticalAtS; });
    run(back, rules, 5);
    expect(back.world!.lures).toHaveLength(1);
    expect(back.world!.fired).toEqual(["on"]);
  });

  it("Free Play has none of it", () => {
    for (const mode of ["survival", "escape", "mission"] as const) {
      const r = resolveModeRules(mode, "walk", "normal", 1800, undefined, 1000);
      expect([r.world, r.stealth]).toEqual([undefined, undefined]);
    }
  });
});

describe("following a signal", () => {
  it("gets stronger on the way in, never weaker, and the area on the map always holds the source", () => {
    const o = createObjectives([{ id: "x", kind: "checkpoint", ...at("r2:2", 0), track: true }]);
    const levels: number[] = [];
    for (const p of [at("r7:6", 60), at("r5:4", 0), at("r7:6", 60), at("r4:3", 0), at("r3:2", 0), at("r2:2", 60), at("r2:2", 1)]) {
      const u = updateObjectives(o, p, "ok", 0.2, 0);
      if (u.signal) levels.push(u.signal);
    }
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(new Set(levels).size).toBe(levels.length);
    for (let l = 1; l <= 4; l++) {
      const a = signalArea(o.targets[0], l)!;
      expect(haversineM(a.center, o.targets[0])).toBeLessThan(a.radiusM);
      expect(haversineM(a.center, o.targets[0])).toBeGreaterThan(5); // the middle of the circle is not the answer
    }
    expect(signalArea(o.targets[0], 5)).toBeNull();
    expect(signalLevel(50)).toBe(5);
  });
});

describe("missions laid out as stages", () => {
  it("on a large and a small ring every mission gets its goals, its zones and enough time; two stages in a row are never at the same place", () => {
    const p = generateCourse(g, { start, activity: "walk", targetLengthM: 2500, seed: 3, count: 3 }).proposals[0];
    const small = { ...p, waypoints: p.waypoints.filter((w) => w.kind === "checkpoint").slice(0, 2) };
    for (const m of CAMPAIGNS.flatMap((c) => c.missions)) {
      const l = m.layout;
      if (l.kind !== "stages") continue;
      for (const ring of [p, small]) for (const d of ["easy", "normal", "hard"] as const) {
        const course = layStages(ring, start, l)!;
        expect(course, m.id).not.toBeNull();
        const o = missionObjectives(m, course, d)!;
        if (!l.anyOrder) expect(o.targets.map((t) => t.id)).toEqual(l.stages.map((s) => s.id));
        for (let i = 1; i < o.targets.length; i++) expect(haversineM(o.targets[i - 1], o.targets[i]), `${m.id} ${o.targets[i].id}`).toBeGreaterThan(60);
        for (const t of o.targets) if (t.holdS) { expect(t.radiusM).toBeGreaterThanOrEqual(50); expect(t.holdS).toBeLessThanOrEqual(60); }
        // A calm walk (4.5 km/h) over the whole way, every detour and every hold included, fits in the time.
        const walkS = (course.lengthM * 1.35) / 1.25 + o.targets.reduce((n, t) => n + (t.holdS ?? 5), 0);
        expect(missionDurationS(m, { difficulty: d, durationS: 1 }, course), m.id).toBeGreaterThan(walkS);
        expect(missionRules(m, d, 1800).winOnTimeout).toBeUndefined();
      }
      expect(layStages({ ...p, waypoints: p.waypoints.slice(0, 1) }, start, l)).toBeNull();
    }
  });

  it("every event and line refers to a goal and an event the mission has", () => {
    for (const m of CAMPAIGNS.flatMap((c) => c.missions)) {
      const l = m.layout as MissionLayout;
      const goals = l.kind === "stages" ? l.stages.map((s) => s.id) : [];
      const events = (m.world ?? []).map((e) => e.id);
      for (const e of m.world ?? []) {
        if ("reached" in e.at) expect(goals, `${m.id} ${e.id}`).toContain(e.at.reached);
        for (const a of e.do) if (a.kind === "lure") expect(goals, `${m.id} ${e.id}`).toContain(a.target);
      }
      for (const b of m.beats) {
        const t = b.trigger as { on: string; goal?: string; id?: string };
        if (t.goal) expect(goals, b.id).toContain(t.goal);
        if (t.on === "world") expect(events, b.id).toContain(t.id);
      }
    }
  });
});

describe("one radio channel", () => {
  const msg = (id: string, priority: RadioMessage["priority"] = "info", text = "A line of a few words.", pauseMs = 0): RadioMessage => ({ id, campaignId: "c", speaker: "W", text, final: false, priority, source: "radio", pauseMs });
  const calm = { danger: false, contact: false }, danger = { danger: true, contact: false };

  it("lines follow each other, never over each other, and the same line never waits twice", () => {
    const q = new DialogueQueue();
    q.push([msg("a"), msg("b"), msg("a")], 0);
    expect(q.step(0, calm)?.id).toBe("a");
    q.push([msg("a")], 100);
    expect(q.step(1000, calm)).toBeNull();
    expect(q.step(lineMs("A line of a few words.") + 1, calm)?.id).toBe("b");
    expect(q.pending).toEqual([]);
  });

  it("danger cuts in; a story line that was cut off comes back from the start, other talk does not", () => {
    const q = new DialogueQueue();
    q.push([msg("story", "story")], 0);
    q.step(0, calm);
    q.push([msg("contact", "danger", "Too close!")], 1000);
    expect(q.step(1000, { danger: true, contact: true })?.id).toBe("contact");
    expect(q.step(10_000, danger)).toBeNull(); // still close: no time to listen
    expect(q.step(11_000, calm)?.id).toBe("story");
    const r = new DialogueQueue();
    r.push([msg("info")], 0);
    r.step(0, calm);
    r.push([msg("contact", "danger", "Too close!")], 1000);
    r.step(1000, calm);
    expect(r.pending).toEqual([]);
  });

  it("a story line waits out danger but not for ever, old news is dropped, and atmosphere only fills silence", () => {
    const q = new DialogueQueue();
    q.push([msg("s", "story"), msg("amb", "ambient"), msg("i")], 0);
    expect(q.step(0, danger)?.id).toBe("i");
    expect(q.step(30_000, danger)).toBeNull();
    expect(q.pending.map((m) => m.id)).toEqual(["s"]);
    expect(q.step(STORY_HOLD_MS + 1, danger)?.id).toBe("s");
    const r = new DialogueQueue();
    r.push([msg("a"), msg("late")], 0);
    r.step(0, calm);
    expect(r.step(60_000, calm)).toBeNull();
  });

  it("a silence written before a line is kept, and the end of the match hands over what was never said", () => {
    const q = new DialogueQueue();
    q.push([msg("a"), msg("b", "story", "Later.", 3000)], 0);
    q.step(0, calm);
    const end = lineMs("A line of a few words.");
    expect(q.step(end + 1000, calm)).toBeNull();
    expect(q.step(end + 3100, calm)?.id).toBe("b");
    q.push([msg("c", "story"), msg("d")], end + 3200);
    expect(q.close(end + 3300).map((m) => m.id)).toEqual(["b", "c"]);
    expect(q.pending).toEqual([]);
  });
});
