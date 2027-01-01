/* REGENESIS: simulated results per mission, difficulty and player pace (a simple bot on a street grid, src/sim/campaign.ts).
 *   npm run campaign:balance -- [seeds=12] [missions, e.g. 06,07]
 * The numbers compare missions and levels with each other. They are not a forecast of what a player experiences: that needs field tests.
 * Per cell: wins (caught / out of time), median minutes of the won matches. */
import { playableChapters, REGENESIS } from "../src/campaign/stories";
import type { Difficulty } from "../src/config/difficulty";
import { edgeLatLon } from "../src/geo/graph/graph";
import { simulateMission } from "../src/sim/campaign";
import { gridGraph } from "../src/sim/test-graphs";

const N = Number(process.argv[2] ?? 12);
const only = process.argv[3]?.split(",");
const g = gridGraph(14, 14, 120);
const start = edgeLatLon(g, { edgeId: "r7:6", distM: 60 });
const destination = edgeLatLon(g, { edgeId: "r2:11", distM: 0 });
const PACES: [string, number][] = [["walk 4.7", 1.0], ["brisk 6.1", 1.3], ["jog 7.5", 1.6]];
console.log(`mission | level | limit | ${PACES.map((p) => `${p[0]} km/h`).join(" | ")}   (wins of ${N})`);
for (const m of playableChapters(REGENESIS).flatMap((c) => c.missions).filter((x) => !only || only.includes(x.id))) for (const d of ["easy", "normal", "hard"] as Difficulty[]) {
  let limit = 0;
  const cells = PACES.map(([, pace]) => {
    let won = 0, caught = 0, late = 0;
    const times: number[] = [];
    for (let seed = 1; seed <= N; seed++) {
      const r = simulateMission(g, start, m, d, seed, pace, { destination });
      if (!r) continue;
      limit = Math.max(limit, r.durationS);
      const s = r.result.summary;
      if (s.result === "survived") { won++; times.push(s.survivedSeconds / 60); } else if (s.result === "infected") caught++; else late++;
    }
    times.sort((a, b) => a - b);
    return `${String(won).padStart(2)} (${caught}/${late}) ${times.length ? times[times.length >> 1].toFixed(0) : "–"}`.padEnd(14);
  });
  console.log(`${m.id} ${m.title.padEnd(20)} | ${d.padEnd(6)} | ${(limit / 60).toFixed(0).padStart(2)} | ${cells.join(" | ")}`);
}
