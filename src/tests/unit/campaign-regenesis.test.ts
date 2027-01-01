/**
 * REGENESIS from mission 01 to 15 in the real play session: a simulated GPS walks the real network from goal to goal, through every world
 * event, line and closing scene, on one saved game. The infected are kept at a distance, so this tests that the campaign can be finished and
 * is told in order; how hard it is, is simulated in campaign-balance. Simulated GPS, not field evidence.
 */
import { describe, expect, it } from "vitest";
import { CAMPAIGNS } from "@/campaign";
import { lineMs } from "@/campaign/dialogue";
import { missionLines, type SceneLine } from "@/campaign/lines";
import { isStoryComplete, legacyChapterKey, loadProgress, missionStatus, newProgress, nextMission, recordResult, saveProgress, storyKey } from "@/campaign/progress";
import { runScene, sceneSteps } from "@/campaign/scene";
import { REGENESIS } from "@/campaign/stories";
import type { MissionDef } from "@/campaign/types";
import { zombieLatLon } from "@/engine/core/movement";
import { planRoute } from "@/engine/pathfinding/astar";
import { haversineM, type LatLon } from "@/geo/geometry";
import { edgeLatLon, snapToGraph } from "@/geo/graph/graph";
import type { TrailGraph } from "@/geo/graph/types";
import type { SoundEvent } from "@/play/session";
import { make, START, story } from "../helpers/campaign-session";

const MISSIONS = CAMPAIGNS.flatMap((c) => c.missions.map((m) => ({ c, m })));
const PACE = 2.2;

/** The way along the network from one place to another, a point a second. */
function walk(g: TrailGraph, from: LatLon, to: LatLon): LatLon[] {
  const a = snapToGraph(g, from)!, b = snapToGraph(g, to, g.edges.get(a.edgeId)!.component)!;
  const r = planRoute(g, a, b, PACE)!;
  const legs = [{ edgeId: a.edgeId, from: a.distM, to: r.steps.length ? (r.firstDir === 1 ? g.edges.get(a.edgeId)!.lengthM : 0) : r.stopAtM! }];
  r.steps.forEach((s, i) => {
    const len = g.edges.get(s.edgeId)!.lengthM;
    legs.push({ edgeId: s.edgeId, from: s.dir === 1 ? 0 : len, to: i === r.steps.length - 1 && r.stopAtM !== undefined ? r.stopAtM : s.dir === 1 ? len : 0 });
  });
  const out: LatLon[] = [];
  let carry = 0;
  for (const l of legs) {
    const len = Math.abs(l.to - l.from), sign = Math.sign(l.to - l.from);
    for (; carry <= len; carry += PACE) out.push(edgeLatLon(g, { edgeId: l.edgeId, distM: l.from + sign * carry }));
    carry -= len;
  }
  return [...out, to];
}

type T = Awaited<ReturnType<typeof make>>;
/** Nobody comes near: what is tested is the way through the mission. */
const keepAway = (t: T, pos: LatLon) => {
  const live = t.session.live;
  if (live) live.state.zombies = live.state.zombies.filter((z) => haversineM(zombieLatLon(live.g, z), pos) > 140);
};
const second = (t: T, pos: LatLon) => { keepAway(t, pos); t.play(1, pos); };
/** GPS noise of a few metres, the same every time. */
const noisy = (p: LatLon, i: number): LatLon => ({ lat: p.lat + (Math.sin(i * 1.7) * 3) / 111_320, lon: p.lon + (Math.cos(i * 2.3) * 3) / 56_000 });

interface Heard { id: string; at: number; final: boolean }
async function playMission(t: T, m: MissionDef): Promise<Heard[]> {
  const heard: Heard[] = [];
  let seen = 0, pos = START, i = 0;
  const over = () => t.session.getView().match?.result !== undefined;
  const go = (p: LatLon) => {
    pos = p;
    second(t, noisy(p, i++));
    for (; seen < t.sounds.length; seen++) { const e = t.sounds[seen]; if (e.type === "story") heard.push({ id: e.id, at: t.now(), final: e.final }); }
  };
  for (let guard = 0; guard < 60 && !over(); guard++) {
    const v = t.session.getView().match!;
    const live = t.session.live!;
    if (v.objectives) {
      const target = live.state.objectives!.targets[live.state.objectives!.index];
      for (const p of walk(live.g, pos, target)) { if (over()) break; go(p); }
      for (let s = 0; s < 90 && !over() && live.state.objectives!.targets[live.state.objectives!.index]?.id === target.id; s++) go(target);
    } else {
      for (let s = 0; s < 1500 && !t.session.getView().match!.extraction && !over(); s++) go(START);
      const ex = t.session.getView().match!.extraction;
      expect(ex, m.id).not.toBeNull();
      for (const p of walk(live.g, pos, ex!)) { if (over()) break; go(p); }
      for (let s = 0; s < 20 && !over(); s++) go(ex!);
    }
  }
  return heard;
}

