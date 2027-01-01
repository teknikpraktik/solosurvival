/* Placeholder sound effects for the campaign's scenes, made locally with ffmpeg (free, no service): npm run campaign:sfx
 *
 * They are simple on purpose: enough to hear a scene's rhythm and test that it plays. A file is only written when it is missing, so a
 * produced sound put in its place is never overwritten (--force writes all of them again). */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const dir = path.join(import.meta.dirname, "..", "public", "campaign", "sfx");
mkdirSync(dir, { recursive: true });

/** One blow on metal: a short thud with a few inharmonic partials ringing on. */
const blow = (at: number, f: number, gain: number, ring: number) =>
  `(gte(t,${at}))*${gain}*(exp(-(t-${at})*${ring})*(0.5*sin(2*PI*${f}*(t-${at}))+0.3*sin(2*PI*${f * 2.76}*(t-${at}))+0.2*sin(2*PI*${f * 5.4}*(t-${at})))+0.5*exp(-(t-${at})*45)*(2*random(0)-1))`;

const expr: Record<string, { s: number; e: string; af?: string; fileName?: string }> = {
  "door-knock": { s: 3, e: [0.15, 0.55, 0.95, 1.85, 2.2].map((t, i) => blow(t, 92 + (i % 2) * 6, 0.6, 9)).join("+"), af: "lowpass=f=2400" },
  "door-unlock": { s: 2.4, e: [blow(0.1, 240, 0.3, 16), `between(t,0.3,1.1)*0.1*(2*random(1)-1)*(0.6+0.4*sin(2*PI*11*t))`, blow(1.15, 130, 0.6, 10), blow(1.75, 410, 0.35, 20)].join("+"), af: "highpass=f=80,lowpass=f=5200" },
  "door-open": { s: 3, e: `${blow(0.05, 75, 0.5, 6)}+between(t,0.25,2.5)*0.1*sin(2*PI*(310+60*sin(2*PI*0.7*t))*t)*(0.5+0.5*sin(2*PI*17*t))+between(t,0.2,2.8)*0.07*(2*random(2)-1)`, af: "lowpass=f=2600,afade=t=out:st=2:d=1" },
  "metal-impact": { s: 2, e: blow(0.05, 68, 0.9, 3.5), af: "highpass=f=60,lowpass=f=1500,aecho=0.7:0.5:70:0.35" },
  "signal-ping": { s: 1.2, e: "0.4*exp(-t*5)*sin(2*PI*1180*t)+0.12*exp(-t*3)*sin(2*PI*1184*t)", af: "aecho=0.7:0.5:110:0.3" },
  "interference": { s: 2, e: "(0.05+0.45*pow(sin(PI*t/2),2))*(2*random(3)-1)*(0.7+0.3*sin(2*PI*37*t))", af: "highpass=f=500,lowpass=f=3200" },
  "signal-lost": { s: 1.5, e: "lt(t,0.5)*0.4*(2*random(4)-1)+between(t,0.5,0.54)*0.6*(2*random(5)-1)", af: "highpass=f=600,lowpass=f=3300" },
  "tape-start": { s: 1, e: `${blow(0.05, 900, 0.35, 60)}+gte(t,0.1)*0.05*(2*random(6)-1)`, af: "highpass=f=250,lowpass=f=5000" },
  "tape-stop": { s: 1, e: `lt(t,0.5)*0.05*(2*random(7)-1)+${blow(0.5, 700, 0.4, 60)}`, af: "highpass=f=250,lowpass=f=5000" },
  "generator-hum": { s: 12, e: "0.3*sin(2*PI*49*t)+0.2*sin(2*PI*98*t+0.4)+0.1*sin(2*PI*147*t)*(1+0.3*sin(2*PI*6.1*t))+0.09*(2*random(8)-1)", af: "highpass=f=45,lowpass=f=1100,afade=t=in:d=0.8,afade=t=out:st=11:d=1" },
};
let n = 0;
for (const [name, x] of Object.entries(expr)) {
  const out = path.join(dir, `${name}.mp3`);
  if (existsSync(out) && !process.argv.includes("--force")) continue;
  execFileSync("ffmpeg", ["-hide_banner", "-v", "error", "-y", "-f", "lavfi", "-i", `aevalsrc='${x.e}':s=44100:d=${x.s}`, "-af", `${x.af ? `${x.af},` : ""}loudnorm=I=-20:TP=-2:LRA=11`, "-ac", "1", "-ar", "44100", "-b:a", "96k", "-map_metadata", "-1", out]);
  n++;
  console.log(`made ${path.basename(out)}`);
}
console.log(`${n} placeholder sounds made, ${Object.keys(expr).length - n} already there`);
