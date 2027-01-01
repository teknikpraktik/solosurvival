"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DIFFICULTY_LABEL, MODE_LABEL, fmtKm, fmtTime, objectiveLabel } from "../_client/format";
import { useSessionCtx, useSessionView } from "../_client/SessionProvider";
import { cuesEnabled, playCue, setCuesEnabled, unlockAudio } from "../_client/cues";
import { COUNTDOWN_START_M } from "@/play/countdown";
import { APPROACH_COOLDOWN_S, nextApproaching, nextClose, nextGoalClose, viewProfile } from "@/play/camera-view";
import { matchAudio } from "../_client/audio";
import { Modal } from "../_client/Modal";
import { AUTO_SVG, BIKE_SVG, HELI_SVG, MENU_SVG, SKULL_SVG, SOUND_OFF_SVG, SOUND_ON_SVG, WALK_SVG } from "../_client/symbols";
import { Loader } from "../_client/Loader";
import { zombieTarget } from "@/play/zombie-anim";
import { t } from "../_client/strings";
import { personalRecord } from "@/play/recap";
import { findMission } from "@/campaign";
import { debriefNarration } from "@/campaign/narration";
import { NarrationControl } from "../_client/NarrationControl";
import { narrator } from "../_client/narration";
import { Finale } from "../_client/Finale";
import { effectiveImage } from "@/campaign/art";
import { sceneSteps } from "@/campaign/scene";
import { MatchStorage } from "@/play/storage";
import { Scare } from "../_client/Scare";
import { JumpScare } from "../_client/JumpScare";
import { HeliCard } from "../_client/HeliCard";
import { preloadMatchPictures, resultPicture, type ResultPicture } from "../_client/matchImages";
import type { MapMarker } from "../_client/GameMap";

const fmtDist = (m: number): string => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

/** A won mission's debrief, read by the narrator once the ending's own sounds (door, helicopter, the operator's last line) are over. */
function DebriefNarration({ campaignId, id, matchId, quiet }: { campaignId: string; id: string; matchId: string; quiet: boolean }) {
  const [endDone, setEndDone] = useState(() => matchAudio().endSequenceDone);
  useEffect(() => matchAudio().onEndSequence(setEndDone), []);
  return <NarrationControl campaignId={campaignId} id={id} occasion={`${id}:${matchId}`} autoplay={endDone && !quiet} />;
}

const GameMap = dynamic(() => import("../_client/GameMap"), { ssr: false });

/**
 * The picture behind the result: the subject is kept in view above the dialog (which sits low). A missing file falls back to the given
 * file, or to the dark background alone; the result itself never waits for it.
 */
function ResultBackdrop({ pic }: { pic: ResultPicture }) {
  const [src, setSrc] = useState<string | null>(pic.src);
  useEffect(() => { setSrc(pic.src); }, [pic.src]);
  return (
    <div className="resultbg" data-pic={pic.key} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" style={{ objectPosition: pic.position }} onError={() => setSrc((cur) => (cur === pic.src && pic.fallback ? pic.fallback : null))} />}
    </div>
  );
}

/** The HUD's goal label: the mission's own word in a campaign ("Supplies 2/3", "Safe zone"), the mode's otherwise. */
function goalLabel(m: { objectives: { progress: Parameters<typeof objectiveLabel>[0]; label: string | null; anyOrder: boolean } | null; campaign: { hud: string } | null }): string {
  const p = m.objectives?.progress;
  if (!p) return "";
  if (!m.campaign) return objectiveLabel(p);
  if (m.objectives?.label && !m.objectives.anyOrder) return m.objectives.label;
  return p.stage === "checkpoint" ? `${m.campaign.hud} ${p.primaryReached + 1}/${p.primaryTotal}` : m.campaign.hud;
}

