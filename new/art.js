/* 每一堂課的圖：作品最後會在哪裡，就畫那個地方。窗花在窗上、雪花在樹上、萬花筒從圓筒的洞看、年獸在晚上的村子外。
   首頁的三種機器畫的是機器正在做東西（machines.js），不是某一堂課的作品。
   都用剪紙的畫法：一片一片疊，邊緣一條暗邊，不用漸層。 */
import { autoCut, Paper } from "./paper.js?v=2026.12.23.15";
import { SAMPLES, SNOW } from "./samples.js?v=2026.12.23.15";
import { toPart } from "./part.js?v=2026.12.23.15";
import { CUTS } from "./cuts.js?v=2026.12.23.15";
import { toPath } from "./geo.js?v=2026.12.23.15";
import { face, curve, maskPath } from "./nian.js?v=2026.12.23.15";
import { tree, tiers, flake, field } from "./tree.js?v=2026.12.23.15";
import { printer, laser, robot, shade } from "./machines.js?v=2026.12.23.15";

/* cuts.js 有先算好的就直接用，沒有才當場算 */
const ready = c => ({ loops: c.l.map(s => { const n = s.split(" "), p = []; for (let j = 0; j < n.length; j += 2) p.push([n[j] / 100, n[j + 1] / 100]); return p; }), turn: 0, hang: c.h, area: c.a });
let scratch = null; const cache = {};
export const cutPart = (s, i, plain) => { const k = s + i + (plain || ""); if (!cache[k]) { const c = (s === "snow" ? SNOW : SAMPLES)[i]; scratch = scratch || new Paper(document.createElement("canvas")); cache[k] = CUTS[k] ? ready(CUTS[k]) : toPart(autoCut(scratch, c.k, c.cuts, c.way), plain); } return cache[k]; };
const two = (d, a, b, t = "") => `<g ${t}><path d="${d}" fill="${b}" fill-rule="evenodd" transform="translate(0 1.1)"/><path d="${d}" fill="${a}" fill-rule="evenodd"/></g>`;
const flower = (s, i, a, b, x, y, z, turn = 0, plain) => { const p = cutPart(s, i, plain); return `<g transform="translate(${x} ${y}) scale(${z})">${two(toPath(p.loops), a, b, `transform="rotate(${p.turn * 180 / Math.PI + turn})"`)}</g>`; };
const cord = (x, y, c) => `<path d="M${x} -40V${y}" stroke="${c}" stroke-width=".9"/>`;
const wood = "#d9ba8d", burn = "#7a5232";
const ply = (d, f = wood) => `<path d="${d}" fill="${burn}" transform="translate(.5 1.1)"/><path d="${d}" fill="${f}" stroke="${burn}" stroke-width=".7" stroke-linejoin="round"/>`;
/* 騎木馬的胡桃鉗士兵，走下斜坡 */
const horse = () => {
  const body = curve([[-15, -13], [-9, -16], [1, -15.4], [6, -18], [10, -26], [15, -29.5, 1], [16, -26], [22.5, -21], [21.6, -17.6], [16.6, -18], [14, -13], [12, -7], [6, -6], [-6, -6.4], [-13, -6]]), leg = (x, a) => `<g transform="rotate(${a} ${x} -9)">${ply(curve([[x - 3.2, -10], [x + 3, -10], [x + 2.6, -4], [x + 4.6, 3.6], [x + 1, 6.4], [x - 3.4, 4.4], [x - 2.4, -3]]), "#cfae7f")}</g>`;
  return `<g transform="rotate(11)">${leg(-9, 13)}${leg(8, 13)}<path d="M-15 -12C-22 -13 -23 -5 -20 1" fill="none" stroke="${burn}" stroke-width="2.6" stroke-linecap="round"/><path d="M-15 -12C-22 -13 -23 -5 -20 1" fill="none" stroke="${wood}" stroke-width="1.5" stroke-linecap="round"/>${ply(body)}<circle cx="17.4" cy="-23" r=".9" fill="${burn}"/><path d="M-6 -11.5H3M-4 -9.4H7M10.5 -22.5L13 -17.5" stroke="${burn}" stroke-width=".5" opacity=".55"/>${leg(-11, -9)}${leg(6, -9)}
  <g transform="translate(-4 -15)">${ply("M-4.2 0V-11.5H4.2V0Z", "#e3c79c")}${ply("M-3.6 -11.5V-18.6H3.6V-11.5Z", "#ecd6b2")}${ply("M-4.2 -18.4V-26.5H4.2V-18.4Z", "#c79f6c")}<path d="M-1.7 -15.8h.1M1.7 -15.8h.1" stroke="${burn}" stroke-width="1.2" stroke-linecap="round"/><path d="M-2 -13.4H2M-4.2 -5.6H4.2M0 -10.6V-7" stroke="${burn}" stroke-width=".7"/></g></g>`;
};
const tag = () => { const d = "M-20 -11H20A5 5 0 0 1 25 -6V6A5 5 0 0 1 20 11H-20A5 5 0 0 1 -25 6V-6A5 5 0 0 1 -20 -11ZM-19 0m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z"; return `<path d="M-19 0C-28 -14 -10 -24 0 -40" fill="none" stroke="#6b7a80" stroke-width="1"/><g transform="rotate(-7)">${two(d, "#3d7b7d", "#235356")}<text x="5.5" y="4.6" text-anchor="middle" font-size="12.5" font-family="Iansui W, sans-serif" fill="#f7f4eb">小熊班</text></g>`; };
const faceSVG = dark => { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); face(g, dark); return g.outerHTML; };

