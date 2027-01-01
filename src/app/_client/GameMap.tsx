"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MapLibreMap, Marker, ScaleControl, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { viewZoom } from "@/play/camera-view";
import { bearingDeg, haversineM, type LatLon } from "@/geo/geometry";
import type { TrailGraph } from "@/geo/graph/types";
import { checkPickPoint, type MapFeature } from "@/geo/point-check";
import { BEARING_COMPASS_TAU_S, BearingSmoother } from "@/play/bearing";
import { wrap180, type FusedHeading, type HeadingSource } from "@/play/heading";
import { ZombieAnimator, type ZombieTarget } from "@/play/zombie-anim";
import { MAP_ATTRIBUTION, MAP_STYLE } from "./mapStyle";
import { ARROW_SVG, DOT_SVG, EXTRACTION_SVG, GOAL_POINTER_SVG, HOME_SVG, ZOMBIE_DIR_SVG } from "./symbols";
import { preloadZombieFaces, zombieFaceHtml } from "./zombieFaces";

const fc = (features: GeoJSON.Feature[] = []): GeoJSON.FeatureCollection => ({ type: "FeatureCollection", features });
const pt = (p: LatLon, props: Record<string, unknown> = {}): GeoJSON.Feature => ({ type: "Feature", properties: props, geometry: { type: "Point", coordinates: [p.lon, p.lat] } });
const line = (pts: LatLon[], props: Record<string, unknown> = {}): GeoJSON.Feature => ({ type: "Feature", properties: props, geometry: { type: "LineString", coordinates: pts.map((p) => [p.lon, p.lat]) } });

function circle(c: LatLon, rM: number): GeoJSON.Feature {
  const pts: [number, number][] = [];
  const dLat = rM / 111_320;
  const dLon = rM / (111_320 * Math.cos((c.lat * Math.PI) / 180));
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * 2 * Math.PI;
    pts.push([c.lon + Math.cos(a) * dLon, c.lat + Math.sin(a) * dLat]);
  }
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [pts] } };
}

/** The free map area (between the HUD bar and the controls/scale bar), in px relative to the map container, inset from its edges. */
function freeArea(map: MapLibreMap, inset: number) {
  const box = map.getContainer();
  const r = box.getBoundingClientRect();
  const shell = box.parentElement;
  const hud = shell?.querySelector(".hudbar")?.getBoundingClientRect();
  const ctl = shell?.querySelector(".controls")?.getBoundingClientRect();
  const scaleBox = box.querySelector(".maplibregl-ctrl-scale")?.getBoundingClientRect();
  const x0 = inset, x1 = r.width - inset;
  const y0 = (hud ? Math.max(0, hud.bottom - r.top) : 0) + inset;
  const y1 = Math.min(ctl ? ctl.top - r.top : r.height, scaleBox && scaleBox.height ? scaleBox.top - r.top : r.height, r.height) - inset; // above the controls and the scale bar
  return { x0, x1, y0, y1, ox: r.width / 2, oy: (y0 + y1) / 2 };
}

/**
 * Where the line from `from` (default: the middle of the free area; clamped into it) towards screen point (px, py) meets the area's edge,
 * or null when the point is inside it.
 */
function edgePoint(a: ReturnType<typeof freeArea>, px: number, py: number, from?: { x: number; y: number }): { x: number; y: number; deg: number } | null {
  if (a.y1 <= a.y0 || (px >= a.x0 && px <= a.x1 && py >= a.y0 && py <= a.y1)) return null;
  const ox = from ? Math.min(a.x1, Math.max(a.x0, from.x)) : a.ox, oy = from ? Math.min(a.y1, Math.max(a.y0, from.y)) : a.oy;
  const dx = px - ox, dy = py - oy;
  const t = Math.min(dx ? ((dx > 0 ? a.x1 : a.x0) - ox) / dx : Infinity, dy ? ((dy > 0 ? a.y1 : a.y0) - oy) / dy : Infinity);
  return { x: ox + dx * t, y: oy + dy * t, deg: (Math.atan2(dx, -dy) * 180) / Math.PI };
}

export interface MapMarker {
  id: string;
  label: string;
  lat: number;
  lon: number;
  /** "next" = aktivt mål, "done" = klarat, "todo" = kommande. */
  tone: "next" | "done" | "todo";
  /** "home" = hemkomst (hus). Utan ikon ritas en numrerad cirkel (checkpoint) eller B. */
  icon?: "home";
}

