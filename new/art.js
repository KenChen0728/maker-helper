/* 每一堂課的圖：作品最後會在哪裡，就畫那個地方。窗花在窗上、雪花在樹上、萬花筒從圓筒的洞看、年獸在晚上的村子外。
   首頁的三種機器畫的是機器正在做東西（machines.js），不是某一堂課的作品。
   都用剪紙的畫法：一片一片疊，邊緣一條暗邊，不用漸層。 */
import { autoCut, Paper } from "./paper.js?v=2026.12.24.13";
import { SAMPLES, SNOW } from "./samples.js?v=2026.12.24.13";
import { toPart } from "./part.js?v=2026.12.24.13";
import { CUTS } from "./cuts.js?v=2026.12.24.13";
import { toPath } from "./geo.js?v=2026.12.24.13";
import { face, curve, maskPath } from "./nian.js?v=2026.12.24.13";
import { tree, tiers, flake, field } from "./tree.js?v=2026.12.24.13";
import { printer, laser, robot, shade } from "./machines.js?v=2026.12.24.13";
import { rider, seat } from "./rider.js?v=2026.12.24.13";
import { portrait } from "./bench.js?v=2026.12.24.13";
import { START, test } from "./linkage.js?v=2026.12.24.13";

/* cuts.js 有先算好的就直接用，沒有才當場算 */
const ready = c => ({ loops: c.l.map(s => { const n = s.split(" "), p = []; for (let j = 0; j < n.length; j += 2) p.push([n[j] / 100, n[j + 1] / 100]); return p; }), turn: 0, hang: c.h, area: c.a });
let scratch = null; const cache = {};
export const cutPart = (s, i, plain) => { const k = s + i + (plain || ""); if (!cache[k]) { const c = (s === "snow" ? SNOW : SAMPLES)[i]; scratch = scratch || new Paper(document.createElement("canvas")); cache[k] = CUTS[k] ? ready(CUTS[k]) : toPart(autoCut(scratch, c.k, c.cuts, c.way), plain); } return cache[k]; };
const two = (d, a, b, t = "") => `<g ${t}><path d="${d}" fill="${b}" fill-rule="evenodd" transform="translate(0 1.1)"/><path d="${d}" fill="${a}" fill-rule="evenodd"/></g>`;
const flower = (s, i, a, b, x, y, z, turn = 0, plain) => { const p = cutPart(s, i, plain); return `<g transform="translate(${x} ${y}) scale(${z})">${two(toPath(p.loops), a, b, `transform="rotate(${p.turn * 180 / Math.PI + turn})"`)}</g>`; };
const cord = (x, y, c) => `<path d="M${x} -40V${y}" stroke="${c}" stroke-width=".9"/>`;
/* 上課做的車牌鑰匙圈：白底、凸起來的邊框和黑字，左邊一個耳朵穿鐵圈 */
const tag = () => { const r = (x, y, w, h, q) => `M${x + q} ${y}H${x + w - q}A${q} ${q} 0 0 1 ${x + w} ${y + q}V${y + h - q}A${q} ${q} 0 0 1 ${x + w - q} ${y + h}H${x + q}A${q} ${q} 0 0 1 ${x} ${y + h - q}V${y + q}A${q} ${q} 0 0 1 ${x + q} ${y}Z`, ear = "M-29 -5.4H-33A5.4 5.4 0 0 0 -33 5.4H-29ZM-36.2 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", word = (c, y) => `<text x="1" y="${6.6 + y}" text-anchor="middle" font-size="18.6" font-weight="700" font-family="Georgia, 'Times New Roman', 'Noto Serif', serif" textLength="50" lengthAdjust="spacingAndGlyphs" fill="${c}">ABC-123</text>`; return `<path d="M-36.3 -14.6V-90" stroke="#8b979b" stroke-width="1.5" stroke-dasharray="2.6 1.3"/><g transform="rotate(-6)">${two(ear, "#fbf8f0", "#c4bfae")}<circle cx="-34.6" cy="-8.6" r="9" fill="none" stroke="#6f7f84" stroke-width="2.3"/><circle cx="-34.6" cy="-9" r="9" fill="none" stroke="#b9c6c9" stroke-width="1.3"/><path d="M-36 0a2.6 2.6 0 0 1 2.2 -2.6L-30 -5.2V3Z" fill="#fbf8f0"/>${two(r(-30, -14, 62, 28, 4), "#fbf8f0", "#c4bfae")}<path d="${r(-27, -11, 56, 22, 2.4)}" fill="#e9e3d3"/><path d="M-27 -8.6A2.4 2.4 0 0 1 -24.6 -11H26.6A2.4 2.4 0 0 1 29 -8.6V-7.8A2.4 2.4 0 0 0 26.6 -10.2H-24.6A2.4 2.4 0 0 0 -27 -7.8Z" fill="#c4bfae"/>${word("#8d948f", .9)}${word("#20282b", 0)}</g>`; };
let walk = ""; // 會走的機器，畫一次就好
const faceSVG = dark => { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); face(g, dark); return g.outerHTML; };