/** Runs a closing scene with sounds that cannot be played (none exist, sound off): what is shown, in order. */
async function scene(m: MissionDef, goals: number, heardIt = false): Promise<{ lines: SceneLine[]; shown: string[]; ms: number; done: boolean }> {
  const lines: SceneLine[] = [], shown: string[] = [];
  let ms = 0;
  const done = await runScene(sceneSteps(m.finale!, goals), {
    show: (v) => { if (v?.kind === "line") { lines.push(v.line); shown.push(v.line.text); } else if (v?.kind === "caption") shown.push(v.text); else if (v?.kind === "card") shown.push(...v.lines); },
    wait: async (x) => { ms += x; }, playLine: async () => heardIt, playSfx: async () => heardIt, under: () => undefined,
    visible: async () => undefined, interruptions: () => 0, stopped: () => false,
  });
  return { lines, shown, ms, done };
}

describe("REGENESIS, played from mission 01 to 15 (simulated GPS on real Värmland data; not field evidence)", () => {
  it("every mission can be finished in order, tells its story in order, and the last one completes the campaign", async () => {
    const kv = new Map<string, string>();
    const store = { getItem: (k: string) => kv.get(k) ?? null, setItem: () => undefined };
    for (const [n, { c, m }] of MISSIONS.entries()) {
      expect(nextMission(REGENESIS, loadProgress(store, REGENESIS)), m.id).toEqual({ chapterId: c.id, missionId: m.id });
      const t = await make(kv);
      await t.begin(m.id, "easy", 3);
      const heard = await playMission(t, m);
      const v = t.session.getView().match!;
      expect(v.result, `${m.id} ${m.title}`).toBe("survived");
      expect(v.campaign).toMatchObject({ finalePending: true });

      // One line at a time: nothing starts before the line before it has been said.
      const lines = new Map(missionLines(m).map((l) => [l.id, l]));
      for (let i = 1; i < heard.length; i++) {
        const a = heard[i - 1], b = lines.get(heard[i].id)!;
        if (b.priority !== "danger" && !heard[i].final) expect(heard[i].at - a.at, `${a.id} → ${b.id}`).toBeGreaterThanOrEqual(lineMs(lines.get(a.id)!.text) - 1100);
      }
      // What the player must not miss has been said, or is on the result as text. Never both, never twice.
      const goals = v.objectives?.total ?? 0;
      const ids = heard.map((h) => h.id);
      const told = [...ids, ...v.campaign!.endLines.map((l) => l.id)];
      for (const b of m.beats) if (b.priority === "story" && (b.goals === undefined || b.goals === goals)) expect(told, `${m.id} tells ${b.id}`).toContain(b.id);
      for (const b of m.beats) if (!b.repeatAfterS) expect(told.filter((x) => x === b.id).length, b.id).toBeLessThanOrEqual(1);
      // The world did everything it was meant to before the end, unless its moment had not come.
      const fired = t.session.live!.state.world?.fired ?? [];
      const o = t.session.live!.state.objectives;
      for (const e of m.world ?? []) if ("reached" in e.at) {
        const k = o!.targets.findIndex((x) => x.id === (e.at as { reached: string }).reached);
        if (k >= 0 && o!.reachedAtS[k] + (e.at.afterS ?? 0) < t.session.live!.state.elapsedSeconds - 1) expect(fired, `${m.id} ${e.id}`).toContain(e.id);
      }

      const s = await scene(m, goals);
      expect(s.done).toBe(true);
      t.session.finaleSeen();
      const after = t.session.getView().match!.campaign!;
      expect(after.finalePending).toBe(false);
      const last = n === MISSIONS.length - 1;
      expect(after.outcome).toMatchObject({ firstCompletion: true, saved: true, campaignCompleted: m === c.missions[4], nextMissionId: last ? null : MISSIONS[n + 1].m.id });
      if (last) {
        expect(s.lines.filter((l) => l.speaker === "watchtower").at(-1)).toMatchObject({ text: "You came back.", source: "clean" });
        expect(s.shown.at(-1)).toBe("CAMPAIGN COMPLETE");
      }
    }
    const p = loadProgress(store, REGENESIS);
    expect(isStoryComplete(REGENESIS, p)).toBe(true);
    expect(nextMission(REGENESIS, p)).toBeNull();
    expect(Object.keys(p.awards)).toEqual(["easy"]);
  }, 110_000);

  it("the last chapter on Hard, with the app in the background and the location gone on the way: still finished, nothing said twice", async () => {
    const t = await make();
    await t.begin("15", "hard", 5);
    let pos = START;
    for (let i = 0; i < 20; i++) second(t, pos);
    t.session.onVisibility(true); t.advance(15_000, 15_000); t.session.onVisibility(false);
    for (let i = 0; i < 20; i++) second(t, pos);
    t.advance(40_000); // no fix for 40 s
    for (let i = 0; i < 5; i++) second(t, pos);
    const live = t.session.live!;
    for (const target of live.state.objectives!.targets) {
      for (const p of walk(live.g, pos, target)) second(t, p);
      for (let i = 0; i < 60 && live.state.phase !== "finished" && live.state.objectives!.reachedAtS[live.state.objectives!.targets.indexOf(target)] === undefined; i++) second(t, target);
      pos = target;
    }
    expect(t.session.getView().match!.result).toBe("survived");
    const starts = story(t.sounds.filter((e): e is SoundEvent => !("stale" in e && e.stale)));
    // A story line that was cut off by the background is said again from the start; every other line once.
    for (const id of new Set(starts)) expect(starts.filter((x) => x === id).length, id).toBeLessThanOrEqual(missionLines(MISSIONS[14].m).find((l) => l.id === id)!.priority === "story" ? 2 : 1);
  }, 60_000);
});

