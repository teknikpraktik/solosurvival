// REGENESIS from the end of chapter 1 to the end of the campaign, in a phone-sized browser against a running server:
//   BASE_URL=http://localhost:3100 node e2e/regenesis.e2e.mjs            (VW/VH for another phone)
// Chapter locks, a chapter's end, the new screens (stages, signal tracking, closing scene) and mission 15 to CAMPAIGN COMPLETE. GPS is
// MOCKED and the infected stand still: this checks the flow and the layout. It is not a field test. All fifteen missions are played
// through in src/tests/unit/campaign-regenesis.test.ts.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const OUT = process.env.E2E_OUT ?? "e2e/out";
const START = { latitude: 59.40731, longitude: 13.46753, accuracy: 6 };
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, info = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`); };

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const ids = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i).padStart(2, "0"));
const CHAPTERS = [["the-fall", ids(1, 5)], ["ground-zero", ids(6, 10)], ["the-last-hope", ids(11, 15)]];
const errors = [];
const missing = [];
const heard = new Map();

/** A phone of its own, with every mission up to and including `last` won. */
async function phone(last) {
  const ctx = await browser.newContext({
    viewport: { width: Number(process.env.VW ?? 390), height: Number(process.env.VH ?? 844) }, deviceScaleFactor: Number(process.env.DSF ?? 1), isMobile: true, hasTouch: true,
    permissions: ["geolocation"], geolocation: START,
  });
  const chapters = Object.fromEntries(CHAPTERS.map(([id, ms]) => [id, {
    missions: Object.fromEntries(ms.filter((m) => Number(m) <= last).map((m) => [m, { completed: true, completedAt: 1, attempts: 1, failures: 0, introSeen: true, bestTimeS: 900, bestDifficulty: "easy", bestDifficultyAt: 1 }])),
    ...(Number(ms[4]) <= last ? { completedAt: 1 } : {}),
  }]));
  await ctx.addInitScript((saved) => {
    try {
      localStorage.setItem("outbreak.debug", "on");
      if (!localStorage.getItem("outbreak.story.regenesis")) localStorage.setItem("outbreak.story.regenesis", saved);
    } catch { /* ignored */ }
  }, JSON.stringify({ v: 2, storyId: "regenesis", difficulty: "easy", started: true, chapters, awards: {} }));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("response", (r) => { const a = /\/campaign\/(.+)\.mp3/.exec(r.url()); if (a) heard.set(a[1], r.status()); if (r.status() === 404 && r.url().startsWith(BASE)) missing.push(new URL(r.url()).pathname); });
  const p = {
    ctx, page, here: START,
    gps: async (n = 1) => { for (let i = 0; i < n; i++) { await ctx.setGeolocation(p.here); await page.waitForTimeout(350); } },
    shot: (name) => page.screenshot({ path: `${OUT}/${name}.png` }),
    fits: () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    progress: () => page.evaluate(() => JSON.parse(localStorage.getItem("outbreak.story.regenesis") ?? "null")),
    /** The infected stand still and no more come: the flow is what is checked. */
    calm: () => page.evaluate(() => { const l = window.__outbreak.live; l.rules.maxZombies = 0; l.state.zombies.length = Math.min(1, l.state.zombies.length); for (const z of l.state.zombies) z.speedMps = 0; }),
    briefing: async (chapter, mission) => {
      await page.goto(`${BASE}/campaigns/${chapter}?mission=${mission}`);
      await page.getByRole("button", { name: "START MISSION" }).waitFor({ timeout: 20000 });
    },
    start: async () => {
      await p.gps(3);
      const b = page.getByRole("button", { name: "START MISSION" });
      for (let i = 0; i < 30 && (await b.isDisabled()); i++) await p.gps();
      await b.click();
      await page.waitForURL("**/play", { timeout: 90000 });
      let on = false;
      for (let i = 0; i < 200 && !on; i++) { await p.gps(); on = await page.evaluate(() => { const m = window.__outbreak?.getView().match; return !!m && !m.paused && m.elapsedS > 0.5; }); }
      if (!on) throw new Error("the mission did not start");
      await p.calm();
    },
    /** Goes to one goal after the other until the closing scene opens. */
    walkGoals: async () => {
      for (let i = 0; i < 400; i++) {
        if (await page.locator(".finale").count()) return true;
        const to = await page.evaluate(() => {
          const l = window.__outbreak.live;
          l.state.zombies.length = Math.min(1, l.state.zombies.length);
          for (const z of l.state.zombies) z.speedMps = 0;
          const o = l.state.objectives;
          return o && o.index < o.targets.length ? { latitude: o.targets[o.index].lat, longitude: o.targets[o.index].lon, accuracy: 6 } : null;
        });
        if (to) p.here = to;
        await p.gps();
      }
      return false;
    },
    dialog: async (name) => { const d = page.getByRole("dialog", { name }); await d.waitFor({ timeout: 45000 }); return d; },
  };
  return p;
}

const parts = {
  /** Mission 05: the helicopter, the last message, chapter complete, and the way on to chapter 2. */
  async chapterEnd() {
    const p = await phone(4);
    await p.briefing("the-fall", "05");
    await p.start();
    await p.page.evaluate(() => { window.__outbreak.live.state.elapsedSeconds = window.__outbreak.getView().match.extractionOpensAtS - 1; });
    const t0 = Date.now();
    while (Date.now() - t0 < 60000 && !(await p.page.evaluate(() => window.__outbreak.getView().match.extraction))) await p.gps();
    const lag = await p.page.evaluate(() => { const m = window.__outbreak.getView().match; return Math.round(m.elapsedS - m.extractionOpensAtS); });
    check("05: the helicopter lands within a few seconds of its time", lag < 20, `${lag} s`);
    const lz = await p.page.evaluate(() => window.__outbreak.getView().match.extraction);
    p.here = { latitude: lz.lat, longitude: lz.lon, accuracy: 6 };
    for (let i = 0; i < 80 && !(await p.page.locator(".finale").count()); i++) await p.gps();
    await p.page.getByText("You said it was safe").waitFor({ timeout: 60000 });
    await p.shot("r01-you-said-it-was-safe");
    check("05: the scene ends with the message from NEXAGEN, and goes on by itself to the result", !!(await p.dialog(/COMPLETE/)));
    await p.page.waitForTimeout(600);
    await p.shot("r02-chapter-complete");
    const txt = await p.page.locator(".modal").innerText();
    check("05: THE FALL – CHAPTER COMPLETE", /CHAPTER COMPLETE/.test(txt), txt.replace(/\s+/g, " ").slice(0, 160));
    check("05: the result fits the phone", await p.fits());
    const next = p.page.getByRole("link", { name: /NEXT/ });
    check("05: NEXT leads to chapter 2", ((await next.getAttribute("href")) ?? "").includes("/campaigns/ground-zero"), (await next.getAttribute("href")) ?? "");
    await next.click();
    await p.page.waitForURL("**/campaigns/ground-zero?mission=06");
    await p.page.getByRole("button", { name: "START MISSION" }).waitFor({ timeout: 15000 });
    await p.page.waitForTimeout(500);
    await p.shot("r03-briefing-06");
    check("06: the briefing opens with its picture and fits the phone", (await p.page.locator(".brief-title").innerText()) === "BACK INSIDE" && await p.fits());
    await p.ctx.close();
  },

  /** An existing player who has won chapter 1: chapter 2 is open, chapter 3 locked and unspoiled. Mission 06 has stages. */
  async existingPlayer() {
    const p = await phone(5);
    await p.page.goto(`${BASE}/campaigns/regenesis`);
    await p.page.locator(".chaptercard").first().waitFor();
    await p.page.waitForTimeout(700);
    await p.shot("r04-story");
    await p.page.screenshot({ path: `${OUT}/r04b-story-full.png`, fullPage: true });
    const ch = await p.page.locator(".chaptercard").evaluateAll((cs) => cs.map((c) => ({ locked: c.dataset.locked === "true", link: c.tagName === "A", text: c.textContent })));
    check("after chapter 1: GROUND ZERO is open and THE LAST HOPE locked", ch.length === 3 && ch[1].link && !ch[1].locked && ch[2].locked && !ch[2].link);
    check("a locked chapter tells nothing of what happens", !/Voss|Elena|farm|dawn|home/i.test(ch[2].text), ch[2].text);
    await p.page.goto(`${BASE}/campaigns/ground-zero`);
    await p.page.locator(".missioncard").first().waitFor();
    await p.page.waitForTimeout(500);
    await p.page.screenshot({ path: `${OUT}/r05-ground-zero-full.png`, fullPage: true });
    const st = await p.page.locator(".missioncard").evaluateAll((bs) => bs.map((b) => b.dataset.status));
    check("chapter 2: mission 06 next, the rest locked", st.join("|") === "next|locked|locked|locked|locked", st.join("|"));
    await p.briefing("ground-zero", "06");
    await p.start();
    await p.page.waitForTimeout(800);
    const v = await p.page.evaluate(() => { const o = window.__outbreak.getView().match.objectives; return { total: o.total, label: document.body.innerText }; });
    check("06 runs with its stages", v.total >= 3, `${v.total} goals`);
    await p.shot("r06-back-inside");
    check("06: the match fits the phone", await p.fits());
    await p.ctx.close();
  },

  /** Mission 11: no marker, a signal that gets stronger. */
  async signal() {
    const p = await phone(10);
    await p.briefing("the-last-hope", "11");
    await p.start();
    await p.page.locator(".sigbars").waitFor({ timeout: 15000 });
    const lvl = () => p.page.evaluate(() => window.__outbreak.getView().match.objectives?.signal?.level ?? null);
    const first = await lvl();
    await p.page.waitForTimeout(600);
    await p.shot("r07-signal-far");
    const to = await p.page.evaluate(() => { const o = window.__outbreak.live.state.objectives; const t = o.targets[o.index]; return { lat: t.lat, lon: t.lon }; });
    p.here = { latitude: to.lat + 0.0014, longitude: to.lon, accuracy: 6 };
    await p.gps(10);
    await p.calm();
    const near = await lvl();
    await p.shot("r08-signal-near");
    check("11: the signal gets stronger nearer its source", first !== null && near !== null && near > first, `${first} → ${near}`);
    check("11: the map shows an area and no marker for the source", (await p.page.evaluate(() => { const s = window.__outbreak.getView().match.objectives?.signal; return !!s?.area; })) === true);
    await p.ctx.close();
  },

  /** Mission 15: the generator, the silent walk, the door, the last line, campaign complete, and a list that is finished. */
  async dawn() {
    const p = await phone(14);
    await p.briefing("the-last-hope", "15");
    await p.page.waitForTimeout(400);
    await p.shot("r09-briefing-15");
    await p.start();
    await p.shot("r10-dawn");
    check("15: the door is reached and the scene opens", await p.walkGoals());
    await p.page.getByText("You came back.").waitFor({ timeout: 60000 });
    await p.shot("r11-you-came-back");
    check("15: her last line is shown as clean speech", (await p.page.locator(".finale").getAttribute("data-source")) === "clean");
    check("15: no statistics and no result while the scene plays", (await p.page.locator(".modal").count()) === 0);
    await p.page.locator(".finale-card").waitFor({ timeout: 60000 });
    await p.page.waitForTimeout(1700);
    await p.shot("r12-campaign-complete");
    const card = await p.page.locator(".finale-card").innerText();
    check("15: CAMPAIGN COMPLETE, before the result", /REGENESIS/.test(card) && /CAMPAIGN COMPLETE/.test(card), card.replace(/\s+/g, " "));
    await p.dialog(/COMPLETE/);
    await p.page.waitForTimeout(600);
    await p.shot("r13-result-15");
    check("15: there is no next mission", (await p.page.getByRole("link", { name: /NEXT/ }).count()) === 0);
    check("15: the result fits the phone", await p.fits());
    const saved = await p.progress();
    check("15: the whole campaign is saved as completed", !!saved.completedAt && CHAPTERS.every(([id, ms]) => ms.every((m) => saved.chapters[id].missions[m].completed)));
    await p.page.getByRole("link", { name: "BACK TO CAMPAIGN" }).click();
    await p.page.waitForURL("**/campaigns/**");
    await p.page.waitForTimeout(600);
    await p.page.goto(`${BASE}/campaigns/regenesis`);
    await p.page.locator(".chaptercard[data-complete]").nth(2).waitFor({ timeout: 15000 });
    await p.page.waitForTimeout(400);
    await p.shot("r14-story-complete");
    check("the story page after the end: 3 / 3 chapters, nothing to continue", (await p.page.locator(".camphero .campbar-n").innerText()) === "3 / 3 CHAPTERS COMPLETED" && (await p.page.locator(".campcontinue").count()) === 0);
    await p.page.goto(`${BASE}/campaigns/the-last-hope?mission=15`);
    await p.page.getByRole("button", { name: "START MISSION" }).waitFor({ timeout: 15000 });
    check("mission 15 can be played again", true);
    await p.ctx.close();
  },
};

const only = process.env.PART ? [process.env.PART] : Object.keys(parts);
// Two phones at a time: each draws a map in software, and more than that starves the game clocks.
const queue = [...only];
await Promise.all([0, 1].map(async () => { for (let n = queue.shift(); n; n = queue.shift()) await parts[n]().catch((e) => check(`${n} completed`, false, String(e).slice(0, 400))); }));
const bad = errors.filter((e) => !/favicon|openfreemap|tiles\.|Failed to load resource|net::ERR/i.test(e));
if (only.includes("dawn")) check("the last scene's recordings and door sounds are fetched", ["the-last-hope/voice/tlh-m15-seven", "the-last-hope/voice/tlh-m15-came-back", "the-last-hope/voice/tlh-m15-aboard", "sfx/door-knock", "sfx/breathing", "sfx/door-open"].every((f) => [200, 206].includes(heard.get(f))), `${heard.size} files`);
check("no page errors", bad.length === 0, bad.slice(0, 3).join(" ¦ "));
check("the game asked for no file that does not exist", missing.length === 0, [...new Set(missing)].slice(0, 6).join(" "));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