export interface GameMapProps {
  graph?: TrailGraph | null;
  routes?: { points: LatLon[]; selected: boolean; faint?: boolean; hint?: boolean }[];
  markers?: MapMarker[];
  player?: LatLon | null;
  accuracyM?: number | null;
  /** A zone to stay inside (signal transmission): a circle of `radiusM` round the goal, brighter while the hold is counting. */
  zone?: { center: LatLon; radiusM: number; active: boolean } | null;
  start?: LatLon | null;
  /** Auktoritativa zombiepositioner (kant + sträcka). Kartan animerar mjukt längs kantgeometrin mellan uppdateringarna. */
  zombies?: ZombieTarget[];
  /** Pausad match: zombier står still och animationsloopen vilar. */
  frozen?: boolean;
  /** Spelarens färdriktning (0–360) eller null. Ren presentation. */
  heading?: number | null;
  /** Track Up: kartan roteras så att färdriktningen pekar uppåt. Annars North Up. */
  trackUp?: boolean;
  /** Läser aktuell riktning varje bildruta (kompassen ändras oftare än vyn uppdateras). Utan den används `heading`. */
  getHeading?: () => FusedHeading;
  /** Startzoom (standard 15). Ändras aldrig automatiskt efteråt. */
  zoom?: number;
  extraction?: LatLon | null;
  /** The way out is a door (campaign), not a helicopter: another symbol and word. */
  extractionDoor?: string;
  /** Nästa mål (checkpoint, hem, B eller extraction). Ligger det utanför kartbilden pekar en diskret pil i kanten mot det. */
  pointTo?: LatLon | null;
  /** In the game: the home marker steps back (smaller, faded) while the player stands on it. Off in the preview, where home must stand out. */
  homeStepsBack?: boolean;
  /** Skalstock längst ner till vänster (sätts vid start). */
  scale?: boolean;
  /** Följ spelaren (game view: AUTO on). Any touch on the map then hands it to the player at once: `onUserMove` is called and the game stops moving the camera. */
  follow?: boolean;
  /** Game view: player centred, zoom fitted so that `viewAheadM` (`viewCloseAheadM` when `viewClose`) is visible ahead of and behind the player (top/bottom edge). */
  viewAheadM?: number;
  viewCloseAheadM?: number;
  /** Close view: at least this many metres visible to each side of the player (Bike: a zombie coming from the side is seen). */
  viewCloseSideM?: number;
  /** A small red dot at the edge of the free map area towards each zombie outside it (or under the HUD or the controls). */
  zombieEdgeDots?: boolean;
  /** Zoomed in on the surroundings (zombie or goal near) instead of the wide view. */
  viewClose?: boolean;
  /** Game view: the player's height on the screen as a fraction from the top (standard 0.5 = middle). */
  viewPlayerY?: number;
  fit?: LatLon[] | null;
  /**
   * Parts of the map covered by other UI (px from the map's top and bottom edge), read when fitting so every `fit` point lands in the
   * visible part. Without it a fixed margin is used.
   */
  fitInsets?: () => { top: number; bottom: number; right?: number };
  /** Change it to fit again (e.g. the panel over the map changed height). Ignored once the player has moved or zoomed the map. */
  refitKey?: string | number;
  onUserMove?: () => void;
  /** Tryck på kartan (t.ex. för att välja A/B). */
  onPick?: (p: LatLon) => void;
  /** Kontrollera tryckta punkter mot kartans vatten, byggnader, större vägar och järnväg innan `onPick` anropas (se geo/point-check.ts). */
  validatePick?: boolean;
  /** En tryckt punkt avvisades av kontrollen (texten kan visas för spelaren). `onPick` anropas inte. */
  onPickRejected?: (message: string) => void;
  onError?: (what: string) => void;
  /** Fiendesymbol (markup) per fiende-id. Utelämnad = vuxenappens zombie, ett ansikte ur zombieFaces.ts. Läses när fienden först ritas. */
  enemySvg?: (id: string) => string;
  /** Bakgrundskartans stil. Utelämnad = MAP_STYLE. Läses när kartan skapas. */
  mapStyle?: StyleSpecification;
}

// Next goal blue, reached green, upcoming neutral grey (field test: the goal to head for and a taken checkpoint must not look alike).
// Colours keep one meaning each (as on an aircraft's navigation display): magenta = the goal to head for now, green = reached,
// slate = later; red is kept for danger (zombies close), so a goal is never mistaken for a threat or for the player's blue arrow.
const TONE = { next: "#c026d3", done: "#16a34a", todo: "#475569" } as const;
/** Zombie threat levels on the map: within NEAR_M red and larger, chasing amber, beyond FAR_M dimmed (with magnet hunting nearly all chase). */
const ZOMBIE_NEAR_M = 100;
/** The player is "at" the home marker within this distance (m). */
const AT_HOME_M = 30;
const ZOMBIE_FAR_M = 600;
/** Closing or opening: the distance has changed by more than this (m) over the last CLOSING_WINDOW_MS. */
const CLOSING_M = 2; // a zombie crossing terrain at half speed (0.6–0.9 m/s on foot) must still show as closing in
const CLOSING_WINDOW_MS = 4000;
/** The drawn player position reaches a new fix with this time constant (s): at one fix a second the marker moves evenly, about half a second behind. */
const PLAYER_GLIDE_S = 0.45;
/** A fix this far (m) from the drawn position is taken at once instead of glided to. */
const PLAYER_SNAP_M = 120;

