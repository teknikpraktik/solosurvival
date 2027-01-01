/**
 * The story of one mission match: decides which radio lines are said, from what happens in the game. It only reads game events and a
 * few numbers the HUD already shows; it never changes the game. No DOM, no audio: the session hands its messages on as text (always)
 * and as a sound event (a recording when there is one).
 */
import type { GameEvent } from "@/engine/core/types";
import type { RadioMessage } from "./dialogue";
import type { CampaignDef, MissionDef, StoryBeat } from "./types";

export type { RadioMessage } from "./dialogue";

/** What the story reads every second or so. */
export interface StoryTick {
  elapsedS: number;
  durationS: number;
  finished: boolean;
  /** The active goal's id, the straight distance (m) to it, and from where the player set out for it (the goal before, or the start). */
  goalId?: string | null;
  goalM: number | null;
  goalFromStartM: number | null;
}

export class MissionStory {
  private readonly said = new Map<string, number>();
  private elapsedS = 0;

  /**
   * `resumedAtS`: the match is being restored at this game time. Lines whose moment has passed (the opening, timed lines, the first
   * hunt) are not said again; a restored match is paused, and what the player needs is what happens next.
   */
  constructor(private readonly campaign: CampaignDef, private readonly mission: MissionDef, private readonly durationS: number, resumedAtS?: number, private readonly goals = 0) {
    if (resumedAtS === undefined || resumedAtS < 0.5) return;
    this.elapsedS = resumedAtS;
    for (const b of mission.beats) {
      const t = b.trigger;
      if (t.on === "start" || t.on === "hunt") this.said.set(b.id, resumedAtS);
      else if (t.on === "time" && this.timeOf(t) <= resumedAtS) this.said.set(b.id, resumedAtS);
    }
  }

  private timeOf(t: Extract<StoryBeat["trigger"], { on: "time" }>): number {
    if (t.atS !== undefined) return t.atS;
    if (t.atFrac !== undefined) return t.atFrac * this.durationS;
    if (t.beforeEndS !== undefined) return this.durationS - t.beforeEndS;
    return Infinity;
  }

  private take(match: (b: StoryBeat) => boolean, final = false): RadioMessage[] {
    const out: RadioMessage[] = [];
    for (const b of this.mission.beats) {
      if (!match(b) || (b.goals !== undefined && b.goals !== this.goals)) continue;
      const last = this.said.get(b.id);
      if (last !== undefined && (b.repeatAfterS === undefined || this.elapsedS - last < b.repeatAfterS)) continue;
      this.said.set(b.id, this.elapsedS);
      const speaker = this.campaign.speakers.find((s) => s.id === b.speaker)?.name ?? b.speaker.toUpperCase();
      out.push({ id: b.id, campaignId: this.campaign.id, speaker, text: b.text, final, fallbackVoice: b.fallbackVoice, recording: b.recording,
        priority: b.priority ?? (b.trigger.on === "contact" ? "danger" : "info"), source: b.source ?? "radio", sfx: b.sfx, pauseMs: (b.pauseS ?? 0) * 1000,
      });
    }
    return out;
  }

  /** The match really begins (never for a restored match). */
  start(): RadioMessage[] {
    return this.take((b) => b.trigger.on === "start");
  }

  /**
   * A restored match: the story lines of a goal reached just before the app went away (the player may not have heard them). Everything else
   * that had its moment stays said.
   */
  afterRestore(reached: readonly { id: string; atS: number }[], withinS = 45): RadioMessage[] {
    const recent = new Set(reached.filter((r) => this.elapsedS - r.atS <= withinS).map((r) => r.id));
    const old = new Set(reached.map((r) => r.id));
    const out = this.take((b) => b.priority === "story" && b.trigger.on === "reached" && recent.has(b.trigger.goal));
    for (const b of this.mission.beats) if (b.trigger.on === "reached" && old.has(b.trigger.goal) && !this.said.has(b.id)) this.said.set(b.id, this.elapsedS);
    return out;
  }

  /** The helicopter is about a minute out (the session decides when, with its card). */
  heliInbound(): RadioMessage[] {
    return this.take((b) => b.trigger.on === "heli_inbound");
  }

  /**
   * Game events of one engine tick. `goals`: how many goals the mission has in this match (to tell the first, the last and those in
   * between). Lines said on the tick the match ends are part of the ending.
   */
  onEvents(events: readonly GameEvent[], elapsedS: number, goals: number): RadioMessage[] {
    this.elapsedS = elapsedS;
    const ending = events.some((e) => e.type === "finished");
    const out: RadioMessage[] = [];
    for (const e of events) {
      switch (e.type) {
        case "zombie_detected": out.push(...this.take((b) => b.trigger.on === "hunt")); break;
        case "infection_contact": out.push(...this.take((b) => b.trigger.on === "contact")); break;
        case "zombie_intercept": out.push(...this.take((b) => b.trigger.on === "intercept")); break;
        case "extraction_opened": out.push(...this.take((b) => b.trigger.on === "heli_landed" || b.trigger.on === "exit_open")); break;
        case "objective_hold": out.push(...this.take((b) => b.trigger.on === "transmit" && b.trigger.change === e.change && (!b.trigger.goal || b.trigger.goal === e.targetId))); break;
        case "objective_reached": {
          const which = e.index >= goals - 1 ? "last" : e.index === 0 ? "first" : "middle";
          out.push(...this.take((b) => b.trigger.on === "objective" && b.trigger.which === which || b.trigger.on === "reached" && b.trigger.goal === e.targetId, ending));
          break;
        }
        case "signal": out.push(...this.take((b) => b.trigger.on === "signal" && b.trigger.level === e.level && (!b.trigger.goal || b.trigger.goal === e.targetId))); break;
        case "world": out.push(...this.take((b) => b.trigger.on === "world" && b.trigger.id === e.id)); break;
        case "finished":
          out.push(...this.take((b) => b.trigger.on === "end" && b.trigger.result === e.result, true));
          break;
        default: break;
      }
    }
    return out;
  }

  /** Timed lines and lines about the distance to the goal. Nothing is said once the match is over. */
  onTick(t: StoryTick): RadioMessage[] {
    this.elapsedS = t.elapsedS;
    if (t.finished) return [];
    return this.take((b) => {
      const g = b.trigger;
      if (g.on === "time") return t.elapsedS >= this.timeOf(g);
      if (g.on !== "goal" || t.goalM === null || (g.goal && g.goal !== t.goalId)) return false;
      if (g.withinM !== undefined) return t.goalM <= g.withinM;
      if (g.covered !== undefined && t.goalFromStartM) return 1 - t.goalM / t.goalFromStartM >= g.covered;
      return false;
    });
  }
}
