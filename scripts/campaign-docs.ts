/**
 * The readable and the machine-readable production documents of REGENESIS, built from the same definitions the game plays, so a document
 * can never say something else than the game. Written (and checked in CI) by scripts/campaign-voice.ts; nothing here touches the network.
 */
import { REGENESIS, chapterPlace } from "../src/campaign/stories";
import { playableChapters } from "../src/campaign/stories";
import { missionLines, recordingOf, type Line } from "../src/campaign/lines";
import { briefingNarration, debriefNarration } from "../src/campaign/narration";
import { SFX, type SfxId } from "../src/campaign/sfx";
import type { ByDifficulty, CampaignDef, MissionDef, MissionEvent, Trigger } from "../src/campaign/types";

export interface Produced {
  lines: Record<string, readonly string[]>;
  narrations: Record<string, { current: readonly string[]; outdated: readonly string[] }>;
  unused: Record<string, readonly string[]>;
}

const chapters = playableChapters(REGENESIS);

export function triggerText(t: Trigger | null): string {
  if (!t) return "closing scene, after the win";
  switch (t.on) {
    case "start": return "mission start";
    case "time": return t.atS !== undefined ? `${t.atS} s into the mission` : t.atFrac !== undefined ? `${Math.round(t.atFrac * 100)} % of the time limit` : `${t.beforeEndS} s before the time limit`;
    case "hunt": return "first time the infected have the player's position";
    case "contact": return "first time an infected is on the player (urgent)";
    case "intercept": return "first time an infected cuts ahead of the player";
    case "objective": return `${t.which} goal confirmed`;
    case "reached": return `goal "${t.goal}" confirmed`;
    case "transmit": return `time in the zone ${t.change}${t.goal ? ` at "${t.goal}"` : ""}`;
    case "signal": return `signal strength ${t.level} of 5${t.goal ? ` from "${t.goal}"` : ""}`;
    case "world": return `world event "${t.id}"`;
    case "goal": return `${t.withinM !== undefined ? `${t.withinM} m from the goal` : `${Math.round((t.covered ?? 0) * 100)} % of the way to the goal`}${t.goal ? ` "${t.goal}"` : ""}`;
    case "exit_open": return "the door can be reached";
    case "heli_inbound": return "helicopter one minute out";
    case "heli_landed": return "helicopter landed (extraction open)";
    case "end": return `mission over: ${t.result === "survived" ? "won" : t.result === "infected" ? "caught" : "out of time"}`;
  }
}

/** Speech at about 15 characters a second, plus a second for every written pause. */
const seconds = (text: string) => Math.round((text.length / 15 + (text.match(/…/g)?.length ?? 0) * 0.8 + 0.4) * 10) / 10;
type Status = "REUSE" | "REPLACE" | "NEW" | "UNUSED";

const SETTINGS = {
  model: "eleven_multilingual_v2",
  narration: { stability: 0.5, similarityBoost: 0.8, style: 0.22, useSpeakerBoost: true, speed: 0.94 },
  calm: { stability: 0.55, similarityBoost: 0.8, style: 0.12, useSpeakerBoost: true, speed: 1.0 },
  urgent: { stability: 0.32, similarityBoost: 0.8, style: 0.4, useSpeakerBoost: true, speed: 1.06 },
  clean: { stability: 0.38, similarityBoost: 0.8, style: 0.3, useSpeakerBoost: true, speed: 0.95 },
} as const;

const processing = (c: CampaignDef, l: Line): string => (l.source === "clean" ? "none (clean voice)" : l.source === "recording" ? "recording: telephone band, hiss, no squelch" : c.speakers.find((s) => s.id === l.speaker)?.radio === "aircraft" ? "radio: aircraft" : "radio: ground");

const PRIORITY: Record<Line["priority"], string> = {
  danger: "2 danger", story: "3 essential story", scene: "3 essential story (closing scene)", info: "4 mission information", ambient: "5 atmosphere",
};
const restriction = (l: Line): string =>
  l.trigger?.on === "end" ? "only when the mission has just ended that way"
    : l.priority === "danger" ? "never after the mission has ended; cuts any other line"
      : l.priority === "story" ? "held while an infected is within 50 m (at most 45 s) or on the player; shown as text on the result if it was never heard"
        : l.priority === "scene" ? "after the win only; before the result; the player can skip"
          : l.priority === "ambient" ? "dropped if the channel is busy for 6 s or an infected is near" : "dropped if it has waited 25 s for the channel; never after the mission has ended";