export default function GameMap(props: GameMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [loaded, setLoaded] = useState(false);
  const markersRef = useRef<Marker[]>([]);
  const propsRef = useRef(props);
  propsRef.current = props;
  // The player has taken the map (touched it while following): from that moment no code moves the camera, until `follow` is turned on again.
  // Set synchronously in the input listener, before the gesture starts: every camera move (jumpTo/easeTo/setBearing) cancels MapLibre's gesture
  // handlers, which is what made pinch and pan feel unresponsive (the follow and rotation updates kept cancelling them).
  const manual = useRef(false);
  const smoother = useRef(new BearingSmoother(0));
  // Where the player is drawn: eased towards the latest fix every frame, so the marker and the following map glide instead of jumping
  // once a second. A first fix, or one far from where the marker is (GPS correction, restored match), is taken at once.
  const shown = useRef<LatLon | null>(null);

  useEffect(() => {
    if (!el.current) return;
    setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
    const c = propsRef.current.player ?? propsRef.current.start ?? { lat: 59.38, lon: 13.5 };
    const map = new MapLibreMap({ container: el.current, style: propsRef.current.mapStyle ?? MAP_STYLE, center: [c.lon, c.lat], zoom: propsRef.current.zoom ?? 15, minZoom: 10, maxZoom: 18, attributionControl: false, dragRotate: false, pitchWithRotate: false, fadeDuration: 0, maxTileCacheSize: 40, pixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
    mapRef.current = map;
    if (!propsRef.current.enemySvg) preloadZombieFaces();
    map.touchZoomRotate.disableRotation();
    if (propsRef.current.scale) map.addControl(new ScaleControl({ maxWidth: 90, unit: "metric" }), "bottom-left");
    const takeOver = () => {
      if (!propsRef.current.follow || manual.current) return;
      manual.current = true;
      propsRef.current.onUserMove?.();
    };
    const canvas = map.getCanvasContainer();
    for (const ev of ["wheel", "touchstart", "pointerdown", "mousedown", "dblclick", "keydown"]) canvas.addEventListener(ev, takeOver, { passive: true, capture: true });
    map.on("zoomend", () => { if (el.current) el.current.dataset.zoom = map.getZoom().toFixed(2); });
    map.on("click", (e) => {
      const p = { lat: e.lngLat.lat, lon: e.lngLat.lng };
      if (propsRef.current.validatePick) {
        // Bara inlästa kartrutor finns att fråga; saknas de (offline) godkänns punkten.
        const feats = (["water", "building", "transportation"] as const).flatMap((sourceLayer) => map.querySourceFeatures("omt", { sourceLayer }) as unknown as MapFeature[]);
        const problem = checkPickPoint(feats, p);
        if (problem) { propsRef.current.onPickRejected?.(problem.message); return; }
      }
      propsRef.current.onPick?.(p);
    });
    let tileErrors = 0;
    map.on("error", (e) => {
      // Kartbilden är en bonus: tappas tiles (offline/begränsning) fortsätter spelet på det egna nätet. Logga bara de första felen.
      if (tileErrors++ < 3) propsRef.current.onError?.(String((e as unknown as { error?: { message?: string } }).error?.message ?? "map error"));
    });
    map.on("load", () => {
      map.addSource("net", { type: "geojson", data: fc() });
      map.addLayer({ id: "net", type: "line", source: "net", paint: { "line-color": "#64748b", "line-width": 1.8, "line-opacity": 0.85 } });
      map.addSource("routes", { type: "geojson", data: fc() });
      map.addLayer({ id: "routes-faint", type: "line", source: "routes", filter: ["==", ["get", "faint"], true], paint: { "line-color": "#e2e8f0", "line-width": 2, "line-opacity": 0.4, "line-dasharray": [2, 3] } });
      // Checkpoints: a thin goal-coloured line start → 1 → 2 → … → home, only a hint of where the next one lies.
      map.addLayer({ id: "routes-hint", type: "line", source: "routes", filter: ["==", ["get", "hint"], true], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#c026d3", "line-width": 1.6, "line-opacity": 0.7 } });
      map.addLayer({ id: "routes", type: "line", source: "routes", filter: ["all", ["!=", ["get", "faint"], true], ["!=", ["get", "hint"], true]], paint: { "line-color": ["case", ["get", "sel"], "#22d3ee", "#64748b"], "line-width": ["case", ["get", "sel"], 5, 2.5], "line-opacity": ["case", ["get", "sel"], 0.95, 0.5] } });
      // A goal's zone (signal transmission): where the player has to stay, drawn under the player and the zombies.
      map.addSource("zone", { type: "geojson", data: fc() });
      map.addLayer({ id: "zone", type: "fill", source: "zone", paint: { "fill-color": ["case", ["get", "active"], "#a3e635", "#22d3ee"], "fill-opacity": ["case", ["get", "active"], 0.2, 0.1] } });
      map.addLayer({ id: "zone-edge", type: "line", source: "zone", paint: { "line-color": ["case", ["get", "active"], "#a3e635", "#22d3ee"], "line-width": 2, "line-opacity": 0.85, "line-dasharray": [3, 2] } });
      map.addSource("acc", { type: "geojson", data: fc() });
      map.addLayer({ id: "acc", type: "fill", source: "acc", paint: { "fill-color": "#3b82f6", "fill-opacity": 0.15 } });
      map.addSource("start", { type: "geojson", data: fc() });
      map.addLayer({ id: "start", type: "circle", source: "start", paint: { "circle-radius": 7, "circle-color": "#0b0f14", "circle-stroke-color": "#e6edf3", "circle-stroke-width": 2.5 } });
      setLoaded(true);
    });
    // Svart karta: iOS kan tappa ritytan när appen varit i bakgrunden eller när behållaren hade storlek 0 vid start. Rita om vid återkomst och vid storleksändring,
    // och försök läsa in kartstilen igen om den inte kommit inom 8 s (nätverkshack vid start).
    const repaint = () => { if (!document.hidden) { map.resize(); map.triggerRepaint(); } };
    document.addEventListener("visibilitychange", repaint);
    const ro = typeof ResizeObserver !== "undefined" && el.current ? new ResizeObserver(() => map.resize()) : null;
    if (ro && el.current) ro.observe(el.current);
    let retries = 0;
    const watchdog = setInterval(() => {
      if (map.isStyleLoaded() || retries >= 2) { clearInterval(watchdog); return; }
      retries++;
      propsRef.current.onError?.("map style timeout, retrying");
      map.setStyle(MAP_STYLE);
    }, 8000);
    map.on("load", () => clearInterval(watchdog));
    return () => { clearInterval(watchdog); ro?.disconnect(); document.removeEventListener("visibilitychange", repaint); markersRef.current.forEach((m) => m.remove()); map.remove(); mapRef.current = null; setLoaded(false); };
  }, []);

  const src = (id: string, data: GeoJSON.FeatureCollection) => (mapRef.current?.getSource(id) as GeoJSONSource | undefined)?.setData(data);

  const { graph, routes, markers, player, accuracyM, start, zombies, extraction, pointTo, follow, fit, frozen, viewAheadM, viewCloseAheadM, viewCloseSideM, viewClose, viewPlayerY } = props;
  const zone = props.zone ?? null;
  useEffect(() => {
    if (!loaded) return;
    src("zone", fc(zone ? [{ ...circle(zone.center, zone.radiusM), properties: { active: zone.active } }] : []));
  }, [loaded, zone?.center.lat, zone?.center.lon, zone?.radiusM, zone?.active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loaded) src("net", fc(graph ? [...graph.edges.values()].filter((e) => !e.offtrail).map((e) => line(e.geometry)) : [])); }, [loaded, graph]);
  useEffect(() => { if (loaded) src("routes", fc((routes ?? []).map((r) => line(r.points, { sel: r.selected, faint: !!r.faint, hint: !!r.hint })))); }, [loaded, routes]);
  useEffect(() => { if (loaded) src("start", fc(start ? [pt(start)] : [])); }, [loaded, start]);
  // Extraction: egen flaggikon (inte samma som hem eller checkpoint).
  const extractionMarker = useRef<Marker | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!loaded || !map) return;
    extractionMarker.current?.remove();
    extractionMarker.current = null;
    if (!extraction) return;
    const d = document.createElement("div");
    d.className = "goalmark";
    d.setAttribute("role", "img");
    d.setAttribute("aria-label", props.extractionDoor ?? "Extraction point (helicopter)");
    d.innerHTML = props.extractionDoor ? `${HOME_SVG}<span class="goallabel">${props.extractionDoor}</span>` : `${EXTRACTION_SVG}<span class="goallabel">EXIT</span>`;
    extractionMarker.current = new Marker({ element: d }).setLngLat([extraction.lon, extraction.lat]).addTo(map);
    return () => { extractionMarker.current?.remove(); extractionMarker.current = null; };
  }, [loaded, extraction, props.extractionDoor]);
  // Pil mot nästa mål när det ligger utanför bild: placeras i kanten av den fria kartytan (mellan HUD:en och knappraden) på linjen från ytans mitt mot målet.
  useEffect(() => {
    const map = mapRef.current;
    if (!loaded || !map || !pointTo) return;
    const target: [number, number] = [pointTo.lon, pointTo.lat];
    const d = document.createElement("div");
    d.className = "goalptr";
    d.innerHTML = GOAL_POINTER_SVG;
    const box = map.getContainer();
    box.appendChild(d);
    const update = () => {
      const p = map.project(target);
      const e = edgePoint(freeArea(map, 22), p.x, p.y);
      if (!e) { d.style.opacity = "0"; return; }
      d.style.opacity = "1";
      d.style.transform = `translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px) translate(-50%, -50%) rotate(${e.deg.toFixed(1)}deg)`;
    };
    update();
    map.on("render", update);
    window.addEventListener("resize", update);
    return () => { map.off("render", update); window.removeEventListener("resize", update); d.remove(); };
  }, [loaded, pointTo?.lat, pointTo?.lon]); // eslint-disable-line react-hooks/exhaustive-deps
  // --- Spelarmarkör (riktningspil) och Track Up ---
  const playerEl = useRef<HTMLDivElement | null>(null);
  const playerMarker = useRef<Marker | null>(null);
  const bearingRef = useRef(0); // aktuell kartrotation (grader, utrullad)
  const wasFollowing = useRef(true);
  const lastClose = useRef(false);
  // Following turned on again (AUTO tapped): the game takes the camera back. Declared before the follow effect so that it eases back at once.
  const followProp = useRef(follow);
  useEffect(() => {
    if (follow && !followProp.current) { manual.current = false; smoother.current = new BearingSmoother(mapRef.current?.getBearing() ?? 0); }
    if (!follow) wasFollowing.current = false;
    followProp.current = follow;
  }, [follow]);
  useEffect(() => {
    const map = mapRef.current;
    if (!loaded || !map) return;
    const el = document.createElement("div");
    el.className = "pmark";
    // Ovanför hem, checkpoints och extraction (som läggs till senare och annars hamnar ovanpå spelaren vid start); zombier ligger överst.
    el.style.zIndex = "2";
    el.innerHTML = `<div class="arrow">${ARROW_SVG}</div><div class="dot">${DOT_SVG}</div>`;
    playerEl.current = el;
    playerMarker.current = new Marker({ element: el, rotationAlignment: "viewport", pitchAlignment: "viewport" });
    return () => { playerMarker.current?.remove(); playerMarker.current = null; };
  }, [loaded]);
  useEffect(() => {
    const map = mapRef.current;
    const m = playerMarker.current;
    if (!loaded || !map) return;
    src("acc", fc(player && accuracyM ? [circle(player, accuracyM)] : []));
    if (!m || !playerEl.current) return;
    if (!player) { m.remove(); shown.current = null; return; }
    if (!shown.current || frozen || haversineM(shown.current, player) > PLAYER_SNAP_M) shown.current = { lat: player.lat, lon: player.lon };
    const at = shown.current;
    m.setLngLat([at.lon, at.lat]);
    if (!m.getElement().isConnected) m.addTo(map);
    const bearing = smoother.current.value;
    if (follow && !manual.current) {
      const h = map.getContainer().clientHeight;
      const cam: { center: [number, number]; bearing: number; padding: { top: number; bottom: number; left: number; right: number }; zoom?: number } = { center: [at.lon, at.lat], bearing, padding: { top: Math.round(h * 0.3), bottom: 0, left: 0, right: 0 } };
      let returning = false;
      if (viewAheadM !== undefined) {
        // Player at viewPlayerY of the height (padding moves the map centre); zoom so that viewAheadM fits between the player and the top edge.
        const y = Math.min(0.8, Math.max(0.2, viewPlayerY ?? 0.5));
        cam.padding = { top: Math.round(Math.max(0, 2 * y - 1) * h), bottom: Math.round(Math.max(0, 1 - 2 * y) * h), left: 0, right: 0 };
        cam.zoom = viewZoom(player.lat, h, viewClose ? (viewCloseAheadM ?? viewAheadM) : viewAheadM, y);
        // Close view with a side width: zoom out further if needed, so that much is visible to the left and right of the player.
        if (viewClose && viewCloseSideM) cam.zoom = Math.min(cam.zoom, viewZoom(player.lat, map.getContainer().clientWidth, viewCloseSideM, 0.5));
        // Coming back to AUTO, or switching between the wide and the close view: ease smoothly.
        returning = !wasFollowing.current || lastClose.current !== !!viewClose;
        lastClose.current = !!viewClose;
      }
      wasFollowing.current = true;
      // Rotationen sköts av egen bildrutesloop (mjuk, utan fördröjning); här flyttas bara kartan till spelaren. En GPS-fix = ett hopp.
      if (returning) map.easeTo({ ...cam, duration: 700, essential: true });
      else map.jumpTo(cam);
    }
    if (el.current) el.current.dataset.zoom = map.getZoom().toFixed(2);
  }, [loaded, player, accuracyM, follow, frozen, viewAheadM, viewCloseAheadM, viewClose, viewPlayerY]);
  // Rotation och pil: en enda bildrutesloop (högst ~30 Hz) som läser riktningen direkt och mjukar den. Kartan ritas bara om medan den roterar.
  useEffect(() => {
    if (!loaded) return;
    let raf = 0;
    let last = performance.now();
    let arrow = 0; // direction of travel (world degrees, eased)
    let arrowShown = 0; // its angle on the screen (unwrapped, so CSS never turns it the long way round)
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const P = propsRef.current;
      const h: FusedHeading = P.getHeading ? P.getHeading() : { deg: P.heading ?? null, source: "gps" as HeadingSource, courseDeg: P.heading ?? null };
      // The compass turning the map runs at the full frame rate so the map turns with the phone; otherwise 30 fps is plenty.
      const compassDrives = h.source === "compass" && !!P.trackUp && !!P.follow && !manual.current;
      if (!compassDrives && now - last < 33) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const map = mapRef.current;
      const sm = smoother.current;
      if (!map) return;
      // Glide the drawn position towards the latest fix (time constant PLAYER_GLIDE_S); done when within a few centimetres.
      const target = P.player, at = shown.current;
      let moved = false;
      if (target && at && (Math.abs(target.lat - at.lat) > 2e-7 || Math.abs(target.lon - at.lon) > 4e-7)) {
        const k = P.frozen ? 1 : 1 - Math.exp(-dt / PLAYER_GLIDE_S);
        at.lat += (target.lat - at.lat) * k;
        at.lon += (target.lon - at.lon) * k;
        playerMarker.current?.setLngLat([at.lon, at.lat]);
        moved = true;
      }
      if (P.follow && !manual.current) {
        // Mål: Track Up följer riktningen (kompass med litet dödband mot darrning), North Up ligger fast på 0°. Okänd riktning: kartan står kvar.
        if (P.trackUp) {
          if (h.deg != null && Math.abs(wrap180(h.deg - sm.target)) >= (h.source === "compass" ? 0.3 : 0.5)) sm.setTarget(h.deg);
        } else sm.setTarget(0);
        const turned = sm.step(dt, compassDrives ? BEARING_COMPASS_TAU_S : undefined);
        // The map follows the drawn position. While it eases between the wide and the close view, only a turn may cut in (as before).
        if (turned || (moved && !map.isMoving())) {
          const c = shown.current ?? P.player;
          if (c) map.jumpTo({ bearing: sm.value, center: [c.lon, c.lat] });
          else map.setBearing(sm.value);
        }
        bearingRef.current = sm.value;
      } else bearingRef.current = map.getBearing(); // the player (or nobody) holds the map: never touch the camera, only follow its rotation for the arrows
      // The arrow shows the direction of travel relative to the screen (≈ 0° in Track Up when the phone points the way you go; to the side
      // when you look to the side). Eased so a new GPS course (about once a second) turns it instead of jumping. No known direction: a neutral dot.
      const el0 = playerEl.current;
      const course = h.courseDeg ?? h.deg;
      if (el0) {
        el0.classList.toggle("has-heading", course != null);
        if (course != null) {
          // Eased in map (world) terms, then turned with the map at once: turning the phone turns the arrow exactly as much as the map.
          arrow += wrap180(course - arrow) * (1 - Math.exp(-dt / 0.15));
          const rel = arrowShown + wrap180(arrow - bearingRef.current - arrowShown);
          arrowShown = rel;
          (el0.querySelector(".arrow") as HTMLElement).style.transform = `rotate(${rel.toFixed(1)}deg)`;
        }
      }
      if (el.current) el.current.dataset.bearing = String(Math.round(bearingRef.current));
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [loaded]);

  // --- Zombier: en enda rAF-loop som animerar mellan motorns uppdateringar ---
  const animRef = useRef<ZombieAnimator | null>(null);
  const zMarkers = useRef(new Map<string, { m: Marker; el: HTMLDivElement; dir: HTMLElement; label: HTMLElement; lat: number; lon: number; text: string; chasing: boolean }>());
  const loopRef = useRef<{ raf: number; running: boolean; last: number }>({ raf: 0, running: false, last: 0 });
  const frozenRef = useRef(false);
  const closingHist = useRef(new Map<string, { t: number; d: number }[]>());
  frozenRef.current = !!frozen;
  const drawZombies = () => {
    const map = mapRef.current;
    const a = animRef.current;
    if (!map || !a) return;
    const frames = a.frames();
    const live = new Set<string>();
    const underWay = zMarkers.current.size > 0; // not the first zombies of the match
    for (const f of frames) {
      live.add(f.id);
      let z = zMarkers.current.get(f.id);
      if (!z) {
        const el = document.createElement("div");
        el.className = underWay ? "zmark znew" : "zmark"; // a new infected swells into view (globals.css)
        el.style.zIndex = "3";
        el.innerHTML = `${propsRef.current.enemySvg?.(f.id) ?? zombieFaceHtml(f.id)}<span class="zdir">${ZOMBIE_DIR_SVG}</span><span class="zlabel"></span>`;
        z = { m: new Marker({ element: el, rotationAlignment: "viewport", pitchAlignment: "viewport" }).setLngLat([f.lon, f.lat]).addTo(map), el, dir: el.querySelector(".zdir") as HTMLElement, label: el.querySelector(".zlabel") as HTMLElement, lat: f.lat, lon: f.lon, text: "", chasing: f.chasing };
        zMarkers.current.set(f.id, z);
      } else if (Math.abs(z.lat - f.lat) > 1e-8 || Math.abs(z.lon - f.lon) > 1e-8) {
        z.m.setLngLat([f.lon, f.lat]);
        z.lat = f.lat; z.lon = f.lon;
      }
      z.el.classList.toggle("chase", f.chasing);
      z.el.classList.toggle("searching", f.searching && !f.chasing);
      // The moment it starts chasing (it has seen the player): one short flash, not a lasting effect. Not for a zombie that appears chasing.
      if (f.chasing && !z.chasing) { z.el.classList.remove("spotted"); void z.el.offsetWidth; z.el.classList.add("spotted"); }
      else if (!f.chasing) z.el.classList.remove("spotted");
      z.chasing = f.chasing;
      z.el.classList.toggle("sprint", f.sprinting);
      const me0 = propsRef.current.player;
      const dz = me0 ? haversineM(f, me0) : Infinity;
      z.el.classList.toggle("near", dz <= ZOMBIE_NEAR_M);
      z.el.classList.toggle("far", dz > ZOMBIE_FAR_M);
      // Rörelsepil: tydlig rörelse även på låg zoom (zombier går ~1 m/s, bara någon pixel i sekunden). Vinkel relativt skärmen.
      if (f.bearing === null) z.dir.style.opacity = "0";
      else { z.dir.style.opacity = "1"; z.dir.style.transform = `rotate(${f.bearing - bearingRef.current}deg) translateY(var(--zdir-r, -24px))`; }
    }
    // Avståndsetikett vid de tre zombier som är närmast spelaren, placerad åt spelarens håll (relativt skärmen).
    const me = propsRef.current.player;
    const near = new Set<string>();
    if (me) frames.map((f) => ({ id: f.id, d: haversineM(f, me) })).sort((a, b) => a.d - b.d).slice(0, 3).forEach((x) => near.add(x.id));
    for (const f of frames) {
      const z = zMarkers.current.get(f.id);
      if (!z) continue;
      if (!me || !near.has(f.id)) { if (z.text !== "") { z.label.style.opacity = "0"; z.text = ""; } continue; }
      const d = haversineM(f, me);
      const text = d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d / (d < 100 ? 1 : 5)) * (d < 100 ? 1 : 5)} m`;
      if (text !== z.text) { z.label.textContent = text; z.text = text; }
      // Closing or opening (the question the player has: is it coming for me?), from the distance a few seconds ago.
      const now = performance.now();
      const h = (closingHist.current.get(f.id) ?? []).filter((x) => now - x.t <= CLOSING_WINDOW_MS);
      if (!h.length || now - h[h.length - 1].t > 250) h.push({ t: now, d });
      closingHist.current.set(f.id, h);
      const change = d - h[0].d;
      z.label.classList.toggle("closing", now - h[0].t > 1000 && change < -CLOSING_M);
      z.label.classList.toggle("opening", now - h[0].t > 1000 && change > CLOSING_M);
      const a = ((bearingDeg(f, me) - bearingRef.current) * Math.PI) / 180;
      z.label.style.opacity = "1";
      z.label.style.transform = `translate(-50%, -50%) translate(${(Math.sin(a) * 40).toFixed(1)}px, ${(-Math.cos(a) * 40).toFixed(1)}px)`;
    }
    for (const [id, z] of zMarkers.current) if (!live.has(id)) { z.m.remove(); zMarkers.current.delete(id); closingHist.current.delete(id); }
    framesRef.current = frames;
    drawEdgeDots();
  };
  // Edge dots: one per zombie outside the free map area, on the line from the player towards it. Redrawn when the zombies move (the
  // loop above) and when the camera moves (map render).
  const framesRef = useRef<{ id: string; lat: number; lon: number }[]>([]);
  const edgeDots = useRef(new Map<string, HTMLDivElement>());
  const drawEdgeDots = () => {
    const map = mapRef.current;
    const dots = edgeDots.current;
    const area = map && propsRef.current.zombieEdgeDots ? freeArea(map, 10) : null;
    const me = propsRef.current.player;
    const from = area && me ? map!.project([me.lon, me.lat]) : undefined;
    const seen = new Set<string>();
    if (area) for (const f of framesRef.current) {
      const p = map!.project([f.lon, f.lat]);
      const e = edgePoint(area, p.x, p.y, from);
      if (!e) continue;
      seen.add(f.id);
      let d = dots.get(f.id);
      if (!d) {
        d = document.createElement("div");
        d.className = "zedge";
        map!.getContainer().appendChild(d);
        dots.set(f.id, d);
      }
      d.style.transform = `translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px) translate(-50%, -50%)`;
    }
    for (const [id, d] of dots) if (!seen.has(id)) { d.remove(); dots.delete(id); }
  };
  useEffect(() => {
    const map = mapRef.current;
    if (!loaded || !map) return;
    map.on("render", drawEdgeDots);
    drawEdgeDots();
    return () => { map.off("render", drawEdgeDots); edgeDots.current.forEach((d) => d.remove()); edgeDots.current.clear(); };
  }, [loaded, props.zombieEdgeDots]); // eslint-disable-line react-hooks/exhaustive-deps
  const ensureLoop = () => {
    const L = loopRef.current;
    if (L.running) return;
    L.running = true;
    L.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.25, (now - L.last) / 1000);
      L.last = now;
      // Ingen animation i bakgrunden eller när matchen är pausad: loopen vilar tills nästa uppdatering.
      if (document.hidden || frozenRef.current || !animRef.current) { L.running = false; return; }
      animRef.current.step(dt);
      drawZombies();
      L.raf = requestAnimationFrame(frame);
    };
    L.raf = requestAnimationFrame(frame);
  };
  useEffect(() => {
    if (!loaded || !graph) return;
    animRef.current = new ZombieAnimator(graph);
    return () => { cancelAnimationFrame(loopRef.current.raf); loopRef.current.running = false; animRef.current = null; zMarkers.current.forEach((z) => z.m.remove()); zMarkers.current.clear(); framesRef.current = []; drawEdgeDots(); };
  }, [loaded, graph]);
  useEffect(() => {
    if (!animRef.current) return;
    animRef.current.setTargets(zombies ?? []);
    drawZombies();
    if (!frozen) ensureLoop();
  }, [zombies, frozen, loaded, graph]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const vis = () => { if (!document.hidden && !frozenRef.current) ensureLoop(); };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const map = mapRef.current;
    if (!loaded || !map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = (markers ?? []).map((m) => {
      const d = document.createElement("div");
      if (m.icon === "home") {
        d.className = `goalmark home ${m.tone}`;
        d.setAttribute("role", "img");
        d.setAttribute("aria-label", "Home");
        d.innerHTML = `${HOME_SVG}<span class="goallabel">HOME</span>`;
        return new Marker({ element: d }).setLngLat([m.lon, m.lat]).addTo(map);
      }
      d.textContent = m.label;
      d.setAttribute("aria-label", `Objective ${m.label}`);
      d.style.cssText = `width:28px;height:28px;border-radius:50%;background:${TONE[m.tone]};color:#fff;font:700 14px system-ui;display:flex;align-items:center;justify-content:center;border:2px solid #fff;${m.tone === "next" ? "box-shadow:0 0 0 4px #c026d366;" : ""}`;
      return new Marker({ element: d }).setLngLat([m.lon, m.lat]).addTo(map);
    });
  }, [loaded, markers]);
  // Standing at home (the start): the home marker steps back (smaller, faded, no label) so the player's arrow is not read as part of it.
  useEffect(() => {
    if (!player || !props.homeStepsBack) return;
    for (const mk of markersRef.current) {
      const el = mk.getElement();
      if (!el.classList.contains("home")) continue;
      const ll = mk.getLngLat();
      el.classList.toggle("atplayer", haversineM(player, { lat: ll.lat, lon: ll.lng }) <= AT_HOME_M);
    }
  }, [player, markers, loaded, props.homeStepsBack]);
  // Fit the given points into the visible part of the map: once per set of points, again when the covered parts change (panel opened,
  // screen turned), but never after the player has panned or zoomed, so the map is theirs once they touch it.
  const fitKey = fit && fit.length ? fit.map((p) => `${p.lat.toFixed(6)},${p.lon.toFixed(6)}`).join(";") : "";
  const userMoved = useRef(false);
  const lastFitKey = useRef("");
  const doFit = useRef<() => void>(() => undefined);
  doFit.current = () => {
    const map = mapRef.current;
    const pts = propsRef.current.fit;
    if (!map || !pts || !pts.length) return;
    const h = map.getContainer().clientHeight, w = map.getContainer().clientWidth;
    const ins = propsRef.current.fitInsets?.() ?? { top: 70 - 36, bottom: 260 - 36 };
    const m = 36; // room for a marker (and its label) at the edge
    let top = Math.max(0, ins.top) + m, bottom = Math.max(0, ins.bottom) + m;
    const room = h - 80; // always keep at least 80 px of map for the points
    if (top + bottom > room) { const k = Math.max(0, room) / (top + bottom); top *= k; bottom *= k; }
    let left = m, right = Math.max(0, ins.right ?? 0) + m;
    const wroom = w - 80;
    if (left + right > wroom) { const k = Math.max(0, wroom) / (left + right); left *= k; right *= k; }
    const lons = pts.map((p) => p.lon), lats = pts.map((p) => p.lat);
    map.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: { top, bottom, left, right }, duration: 0, maxZoom: 17 });
  };
  useEffect(() => {
    const map = mapRef.current;
    if (!loaded || !map) return;
    // A gesture (drag, pinch, wheel) has an original event; our own fitBounds does not.
    const onMove = (e: { originalEvent?: unknown }) => { if (e.originalEvent) userMoved.current = true; };
    map.on("movestart", onMove);
    map.on("zoomstart", onMove);
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => { if (timer) clearTimeout(timer); timer = setTimeout(() => { if (!userMoved.current) doFit.current(); }, 150); };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => { map.off("movestart", onMove); map.off("zoomstart", onMove); window.removeEventListener("resize", onResize); window.removeEventListener("orientationchange", onResize); if (timer) clearTimeout(timer); };
  }, [loaded]);
  useEffect(() => {
    if (!loaded || !fitKey) return;
    if (fitKey !== lastFitKey.current) { lastFitKey.current = fitKey; userMoved.current = false; doFit.current(); }
  }, [loaded, fitKey]);
  useEffect(() => {
    if (loaded && fitKey && !userMoved.current) doFit.current();
  }, [props.refitKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div ref={el} className="map-canvas" data-testid="map" data-loaded={loaded} />
      <a className="attrib" href={MAP_ATTRIBUTION.href} target="_blank" rel="noreferrer">{MAP_ATTRIBUTION.text}</a>
    </>
  );
}
