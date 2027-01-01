/* The campaign's own sound effects (src/campaign/sfx.ts), generated with ElevenLabs:
 *   npm run campaign:sfx                      every effect that has no take yet, then build all
 *   npm run campaign:sfx -- --only siren      just these (again, replacing their takes; costs credits)
 *   npm run campaign:sfx -- --build           no generation: only rebuild the game files from the takes
 *   npm run campaign:sfx -- --dry-run         what would be generated
 *
 * Takes: assets/audio/campaign/sfx/<name>.mp3, as ElevenLabs returns them. Game files: public/campaign/sfx/<name>.mp3, with the silence
 * before the sound removed, cut to length, faded out and levelled. The key is read from ELEVENLABS_API_KEY by the SDK. */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

const root = path.join(import.meta.dirname, "..");
const TAKES = path.join(root, "assets", "audio", "campaign", "sfx");
const OUT = path.join(root, "public", "campaign", "sfx");
const args = process.argv.slice(2);
const only = args.includes("--only") ? new Set((args[args.indexOf("--only") + 1] ?? "").split(",")) : null;
const INFLUENCE = 0.6;
const DRY = "Realistic film sound effect. No music, no speech.";

/** `s`: length in the game. `take`: length asked for. `loop`: made to repeat without a seam (no trim, no fade). `quiet`: LUFS, when not the usual −20. */
const SOUNDS: { name: string; s: number; take: number; prompt: string; loop?: boolean; lufs?: number; radio?: boolean }[] = [
  { name: "door-knock", s: 3, take: 3, prompt: "A fist knocking urgently on a heavy metal door, three hard knocks, a short pause, then two more. Close, outdoors, the steel door booms slightly." },
  { name: "door-unlock", s: 2.5, take: 3, prompt: "A heavy steel bolt drawn back on a metal door, then a lock turning with a solid clunk. Dry and close." },
  { name: "door-open", s: 3, take: 3.5, prompt: "A heavy metal door slowly opening on old tired hinges, a low creak and scrape, air moving." },
  { name: "breathing", s: 6, take: 6, lufs: -24, prompt: "One person out of breath after running, breathing fast and shaky close to the microphone in a small dark room, trying to be quiet, slowly calming down. No voice, no moaning." },
  { name: "infected-at-door", s: 5, take: 5, prompt: "Several zombies shuffling closer outdoors, dragging feet on asphalt, low guttural throat sounds and snarls getting nearer. No screams." },
  { name: "infected-distant", s: 8, take: 8, lufs: -26, radio: true, prompt: "Distant zombie groans and slow shuffling echoing far away in a concrete corridor behind closed doors. Very faint and eerie." },
  { name: "signal-ping", s: 1.2, take: 1.5, prompt: "A single soft electronic radio beacon beep with a short clean tail. One beep only." },
  { name: "interference", s: 2, take: 2, prompt: "Radio static interference swelling up quickly and swallowing a transmission, shortwave radio noise. No squeal." },
  { name: "signal-lost", s: 1.5, take: 1.5, prompt: "A walkie talkie signal dropping out: a short burst of static, a click, then silence." },
  { name: "tape-start", s: 1, take: 1.5, prompt: "An old cassette tape recorder play button pressed, a mechanical click followed by low tape hiss." },
  { name: "tape-stop", s: 1, take: 1.5, prompt: "An old cassette tape recorder stop button, a firm mechanical click as the tape stops." },
  { name: "generator-start", s: 6, take: 7, prompt: "A large old diesel generator being started in a concrete room: the starter motor turns over twice, then the engine catches and settles into a steady rumble." },
  { name: "generator-hum", s: 12, take: 12, loop: true, prompt: "Steady low rumble of a large diesel generator with cooling fans running in the next room, constant, heard through a wall." },
  { name: "power-down", s: 5, take: 5.5, prompt: "A large diesel generator being shut off, the engine slowing, sputtering and winding down to complete silence." },
  { name: "metal-impact", s: 2, take: 2.5, prompt: "One single heavy body slam against a big steel door, heard from inside a concrete room, deep metallic boom with a short echo." },
  { name: "siren", s: 10, take: 10, prompt: "An old damaged hand-cranked civil defence air raid siren wailing in the distance over an open valley, the tone sagging and catching again." },
  { name: "alarm", s: 6, take: 6, prompt: "A dated harsh building alarm buzzer sounding repeatedly inside an empty concrete facility, echoing down the corridors." },
  { name: "rotors-far", s: 8, take: 8, prompt: "A helicopter far away slowly approaching outdoors at quiet dawn, the rotor beat growing from faint to clear." },
  { name: "relay-online", s: 3, take: 3.5, prompt: "An old radio relay station powering up: a heavy electrical contactor clunk, a transformer hum settling, then one clean short tone." },
];

