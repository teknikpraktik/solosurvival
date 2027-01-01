/**
 * Campaigns: a story told as a fixed sequence of missions. A campaign is data (this file's types); the game itself is the same engine
 * Free Play uses. A mission names a base mode (survival, checkpoints, A to B), how its goals are laid out, how the rules differ per
 * difficulty, and its story beats (radio lines and when they are said).
 *
 * This is deliberately small: enough for THE FALL and for adding another campaign as one more definition file, not a general platform.
 */
import type { Difficulty } from "@/config/difficulty";
import type { GameMode } from "@/engine/objectives/objectives";
import type { SfxId } from "./sfx";

export type ByDifficulty<T> = Record<Difficulty, T>;

/** Who speaks a radio line (shown with the text; one voice per speaker when the lines are recorded). */
export interface Speaker {
  id: string;
  /** Call sign as shown on screen, e.g. "WATCHTOWER". */
  name: string;
  /** Direction for the voice recording (who they are, how they talk). Never shown in the game. */
  voice: string;
  /** The ElevenLabs voice the lines are generated with (scripts/campaign-voice-generate.ts). Not a secret; never used by the game itself. */
  elevenLabsVoiceId?: string;
  /** Slows the takes down when the game files are made (1 = as spoken), for a voice that talks faster than the person should. The pitch stays. */
  tempo?: number;
  /** How the line is treated after generation: a plain radio channel, or one heard from inside an aircraft. */
  radio?: "ground" | "aircraft";
}

/** When a story beat is said. Every beat is said at most once per match unless it has `repeatAfterS`. */
export type Trigger =
  /** The match really begins. */
  | { on: "start" }
  /** Game clock: seconds from the start, a share of the time limit (0–1), or seconds before the time limit. */
  | { on: "time"; atS?: number; atFrac?: number; beforeEndS?: number }
  /** The first time the infected have the player's position. */
  | { on: "hunt" }
  /** The first time an infected is on the player (the infection timer counts). */
  | { on: "contact" }
  /** The first time an infected stops following and cuts ahead. */
  | { on: "intercept" }
  /** A goal is confirmed: the first, the last, or any in between. */
  | { on: "objective"; which: "first" | "middle" | "last" }
  /** One particular goal is confirmed (a stage's id). */
  | { on: "reached"; goal: string }
  /** A signal transmission (or a search) begins, pauses (the player left the zone) or resumes; at one particular goal, or any. */
  | { on: "transmit"; change: "started" | "paused" | "resumed"; goal?: string }
  /** Signal tracking: the signal has reached this strength (1–5) for the first time. */
  | { on: "signal"; level: number; goal?: string }
  /** A world event of the mission has happened (MissionDef.world). */
  | { on: "world"; id: string }
  /** The active goal is this near (m), or the player has covered this share (0–1) of the straight distance from the start to it. */
  | { on: "goal"; withinM?: number; covered?: number; goal?: string }
  /** The helicopter is about a minute out / has landed (extraction is open). */
  | { on: "heli_inbound" }
  | { on: "heli_landed" }
  /** The door the player is waiting for can be reached (the same moment, in a mission whose way out is a door). */
  | { on: "exit_open" }
  /** The match is over. */
  | { on: "end"; result: "survived" | "infected" | "failed" };

/** How a line sounds: over the radio, as an old recording played back, or a clean voice close to the player. */
export type VoiceSource = "radio" | "recording" | "clean";

/** Sounds that belong to a line: just before it, under it, and after it. */
export interface LineSfx { before?: SfxId; under?: SfxId; after?: SfxId }

/**
 * How important a line is when something else wants to be heard (campaign/dialogue.ts). Safety warnings (location lost, off the road) and
 * the infection warning are the game's own and always come through; they are not lines.
 */
export type LinePriority = "danger" | "story" | "info" | "ambient";