describe("closing scenes", () => {
  it("every mission has one; with no sound at all every word is still shown, and it always ends", async () => {
    for (const { m } of MISSIONS) for (const goals of [2, 3]) {
      const s = await scene(m, goals);
      expect(s.done, m.id).toBe(true);
      expect(s.lines.length, m.id).toBeGreaterThan(0);
      expect(s.ms, m.id).toBeGreaterThan(8_000);
      expect(s.ms, m.id).toBeLessThan(150_000);
    }
  });

  it("a broken sound never stops a scene, skipping does, and a line cut off by the background is said again", async () => {
    const m = MISSIONS[0].m;
    const broken = await runScene(sceneSteps(m.finale!, 0), { show: () => undefined, wait: async () => undefined, playLine: async () => { throw new Error("x"); }, playSfx: async () => { throw new Error("x"); }, under: () => undefined, visible: async () => undefined, interruptions: () => 0, stopped: () => false });
    expect(broken).toBe(true);
    let shown = 0;
    const skipped = await runScene(sceneSteps(m.finale!, 0), { show: () => { shown++; }, wait: async () => undefined, playLine: async () => true, playSfx: async () => true, under: () => undefined, visible: async () => undefined, interruptions: () => 0, stopped: () => shown >= 2 });
    expect(skipped).toBe(false);
    let hides = 0;
    const said: string[] = [];
    await runScene(sceneSteps(m.finale!, 0), { show: () => undefined, wait: async () => undefined, playLine: async (l) => { said.push(l.id); if (said.length === 1) hides++; return true; }, playSfx: async () => true, under: () => undefined, visible: async () => undefined, interruptions: () => hides, stopped: () => false });
    expect(said.slice(0, 3)).toEqual(["tf-m01-who", "tf-m01-who", "tf-m01-plead"]);
  });
});