export default function Play() {
  const ctx = useSessionCtx();
  const router = useRouter();
  const session = ctx?.session;
  const view = useSessionView(session);
  // Two map modes. AUTO (every match starts in it): the map follows you, Track Up, auto zoom. Off: the map is yours to pan and zoom, the game
  // never moves it. Touching the map turns AUTO off at once; tapping AUTO turns it back on.
  const [auto, setAuto] = useState(true);
  const [tried, setTried] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  // QUIT confirmed: the match is being closed; nothing of it (result, scare, cards) is shown on the way to the start page.
  const [quitting, setQuitting] = useState(false);
  const onUserMove = useCallback(() => setAuto(false), []);
  const [pauseDismissed, setPauseDismissed] = useState(false);
  const [gpsDismissed, setGpsDismissed] = useState(false);
  const [sound, setSound] = useState(true);
  // Back from SHOW MATCH: the scare (and the spoken "Captured") was already shown for this match.
  const [scareDone, setScareDone] = useState(() => !!ctx?.session?.scareShown);
  const [jump, setJump] = useState(false);
  const lastScare = useRef(0);
  // Preload the jump-scare photo so it appears instantly when it fires.
  useEffect(() => { const i = new Image(); i.src = "/img/jump-v2.jpg"; }, []);
  // Random jump scare (planned by the session): show the image briefly; the scream comes from the cue system.
  useEffect(() => {
    const n = view?.scareNonce ?? 0;
    if (n > lastScare.current) { lastScare.current = n; setJump(true); }
  }, [view?.scareNonce]);
  useEffect(() => { setSound(cuesEnabled()); }, []);
  // The pictures this match may show (helicopter cards, its possible endings) start loading now, in the background.
  const matchMode = view?.match?.mode;
  useEffect(() => { if (matchMode) preloadMatchPictures(matchMode); }, [matchMode]);
  // Helicopter approaching: a vibration as the card appears (the existing "alert" cue; landing already has the extraction sound).
  const heliNotice = view?.heliNotice ?? null;
  const lastHeli = useRef<string | null>(null);
  useEffect(() => {
    if (heliNotice === "approaching" && lastHeli.current !== "approaching") playCue("alert");
    lastHeli.current = heliNotice;
  }, [heliNotice]);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  // The title card over the map as a new match begins (mode and what to do), gone by itself after a few seconds.
  const [intro, setIntro] = useState(false);
  useEffect(() => {
    if (!intro) return;
    const h = setTimeout(() => setIntro(false), 3200);
    return () => clearTimeout(h);
  }, [intro]);

  // Deep link / reload: try to restore a saved match.
  useEffect(() => {
    if (!session || tried) return;
    setTried(true);
    if (session.getView().match) { session.startLocating(); return; }
    void session.restoreActive().then((r) => {
      if (!r) router.replace("/");
      else if (!r.ok) setRestoreMsg(r.reason ?? "The match could not be restored.");
    });
  }, [session, tried, router]);

  const m = view?.match ?? null;
  const vp = viewProfile(m?.activity ?? "walk");
  // Close state: zombie within 200 m (Bike) / 100 m (on foot); back out beyond 260 / 130 m. Auto zoom closes in (the close-zombie sound
  // follows the same distances, in the soundscape).
  const [viewClose, setViewClose] = useState(false);
  const nearestM = m && !m.paused && m.phase !== "finished" ? m.nearestZombieM : null;
  const wantClose = nextClose(viewClose, nearestM, vp);
  useEffect(() => { if (wantClose !== viewClose) setViewClose(wantClose); }, [wantClose, viewClose]);
  // The match's soundscape (close-zombie warnings, helicopter) follows what the HUD shows. Leaving the game screen ends it.
  const finishedNow = !m || view?.stage === "finished" || m.phase === "finished";
  useEffect(() => {
    matchAudio().update(m ? { id: m.id, mode: m.mode, activity: m.activity, phase: m.phase, paused: m.paused, finished: finishedNow, nearestM: m.nearestZombieM, exitDoor: m.campaign?.exitDoor } : null);
  }, [m?.id, m?.mode, m?.activity, m?.phase, m?.paused, finishedNow, m?.nearestZombieM]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => matchAudio().end(), []);
  // Goal near: auto zoom also closes in when the next checkpoint (or home, B, extraction) is near, and widens again once it is taken. No sound.
  const [goalClose, setGoalClose] = useState(false);
  const goal = m && !m.paused && m.phase !== "finished" ? (m.objectives?.next ?? m.extraction) : null;
  const goalM = goal ? (session?.live?.distanceTo(goal) ?? null) : null;
  const wantGoalClose = nextGoalClose(goalClose, goalM, vp);
  useEffect(() => { if (wantGoalClose !== goalClose) setGoalClose(wantGoalClose); }, [wantGoalClose, goalClose]);
  // Zombies approaching: a vibration once when the nearest zombie comes within 200 m, armed again after it has been beyond 260 m (and not
  // more often than the cooldown). Nothing is spoken: the app has no synthetic voice; the close-zombie sounds are heard.
  const [approaching, setApproaching] = useState(false);
  const lastApproach = useRef(-Infinity);
  const wantApproaching = nextApproaching(approaching, nearestM);
  useEffect(() => {
    if (wantApproaching === approaching) return;
    setApproaching(wantApproaching);
    const now = Date.now();
    if (wantApproaching && now - lastApproach.current >= APPROACH_COOLDOWN_S * 1000) {
      lastApproach.current = now;
      playCue("alert"); // vibration only
    }
  }, [wantApproaching, approaching]);
  const zombieClose = nearestM !== null && nearestM <= COUNTDOWN_START_M;
  // Caution (amber) before danger (red): a zombie within twice the countdown distance.
  const zombieWarn = nearestM !== null && nearestM <= 2 * COUNTDOWN_START_M;
  const live = session?.live ?? null;
  const markers = useMemo<MapMarker[]>(() => {
    const o = m?.proposal;
    if (!o || !m?.objectives) return [];
    // By id, not by place in the list: with goals in any order the engine's order is the order they are taken in.
    const reached = new Set(m.objectives.reached);
    const nextId = m.objectives.next?.id;
    // Campaign stages are shown one at a time (the next one, and those already done elsewhere); a tracked signal's source only once found.
    const staged = m.campaign && m.objectives.label && !m.objectives.anyOrder;
    const at = o.waypoints.find((w) => w.id === nextId);
    const shown = !staged ? o.waypoints : o.waypoints.filter((w) => (w.id === nextId ? !m.objectives!.signal?.area : reached.has(w.id) && !(at && at.lat === w.lat && at.lon === w.lon)));
    return shown.map((w): MapMarker => { const i = o.waypoints.indexOf(w); return ({
      id: w.id, label: w.kind === "destination" ? "B" : w.kind === "home" ? "" : String(i + 1), lat: w.lat, lon: w.lon,
      icon: w.kind === "home" ? "home" : undefined,
      // Any order: every remaining goal is open, so they all look like the next one.
      tone: reached.has(w.id) ? "done" : w.id === nextId || m.objectives!.anyOrder ? "next" : "todo",
    }); });
  }, [m?.proposal, m?.objectives?.index, m?.objectives?.next?.id, !!m?.objectives?.signal?.area]); // eslint-disable-line react-hooks/exhaustive-deps
  // A TO B: any route counts, so only a faint straight line from A to B is drawn. Mission: a thin goal-coloured line joins
  // start → 1 → 2 → … → home, a hint of the direction of the next checkpoint (straight lines, not a route to follow).
  const route = useMemo(() => {
    const pr = m?.proposal;
    if (!pr) return [];
    if (m?.mode === "escape") {
      const b = pr.waypoints[0];
      return [{ points: [pr.geometry[0], { lat: b.lat, lon: b.lon }], selected: false, faint: true }];
    }
    if (m?.mode === "mission" && pr.waypoints.length && !m.objectives?.anyOrder && !m.objectives?.label) return [{ points: [pr.geometry[0], ...pr.waypoints.map((w) => ({ lat: w.lat, lon: w.lon }))], selected: false, hint: true }];
    return [];
  }, [m?.proposal, m?.mode, m?.objectives?.anyOrder, !!m?.objectives?.label]);
  // Signal transmission: the zone to stay inside, round the active goal.
  const tx = m?.objectives?.transmit && m.objectives.next && m.phase !== "finished" ? m.objectives : null;
  const area = m?.objectives?.signal?.area ?? null;
  const zone = useMemo(() => (area ? { ...area, active: false } : tx?.next ? { center: { lat: tx.next.lat, lon: tx.next.lon }, radiusM: tx.radiusM, active: tx.holding } : null), [tx?.next?.id, tx?.radiusM, tx?.holding, area?.radiusM, area?.center.lat]); // eslint-disable-line react-hooks/exhaustive-deps
  const zombies = useMemo(() => (m?.zombiesNear ?? []).map(zombieTarget), [m?.zombiesNear]);
  useEffect(() => { if (m && !m.paused) setPauseDismissed(false); }, [m?.paused]); // eslint-disable-line react-hooks/exhaustive-deps
  // A new match started with START GAME begins by itself as soon as the location is fresh: no "Ready to start" dialog in between.
  // (Audio and the compass were unlocked by that tap on the previous page; a restored match still asks to CONTINUE.)
  const autoReady = !!m && m.paused && m.elapsedS < 0.5 && !m.needsFix && !m.gpsLost && !!session?.autoStartPending;
  useEffect(() => {
    if (!autoReady || !session?.takeAutoStart()) return;
    unlockAudio();
    session.resume(); // the opening line (radio voice, or "Game on" in Checkpoints) follows the session's match_started
    setAuto(true);
    setIntro(true);
  }, [autoReady]); // eslint-disable-line react-hooks/exhaustive-deps
  // Personal record, once the finished match is in the history.
  const [record, setRecord] = useState<string | null>(null);
  const finishedRec = session?.history ?? null;
  useEffect(() => {
    if (!finishedRec || !ctx?.db || finishedRec.result === "active") { setRecord(null); return; }
    let on = true;
    void new MatchStorage(ctx.db).listHistory().then((all) => { if (on) setRecord(personalRecord(finishedRec, all)); }, () => undefined);
    return () => { on = false; };
  }, [finishedRec, ctx?.db]);

  if (restoreMsg) {
    return (
      <main className="page">
        <div className="card bad">{restoreMsg}</div>
        <Link className="btn" href="/history">PREVIOUS GAMES</Link>
        <Link className="btn" href="/">HOME</Link>
      </main>
    );
  }
  if (quitting) return <main className="center" aria-busy="true" />;
  if (!view || !m || !session) return <main className="center"><Loader /></main>;

  const finished = view.stage === "finished" || m.phase === "finished";
  const savedHistory = session.history;
  // Captured: a short scary full-screen image (with the scream sound) before the result dialog.
  const scare = finished && m.result === "infected" && !scareDone;
  const home = m.objectives?.next;
  const signal = m.objectives?.signal ?? null;
  const dHome = home && view.position && !signal?.area ? Math.round(live?.distanceTo(home) ?? 0) : null;
  const dExtraction = m.extraction ? (live?.distanceTo(m.extraction) ?? null) : null;
  const remaining = Math.max(0, m.limitS - m.elapsedS);
  const ready = m.elapsedS < 0.5;
  const canResume = !m.needsFix && !m.gpsLost;
  // The picture behind the result, chosen from how the match ended and its mode.
  const camp = m.campaign;
  const missionDef = camp ? findMission({ id: camp.campaignId, mission: camp.missionId })?.mission : undefined;
  const resultPic = finished && !scare ? resultPicture(m.result, m.mode, missionDef ? { ending: missionDef.ending, image: effectiveImage(missionDef.image, missionDef.art), art: !!missionDef.art, position: missionDef.imagePosition } : undefined) : null;
  // A won mission's closing scene plays before anything else is shown (the result is already saved).
  const finale = finished && !scare && camp?.finalePending && missionDef?.finale ? missionDef.finale : null;
  const opensInS = Math.max(0, m.extractionOpensAtS - m.elapsedS);
  const C = t().campaign;
  const txWord = m.objectives?.holdLabel ?? C.transmit.transmitting;
  const txPaused = m.objectives?.holdLabel ? C.holdPaused : C.transmit.paused;
  const campaignUrl = camp ? `/campaigns/${camp.campaignId}` : "/";
  // How much the screen itself shows the threat (0–1): nothing beyond 300 m on foot / 600 m by bike (≈ 100 s of closing), full at 40 m.
  const threatOn = m.activity === "mtb" ? 600 : 300;
  const threat = nearestM === null ? 0 : Math.max(0, Math.min(1, (threatOn - nearestM) / (threatOn - 40)));
  const infecting = !finished && m.infection > 0;
  const toggleSound = () => { const on = !sound; setSound(on); setCuesEnabled(on); if (on) unlockAudio(); };

  return (
    <div className={`map-shell${m.activity === "mtb" ? " bike" : ""}${resultPic ? " resultshow" : ""}`}>
      <GameMap
        graph={live?.g}
        routes={route}
        markers={markers}
        player={view.position}
        accuracyM={view.accuracyM}
        zombies={zombies}
        frozen={m.paused || finished}
        heading={view.heading}
        getHeading={() => session.liveHeading()}
        trackUp={auto}
        zoom={16}
        extraction={m.extraction}
        extractionDoor={camp?.exitDoor ? C.door.label : undefined}
        zone={zone}
        pointTo={!finished ? (m.objectives?.next ?? m.extraction) : null}
        homeStepsBack
        zombieEdgeDots={!finished}
        scale
        follow={auto}
        viewAheadM={vp.aheadM}
        viewCloseAheadM={vp.closeAheadM}
        viewCloseSideM={vp.closeSideM}
        viewClose={viewClose || goalClose}
        viewPlayerY={vp.playerY}
        onUserMove={onUserMove}
        onError={(w) => session.fieldLog?.renderProblem(Date.now(), w)}
      />
      {/* The screen answers to the threat: a dark edge always, a red one that grows as the nearest zombie closes in, a pulse within 100 m
          and during contact. Never in the way of a touch. */}
      {!finished && (
        <div className={`threatfx${zombieClose ? " near" : ""}${infecting ? " contact" : ""}`} aria-hidden="true">
          <div className="threatfx-red" style={{ opacity: infecting ? 1 : threat * 0.9 }} />
          <div className="threatfx-grain" />
        </div>
      )}
      <div className="hudbar">
        {/* One instrument panel: goal, nearest zombie and time left side by side at the same height (caption above value), the trip on a
            thinner row under them. The mode is not repeated here during the match (the goal names it); a finished match shows it. */}
        {finished && (
          <div className="line">
            <span className="modegroup">
              <span className="pill mode" aria-label="Mode and difficulty"><span>{MODE_LABEL[m.mode]}</span> <span>· {DIFFICULTY_LABEL[m.difficulty].toUpperCase()}</span></span>
              <span className="pill activity" role="img" aria-label={m.activity === "mtb" ? "Bike" : "On foot"} dangerouslySetInnerHTML={{ __html: m.activity === "mtb" ? BIKE_SVG : WALK_SVG }} />
            </span>
          </div>
        )}
        <div className="hudgrid">
          <div className="hudrow main">
            {m.objectives ? (
              <span className="pill goal hcell" aria-label={`${goalLabel(m)}${signal?.area ? `, ${C.signal(signal.level)}` : dHome !== null ? `, ${dHome} m` : ""}`}>
                <span className="tl" aria-hidden="true">{goalLabel(m).split(" · ")[0]}{m.objectives.holdS > 0 && !m.objectives.transmit ? ` · HOLD ${m.objectives.holdS.toFixed(0)}s` : ""}</span>
                <span className="hval" aria-hidden="true">{signal?.area ? <span className="sigbars" data-level={signal.level}>{[1, 2, 3, 4, 5].map((n) => <i key={n} data-on={n <= signal.level || undefined} />)}</span> : dHome !== null ? fmtDist(dHome) : "–"}</span>
              </span>
            ) : m.extraction ? (
              <span className="pill goal hcell"><span className="tl">{camp?.exitDoor ? C.door.open : "Extraction open"}</span><span className="hval">{dExtraction !== null ? fmtDist(dExtraction) : "–"}</span></span>
            ) : m.winOnTimeout ? (
              // Hold out until the clock runs down: how many infected are out there (the time is in its own cell).
              <span className="pill goal hcell" aria-label={`${C.infected}: ${m.zombieCount}`}><span className="tl" aria-hidden="true">{C.infected}</span><span className="hval" aria-hidden="true">{m.zombieCount}</span></span>
            ) : m.phase === "head_start" ? (
              <span className="pill goal hcell"><span className="tl">Head start</span><span className="hval">{fmtTime(m.headStartLeftS)}</span></span>
            ) : (
              // Countdown to extraction: a helicopter and the time.
              <span className="pill goal heli hcell" aria-label={`${camp?.exitDoor ? C.door.opensIn : "Extraction in"} ${fmtTime(opensInS)}`}>
                <span className="tl" aria-hidden="true">{camp?.exitDoor ? C.door.opensIn : <><span className="heliicon" dangerouslySetInnerHTML={{ __html: HELI_SVG }} />Extraction in</>}</span>
                <span className="hval" aria-hidden="true">{fmtTime(opensInS)}</span>
              </span>
            )}
            {!finished && (
              <span className={`pill zpill hcell${zombieClose ? " zclose" : zombieWarn ? " zwarn" : ""}`} aria-label="Nearest zombie">
                <span className="tl" aria-hidden="true"><span className="skull" dangerouslySetInnerHTML={{ __html: SKULL_SVG }} />Nearest</span>
                <span className="hval">{m.nearestZombieM === null ? "–" : fmtDist(m.nearestZombieM)}</span>
              </span>
            )}
            <span className="pill timeleft hcell" aria-label={`Time left ${fmtTime(remaining)}`}><span className="tl" aria-hidden="true">TIME LEFT</span><span className="hval" aria-hidden="true">{fmtTime(remaining)}</span></span>
          </div>
          {/* Your trip: (Bike) speed, the distance actually moved this match (the game's own filtered track) and the game clock since the
              start (it stands still while paused, like the time left). */}
          {!finished && (
            <div className="hudrow pill tripstats">
              {/* The difficulty, small, first in the row: it reads together with the activity symbol after it. */}
              <span className="hdiff" aria-label={`Difficulty ${DIFFICULTY_LABEL[m.difficulty]}`}>{DIFFICULTY_LABEL[m.difficulty]}</span>
              <span className="tripicon" role="img" aria-label={m.activity === "mtb" ? "Bike" : "On foot"} dangerouslySetInnerHTML={{ __html: m.activity === "mtb" ? BIKE_SVG : WALK_SVG }} />
              {m.activity === "mtb" && <span className="cell" aria-label="Your speed"><span className="tl" aria-hidden="true">KM/H</span><span aria-hidden="true">{view.speedMps === null ? "–" : (view.speedMps * 3.6).toFixed(1)}</span></span>}
              <span className="cell" aria-label={`Distance ${fmtKm(m.distanceM)}`}><span className="tl" aria-hidden="true">KM</span><span aria-hidden="true">{(m.distanceM / 1000).toFixed(m.distanceM < 10_000 ? 2 : 1)}</span></span>
              <span className="cell pre" aria-label={`Elapsed ${fmtTime(m.elapsedS)}`}><span className="tl" aria-hidden="true">ELAPSED</span><span aria-hidden="true">{fmtTime(m.elapsedS)}</span></span>
            </div>
          )}
        </div>
        {!finished && !m.paused && m.offNetwork?.active && (
          <div className="line"><span className="pill warn" role="status" aria-live="polite">{m.offNetwork.exposed ? "Off the road · zombies can reach you. Return to a road!" : `Off the road network · ${m.offNetwork.budgetLeftS} s until zombies find you`}</span></div>
        )}
        {/* Signal transmission: how far it has come, and plainly when it is paused (leaving the zone never loses it). */}
        {tx && !finished && (tx.holding || tx.holdS > 0) && (
          <div className={`txwrap${tx.holding ? "" : " paused"}`} role="status" aria-live="polite" aria-label={tx.holding ? `${txWord} ${Math.floor(tx.holdS)} of ${tx.needS} seconds` : txPaused}>
            <span className="txlabel" aria-hidden="true">{tx.holding ? `${txWord} · ${Math.floor(tx.holdS)} / ${tx.needS} s` : txPaused}</span>
            <div className="txbar" aria-hidden="true"><div style={{ width: `${Math.min(100, (tx.holdS / Math.max(1, tx.needS)) * 100)}%` }} /></div>
          </div>
        )}
        {m.infection > 0 && (
          <div className="infectwrap" role="status" aria-label="Infection">
            <span className="infectlabel" aria-hidden="true">CONTACT · GET AWAY</span>
            <div className="infect"><div style={{ width: `${Math.min(100, (m.infection / 3) * 100)}%` }} /></div>
          </div>
        )}
      </div>

      {!finished && (
        <div className="controls">
          {/* No PAUSE button: the menu button pauses (and holds sound and QUIT). A paused match whose dialog was closed shows CONTINUE here. */}
          {m.paused && (
            <button className="primary wide" disabled={!canResume} onClick={() => { unlockAudio(); void session.enableCompass(); session.resume(); setAuto(true); }}>{!canResume ? "WAITING FOR LOCATION…" : ready ? "START" : "CONTINUE"}</button>
          )}
          <button className="autobtn" onClick={() => { if (!auto) void session.enableCompass(); setAuto((a) => !a); }} aria-pressed={auto} aria-label={auto ? "AUTO on: the map follows you (tap to move the map yourself)" : "AUTO off: you move the map (tap to follow again)"} dangerouslySetInnerHTML={{ __html: AUTO_SVG }} />
          <button className="iconbtn" aria-label="PAUSE" title="Pause: sound and quit" onClick={() => { if (!m.paused) session.pause("manual"); setPauseDismissed(false); }} dangerouslySetInnerHTML={{ __html: MENU_SVG }} />
        </div>
      )}

      {!finished && m.paused && !pauseDismissed && !confirmEnd && !(ready && session.autoStartPending) && (
        <Modal
          title={ready ? "Ready to start" : "Paused"}
          onClose={() => setPauseDismissed(true)}
          actions={
            <>
              <button className="btn primary big" disabled={!canResume} onClick={() => { unlockAudio(); void session.enableCompass(); session.resume(); setAuto(true); }}>{canResume ? (ready ? "START" : "CONTINUE") : "WAITING FOR LOCATION…"}</button>
              <button className="btn" onClick={() => setConfirmEnd(true)}>QUIT</button>
            </>
          }
        >
          <button className="menurow" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? t().hud.soundOn : t().hud.soundOff}>
            <span className="menuicon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sound ? SOUND_ON_SVG : SOUND_OFF_SVG }} />
            <span>Sound</span><b>{sound ? "ON" : "OFF"}</b>
          </button>
        </Modal>
      )}

      {!finished && !m.paused && m.gpsLostLong && !gpsDismissed && !confirmEnd && (
        <Modal
          title="Location lost"
          tone="bad"
          onClose={() => setGpsDismissed(true)}
          actions={<button className="btn" onClick={() => setConfirmEnd(true)}>QUIT</button>}
        >
          <div className="muted">Your location has been lost for over a minute. The clock and the zombies stand still. Move to open sky and wait.</div>
        </Modal>
      )}

      {confirmEnd && !finished && (
        <Modal
          title="Quit the match?"
          actions={
            <>
              <button className="btn primary" onClick={() => {
                // Straight to the start page: no result, no scare, no second question. Sounds and timers stop before the session resets.
                setConfirmEnd(false);
                setQuitting(true);
                matchAudio().end();
                void session.quit().finally(() => router.replace(campaignUrl));
              }}>QUIT</button>
              <button className="btn" onClick={() => setConfirmEnd(false)}>KEEP PLAYING</button>
            </>
          }
        />
      )}

      {!finished && heliNotice && (
        <HeliCard
          key={heliNotice}
          kind={heliNotice}
          title={heliNotice === "landed" ? t().heli.landed : t().heli.approaching}
          sub={heliNotice === "landed" ? t().heli.landedSub(dExtraction !== null ? fmtDist(dExtraction) : null) : t().heli.approachingSub(fmtTime(opensInS))}
        />
      )}
      {/* Campaign: what the radio says, as text. One short line at a time, above the controls, never in the way of a touch. */}
      {camp && view.radio && !finished && !m.paused && (
        <div className={`radiocard${heliNotice ? " raised" : ""}`} key={view.radio.id} role="status" aria-live="polite">
          <span className="radiocard-who">{view.radio.speaker}{view.radio.source === "recording" ? ` · ${C.scene.recording}` : ""}</span>
          <span className="radiocard-text">{view.radio.text}</span>
        </div>
      )}
      {intro && !finished && !m.paused && (camp ? (
        <div className="matchintro mission" aria-hidden="true">
          <span className="matchintro-k">{camp.campaignTitle} · {C.mission(camp.missionId)}</span>
          <b>{camp.title}</b>
          <span className="matchintro-s">{camp.objective}</span>
        </div>
      ) : (
        <div className="matchintro" aria-hidden="true">
          <span className="matchintro-k">{m.activity === "mtb" ? "BY BIKE" : "ON FOOT"} · {DIFFICULTY_LABEL[m.difficulty].toUpperCase()}</span>
          <b>{MODE_LABEL[m.mode]}</b>
          <span className="matchintro-s">{t().intro[m.mode]}</span>
        </div>
      ))}
      {jump && !finished && <JumpScare onDone={() => setJump(false)} />}
      {scare && <Scare onDone={() => { session.scareShown = true; setScareDone(true); }} />}
      {/* The ending's picture behind the result dialog (captured: after the scare, the same picture, still). */}
      {resultPic && <ResultBackdrop pic={resultPic} />}
      {finale && camp && missionDef && (
        <Finale campaignId={camp.campaignId} scene={finale} goals={m.objectives?.total ?? 0} speakers={findMission({ id: camp.campaignId, mission: camp.missionId })!.campaign.speakers}
          image={finale.image ?? effectiveImage(missionDef.image, missionDef.art)} position={missionDef.imagePosition} onDone={() => session.finaleSeen()} />
      )}
      {/* Match over is a mandatory decision: no X, the player chooses where to go. */}
      {finished && !scare && !finale && (() => {
        const R = t().result;
        const res = m.result ?? "incomplete";
        const won = res === "survived";
        const p = m.objectives?.progress;
        const title = won ? R.title[m.mode] : res === "infected" ? R.title.captured : res === "failed" ? R.title.failed : res === "aborted" ? R.title.aborted : R.title.incomplete;
        const tone = won ? "won" : res === "infected" ? "lost" : res === "failed" ? "late" : "neutral";
        // One sentence that says what happened, with the mode's own result in it (it used to come last, after all the numbers).
        const line = res === "aborted" ? ""
          : won ? (m.mode === "mission" ? R.missionDone(p?.primaryTotal ?? 0, fmtTime(m.elapsedS)) : m.mode === "escape" ? R.escapeDone(fmtTime(m.elapsedS)) : R.survivalDone(fmtTime(Math.max(0, m.limitS - m.elapsedS))))
          : res === "infected" ? (m.mode === "mission" && p ? R.capturedProgress(p.primaryReached, p.primaryTotal) : "") // the title already says CAPTURED
          : res === "failed" ? (m.mode === "mission" && p ? R.failedMission(p.primaryReached, p.primaryTotal, p.homeReached) : m.mode === "escape" ? R.failedEscape : R.failedSurvival)
          : "";
        const st = m.stats;
        const avg = st && st.movingS >= 30 ? `${((m.distanceM / st.movingS) * 3.6).toFixed(1)} km/h` : "–";
        const highlights = st && res !== "aborted" ? [
          // After a capture the closest zombie is the one that caught you: nothing to tell.
          res !== "infected" && st.closestM !== null && st.closestAtS !== null ? R.closest(st.closestM, fmtTime(st.closestAtS)) : null,
          st.nearMisses > 0 ? R.closeCalls(st.nearMisses) : null,
          m.activity === "mtb" && st.passThroughs > 0 ? R.riddenThrough(st.passThroughs) : null,
        ].filter((x): x is string => !!x) : [];
        const canShow = res !== "aborted" && !!savedHistory && !!ctx?.db;
        if (camp) {
          // A mission's result: what it meant for the story, then where to go. A failed mission offers itself again; nothing earlier is lost.
          const R2 = C.result;
          const lost = res === "infected" || res === "failed";
          const out = camp.outcome;
          const last = camp.number === camp.total;
          const campaignDone = won && last;
          const epilogue = campaignDone ? findMission({ id: camp.campaignId, mission: camp.missionId })?.campaign.epilogue : undefined;
          const leave = () => { narrator().stop(); session.reset(); };
          // NEXT goes straight to the next briefing, whose narrator starts on this tap.
          const leaveToNext = () => { unlockAudio(); leave(); };
          const found = findMission({ id: camp.campaignId, mission: camp.missionId });
          const debrief = won && found ? debriefNarration(found.campaign, found.mission) : null;
          // Replace the finished game's entry: back from the briefing or the overview never returns to a match that is over.
          const missionHref = (chapter: string, id: string) => `/campaigns/${chapter}?mission=${id}`;
          return (
            <Modal
              title={epilogue ? epilogue.title : won && camp.quiet ? camp.title : won ? R2.complete : lost ? R2.failed : R2.aborted}
              actions={
                <>
                  {won && out?.nextMissionId && <Link replace className="btn primary cta camp-cta" href={missionHref(out.nextChapterId ?? camp.campaignId, out.nextMissionId)} onClick={leaveToNext}>{R2.next(out.nextTitle ?? "")}</Link>}
                  {lost && <Link replace className="btn primary cta" href={missionHref(camp.campaignId, camp.missionId)} onClick={leave}>{R2.retry}</Link>}
                  <Link replace className={(won && out?.nextMissionId) || lost ? "btn" : "btn primary cta camp-cta"} href={campaignUrl} onClick={leave}>{C.backToCampaign}</Link>
                  {canShow && <Link className="btn quiet" href={`/recap?id=${encodeURIComponent(m.id)}&from=play`}>{R.showMatch}</Link>}
                </>
              }
            >
              <div className="missionres-k">{camp.campaignTitle} · {C.mission(camp.missionId)} · {camp.title}</div>
              {debrief && <DebriefNarration campaignId={camp.campaignId} id={debrief.id} matchId={m.id} quiet={camp.quiet} />}
              {/* In story order: what was said on the radio as the mission ended, then what happens after it (the success line may move time on). */}
              {camp.endLines.length > 0 && (
                <div className="radiolog" aria-label="Radio">
                  {camp.endLines.map((l) => <p key={l.id}><b>{l.speaker}</b> {l.text}</p>)}
                </div>
              )}
              <div className={`outcome ${won && camp.quiet ? "neutral" : tone}`} role="status">
                <span className="outcomeicon" aria-hidden="true">{won && camp.quiet ? "–" : tone === "won" ? "✓" : tone === "lost" ? "✕" : tone === "late" ? "⏱" : "■"}</span>
                <p>{won ? camp.success : res === "infected" ? R2.caught : res === "failed" ? R2.outOfTime : ""}</p>
              </div>
              {epilogue && <div className="epilogue inres">{epilogue.lines.map((l, i) => <p key={i}>{l}</p>)}</div>}
              {won && out?.firstCompletion && out.nextTitle && !campaignDone && <div className="recordline">★ {R2.unlocked(out.nextTitle)}</div>}
              {won && out?.award && <div className="recordline award">★ {R2.awardEarned(C.award[out.award])}</div>}
              {won && out?.improved && !out.firstCompletion && !out.award && <div className="recordline">★ {R2.improved(DIFFICULTY_LABEL[m.difficulty].toUpperCase())}</div>}
              {lost && <p className="muted">{R2.safe}</p>}
              {res !== "aborted" && (
                <dl className="pvstats statcells">
                  <div><dt>{R.time}</dt><dd>{fmtTime(m.elapsedS)}</dd></div>
                  <div><dt>{R.distance}</dt><dd>{fmtKm(m.distanceM)}</dd></div>
                  <div><dt>{R.avgSpeed}</dt><dd>{avg}</dd></div>
                </dl>
              )}
              {won && missionDef?.finale && (
                <details className="transcript">
                  <summary>{C.scene.transcript}</summary>
                  <div className="radiolog">
                    {sceneSteps(missionDef.finale, m.objectives?.total ?? 0).map((s, i) => (s.kind === "line" ? <p key={i}><b>{found?.campaign.speakers.find((x) => x.id === s.speaker)?.name}</b> {s.text}</p> : s.kind === "sfx" ? <p key={i} className="muted">{s.caption}</p> : null))}
                  </div>
                </details>
              )}
              {((out && !out.saved) || view.storageWarning) && <div className="muted">{R2.notSaved}</div>}
            </Modal>
          );
        }
        return (
          <Modal
            title={title}
            actions={res === "aborted" ? (
              <>
                <Link className="btn primary cta" href="/" onClick={() => session.reset()}>{R.home.toUpperCase()}</Link>
                <button className="btn" aria-label={R.playAgainLabel} onClick={() => { void session.enableCompass(); session.playAgain(); router.push("/new"); }}>{R.playAgain}</button>
              </>
            ) : (
              <>
                {canShow
                  ? <Link className="btn primary cta" href={`/recap?id=${encodeURIComponent(m.id)}&from=play`}>{R.showMatch}</Link>
                  : null}
                {/* Won or lost: two ways on, the match or the menu. Nothing else competes with the moment. */}
                <Link className={canShow ? "btn" : "btn primary cta"} href="/" onClick={() => session.reset()}>{R.home.toUpperCase()}</Link>
              </>
            )}
          >
            {line && <div className={`outcome ${tone}`} role="status">
              <span className="outcomeicon" aria-hidden="true">{tone === "won" ? "✓" : tone === "lost" ? "✕" : tone === "late" ? "⏱" : "■"}</span>
              <p>{line}</p>
            </div>}
            {record && <div className="recordline">★ {record}</div>}
            {res !== "aborted" && (
              <dl className="pvstats statcells">
                <div><dt>{R.time}</dt><dd>{fmtTime(m.elapsedS)}</dd></div>
                <div><dt>{R.distance}</dt><dd>{fmtKm(m.distanceM)}</dd></div>
                <div><dt>{R.avgSpeed}</dt><dd>{avg}</dd></div>
              </dl>
            )}
            {highlights.length > 0 && <ul className="highlights">{highlights.map((h) => <li key={h}>{h}</li>)}</ul>}
            {view.storageWarning && <div className="muted">{R.notSaved}</div>}
          </Modal>
        );
      })()}
    </div>
  );
}