const interruptible = (l: Line): string => (l.priority === "danger" ? "no" : l.priority === "story" ? "yes, and then said again from the start" : l.priority === "scene" ? "only by SKIP; said again if the app was in the background" : l.trigger?.on === "end" ? "no" : "yes");

export interface AudioManifest {
  note: string;
  settings: typeof SETTINGS;
  speakers: { id: string; name: string; voiceId: string | null; reference: string }[];
  lines: Record<string, unknown>[];
  narrations: Record<string, unknown>[];
  unused: { file: string; note: string }[];
  sfx: Record<string, unknown>[];
  totals: { voice: string; voiceId: string | null; newFiles: number; replaceFiles: number; characters: number; seconds: number }[];
}

export function audioManifest(p: Produced): AudioManifest {
  const lines: (Record<string, unknown> & { status: Status; speaker: string; characters: number; seconds: number })[] = [];
  const narrations: (Record<string, unknown> & { status: Status; characters: number; seconds: number })[] = [];
  for (const c of chapters) for (const m of c.missions) {
    for (const l of missionLines(m)) {
      const r = recordingOf(c.id, l);
      const status: Status = p.lines[r.campaignId]?.includes(r.id) ? "REUSE" : "NEW";
      const sp = c.speakers.find((s) => s.id === l.speaker)!;
      const urgent = l.trigger?.on === "contact" || /!/.test(l.text);
      lines.push({
        cueId: l.id, file: `public/campaign/${r.campaignId}/voice/${r.id}.mp3`, chapter: c.title, mission: m.id, speaker: sp.name, voiceId: sp.elevenLabsVoiceId ?? null,
        text: l.text, direction: l.direction ?? "", source: l.source, processing: processing(c, l), model: SETTINGS.model, settings: l.source === "clean" ? "clean" : urgent ? "urgent" : "calm",
        trigger: triggerText(l.trigger), priority: PRIORITY[l.priority], rule: restriction(l), interruptible: l.trigger ? interruptible(l) : "only by SKIP", repeatable: l.repeatAfterS ? `after ${l.repeatAfterS} s` : "no", delayS: l.pauseS, sfx: l.sfx ?? {}, onlyWithGoals: l.goals ?? null,
        seconds: seconds(l.text), characters: l.text.length, status, ...(l.recording ? { reuses: l.recording } : {}),
      });
    }
    for (const n of [briefingNarration(c, m), debriefNarration(c, m)]) {
      const has = p.narrations[c.id];
      narrations.push({ cueId: n.id, file: `public/campaign/${c.id}/narration/${n.id}.mp3`, chapter: c.title, mission: m.id, speaker: "NARRATOR", voiceId: c.narrator?.elevenLabsVoiceId ?? null, text: n.text,
        processing: "none (clean voice)", model: SETTINGS.model, settings: "narration", seconds: seconds(n.text), characters: n.text.length,
        status: has?.current.includes(n.id) ? "REUSE" : has?.outdated.includes(n.id) ? "REPLACE" : "NEW" });
    }
  }
  const speakers = new Map<string, AudioManifest["speakers"][number]>();
  for (const c of chapters) for (const s of c.speakers) {
    const cur = speakers.get(s.id);
    const ref = `${chapters.length > 1 ? `${c.title}: ` : ""}${s.voice}`;
    if (!cur) speakers.set(s.id, { id: s.id, name: s.name, voiceId: s.elevenLabsVoiceId ?? null, reference: s.voice });
    else if (!cur.reference.includes(s.voice)) cur.reference += ` / ${ref}`;
  }
  const nar = chapters[0].narrator!;
  speakers.set("narrator", { id: "narrator", name: "NARRATOR", voiceId: nar.elevenLabsVoiceId, reference: nar.voice });
  const totals = [...speakers.values()].map((s) => {
    const mine = (s.id === "narrator" ? narrations : lines.filter((l) => l.speaker === s.name)).filter((l) => l.status === "NEW" || l.status === "REPLACE");
    return { voice: s.name, voiceId: s.voiceId, newFiles: mine.filter((l) => l.status === "NEW").length, replaceFiles: mine.filter((l) => l.status === "REPLACE").length,
      characters: mine.reduce((n, l) => n + l.characters, 0), seconds: Math.round(mine.reduce((n, l) => n + l.seconds, 0)) };
  });
  const usedIn = (id: SfxId) => chapters.flatMap((c) => c.missions).filter((m) => missionSfx(m).includes(id)).map((m) => m.id);
  return {
    note: "Generated by `npm run campaign:voice` from src/campaign. Do not edit. No key and no generated audio in here; generation is `npm run campaign:voice:generate` and costs ElevenLabs credits.",
    settings: SETTINGS, speakers: [...speakers.values()], lines, narrations,
    unused: Object.entries(p.unused).flatMap(([c, ids]) => ids.map((id) => ({ file: `public/campaign/${c}/voice/${id}.mp3`, note: "Kept, not played: the line is no longer in the story." }))),
    sfx: (Object.keys(SFX) as SfxId[]).map((id) => ({ id, file: SFX[id].file ? `public${SFX[id].file}` : null, plannedFile: SFX[id].file ? `public${SFX[id].file}` : `public/campaign/sfx/${id.replace(/[A-Z]/g, (x) => `-${x.toLowerCase()}`)}.mp3`,
      status: SFX[id].status === "exists" ? "REUSE" : SFX[id].status === "placeholder" ? "REPLACE" : "NEW", seconds: SFX[id].seconds, brief: SFX[id].brief, missions: usedIn(id) })),
    totals,
  };
}

