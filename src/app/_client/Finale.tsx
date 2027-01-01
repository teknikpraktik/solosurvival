"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { runScene, sceneSteps, type SceneView } from "@/campaign/scene";
import type { Scene } from "@/campaign/types";
import { matchAudio } from "./audio";
import { t } from "./strings";

/**
 * A mission's closing scene, over the whole screen, before the result: what is said and heard, in order, with its text. SKIP is always
 * there; the result has already been saved. Nothing else is on the screen while it plays (no statistics, no buttons to press).
 */
export function Finale({ campaignId, scene, goals, speakers, image, position, onDone }: {
  campaignId: string; scene: Scene; goals: number; speakers: readonly { id: string; name: string }[]; image: string; position?: string; onDone: () => void;
}) {
  const [view, setView] = useState<SceneView>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const skip = useRef<() => void>(() => undefined);
  const steps = useMemo(() => sceneSteps(scene, goals), [scene, goals]);

  useEffect(() => {
    let stopped = false;
    let hides = 0;
    const timers = new Set<() => void>();
    const wake = new Set<() => void>();
    const vis = () => {
      if (document.hidden) hides++;
      else { for (const w of [...wake]) w(); wake.clear(); }
    };
    document.addEventListener("visibilitychange", vis);
    const audio = matchAudio();
    const stop = () => {
      if (stopped) return;
      stopped = true;
      for (const end of [...timers]) end();
      for (const w of [...wake]) w();
      audio.scene.stop();
    };
    const finish = () => { audio.sceneDone(); done.current(); };
    skip.current = () => { stop(); finish(); };
    void runScene(steps, {
      show: (v) => { if (!stopped) setView(v); },
      wait: (ms) => new Promise((r) => {
        if (stopped) { r(); return; }
        const end = () => { clearTimeout(h); timers.delete(end); r(); };
        const h = setTimeout(end, ms);
        timers.add(end);
      }),
      playLine: (l) => audio.scene.line(campaignId, l),
      playSfx: (id) => audio.scene.sfx(id),
      under: (id) => audio.scene.under(id),
      visible: () => (stopped || !document.hidden ? Promise.resolve() : new Promise((r) => wake.add(r))),
      interruptions: () => hides,
      stopped: () => stopped,
    }).then((whole) => { if (whole && !stopped) finish(); });
    return () => { document.removeEventListener("visibilitychange", vis); stop(); };
  }, [steps, campaignId]);

  const line = view?.kind === "line" ? view.line : null;
  return (
    <div className="finale" role="dialog" aria-label={t().campaign.scene.label} data-source={line?.source ?? "radio"}>
      <div className="finale-bg" aria-hidden="true" style={{ backgroundImage: `url(${image})`, backgroundPosition: position }} />
      <div className="finale-text" aria-live="polite">
        {line && (
          <p className="finale-line" key={line.id}>
            <span className="finale-who">{speakers.find((s) => s.id === line.speaker)?.name}{line.source === "recording" ? ` · ${t().campaign.scene.recording}` : ""}</span>
            <span>{line.text}</span>
          </p>
        )}
        {view?.kind === "caption" && <p className="finale-caption" key={view.text}>{view.text}</p>}
        {view?.kind === "card" && <div className="finale-card" key="card">{view.lines.map((l, i) => <b key={i}>{l}</b>)}</div>}
      </div>
      <button type="button" className="finale-skip" onClick={() => skip.current()}>{t().campaign.scene.skip}</button>
    </div>
  );
}
