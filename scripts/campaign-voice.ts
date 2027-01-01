/* Campaign voice files: the recording script and the list of what has been recorded.
 *   npm run campaign:voice            writes both, prints what is missing
 *   npm run campaign:voice -- --check fails if either file is out of date (for CI) or a recording has no beat
 *
 * For every campaign in src/campaign:
 *   docs/campaign/<id>-voice-script.csv   one row per radio line: file name, speaker, voice direction, trigger, text (import into ElevenLabs
 *                                         or hand to a voice actor; the file name is what the game looks for)
 *   src/campaign/voice-manifest.ts        which lines have a file in public/campaign/<id>/voice/ (the game only asks for those)
 *   docs/campaign/<id>-narration-script.csv  the narrator's reads between missions (briefing, debrief), built from the mission texts
 *   docs/REGENESIS-COMPLETE-SCRIPT.md, docs/REGENESIS-AUDIO-PRODUCTION.md and docs/campaign/regenesis-audio-manifest.json: the whole script to
 *                                         read, and the production list (campaign-docs.ts), from the same definitions the game plays
 *   src/campaign/art-manifest.ts          which of the planned pictures exist
 *   RECORDED_NARRATION in the manifest    which narrations have a file in public/campaign/<id>/narration/
 * Workflow: generate <beat id>.mp3 per row, put the files in public/campaign/<id>/voice/, run this script, commit.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CAMPAIGNS } from "../src/campaign";
import { chapterNarrations } from "../src/campaign/narration";
import { missionLines } from "../src/campaign/lines";
import { SFX } from "../src/campaign/sfx";
import { audioManifest, audioProduction, completeScript, missionDesign, triggerText as trigger, type Produced } from "./campaign-docs";

const root = path.join(import.meta.dirname, "..");
const check = process.argv.includes("--check");
let stale = false;
let problems = 0;

/**
 * Recordings that the story no longer uses. They stay in the repository (nothing that has been paid for is deleted), the game does not ask
 * for them, and they are listed as UNUSED in the production manifest.
 */
const UNUSED_RECORDINGS: Record<string, readonly string[]> = { "the-fall": ["tf-m01-win", "tf-m03-win"] };

const csv = (cells: string[]) => cells.map((c) => `"${c.replace(/"/g, '""')}"`).join(",");
function put(file: string, content: string) {
  const cur = existsSync(file) ? readFileSync(file, "utf8") : null;
  if (cur === content) return;
  stale = true;
  if (check) { console.error(`out of date: ${path.relative(root, file)}`); return; }
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
  console.log(`wrote ${path.relative(root, file)}`);
}