/* 畫面大小 100 × h，原點在窗子上緣中間 */
export function picture(pic, h = 100) {
  const sky = (a, b, y = .8) => `<rect x="-300" y="-40" width="600" height="${h + 80}" fill="${a}"/>` + (b ? `<rect x="-300" y="${h * y}" width="600" height="${h}" fill="${b}"/>` : ""), m = Math.min(1, h / 100), c = 12 * m, z = m * 1.02;
  if (pic === "cut" || pic === "bare") return (pic === "bare" ? "" : sky("#dfe9ea", "#9fb5bc", .82)) + `<g class="sway">${cord(0, c + 6, "#97291f") + flower("red", 7, "#c1392d", "#8a251c", 0, c + 38 * z, z)}</g>`;
  if (pic === "snow") { const base = h * .8, H = h * .64, t = tree(0, base, H * .53, H, tiers(3), .9); return sky("#7e95a1") + [[-40, 20, 1], [-28, 48, .7], [36, 14, .8], [42, 40, 1], [24, 26, .6], [-20, 12, .7], [45, 66, .7], [-44, 70, .8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y * h / 100}" r="${r}" fill="#dfe8eb"/>`).join("") + field(-300, 300, base + H * .1, m) + `<ellipse cy="${base + H * .13}" rx="${H * .44}" ry="${2.6 * m}" fill="#a9bac3"/>` + t.art + t.spots.map((o, i) => `<g class="sway" style="transform-origin:${o.x.toFixed(1)}px ${o.hook.toFixed(1)}px">${flake(cutPart("snow", i % 2), o, .75)}</g>`).join(""); }
  if (pic === "kalei") { const y = h / 2, r = 45 * m, spin = `style="transform-origin:0 ${y}px"`; return sky("#35302d") + `<circle cy="${y + 1.6}" r="${r}" fill="#231f1d"/><circle cy="${y}" r="${r}" fill="#8a7159"/><circle cy="${y}" r="${r * .94}" fill="#5d4a3b"/><circle cy="${y}" r="${r * .87}" fill="#f7ecd3"/><g class="turn" ${spin}>${flower("red", 3, "#d6a03c", "#9c6f1f", 0, y, r * .0276, 0, true)}</g><g class="turn back" ${spin} opacity=".93">${flower("red", 9, "#3d7b7d", "#235356", 0, y, r * .0232, 14, true)}</g><circle cy="${y}" r="${1.7 * m}" fill="#f7f4eb" stroke="#5a4a2a" stroke-width=".8"/><circle cy="${y}" r="${r * .855}" fill="none" stroke="#2a211b" stroke-width="${2.2 * m}" opacity=".28"/>`; }
  if (pic === "horse") { const p = seat(h); return sky("#e9dccf", "#b79a76", p.desk / h) + `<g transform="translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${p.z.toFixed(4)})">${rider()}</g>`; }
  if (pic === "tag") return sky("#dbe3da", "#b9c6b8", .86) + `<g transform="translate(${3.4 * m} ${h * .54}) scale(${m * 1.06})">${tag()}</g>`;
  if (pic === "walker") { const g = h * .84; walk = walk || portrait(test(START[2].d), .19); return sky("#e3ebeb", "#c6baa8", g / h) + `<rect x="-300" y="${g}" width="600" height="${.9 * m}" fill="#a99a83"/><g transform="translate(${3 * m} ${g}) scale(${3.44 * m})">${walk}</g>`; }
  if (pic === "beast") return sky("#14202a") + `<g transform="translate(0 ${h * .58}) scale(${m * 2.55})">${faceSVG(false)}</g>`;
  if (pic === "peek") return sky("#14202a") + `<g transform="translate(0 ${h * .95}) scale(${m * 3})">${faceSVG(true)}</g>`;
  if (pic === "print") return sky("#dfe9ea", "#9fb5bc", .82) + `<g transform="translate(0 ${h * .82}) scale(${m > .78 ? 1 : m / .78}) translate(0 -64)">${printer()}</g>`;
  if (pic === "laser") return sky("#e9dccf", "#b79a76", .82) + `<g transform="translate(0 ${h * .82}) scale(${m > .78 ? 1 : m / .78}) translate(0 -64)">${laser()}</g>`;
  if (pic === "lego") return sky("#14202a") + [[-41, 9, .6], [-33, 26, .4], [-20, 7, .45], [24, 6, .4], [36, 17, .6], [43, 31, .4], [-45, 44, .4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y * h / 78}" r="${r}" fill="#8fa3ab"/>`).join("") + `<g transform="translate(0 ${h - 78})">${robot()}</g>`;
  return sky("#e4e6e0", "#c9cfca", .82);
}
export const pane = (pic, h = 100, cls = "") => `<svg class="pic ${cls}" viewBox="-50 0 100 ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${picture(pic, h)}</svg>`;
/* 課的那一頁最上面的大圖：框框有時很扁、有時很高，中間這一塊一定整個看得到，背景自己往外鋪滿 */
const SEEN = { cut: "-39 9 78 80", bare: "-39 9 78 80", snow: "-38 7 76 81", kalei: "-47 3 94 94", horse: "-51.5 1.5 103 98", tag: "-48 10 96 78", beast: "-37 9 74 80", walker: "-52 14 104 74", peek: "-40 24 80 76", print: "-40 12 80 76", laser: "-40 12 80 76", lego: "-42 24 84 76" };
export const stage = (pic, cls = "") => SEEN[pic] ? `<svg class="pic fit ${cls}" viewBox="${SEEN[pic]}" preserveAspectRatio="xMidY${/lego|peek/.test(pic) ? "Max" : "Mid"} meet" aria-hidden="true">${picture(pic, 100)}</svg>` : pane(pic, 100, cls);
/* 老師拍進來的一片：平平地掛在小格子裡 */
export const flat = p => `<svg class="pic" viewBox="-36 -40 72 80" aria-hidden="true">${two(toPath(p.loops), "#c1392d", "#8a251c", `transform="rotate(${p.turn * 180 / Math.PI})"`)}</svg>`;
/* 窗子底下桌上的光：影子是窗裡那台機器的形狀，斜斜壓在桌面上 */
export function light(scene) {
  const [desk, edge, sun, dark, grain, patch] = { day: ["#cbc1b2", "#b3a897", "#f2e4c8", "#a99f8f", "#bdb2a1", "M190 14H520L404 160H74Z"], dawn: ["#c0ad95", "#a8957d", "#eecfa0", "#a58f73", "#b19c82", "M60 14H390L560 160H230Z"], dusk: ["#222f37", "#1a252c", "#33454f", "#1b272e", "#1d2930", "M120 14H430L316 160H6Z"] }[scene];
  const m = { day: "matrix(3.9 0 1.7 -1.72 318 18)", dawn: "matrix(3.9 0 -1.75 -1.72 222 18)", dusk: "matrix(3.5 0 1.5 -1.62 250 14)" }[scene];
  return `<svg class="light" viewBox="0 0 600 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="600" height="170" fill="${desk}"/><path d="M-10 46C120 42 260 50 610 44M-10 92C160 98 330 86 610 94M-10 138C200 132 380 142 610 136" stroke="${grain}" stroke-width="1.6" fill="none"/><path d="M0 0H600V5H0Z" fill="${edge}"/><path d="${patch}" fill="${sun}"/><clipPath id="lt-${scene}"><path d="${patch}"/></clipPath><g clip-path="url(#lt-${scene})"><g transform="${m}" fill="${dark}" fill-rule="evenodd">${shade(scene)}</g></g></svg>`;
}
