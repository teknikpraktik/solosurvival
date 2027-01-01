/**
 * The campaign's own sound effects: the ones a line or a scene refers to. Every one has a caption in the text it belongs to, so a missing
 * file never hides what happened. `file` null = not produced yet (docs/REGENESIS-AUDIO-PRODUCTION.md lists what each should sound like).
 *
 * Files marked `placeholder` are simple sounds made locally with ffmpeg (scripts/campaign-sfx.ts), good enough to play and test the
 * scenes; they are meant to be replaced by produced ones under the same name.
 */
export type SfxStatus = "exists" | "placeholder" | "needed";

export interface SfxDef {
  /** Served from here, or null while it does not exist. */
  file: string | null;
  status: SfxStatus;
  seconds: number;
  /** Brief for the production (English). */
  brief: string;
}

const P = "/campaign/sfx";
const made = (name: string, seconds: number, brief: string): SfxDef => ({ file: `${P}/${name}.mp3`, status: "placeholder", seconds, brief });
const needed = (seconds: number, brief: string): SfxDef => ({ file: null, status: "needed", seconds, brief });

export const SFX = {
  doorKnock: made("door-knock", 3, "THE DOOR MOTIF, part 1. Knuckles, then a flat hand, on a heavy metal door: three, a pause, two. Heard from outside, close. The same take is used in missions 01 and 15."),
  doorUnlock: made("door-unlock", 2.5, "THE DOOR MOTIF, part 2. A heavy bolt drawn back, then a lock turning. Metal, dry, close. Missions 01 and 15."),
  doorOpen: made("door-open", 3, "THE DOOR MOTIF, part 3. A heavy metal door giving way on tired hinges, air moving. Missions 01 and 15."),
  doorClose: { file: "/audio/safe-door-close.mp3", status: "exists", seconds: 3, brief: "The safe-house door shutting (already in the game)." },
  breathing: needed(6, "THE DOOR MOTIF, part 4. One person breathing after running, close to the microphone, trying to be quiet. Neither male nor female. No voice."),
  infectedAtDoor: needed(5, "Several infected near and closing, outdoors, heard past a metal door. Dragging feet, throat sounds, no screams."),
  infectedDistant: needed(8, "Infected far away behind walls, heard through an open radio microphone. Barely there."),
  signalPing: made("signal-ping", 1.2, "Signal tracking: one soft radio beacon tone with a short tail. Played more often as the signal gets stronger."),
  interference: made("interference", 2, "Radio interference swelling over a voice and cutting it off. No squeal."),
  signalLost: made("signal-lost", 1.5, "A radio carrier dropping out: a short burst, then nothing."),
  tapeStart: made("tape-start", 1, "An old recording starting: a click and low hiss. Opens every archived recording."),
  tapeStop: made("tape-stop", 1, "The recording ending: hiss, a click, nothing."),
  generatorStart: needed(6, "A large diesel emergency generator turning over twice and catching, in a concrete room."),
  generatorHum: made("generator-hum", 12, "The generator and its cooling fans running, heard through a radio microphone in the next room. Loops under speech."),
  powerDown: needed(5, "The generator being shut off and running down to silence."),
  metalImpact: made("metal-impact", 2, "One heavy blow against a metal door, heard from inside through a radio microphone."),
  siren: needed(10, "A damaged civil-defence siren: a weak motor, the tone sagging and catching. Distant, outdoors."),
  alarm: needed(6, "A building alarm inside a concrete facility. Dated, harsh, not too loud."),
  rotorsFar: needed(8, "A helicopter a long way off, coming closer, outdoors at dawn."),
  rotorsNear: { file: "/audio/heli-extraction-success.mp3", status: "exists", seconds: 7, brief: "The helicopter lifting off with the player aboard (already in the game)." },
  relayOnline: needed(3, "An old relay station coming alive: a contactor, a transformer hum settling, one clean tone."),
} as const satisfies Record<string, SfxDef>;

export type SfxId = keyof typeof SFX;

export const sfxUrl = (id: SfxId): string | null => SFX[id].file;