describe("the story as written", () => {
  const all = MISSIONS.flatMap(({ c, m }) => missionLines(m).map((l) => ({ ...l, chapter: c.id, mission: m.id })));
  const words = (xs: { text: string }[]) => xs.reduce((n, l) => n + l.text.split(/\s+/).length, 0);

  it("every line has a speaker of its chapter, a direction unless it is recorded, and an id used once in the campaign", () => {
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length);
    for (const l of all) {
      expect(CAMPAIGNS.find((c) => c.id === l.chapter)!.speakers.some((s) => s.id === l.speaker), l.id).toBe(true);
      expect(l.text.split(/\s+/).length, l.id).toBeLessThanOrEqual(45);
    }
    for (const l of all) if (l.recording) {
      const [ch, id] = l.recording.split("/");
      expect(all.find((x) => x.chapter === ch && x.id === id)?.text, `${l.id} uses ${l.recording}`).toBe(l.text);
    }
  });

  it("Watchtower carries the story; Elena and the survivors are heard, and not too much", () => {
    const share = (id: string) => words(all.filter((l) => l.speaker === id)) / words(all);
    expect(share("watchtower")).toBeGreaterThanOrEqual(0.7);
    expect(share("watchtower")).toBeLessThanOrEqual(0.8);
    expect(share("elena")).toBeGreaterThanOrEqual(0.1);
    expect(share("elena")).toBeLessThanOrEqual(0.2);
    expect(share("survivor")).toBeGreaterThanOrEqual(0.05);
    expect(share("survivor")).toBeLessThanOrEqual(0.1);
  });

  it("the first thanks is the last line: \"You came back.\", first from a survivor, last from Watchtower without a radio", () => {
    const came = all.filter((l) => /you came back/i.test(l.text));
    expect(came[0]).toMatchObject({ mission: "02", speaker: "survivor" });
    expect(came.at(-1)).toMatchObject({ mission: "15", speaker: "watchtower", source: "clean", text: "You came back." });
    // Watchtower is only ever heard over a radio before that.
    expect(all.filter((l) => l.speaker === "watchtower" && l.source === "clean").map((l) => l.id)).toEqual(["tlh-m15-seven", "tlh-m15-came-back"]);
  });

  it("locked missions give nothing away: no title, tagline or chapter text names what is revealed later", () => {
    const menus = CAMPAIGNS.flatMap((c) => [c.title, c.description, ...c.missions.map((m) => `${m.title} ${m.tagline}`)]).join(" ");
    expect(menus).not.toMatch(/elena|voss|warned|ignored|knew|guilt|dead|died|shepherd|watchtower is/i);
    const text = JSON.stringify(CAMPAIGNS);
    expect(text).not.toMatch(/shepherd|treehouse family/i);
  });

  it("does not ask anyone to run at a speed, or to stand still in the open", () => {
    const told = JSON.stringify(CAMPAIGNS.flatMap((c) => c.missions.map((m) => [m.intro, m.objective, missionLines(m).map((l) => l.text)])));
    expect(told).not.toMatch(/km\/h|sprint|stand still|don't move/i);
  });
});

describe("a saved game from before the other chapters existed", () => {
  it("mission 05 done: the next mission is 06, and nothing that was won is lost", () => {
    let p = newProgress({ ...REGENESIS, chapters: [REGENESIS.chapters[0]] });
    const old = { ...REGENESIS, chapters: [REGENESIS.chapters[0]] };
    for (const m of CAMPAIGNS[0].missions) p = recordResult(old, p, "the-fall", m.id, "survived", "easy", 900, 5000).progress;
    expect(p.completedAt).toBe(5000);
    const kv = new Map<string, string>();
    const store = { getItem: (k: string) => kv.get(k) ?? null, setItem: (k: string, v: string) => void kv.set(k, v) };
    saveProgress(store, p);
    const now = loadProgress(store, REGENESIS);
    expect(nextMission(REGENESIS, now)).toEqual({ chapterId: "ground-zero", missionId: "06" });
    expect(CAMPAIGNS[0].missions.every((m) => missionStatus(REGENESIS, now, "the-fall", m.id) === "completed")).toBe(true);
    expect(missionStatus(REGENESIS, now, "ground-zero", "07")).toBe("locked");
    expect(isStoryComplete(REGENESIS, now)).toBe(false);
    expect(now.awards.easy).toBeDefined(); // earned for the story as it was
    expect([...kv.keys()]).toEqual([storyKey("regenesis")]);
  });

  it("the oldest record (one per chapter) also leads on to mission 06", () => {
    const v1 = { v: 1, campaignId: "the-fall", started: true, difficulty: "normal", completedAt: 9, missions: Object.fromEntries(CAMPAIGNS[0].missions.map((m) => [m.id, { completed: true, attempts: 1, failures: 0 }])) };
    const now = loadProgress({ getItem: (k) => (k === legacyChapterKey("the-fall") ? JSON.stringify(v1) : null), setItem: () => undefined }, REGENESIS);
    expect(nextMission(REGENESIS, now)).toEqual({ chapterId: "ground-zero", missionId: "06" });
  });
});