export interface StoryBeat {
  /** Also the name of the voice file: /campaign/<campaign>/voice/<id>.mp3. Never reuse or rename an id once it has been recorded. */
  id: string;
  speaker: string;
  /** What is said, in English. Short: it is also shown on screen while the player is moving. */
  text: string;
  trigger: Trigger;
  /** May be said again after this many seconds (transmission paused/resumed). Missing = once per match. */
  repeatAfterS?: number;
  /** An existing recorded line of the game (a key of VOICE in app/_client/audio.ts) played until this beat has its own recording. */
  fallbackVoice?: string;
  /** Said with a recording made for another beat with exactly the same words: "<chapter>/<beat id>". It needs no recording of its own. */
  recording?: string;
  /** Missing: "danger" for contact lines, "info" for everything else. A `story` line is never lost: it waits out danger and is said again if cut off. */
  priority?: LinePriority;
  /** Missing = "radio". */
  source?: VoiceSource;
  /** Emotional direction for the recording. Never shown in the game. */
  direction?: string;
  sfx?: LineSfx;
  /** Silence (s) before this line when it follows another one. */
  pauseS?: number;
  /** Only in a match with this many goals (small networks give fewer goals, and a line may count them). */
  goals?: number;
}

/** One step of a scene (MissionDef.finale). */
export type SceneStep =
  | ({ kind: "line" } & Pick<StoryBeat, "id" | "speaker" | "text" | "source" | "direction" | "sfx" | "pauseS" | "goals" | "recording">)
  /** A sound that carries the scene. The caption says it in text (sound off, or no file yet). */
  | { kind: "sfx"; sfx: SfxId; caption: string }
  | { kind: "silence"; ms: number }
  /** Words on a dark screen ("CAMPAIGN COMPLETE"). */
  | { kind: "card"; lines: string[]; ms: number };

/**
 * A scene the player listens to when a mission has been won: lines, sounds and silences in a fixed order, before any statistics. The
 * result is saved before it starts, so skipping or closing the app loses nothing.
 */
export interface Scene {
  /** Picture behind the scene. Missing = the mission's own. */
  image?: string;
  steps: SceneStep[];
}

/** How a mission's rules differ from the base mode, per difficulty. Zombie speed is a factor of the level's own base speed on foot. */
export interface MissionTuning {
  speed: number;
  zombies: ByDifficulty<{ initial: number; max: number }>;
  /** The population reaches its maximum at this share of the time limit (0–1). */
  growthUntil: number;
  /** Share of the infected that may cut ahead of the player (interception model "track"). */
  interceptShare: ByDifficulty<number>;
  /** The director: zombie speed factor from a share of the time limit onwards (steps). */
  intensity?: { atFrac: number; speed: number }[];
  /** The first infected are placed around the goals instead of anywhere, and may start this near the player (m). */
  spreadStart?: { minDistanceM: number };
  /** The infected do not hunt from the start: they notice a player who comes near. An `alert` world event ends it. */
  stealth?: boolean;
}

/** World events (engine/world/world.ts) with their numbers per difficulty and times as a share of the time limit. */
export type MissionAction =
  | { kind: "horde"; count: ByDifficulty<number>; from: "behind" | "ahead" | "anywhere" | { target: string }; speed?: number }
  | { kind: "lure"; id: string; target: string; offsetM?: number; durationS?: number; radiusM: number }
  | { kind: "lure_off"; id: string }
  | { kind: "alert" };
export interface MissionEvent {
  id: string;
  at: { atS: number } | { atFrac: number } | { reached: string; afterS?: number };
  do: MissionAction[];
}

/** One goal of a `stages` mission. */
export interface StageDef {
  /** Unique within the mission ("archive"). World events and lines refer to it. */
  id: string;
  /** Which of the places around the player it is at (0 = the first on the ring). Counted round if there are fewer places. */
  place: number;
  /** Goal label on the game screen ("Archive"). */
  hud: string;
  /** What the screen says when it is done ("Archive searched"). */
  done: string;
  /** Seconds inside the zone; the player may keep moving, and leaving only pauses it. Missing = just get there. */
  holdS?: ByDifficulty<number>;
  /** Zone radius (m), with `holdS`. Never under 50: it has to hold GPS noise and leave room to keep moving. */
  radiusM?: ByDifficulty<number>;
  /** What the screen says while the hold counts ("SEARCHING"). */
  holdLabel?: string;
  /** Not shown on the map: found by following its signal. */
  track?: boolean;
}

