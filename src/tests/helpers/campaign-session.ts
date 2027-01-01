/**
 * A campaign mission in the real play session: real Värmland map data, a fake GPS, a clock that the test moves. Shared by the session tests
 * and the playthrough of the whole campaign. Not field evidence.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { expect } from "vitest";
import { CAMPAIGNS } from "@/campaign";
import { REGENESIS } from "@/campaign/stories";
import { missionParams } from "@/campaign/setup";
import { loadProgress } from "@/campaign/progress";
import type { Difficulty } from "@/config/difficulty";
import { TileStore, type Fetcher } from "@/data/store";
import { type LatLon } from "@/geo/geometry";
import type { GeoLike } from "@/gps/provider/provider";
import { openDb } from "@/play/idb";
import { PlaySession, type SoundEvent } from "@/play/session";

const root = path.join(import.meta.dirname, "..", "..", "..", "public", "data", "v1", "varmland");
const fsFetch: Fetcher = async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(path.join(root, url.replace(/^\/data\/v1\/varmland\//, "").replace(/\?.*$/, "")), "utf8")) });
export const START: LatLon = { lat: 59.40731, lon: 13.46753 };
export const mission = (id: string) => CAMPAIGNS.flatMap((c) => c.missions).find((m) => m.id === id)!;
const chapterOf = (id: string) => CAMPAIGNS.find((c) => c.missions.some((m) => m.id === id))!;

export function fakeGeo() {
  let ok: Parameters<GeoLike["watchPosition"]>[0] | null = null;
  const geo: GeoLike = { watchPosition: (a) => { ok = a; return 1; }, clearWatch: () => { ok = null; } };
  return { geo, fix: (p: LatLon, acc: number, ts: number) => ok?.({ coords: { latitude: p.lat, longitude: p.lon, accuracy: acc, speed: null, heading: null }, timestamp: ts }) };
}

export async function make(kv = new Map<string, string>(), idb = new IDBFactory()) {
  const g = fakeGeo();
  const db = await openDb(idb);
  let clock = 20_000_000;
  const timers: (() => void)[] = [];
  const sounds: SoundEvent[] = [];
  /** The texts of the cues the game shows (goal reached, zombie near, …). */
  const cueTexts: string[] = [];
  const store = { getItem: (k: string) => kv.get(k) ?? null, setItem: (k: string, v: string) => void kv.set(k, v) };
  const session = new PlaySession({
    geo: g.geo, db, store: new TileStore("/data/v1/varmland", fsFetch), now: () => clock,
    setInterval: (fn) => { timers.push(fn); return timers.length; }, clearInterval: () => { timers.length = 0; },
    onSound: (e) => sounds.push(e), onCue: (_c, text) => cueTexts.push(text), campaignStore: store,
  });
  const advance = (ms: number, step = 200) => { for (let i = 0; i < ms; i += step) { clock += step; timers.forEach((t) => t()); } };
  /** Game seconds with a fresh fix every second at `pos`. */
  const play = (seconds: number, pos: LatLon = START) => { for (let i = 0; i < seconds && session.getView().stage === "playing"; i++) { g.fix(pos, 6, clock); advance(1000); } };
  const begin = async (id: string, difficulty: Difficulty = "normal", seed = 3) => {
    session.startLocating();
    for (let i = 0; i < 3; i++) { g.fix(START, 6, clock); advance(1000); }
    const prep = await session.prepare(missionParams(chapterOf(id), mission(id), difficulty, seed));
    expect(prep?.status).toBe("ok");
    expect(await session.startMatch()).toBe(true);
    g.fix(START, 6, clock);
    expect(session.resume()).toBe(true);
    return prep!;
  };
  const progress = () => loadProgress(store, REGENESIS);
  /** Keeps every zombie far away, so a test about goals or the clock is not ended by a capture. */
  const calm = () => { for (const z of session.live!.state.zombies) z.speedMps = 0; session.live!.rules.maxZombies = session.live!.state.zombies.length; };
  /** Mission 01's win: the clock is moved to when the door opens, and the player goes there. */
  const winFirst = () => { calm(); session.live!.state.elapsedSeconds = 659; play(3); calm(); play(8, session.getView().match!.extraction!); };
  return { winFirst, g, db, session, advance, play, begin, progress, calm, sounds, cueTexts, kv, idb, now: () => clock, set: (t: number) => (clock = t) };
}
export const story = (sounds: SoundEvent[]) => sounds.filter((e): e is Extract<SoundEvent, { type: "story" }> => e.type === "story").map((e) => e.id);