/* 畫面大小 100 × h，原點在窗子上緣中間 */
export function picture(pic, h = 100) {
  const sky = (a, b, y = .8) => `<rect x="-300" y="-40" width="600" height="${h + 80}" fill="${a}"/>` + (b ? `<rect x="-300" y="${h * y}" width="600" height="${h}" fill="${b}"/>` : ""), m = Math.min(1, h / 100), c = 12 * m, z = m * 1.02;
  if (pic === "cut" || pic === "bare") return (pic === "bare" ? "" : sky("#dfe9ea", "#9fb5bc", .82)) + `<g class="sway">${cord(0, c + 6, "#97291f") + flower("red", 7, "#c1392d", "#8a251c", 0, c + 38 * z, z)}</g>`;
  if (pic === "snow") { const base = h * .8, H = h * .64, t = tree(0, base, H * .53, H, tiers(3), .9); return sky("#7e95a1") + [[-40, 20, 1], [-28, 48, .7], [36, 14, .8], [42, 40, 1], [24, 26, .6], [-20, 12, .7], [45, 66, .7], [-44, 70, .8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y * h / 100}" r="${r}" fill="#dfe8eb"/>`).join("") + field(-300, 300, base + H * .1, m) + `<ellipse cy="${base + H * .13}" rx="${H * .44}" ry="${2.6 * m}" fill="#a9bac3"/>` + t.art + t.spots.map((o, i) => `<g class="sway" style="transform-origin:${o.x.toFixed(1)}px ${o.hook.toFixed(1)}px">${flake(cutPart("snow", i % 2), o, .75)}</g>`).join(""); }
  if (pic === "kalei") { const y = h / 2, r = 45 * m, spin = `style="transform-origin:0 ${y}px"`; return sky("#35302d") + `<circle cy="${y + 1.6}" r="${r}" fill="#231f1d"/><circle cy="${y}" r="${r}" fill="#8a7159"/><circle cy="${y}" r="${r * .94}" fill="#5d4a3b"/><circle cy="${y}" r="${r * .87}" fill="#f7ecd3"/><g class="turn" ${spin}>${flower("red", 3, "#d6a03c", "#9c6f1f", 0, y, r * .0276, 0, true)}</g><g class="turn back" ${spin} opacity=".93">${flower("red", 9, "#3d7b7d", "#235356", 0, y, r * .0232, 14, true)}</g><circle cy="${y}" r="${1.7 * m}" fill="#f7f4eb" stroke="#5a4a2a" stroke-width=".8"/><circle cy="${y}" r="${r * .855}" fill="none" stroke="#2a211b" stroke-width="${2.2 * m}" opacity=".28"/>`; }
  if (pic === "horse") return sky("#e9dccf") + `<circle cx="-27" cy="${h * .3}" r="9" fill="#f0c48e"/><path d="M-300 ${h * .82 - 58}L300 ${h * .82 + 58}V${h + 90}H-300Z" fill="#b79a76"/><g transform="translate(2 ${h * .82 - 5.6 * m}) scale(${m * 1.2})">${horse()}</g>`;
  if (pic === "tag") return sky("#dbe3da", "#b9c6b8", .86) + `<g transform="translate(0 ${h * .54}) scale(${m * 1.32})">${tag()}</g>`;
  if (pic === "beast") return sky("#14202a") + `<g transform="translate(0 ${h * .58}) scale(${m * 2.55})">${faceSVG(false)}</g>`;
  if (pic === "peek") return sky("#14202a") + `<g transform="translate(0 ${h * .95}) scale(${m * 3})">${faceSVG(true)}</g>`;
  if (pic === "print") return sky("#dfe9ea", "#9fb5bc", .82) + `<g transform="translate(0 ${h * .82}) scale(${m > .78 ? 1 : m / .78}) translate(0 -64)">${printer()}</g>`;
  if (pic === "laser") return sky("#e9dccf", "#b79a76", .82) + `<g transform="translate(0 ${h * .82}) scale(${m > .78 ? 1 : m / .78}) translate(0 -64)">${laser()}</g>`;
  if (pic === "lego") return sky("#14202a") + [[-41, 9, .6], [-33, 26, .4], [-20, 7, .45], [24, 6, .4], [36, 17, .6], [43, 31, .4], [-45, 44, .4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y * h / 78}" r="${r}" fill="#8fa3ab"/>`).join("") + `<g transform="translate(0 ${h - 78})">${robot()}</g>`;
  return sky("#e4e6e0", "#c9cfca", .82);
}
export const pane = (pic, h = 100, cls = "") => `<svg class="pic ${cls}" viewBox="-50 0 100 ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${picture(pic, h)}</svg>`;
/* 老師拍進來的一片：平平地掛在小格子裡 */
export const flat = p => `<svg class="pic" viewBox="-36 -40 72 80" aria-hidden="true">${two(toPath(p.loops), "#c1392d", "#8a251c", `transform="rotate(${p.turn * 180 / Math.PI})"`)}</svg>`;
/* 窗子底下桌上的光：影子是窗裡那台機器的形狀，斜斜壓在桌面上 */
export function light(scene) {
  const [desk, edge, sun, dark, grain, patch] = { day: ["#cbc1b2", "#b3a897", "#f2e4c8", "#a99f8f", "#bdb2a1", "M190 14H520L404 160H74Z"], dawn: ["#c0ad95", "#a8957d", "#eecfa0", "#a58f73", "#b19c82", "M60 14H390L560 160H230Z"], dusk: ["#222f37", "#1a252c", "#33454f", "#1b272e", "#1d2930", "M120 14H430L316 160H6Z"] }[scene];
  const m = { day: "matrix(3.9 0 1.7 -1.72 318 18)", dawn: "matrix(3.9 0 -1.75 -1.72 222 18)", dusk: "matrix(3.5 0 1.5 -1.62 250 14)" }[scene];
  return `<svg class="light" viewBox="0 0 600 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="600" height="170" fill="${desk}"/><path d="M-10 46C120 42 260 50 610 44M-10 92C160 98 330 86 610 94M-10 138C200 132 380 142 610 136" stroke="${grain}" stroke-width="1.6" fill="none"/><path d="M0 0H600V5H0Z" fill="${edge}"/><path d="${patch}" fill="${sun}"/><clipPath id="lt-${scene}"><path d="${patch}"/></clipPath><g clip-path="url(#lt-${scene})"><g transform="${m}" fill="${dark}" fill-rule="evenodd">${shade(scene)}</g></g></svg>`;
}