async function collect(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  const reader = stream.getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; if (value) chunks.push(value); }
  return Buffer.concat(chunks);
}

const takeOf = (name: string) => path.join(TAKES, `${name}.mp3`);
if (only) for (const n of only) if (!SOUNDS.some((s) => s.name === n)) throw new Error(`--only: no sound effect named ${n}`);
const todo = args.includes("--build") ? [] : SOUNDS.filter((s) => (only ? only.has(s.name) : !existsSync(takeOf(s.name))));
console.log(`${SOUNDS.length} sound effects; ${todo.length} to generate (${todo.reduce((n, s) => n + s.take, 0)} s)`);
if (args.includes("--dry-run")) { for (const s of todo) console.log(`  ${s.name}  ${s.take} s  ${s.prompt}`); process.exit(0); }

if (todo.length) {
  mkdirSync(TAKES, { recursive: true });
  const client = new ElevenLabsClient();
  const recFile = path.join(TAKES, "takes.json");
  for (const s of todo) {
    const text = `${s.prompt} ${DRY}`;
    const audio = await collect(await client.textToSoundEffects.convert({ text, durationSeconds: s.take, promptInfluence: INFLUENCE, outputFormat: "mp3_44100_128", ...(s.loop ? { loop: true, modelId: "eleven_text_to_sound_v2" } : {}) }));
    if (audio.length < 2000) throw new Error(`${s.name}: no audio returned (${audio.length} bytes)`);
    writeFileSync(takeOf(s.name), audio);
    const rec = existsSync(recFile) ? (JSON.parse(readFileSync(recFile, "utf8")) as Record<string, unknown>) : {};
    rec[s.name] = { text, durationSeconds: s.take, promptInfluence: INFLUENCE, ...(s.loop ? { loop: true } : {}) };
    writeFileSync(recFile, JSON.stringify(Object.fromEntries(Object.entries(rec).sort(([a], [b]) => a.localeCompare(b))), null, 2) + "\n");
    console.log(`  take  ${s.name}  ${audio.length} B`);
  }
}

mkdirSync(OUT, { recursive: true });
for (const s of SOUNDS) {
  if (!existsSync(takeOf(s.name)) || (only && !only.has(s.name))) continue;
  const fade = Math.min(0.8, s.s * 0.25);
  const quiet = (keepS: number) => `silenceremove=start_periods=1:start_threshold=-48dB:start_silence=${keepS}`;
  const shape = [
    "aformat=channel_layouts=mono",
    ...(s.loop ? [] : [quiet(0.03)]), ...(s.radio ? ["highpass=f=330", "lowpass=f=3000"] : []), `atrim=0:${s.s}`,
    // From the end: silence after the sound goes (a scene waits for the whole file), and what is left fades out.
    ...(s.loop ? [] : ["areverse", quiet(0.15), `afade=t=in:d=${fade.toFixed(2)}`, "areverse"]),
  ].join(",");
  const out = path.join(OUT, `${s.name}.mp3`);
  const log = execFileSync("sh", ["-c", `ffmpeg -hide_banner -nostats -i "${takeOf(s.name)}" -af "${shape},apad=whole_dur=1,ebur128" -f null - 2>&1`], { encoding: "utf8" });
  const gain = (s.lufs ?? -20) - Number(/I:\s+(-?[\d.]+) LUFS/.exec(log.slice(log.lastIndexOf("Summary")))![1]);
  execFileSync("ffmpeg", ["-hide_banner", "-v", "error", "-y", "-i", takeOf(s.name), "-af", `${shape},volume=${Math.min(gain, 30).toFixed(2)}dB,alimiter=limit=0.6:attack=2:release=60:level=disabled`, "-ac", "1", "-ar", "44100", "-b:a", "96k", "-map_metadata", "-1", out]);
  const len = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], { encoding: "utf8" }).trim();
  console.log(`  built ${s.name.padEnd(18)} ${Number(len).toFixed(1)} s`);
}
