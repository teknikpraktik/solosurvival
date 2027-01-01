/** Every line of a mission or chapter in one list: the radio beats and the lines of the finale. What the scripts, the script document and the tests read. */
import type { CampaignDef, LinePriority, LineSfx, MissionDef, SceneStep, StoryBeat, Trigger, VoiceSource } from "./types";

export interface Line {
  id: string;
  speaker: string;
  text: string;
  source: VoiceSource;
  priority: LinePriority | "scene";
  direction?: string;
  sfx?: LineSfx;
  pauseS: number;
  goals?: number;
  recording?: string;
  fallbackVoice?: string;
  repeatAfterS?: number;
  /** Null = a line of the finale. */
  trigger: Trigger | null;
}

export type SceneLine = Extract<SceneStep, { kind: "line" }>;

const ofBeat = (b: StoryBeat): Line => ({
  id: b.id, speaker: b.speaker, text: b.text, source: b.source ?? "radio", priority: b.priority ?? (b.trigger.on === "contact" ? "danger" : "info"), direction: b.direction, sfx: b.sfx,
  pauseS: b.pauseS ?? 0, goals: b.goals, recording: b.recording, fallbackVoice: b.fallbackVoice, repeatAfterS: b.repeatAfterS, trigger: b.trigger,
});
const ofScene = (l: SceneLine): Line => ({
  id: l.id, speaker: l.speaker, text: l.text, source: l.source ?? "radio", priority: "scene", direction: l.direction, sfx: l.sfx, pauseS: l.pauseS ?? 0, goals: l.goals, recording: l.recording, trigger: null,
});

export const missionLines = (m: MissionDef): Line[] => [...m.beats.map(ofBeat), ...(m.finale?.steps ?? []).flatMap((s) => (s.kind === "line" ? [ofScene(s)] : []))];
export const chapterLines = (c: CampaignDef): Line[] => c.missions.flatMap(missionLines);

/** The chapter and id a line's recording is kept under (its own, unless it is said with another line's). */
export function recordingOf(campaignId: string, l: { id: string; recording?: string }): { campaignId: string; id: string } {
  if (!l.recording) return { campaignId, id: l.id };
  const [c, id] = l.recording.split("/");
  return { campaignId: c, id };
}