const missionSfx = (m: MissionDef): SfxId[] => [...new Set([
  ...(m.finale?.steps ?? []).flatMap((s) => (s.kind === "sfx" ? [s.sfx] : [])), ...missionLines(m).flatMap((l) => Object.values(l.sfx ?? {}) as SfxId[]), ...(layoutTracks(m) ? ["signalPing" as SfxId] : []),
])];
const layoutTracks = (m: MissionDef) => m.layout.kind === "stages" && m.layout.stages.some((s) => s.track);

const cell = (x: unknown) => String(x).replace(/\|/g, "\\|").replace(/\n/g, " ");
const table = (head: string[], rows: unknown[][]) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n");
const minutes = (s: number) => `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;
const GENERATED = "<!-- GENERATED by `npm run campaign:voice` from src/campaign. Do not edit: change the definitions and run it again. -->";

export function audioProduction(a: AudioManifest): string {
  const count = (s: Status) => a.lines.filter((l) => l.status === s).length;
  const ncount = (s: Status) => a.narrations.filter((l) => l.status === s).length;
  const reusedFiles = new Set(a.lines.filter((l) => l.status === "REUSE").map((l) => l.file)).size;
  const todo = a.totals.filter((t) => t.newFiles + t.replaceFiles > 0);
  const sum = (k: "characters" | "seconds" | "newFiles" | "replaceFiles") => todo.reduce((n, t) => n + t[k], 0);
  const list = (rows: Record<string, unknown>[]) => table(["File", "Mission", "Speaker", "Sound", "Characters", "≈ s", "Text", "Direction"],
    rows.map((l) => [`\`${String(l.file).replace("public/campaign/", "")}\``, l.mission, l.speaker, l.processing, l.characters, l.seconds, l.text, l.direction ?? ""]));
  return `${GENERATED}
# REGENESIS – audio production

Everything that is said and heard in the campaign, what exists and what is missing. The machine-readable version, with every field per file, is
\`docs/campaign/regenesis-audio-manifest.json\`. The script to read from beginning to end is \`docs/REGENESIS-COMPLETE-SCRIPT.md\`.

Nothing has been generated for the new script yet. Until a file exists the game shows the line as text (with a soft chime in a match), and a
closing scene holds each line long enough to read it.

## Summary

${table(["", "Radio lines and scenes", "Narrator"], [
    ["REUSE (exists, unchanged)", `${count("REUSE")} lines with ${reusedFiles} files`, ncount("REUSE")],
    ["REPLACE (exists, the text has changed)", count("REPLACE"), ncount("REPLACE")],
    ["NEW", count("NEW"), ncount("NEW")],
    ["UNUSED (kept, not played)", a.unused.length, 0],
  ])}

A replaced narration is not played: hearing something else than the screen says is worse than silence.

## To generate, per voice

${table(["Voice", "ElevenLabs voice", "New files", "Replaced files", "Characters", "≈ length"], [
    ...todo.map((t) => [t.voice, t.voiceId ? `\`${t.voiceId}\`` : "**to be chosen**", t.newFiles, t.replaceFiles, t.characters, minutes(t.seconds)]),
    ["**Total**", "", sum("newFiles"), sum("replaceFiles"), sum("characters"), minutes(sum("seconds"))],
  ])}

One take per line. Plan for two or three takes of the lines that carry the story (the confession in 09 and 10, the reunion in 13, everything in
15), which makes it about ${Math.round(sum("characters") * 1.4 / 100) * 100} characters in practice.

## How to generate (a separate step; it costs credits)