/** Short content hash per recording: goes into the file's address, so a phone that has the old take in its cache fetches the new one. */
const versions: Record<string, Record<string, string>> = {};
const hash = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 8);
const recorded: Record<string, string[]> = {};
const narrated: Record<string, string[]> = {};
const produced: Produced = { lines: {}, narrations: {}, unused: {} };
for (const c of CAMPAIGNS) {
  const rows = [csv(["file", "mission", "speaker", "direction", "sound", "trigger", "stand-in until recorded", "text"])];
  const ids = new Set<string>();
  const own = new Set<string>();
  for (const m of c.missions) for (const b of missionLines(m)) {
    if (own.has(b.id)) { problems++; console.error(`${c.id}: two lines have the id ${b.id}`); }
    own.add(b.id);
    if (b.recording) continue;
    ids.add(b.id);
    const sp = c.speakers.find((s) => s.id === b.speaker);
    if (!sp) { problems++; console.error(`${c.id}: ${b.id} has the unknown speaker ${b.speaker}`); }
    rows.push(csv([`${b.id}.mp3`, `${m.id} ${m.title}`, sp?.name ?? b.speaker, b.direction ?? "", b.source, trigger(b.trigger), b.fallbackVoice ?? "(text and a chime)", b.text]));
  }
  put(path.join(root, "docs", "campaign", `${c.id}-voice-script.csv`), rows.join("\n") + "\n");
  const dir = path.join(root, "public", "campaign", c.id, "voice");
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)).sort() : [];
  const unused = UNUSED_RECORDINGS[c.id] ?? [];
  for (const f of files) if (!ids.has(f) && !unused.includes(f)) { problems++; console.error(`${c.id}: ${f}.mp3 has no radio line with that id (renamed or removed?)`); }
  recorded[c.id] = files.filter((f) => ids.has(f));
  const missing = [...ids].filter((id) => !recorded[c.id].includes(id));
  console.log(`${c.id}: ${recorded[c.id].length} of ${ids.size} lines recorded${missing.length ? `, ${missing.length} to record` : ""}`);

  versions[c.id] = Object.fromEntries(recorded[c.id].map((id) => [id, hash(path.join(dir, `${id}.mp3`))]));

  // The narrator. A take whose text no longer matches the screens it reads is reported (regenerate it with --only <id>).
  const narrations = chapterNarrations(c);
  put(path.join(root, "docs", "campaign", `${c.id}-narration-script.csv`), [csv(["file", "mission", "kind", "voice direction", "text"]),
    ...narrations.map((n) => csv([`${n.id}.mp3`, n.id.replace(/^.*-m(\d+)-.*$/, "$1"), n.kind, c.narrator?.voice ?? "", n.text]))].join("\n") + "\n");
  const nDir = path.join(root, "public", "campaign", c.id, "narration");
  const nFiles = existsSync(nDir) ? readdirSync(nDir).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)).sort() : [];
  const nIds = new Set(narrations.map((n) => n.id));
  for (const f of nFiles) if (!nIds.has(f)) { problems++; console.error(`${c.id}: narration ${f}.mp3 has no narration with that id`); }
  const takesFile = path.join(root, "assets", "audio", "campaign", c.id, "narration", "takes.json");
  const takes = existsSync(takesFile) ? (JSON.parse(readFileSync(takesFile, "utf8")) as Record<string, { text?: string }>) : {};
  // A recording of another text than the screen shows is not played: reading one thing and hearing another is worse than silence.
  const outdated = narrations.filter((n) => nFiles.includes(n.id) && takes[n.id] && takes[n.id].text !== n.text).map((n) => n.id);
  narrated[c.id] = nFiles.filter((f) => nIds.has(f) && !outdated.includes(f));
  for (const id of outdated) console.warn(`${c.id}: ${id} was recorded from another text than the screen shows now: not used (regenerate it)`);
  for (const id of narrated[c.id]) versions[c.id][id] = hash(path.join(nDir, `${id}.mp3`));
  console.log(`${c.id}: ${narrated[c.id].length} of ${narrations.length} narrations recorded`);
  produced.lines[c.id] = recorded[c.id];
  produced.narrations[c.id] = { current: narrated[c.id], outdated };
  produced.unused[c.id] = files.filter((f) => unused.includes(f));
}

put(path.join(root, "src", "campaign", "voice-manifest.ts"), `/**
 * Which story beats have a recording, per campaign. GENERATED by \`npm run campaign:voice\` (scripts/campaign-voice.ts) from the files in
 * public/campaign/<campaign>/voice/ — do not edit by hand. A beat that is not listed is shown as text and gets its stand-in line or a
 * chime, so the game never asks for a file that is not there.
 */
export const RECORDED_BEATS: Record<string, readonly string[]> = ${JSON.stringify(recorded, null, 2).replace(/\[\s+\]/g, "[]")};

/** Which narrations (src/campaign/narration.ts: briefing, debrief) have a recording, per campaign. A missing one is only text. */
export const RECORDED_NARRATION: Record<string, readonly string[]> = ${JSON.stringify(narrated, null, 2).replace(/\[\s+\]/g, "[]")};

/** Content hash of each recording (radio lines and narrations), per campaign: part of its address, because the files are cached for a week. */
export const RECORDING_VERSION: Record<string, Record<string, string>> = ${JSON.stringify(versions, null, 2)};
`);
const art = [...new Set(CAMPAIGNS.flatMap((c) => [c.coverArt, ...c.missions.map((m) => m.art)]).filter((x): x is string => !!x))].filter((x) => existsSync(path.join(root, "public", x))).sort();
put(path.join(root, "src", "campaign", "art-manifest.ts"), `/** Written by scripts/campaign-voice.ts from the files in /public. Do not edit. */\nexport const AVAILABLE_ART: readonly string[] = ${JSON.stringify(art)};\n`);
for (const [id, x] of Object.entries(SFX)) if (x.file && !existsSync(path.join(root, "public", x.file))) { problems++; console.error(`sound effect ${id}: ${x.file} does not exist`); }

const manifest = audioManifest(produced);
put(path.join(root, "docs", "campaign", "regenesis-audio-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
put(path.join(root, "docs", "REGENESIS-AUDIO-PRODUCTION.md"), audioProduction(manifest));
put(path.join(root, "docs", "REGENESIS-COMPLETE-SCRIPT.md"), completeScript(produced));
put(path.join(root, "docs", "REGENESIS-MISSION-DESIGN.md"), missionDesign());
if (check && (stale || problems)) process.exit(1);
if (problems) process.exit(1);
