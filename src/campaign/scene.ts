/**
 * Plays a closing scene (MissionDef.finale): one step after another, with text for everything that is heard. Pure: what is shown, played
 * and waited for is given by the caller (app/_client/Finale.tsx in the game, a fake in the tests). Never throws and never hangs on a
 * missing or broken sound: a line without sound stays on screen long enough to read, a sound effect long enough to read its caption.
 */
import { radioShowMs } from "./dialogue";
import type { SceneLine } from "./lines";
import type { SfxId } from "./sfx";
import type { LineSfx, Scene, SceneStep } from "./types";

export type SceneView =
  | { kind: "line"; line: SceneLine }
  | { kind: "caption"; text: string }
  | { kind: "card"; lines: string[] }
  | null;

export interface SceneEnv {
  show(v: SceneView): void;
  wait(ms: number): Promise<void>;
  /** Plays a line's recording to its end. False = it could not be heard (no recording yet, sound off, error). */
  playLine(l: SceneLine): Promise<boolean>;
  /** Plays a sound to its end. False = it could not be heard. */
  playSfx(id: SfxId): Promise<boolean>;
  /** A sound under the lines; null stops it. */
  under(id: SfxId | null): void;
  /** Resolves when the app is in front (at once if it is). */
  visible(): Promise<void>;
  /** Goes up every time the app is put in the background: a line that was cut off by it is said again. */
  interruptions(): number;
  /** The player skipped, or the screen is gone. */
  stopped(): boolean;
}

/** The steps of a scene in a match with this many goals. */
export const sceneSteps = (s: Scene, goals: number): SceneStep[] => s.steps.filter((x) => x.kind !== "line" || x.goals === undefined || x.goals === goals);

/** Time to read a sound's caption. */
export const captionMs = (text: string): number => Math.max(2_000, 1_000 + text.split(/\s+/).length * 260);
/** Between two lines, so they do not run together. */
const GAP_MS = 350;

/** Runs the scene to its end. Returns false if it was stopped on the way. */
export async function runScene(steps: readonly SceneStep[], env: SceneEnv): Promise<boolean> {
  let under: LineSfx["under"] | null = null;
  const setUnder = (id: SfxId | null) => { if (id !== under) { under = id; env.under(id); } };
  const safe = async (p: () => Promise<boolean>) => { try { return await p(); } catch { return false; } };
  try {
    for (const s of steps) {
      await env.visible();
      if (env.stopped()) return false;
      if (s.kind === "silence") { env.show(null); await env.wait(s.ms); }
      else if (s.kind === "card") { setUnder(null); env.show({ kind: "card", lines: s.lines }); await env.wait(s.ms); }
      else if (s.kind === "sfx") {
        env.show({ kind: "caption", text: s.caption });
        const heard = safe(() => env.playSfx(s.sfx));
        // The caption is always readable, and the sound is always heard out.
        await Promise.all([heard, env.wait(captionMs(s.caption))]);
      } else {
        if (s.pauseS) { env.show(null); await env.wait(s.pauseS * 1000); }
        setUnder(s.sfx?.under ?? null);
        if (s.sfx?.before) await safe(() => env.playSfx(s.sfx!.before!));
        for (let tries = 0; tries < 3; tries++) {
          await env.visible();
          if (env.stopped()) return false;
          const before = env.interruptions();
          env.show({ kind: "line", line: s });
          if (!(await safe(() => env.playLine(s)))) await env.wait(radioShowMs(s.text));
          if (env.stopped()) return false;
          if (env.interruptions() === before) break;
        }
        if (s.sfx?.after) await safe(() => env.playSfx(s.sfx!.after!));
        await env.wait(GAP_MS);
      }
      if (env.stopped()) return false;
    }
    return true;
  } finally {
    setUnder(null);
    env.show(null);
  }
}