1. Read \`docs/REGENESIS-COMPLETE-SCRIPT.md\` and settle the text. A changed text means a new take.
2. Choose voices for the speakers without one and put their ids in \`src/campaign/speakers.ts\`. Watchtower, Raven Two and the narrator keep theirs.
3. \`npm run campaign:voice:generate -- --dry-run\` lists what would be made and how many characters. It calls nothing.
4. \`npm run campaign:voice:generate -- --only <ids>\` for a test, then without \`--only\`. The key comes from the environment, never from a file.
5. \`npm run campaign:voice\` writes the manifests. Commit the takes, the game files and the manifests.

The takes are kept dry in \`assets/audio/campaign/<chapter>/\`. The radio, the "old recording" sound and the clean voice are made afterwards from
them, so the treatment can be changed without paying again. Watchtower's last two lines (\`tlh-m15-seven\`, \`tlh-m15-came-back\`) are marked
clean: same voice, no radio at any step.

\`eleven_multilingual_v2\` does not read the directions in the table below. They are for whoever chooses between takes, and for adjusting the
settings of a line. A model that follows written directions would suit the lines in 09, 13 and 15 better; try it on those before deciding.

## Voices

${a.speakers.map((s) => `### ${s.name}\n\n${s.voiceId ? `Voice \`${s.voiceId}\`.` : "No voice chosen."} ${s.reference}`).join("\n\n")}

## What may interrupt what

${table(["Priority", "What", "Behaviour"], [
    [1, "Safety: location lost, off the road, and the game's own warnings", "Always shown and felt at once. Never waits for a line."],
    [2, "Immediate danger: a mission's contact line, the distance countdown", "Cuts any line."],
    [3, "Essential story", "Waits while an infected is within 50 m (at most 45 s). Said again from the start if it was cut off. Shown as text on the result if the mission ended first."],
    [4, "Mission information", "In turn. Dropped after 25 s of waiting."],
    [5, "Atmosphere", "Only if the channel is free within 6 s and nothing is near."],
    [6, "Music and ambience", "Lowered under every line."],
  ])}

One line has the channel at a time, in the order it was triggered. Nothing is said after the mission has ended except its ending, and nothing
after the player has left it (\`src/campaign/dialogue.ts\`).

## Sound effects

${table(["Id", "Status", "File", "≈ s", "Missions", "Brief"], a.sfx.map((s) => [s.id, s.status === "REUSE" ? "REUSE" : s.status === "REPLACE" ? "placeholder, REPLACE" : "NEW", `\`${String(s.plannedFile).replace("public/", "")}\``, s.seconds, (s.missions as string[]).join(", ") || "–", s.brief]))}

Placeholders are simple sounds made locally with ffmpeg (\`scripts/campaign-sfx.ts\`) so the scenes can be played and timed. A NEW sound is
replaced by its caption until it exists; give it its \`file\` in \`src/campaign/sfx.ts\` when it does.

## New and replaced narrations

${table(["File", "Mission", "Status", "Characters", "≈ s", "Text"], a.narrations.filter((n) => n.status !== "REUSE").map((n) => [`\`${String(n.file).replace("public/campaign/", "")}\``, n.mission, n.status, n.characters, n.seconds, n.text]))}

## New lines

${list(a.lines.filter((l) => l.status === "NEW"))}

## Reused lines

${table(["Cue", "Mission", "Recording", "Text"], a.lines.filter((l) => l.status === "REUSE").map((l) => [l.cueId, l.mission, `\`${String(l.file).replace("public/campaign/", "")}\``, l.text]))}

## Kept but not used

${a.unused.length ? a.unused.map((u) => `- \`${u.file}\`. ${u.note}`).join("\n") : "None."}

The narrations marked REPLACE also stay in the repository until their new take is made.
`;
}

const levels = (x: ByDifficulty<number>, unit = "") => `${x.easy} / ${x.normal} / ${x.hard}${unit}`;
export function eventText(e: MissionEvent): string {
  const when = "reached" in e.at ? `${e.at.afterS ?? 0} s after "${e.at.reached}"` : "atFrac" in e.at ? `at ${Math.round(e.at.atFrac * 100)} % of the time limit` : `${e.at.atS} s in`;
  const what = e.do.map((a) => a.kind === "horde" ? `a group of ${levels(a.count)} infected comes ${typeof a.from === "object" ? `together around "${a.from.target}"` : a.from === "behind" ? "from behind" : a.from === "ahead" ? "from ahead" : "from anywhere"}`
    : a.kind === "lure" ? `a sound at ${a.offsetM ? `a place ${a.offsetM} m beyond ` : ""}"${a.target}" draws every infected within ${a.radiusM >= 5000 ? "the whole area" : `${a.radiusM} m`}${a.durationS ? ` for ${a.durationS} s` : ""}`
      : a.kind === "lure_off" ? `the sound "${a.id}" stops` : "the infected know where the player is").join("; ");
  return `\`${e.id}\`, ${when}: ${what}.`;
}

