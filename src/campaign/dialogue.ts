/**
 * The order of a mission's radio lines: one at a time, never over each other, and never lost when they matter. Pure (time comes in); the
 * session shows the line that has the channel and sends it to the soundscape as it starts.
 *
 * What wins, highest first (docs/REGENESIS-AUDIO-PRODUCTION.md):
 *   1. safety warnings (location lost, off the road) and 2. the game's own danger cues: not lines, always let through by the session;
 *      a mission's contact line ("danger") cuts whatever is being said;
 *   3. "story": what the player must not miss. Waits while an infected is close, is said again from the start if it was cut off, and is
 *      handed over as text if the mission ends first;
 *   4. "info": ordinary mission talk. Dropped if it cannot be said soon;
 *   5. "ambient": only if the channel is free;
 *   6. music and ambience: lowered under every line by the soundscape.
 */
import type { LinePriority, LineSfx, VoiceSource } from "./types";

export interface RadioMessage {
  /** The beat's id (also its voice file's name). */
  id: string;
  campaignId: string;
  /** Call sign shown with the text. */
  speaker: string;
  text: string;
  /** Said as the match ends: it belongs to the ending (it may interrupt, and plays although the match is over). */
  final: boolean;
  /** An existing recorded line to play while this beat has no recording of its own. */
  fallbackVoice?: string;
  /** Another beat's recording with the same words ("<chapter>/<beat id>"). */
  recording?: string;
  priority: LinePriority;
  source: VoiceSource;
  sfx?: LineSfx;
  /** Silence (ms) before it when it follows another line. */
  pauseMs: number;
  /** Worked out on return from the background: its moment has passed (no sound for it, unless it is a story line). */
  stale?: boolean;
}

/** How long a line may wait for the channel (ms). */
export const LINE_MAX_WAIT_MS: Record<LinePriority, number> = { danger: 4_000, story: Infinity, info: 25_000, ambient: 6_000 };
/** A story line waits at most this long for the danger to pass; after that only an infected on the player holds it back. */
export const STORY_HOLD_MS = 45_000;
/** A story line with less than this left when it is cut off counts as heard (ms). */
const NEARLY_DONE_MS = 1_200;

/** How long a line stays on screen (ms): time to read it at a glance while moving, and to hear it, within limits. */
export function radioShowMs(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.round(Math.max(4_500, Math.min(12_000, 2_500 + words * 420)));
}

/**
 * How long a line keeps the channel (ms): as long as its text is shown, and never shorter than it takes to say. Estimated from the text on
 * the slow side, because the next line must not start over this one and the recording may not be loaded (or exist) yet.
 */
export function lineMs(text: string): number {
  return Math.max(radioShowMs(text), Math.round((text.length / 13) * 1000 + (text.match(/…/g)?.length ?? 0) * 800 + 2_200));
}

export interface ChannelState {
  /** An infected is close, or hunting within sight: no time to listen. */
  danger: boolean;
  /** An infected is on the player. */
  contact: boolean;
}

interface Waiting { msg: RadioMessage; at: number }

export class DialogueQueue {
  private waiting: Waiting[] = [];
  private cur: { msg: RadioMessage; until: number } | null = null;
  private freeAt = -Infinity;

  /** The line that has the channel at `t`. */
  current(t: number): RadioMessage | null {
    return this.cur && this.cur.until > t ? this.cur.msg : null;
  }
  get pending(): readonly RadioMessage[] { return this.waiting.map((w) => w.msg); }

  push(msgs: readonly RadioMessage[], t: number): void {
    for (const msg of msgs) {
      if (this.cur?.msg.id === msg.id || this.waiting.some((w) => w.msg.id === msg.id)) continue;
      if (msg.priority === "danger") {
        if (this.current(t)?.priority !== "danger") this.cut(t);
        this.waiting.unshift({ msg, at: t });
      } else this.waiting.push({ msg, at: t });
    }
  }

  /** The line being said is cut off (danger, or the app went to the background). A story line comes back from its beginning. */
  cut(t: number): void {
    const c = this.cur;
    this.cur = null;
    this.freeAt = t;
    if (c && c.msg.priority === "story" && c.until - t > NEARLY_DONE_MS) this.waiting.unshift({ msg: c.msg, at: t });
  }

  /** Gives the channel to the next line if it is free. Returns the line that starts now, or null. */
  step(t: number, s: ChannelState): RadioMessage | null {
    if (this.cur) {
      if (this.cur.until > t) return null;
      this.freeAt = this.cur.until;
      this.cur = null;
    }
    this.waiting = this.waiting.filter((w) => t - w.at <= LINE_MAX_WAIT_MS[w.msg.priority]);
    const i = this.waiting.findIndex((w) => {
      const p = w.msg.priority;
      if (p === "danger" || p === "info") return true;
      if (p === "ambient") return !s.danger;
      return !s.contact && (!s.danger || t - w.at > STORY_HOLD_MS);
    });
    if (i < 0) return null;
    const next = this.waiting[i].msg;
    // The silence a line asks for belongs to the scene: nothing else slips in.
    if (t < this.freeAt + next.pauseMs) return null;
    this.waiting.splice(i, 1);
    this.cur = { msg: next, until: t + lineMs(next.text) };
    return next;
  }

  /** The match is over: the channel is cleared. Returns the story lines the player never got to hear, in order. */
  close(t: number): RadioMessage[] {
    this.cut(t);
    const left = this.waiting.filter((w) => w.msg.priority === "story").map((w) => w.msg);
    this.waiting = [];
    return left;
  }
}