export type MissionLayout =
  /** Stay alive for the whole time; time running out is the win. */
  | { kind: "survive"; durationS: number }
  /** Stay alive until the helicopter lands at `extractionAtS`, then reach it before `durationS`. */
  | { kind: "extraction"; durationS: number; extractionAtS: number; rushFactor: number; exit?: "heli" | "door" }
  /** `count` goals around the player; `courseLengthM` is the length the course generator aims for (a ring through the start). */
  | { kind: "checkpoints"; count: number; minCount: number; courseLengthM: number; anyOrder: boolean; transmit?: MissionTransmit }
  /** One destination about `routeLengthM` away along the network. */
  | { kind: "destination"; routeLengthM: number }
  /**
   * Goals in order, each with its own zone, time and words. They are laid out on the places the course generator finds around the player
   * (`courseLengthM`, a ring through the start), and may come back to the same place.
   */
  | { kind: "stages"; courseLengthM: number; minPlaces: number; anyOrder?: boolean; stages: StageDef[] };

/** Signal transmission: every goal is a zone to stay in while the signal is established. */
export interface MissionTransmit {
  /** Seconds in the zone per goal; the last goal may need longer. */
  holdS: ByDifficulty<number>;
  lastHoldS: ByDifficulty<number>;
  /** Zone radius (m). Large enough for GPS noise and for the player to keep moving inside it. */
  radiusM: ByDifficulty<number>;
  /** Extra infected drawn to the area each time a transmission begins. */
  spawn: ByDifficulty<number>;
}

export interface MissionDef {
  /** Stable id within the campaign ("01" … ), used in saved progress and URLs. */
  id: string;
  title: string;
  /** One line under the title (the theme). */
  tagline: string;
  /** The engine mode this mission runs on. */
  mode: GameMode;
  layout: MissionLayout;
  tuning: MissionTuning;
  /** Things that happen on the map: hordes, sounds that draw the infected, an alarm. */
  world?: MissionEvent[];
  /** Relative intensity 1–10 (the campaign's curve; documentation and balance tests). */
  intensity: number;
  /** About how long a play-through takes, for the briefing (minutes). */
  aboutMin: number;
  /** Picture for the card and the intro. */
  image: string;
  /** Its own picture, used instead of `image` as soon as the file exists (art.ts; docs/REGENESIS-IMAGE-REQUIREMENTS.md). */
  art?: string;
  /** Where the picture's subject sits (CSS object-position). */
  imagePosition?: string;
  /** The story before the mission: a few short lines, shown on the briefing and read by the narrator. */
  intro: string[];
  /** The mission's goal in one sentence (briefing and the card over the map as the match begins). */
  objective: string;
  /** Short goal label for the game HUD. */
  hud: string;
  /** What the screen says when one of the mission's goals is reached ("Supplies collected 1/3"). Missing = the mode's own text. */
  goalReached?: string;
  /** How a win is staged: helicopter (picture and sound), safe house (door), or nothing but the radio. */
  ending: "heli" | "safehouse" | "plain";
  /** Result screen: what the win achieved and what comes next in the story (also read by the narrator). */
  success: string;
  beats: StoryBeat[];
  /** Played when the mission is won, before the result. */
  finale?: Scene;
  /** The result screen after the finale keeps quiet: no congratulation, and the narrator only reads when asked. */
  quiet?: boolean;
}

export interface CampaignDef {
  id: string;
  title: string;
  /** Cover artwork (campaign list and campaign header). */
  cover: string;
  /** Its own cover, used instead of `cover` as soon as the file exists (art.ts). */
  coverArt?: string;
  coverPosition?: string;
  description: string;
  speakers: Speaker[];
  /** The narrator who reads the screens between missions aloud (narration.ts). Not a radio voice: no call sign, no radio effect. */
  narrator?: { voice: string; elevenLabsVoiceId: string };
  missions: MissionDef[];
  /** Words of the chapter's last result screen ("CAMPAIGN COMPLETE" in the story's last chapter). */
  epilogue: { title: string; lines: string[] };
}

/** Marks a match as a campaign mission (kept with the match's parameters, so a restored match gets the same rules and story). */
export interface CampaignRef {
  id: string;
  mission: string;
}