export function goalsText(m: MissionDef): string {
  const l = m.layout;
  switch (l.kind) {
    case "survive": return `Stay alive for ${l.durationS / 60} minutes.`;
    case "extraction": return `Stay alive for ${l.extractionAtS / 60} minutes, then reach ${l.exit === "door" ? "the door" : "the helicopter"} before ${l.durationS / 60} minutes.`;
    case "destination": return `Reach one destination about ${l.routeLengthM} m away.`;
    case "checkpoints": return `${l.count} places${l.minCount < l.count ? ` (${l.minCount} on a small network)` : ""}, ${l.anyOrder ? "in any order" : "in order"}${l.transmit ? `; stay ${levels(l.transmit.holdS, " s")} in each zone, ${levels(l.transmit.lastHoldS, " s")} in the last` : ""}.`;
    case "stages": return `${l.anyOrder ? "In any order" : "In order"}: ${l.stages.map((s) => `${s.hud}${s.track ? " (found by its signal)" : ""}${s.holdS ? ` (${levels(s.holdS, " s")} within ${levels(s.radiusM!, " m")})` : ""}`).join(" → ")}.`;
  }
}

export function completeScript(p: Produced): string {
  const out: string[] = [GENERATED, "# REGENESIS – complete script", `
All fifteen missions, every line, in the order they are heard. The text here is the text in the game.

How to read it: **bold** is who speaks. The small print under a line is its id, when it is said, how it should be said, how it sounds, how important it is
and whether a recording exists. \`/\` between three numbers means Easy / Normal / Hard. "…" is a pause in the speech. The rules for priority, interruption and
repetition are the same for every line of a kind and stand in docs/REGENESIS-AUDIO-PRODUCTION.md; the exact values per line are in
docs/campaign/regenesis-audio-manifest.json. Where a network near the player only has room for two goals instead of three, lines that count them have
a second version, marked "two goals".
`];
  const line = (c: CampaignDef, l: Line): string => {
    const r = recordingOf(c.id, l);
    const exists = p.lines[r.campaignId]?.includes(r.id);
    const notes = [
      `\`${l.id}\``, triggerText(l.trigger), l.goals ? `${l.goals === 2 ? "two" : "three"} goals` : "", l.direction ? `*${l.direction}*` : "",
      l.source === "radio" ? "radio" : l.source === "recording" ? "old recording" : "clean voice, no radio", PRIORITY[l.priority],
      l.trigger ? `interruptible: ${interruptible(l)}` : "", l.repeatAfterS ? `may be repeated after ${l.repeatAfterS} s` : "", l.pauseS ? `after ${l.pauseS} s of silence` : "",
      l.sfx?.before ? `before it: ${l.sfx.before}` : "", l.sfx?.under ? `under it: ${l.sfx.under}` : "", l.sfx?.after ? `after it: ${l.sfx.after}` : "",
      exists ? (l.recording ? `recorded (uses ${l.recording})` : "recorded") : "to be recorded",
    ].filter(Boolean);
    return `**${c.speakers.find((s) => s.id === l.speaker)?.name}:** ${l.text}  \n<sub>${notes.join(" · ")}</sub>`;
  };
  for (const c of chapters) {
    const place = chapterPlace(c.id)!;
    out.push(`\n---\n\n# Chapter ${place.number} – ${c.title}\n\n${c.description}`);
    for (const m of c.missions) {
      const lines = missionLines(m);
      const end = lines.filter((l) => l.trigger?.on === "end");
      const start = lines.filter((l) => l.trigger?.on === "start");
      const contact = lines.filter((l) => l.trigger?.on === "contact");
      const during = lines.filter((l) => l.trigger && !["end", "start", "contact"].includes(l.trigger.on));
      const next = c.missions[c.missions.indexOf(m) + 1] ?? chapters[chapters.indexOf(c) + 1]?.missions[0];
      out.push(`\n## Mission ${m.id} – ${m.title}\n\nChapter ${place.number}, ${c.title}. Intensity ${m.intensity} of 10. About ${m.aboutMin} minutes.\n\n**Purpose:** ${PURPOSE[m.id]}`);
      out.push(`\n### Briefing (narrator)\n\n${m.intro.map((x) => `> ${x}`).join("\n>\n")}\n\n**Primary objective:** ${m.objective}\n\n**Secondary objectives:** none. The mission has one thing to do at a time, so that it can be held in mind while moving.`);
      out.push(`\n### Opening radio\n\n${start.map((l) => line(c, l)).join("\n\n")}`);
      out.push(`\n### During the mission\n\n${during.map((l) => line(c, l)).join("\n\n")}`);
      out.push(`\n### When an infected is on the player\n\n${contact.map((l) => line(c, l)).join("\n\n")}`);
      if (m.finale) {
        out.push("\n### Closing scene (after the win, before the result)\n");
        const byId = new Map(lines.map((l) => [l.id, l]));
        out.push(m.finale.steps.map((s) => s.kind === "line" ? line(c, byId.get(s.id)!) : s.kind === "sfx" ? `[${s.caption}]  \n<sub>sound: ${s.sfx}</sub>` : s.kind === "silence" ? `[Silence, ${(s.ms / 1000).toFixed(1)} s]` : `[On screen: ${s.lines.join(" / ")}]`).join("\n\n"));
      }
      out.push(`\n### If it fails\n\n${end.map((l) => line(c, l)).join("\n\n")}`);
      out.push(`\n### Debriefing (${m.quiet ? "text; the narrator reads it only if asked" : "narrator"})\n\n> ${m.success}`);
      if (c.missions[c.missions.length - 1] === m) out.push(`\n**${c.epilogue.title}**\n\n${c.epilogue.lines.map((x) => `> ${x}`).join("\n>\n")}`);
      out.push(`\n**Leads to:** ${next ? `mission ${next.id}, ${next.title}.` : "nothing. This is the end of REGENESIS."}`);
      out.push(`\n### Technical\n\n- Goals: ${goalsText(m)}\n${m.tuning.stealth ? "- The infected do not know where the player is from the start.\n" : ""}${(m.world ?? []).map((e) => `- ${eventText(e)}\n`).join("")}- Sound effects: ${missionSfx(m).join(", ") || "none of its own"}.\n- Picture: ${m.art ? `\`public${m.art}\` (until it exists: \`public${m.image}\`)` : `\`public${m.image}\``}.`);
    }
  }
  return `${out.join("\n")}\n`;
}

/** Why each mission exists in the story. Only for the documents. */
export const PURPOSE: Record<string, string> = {
  "01": "The player is alone and is let in. Watchtower, the eleven and the door are introduced, and the player gets the call sign.",
  "02": "The player pays back, and comes back. The words \"You came back\" are said for the first time.",
  "03": "The eleven and the player are parted for a reason the player can see. NEXAGEN is named as a safe place, with a small hesitation.",
  "04": "The first sign that something is wrong, and the rule that nothing leaves the region.",
  "05": "Relief, and then the reason to go back.",
  "06": "Why the player returns. A safe place in ruins, and a warning that was never heard.",
  "07": "REGENESIS and E. Voss. The player has every reason to think she is to blame.",
  "08": "NEXAGEN knew two days before. Watchtower recognises something and does not say what.",
  "09": "The turning point: she had been warned.",
  "10": "What happened, and what it cost. Six are alive.",
  "11": "Calm, and proof of life.",
  "12": "Contact with Elena. Two women who have spoken once before.",
  "13": "The people who saved the player are saved. Elena takes her share of the blame.",
  "14": "The task is done, and something is wrong with Watchtower.",
  "15": "The door from mission 01, the other way round. Her last line is the survivor's first thanks.",
};

/** What a mission plays like and how that carries the story. Only for the documents. */
const DESIGN: Record<string, { mechanic: string; link: string; gps: string }> = {
  "01": { mechanic: "Survive, then reach a door. The smallest number of infected in the campaign, growing slowly; none cut ahead.", link: "The player draws the infected away from a street so that strangers dare to open. That is what they are later thanked for.", gps: "Free movement. The door is a place on the network 40–450 m away, chosen when it opens, with seven minutes to get there." },
  "02": { mechanic: "Checkpoints in any order. Route choice is the whole game.", link: "Two people are sick, and only the player can move. The medicine box comes back in mission 11.", gps: "Each site counts after about 5 s inside 30 m." },
  "03": { mechanic: "One destination, and infected that cut ahead of the player's direction.", link: "The road between the group and the player is lost. The player ends up safe, and apart from them.", gps: "The line on the map is a hint. Any way there counts." },
  "04": { mechanic: "Zones to stay in. Sending attracts the infected; leaving the zone only pauses it.", link: "The player makes the noise that brings the helicopter, and everything else.", gps: "Zones of 50–60 m, so that the player can keep moving and GPS noise does not throw them out." },
  "05": { mechanic: "Survive until the helicopter lands, then get to it. The highest pressure of the chapter, in three steps.", link: "Getting out is the relief that the last message takes back.", gps: "The landing zone is a reachable place on the network, with eight minutes to get there." },
  "06": { mechanic: "STEALTH, new. The infected do not know where the player is; they notice someone who comes near. The recorder's noise ends it.", link: "The Waystation again, in ruins. Slow searching, and then the recording is the reason to hurry.", gps: "Four stages at up to four places. Distance to the infected on the map is what matters, never speed." },
  "07": { mechanic: "Stealth, with the infected gathered round the three offices. In any order: wait for a gap.", link: "Reading NEXAGEN's papers piece by piece, in the order the player finds them.", gps: "With only two places around the player there are two offices, and the lines that count them change." },
  "08": { mechanic: "HORDE, new. A group that is always behind, from the moment the unit is taken.", link: "A short goal and a long way back: the player carries the answer and cannot stop to read it.", gps: "The Bunker is the farthest place on the ring. Nothing asks for a speed: turning off and doubling back works." },
  "09": { mechanic: "SOUND, new. Each generator draws every infected in range. Start it, leave, and use the first to hide the second.", link: "The player gives the Bunker its power, and the power plays the recording.", gps: "Zones of 55–65 m with 15–30 s. The scene is played after the last generator, when the running is over." },
  "10": { mechanic: "Stealth, broken by an alarm half-way. Then a pursuit with two places to get through.", link: "Going in quietly because of what happened to five people there, and out with what happened to six.", gps: "As 06 and 08. The long conversation is in the closing scene, never during the chase." },
  "11": { mechanic: "SIGNAL TRACKING, new. No marker: five steps of signal strength and a circle that shrinks.", link: "The calmest mission, after the hardest. Being careful the way they were careful.", gps: "The levels are at 500, 350, 220 and 120 m, they never go down, and the circle always holds the source. GPS error of 20–30 m changes nothing." },
  "12": { mechanic: "A race to a place the infected are also walking to. They follow the siren, not the player, until it stops.", link: "If they get there first the only way to reach the survivors is gone.", gps: "There is no moment at which the mission is lost except the time limit. \"Be first\" is the feeling, not a rule." },
  "13": { mechanic: "Using sound on purpose: start a siren, get away from it, and go the other way round to the farm.", link: "The player does for the eleven what they did in mission 01: draws the infected off a street so a door can open.", gps: "The siren and the farm are never the same place. The siren draws every infected on the map for as long as the mission lasts." },
  "14": { mechanic: "Zones again, with one that has to be done twice. The longest and most demanding of the zone missions.", link: "While the player keeps the link up, what is heard behind Watchtower tells the other half of the story.", gps: "Zones of 55–65 m. The way back to relay A is the longest walk." },
  "15": { mechanic: "Two goals. The infected are held round her station by the sound of it; shutting it off and letting the helicopter make the noise opens the way.", link: "Mission 01 turned round: somebody is behind a door, and the player is the one who comes.", gps: "The radio is silent for the last stretch. A goal marker and the map, nothing else." },
};

export function missionDesign(): string {
  const all = chapters.flatMap((c) => c.missions);
  const out = [GENERATED, `# REGENESIS – mission design

How each mission is played, what starts what, how it can fail and what the difficulty changes. The numbers are read from the definitions the game
uses. The story is in \`docs/REGENESIS-STORY-BIBLE.md\`, every line in \`docs/REGENESIS-COMPLETE-SCRIPT.md\`.

**Verification:** automated tests and simulated GPS only. None of the new missions has been played outdoors.

## The curve

${table(["Mission", "Chapter", "Intensity", "About", "Mechanic"], chapters.flatMap((c) => c.missions.map((m) => [`${m.id} ${m.title}`, c.title, `${"■".repeat(m.intensity)}${"□".repeat(10 - m.intensity)} ${m.intensity}`, `${m.aboutMin} min`, DESIGN[m.id].mechanic])))}

The calm missions (06, 11) come after the two hardest endings. The peaks are 05, 10 and 14; mission 15 is a little easier than 14 on purpose: the story
carries it, and nobody should have to fail the last door many times.

## Mechanics

| Mechanic | Missions | In the code |
|---|---|---|
| Survive until a time, then reach a place | 01 (door), 05 (helicopter) | \`extraction\` layout, \`exit\` |
| Places in any order | 02, 07 | \`anyOrder\` |
| One destination on the network | 03 | \`destination\` layout |
| Zones that hold their progress | 04, 06, 07, 09, 10, 12–15 | \`holdS\`, \`radiusM\`, \`keepProgress\` |
| Infected that cut ahead | 03 → | \`interceptShare\` |
| **New:** stages, each with its own words, and places that come back | 06–15 | \`stages\` layout, \`src/campaign/prepare.ts\` |
| **New:** infected that do not know where you are | 06, 07, 10, 11 | \`stealth\`, \`alert\` |
| **New:** a horde from a direction | 06, 08, 09, 10, 12–15 | \`horde\` in \`src/engine/world/world.ts\` |
| **New:** sounds that draw the infected | 09, 12, 13, 15 | \`lure\`, \`lure_off\` |
| **New:** following a signal without a marker | 11 | \`track\`, \`signalLevel\`, \`signalArea\` |
| **New:** a closing scene | all | \`finale\`, \`src/campaign/scene.ts\`, \`Finale.tsx\` |

All of them are switched on by a mission's own rules. Free Play and Mini Outbreak have none of them, and the regression fingerprint is unchanged.

## GPS and safety, in every mission

- No goal, line or limit depends on a speed. The infected's speed is a level setting; the player answers with direction and distance.
- A goal is always a place on the player's own path network, never across a major road that the map data marks as dangerous.
- A goal counts only with approved accuracy. Poor accuracy never resets what has been done, and a lost position stops the clock.
- Zones are at least 50 m in radius, and nothing in the radio asks the player to stand still.
- Long conversations are in the closing scenes, when the running is over. During a mission a story line waits while an infected is within 50 m.
- "GPS lost", "off the road" and the infection warning always come through, whatever is being said.
- Closing the app keeps the match. It is restored paused, with the same goals, sounds and events.
- On a small network the places are fewer: mission 02, 04 and 07 run with two goals, and the \`stages\` missions reuse places, never twice in a row.

## Failure, in every mission

Caught: an infected close for the whole infection timer. Out of time: the limit below. Both fail only this attempt; RETRY lays the mission out again, and
earlier progress is never lost. Leaving the mission counts as aborted. No story event can fail a mission.

## Difficulty

Speed on foot before the mission's factor: 3.6 / 5.6 / 6.6 km/h. Difficulty changes speed, numbers, interception, how near an infected has to be to leave a
sound for the player (35 / 45 / 60 m), and the time in zones. It never changes the goals or the story. Simulated results: \`npm run campaign:balance\`.
In the simulation Easy can be won walking, Normal needs a brisk walk to a jog, and Hard a run. The bot does not plan like a person, so this compares
missions with each other and is no forecast.
`];
  for (const c of chapters) {
    out.push(`\n## Chapter ${chapterPlace(c.id)!.number} – ${c.title}`);
    for (const m of c.missions) {
      const t = m.tuning, d = DESIGN[m.id];
      const l = m.layout;
      out.push(`
### ${m.id} ${m.title}

${d.mechanic}

- **Story:** ${PURPOSE[m.id]}
- **Why it is played this way:** ${d.link}
- **Goals:** ${goalsText(m)}
- **Time limit:** ${l.kind === "extraction" || l.kind === "survive" ? `${l.durationS / 60} minutes` : "from the length of the course at a calm pace, a quarter more, and extra for every zone"}.
- **Infected (Easy / Normal / Hard):** ${levels({ easy: t.zombies.easy.initial, normal: t.zombies.normal.initial, hard: t.zombies.hard.initial })} at the start, at most ${levels({ easy: t.zombies.easy.max, normal: t.zombies.normal.max, hard: t.zombies.hard.max })}, speed × ${t.speed}; ${levels({ easy: t.interceptShare.easy * 100, normal: t.interceptShare.normal * 100, hard: t.interceptShare.hard * 100 }, " %")} may cut ahead${t.stealth ? "; they do not know where the player is" : ""}${t.intensity ? `; faster from ${t.intensity.map((x) => `${Math.round(x.atFrac * 100)} % (× ${x.speed})`).join(", ")} of the time` : ""}.
${(m.world ?? []).map((e) => `- **Event** ${eventText(e)}\n`).join("")}- **Triggers for lines:** ${m.beats.filter((b) => !["contact", "end", "start"].includes(b.trigger.on)).map((b) => `${triggerText(b.trigger)}${b.goals ? ` (${b.goals} goals)` : ""}`).filter((x, i, a) => a.indexOf(x) === i).join("; ")}.
- **GPS:** ${d.gps}`);
    }
  }
  if (all.length !== Object.keys(DESIGN).length) throw new Error("a mission has no design note");
  return `${out.join("\n")}\n`;
}
