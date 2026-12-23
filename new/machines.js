/* 首頁三扇窗：窗裡是那種機器正在做東西，不是某一堂課的作品。
   3D 列印＝噴頭把紅線疊成窗花；雷切＝雷射光在木板上切齒輪；樂高＝有凸點的積木組成的機器人，眼睛是距離感測器。
   和其他圖一樣用剪紙的畫法：一片一片疊，下緣一條暗邊，不用漸層。
   每張圖照 100 × 78 畫，中間 60 × 50 是一定看得到的範圍，其他會隨窗子的形狀被裁掉。 */
import { cutPart } from "./art.js?v=2026.12.23.15";
import { toPath } from "./geo.js?v=2026.12.23.15";

const T = (d, a, b, dy = 1.1, more = "") => `<path d="${d}" fill="${b}" transform="translate(0 ${dy})"/><path d="${d}" fill="${a}" ${more}/>`;
const box = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`;
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/* ---------- 3D 列印 ---------- */
export const PH = 7; // 噴頭停在哪裡
const spool = hx => `M-2.6 5.5C5 5.5 ${hx} 9 ${hx} 26`;
export function printer() {
  const p = cutPart("red", 7), d = toPath(p.loops), at = `translate(0 52) scale(.64 .335)`, lay = (y, c) => `<path d="${d}" fill="${c}" fill-rule="evenodd" transform="translate(0 ${y}) ${at}"/>`, hx = PH;
  return T(box(-30, 8, 4.4, 56), "#5d7a80", "#435b61") + T(box(25.6, 8, 4.4, 56), "#5d7a80", "#435b61")
    + `<g>${T(ring(-12, 5.5, 9.4), "#c1392d", "#8a251c")}<path d="${ring(-12, 5.5, 7.6)}M-12 5.5" fill="none" stroke="#a02c22" stroke-width=".7"/><path d="${ring(-12, 5.5, 5.8)}" fill="none" stroke="#a02c22" stroke-width=".7"/>${T(ring(-12, 5.5, 3.6), "#f7f4eb", "#c9c4b4", .6)}<circle cx="-12" cy="5.5" r="1.2" fill="#435b61"/></g>`
    + T(box(-31.4, 9, 62.8, 4.4, 1), "#5d7a80", "#435b61")
    + T(box(-33, 62, 66, 8, 2), "#4b636b", "#2c3f46", 1.4) + `<path d="${box(16, 64.4, 12, 3.4, .8)}" fill="#dfe9ea"/><path d="M18 66.1h5" stroke="#5d7a80" stroke-width="1"/>`
    + `<path d="M-21.6 40H21.6L29.5 61.4H-29.5Z" fill="#c9c4b4" transform="translate(0 1.8)"/><path d="M-21.6 40H21.6L29.5 61.4H-29.5Z" fill="#f7f4eb"/><path d="M-13 40L-17.7 61.4M-4.3 40L-5.9 61.4M4.3 40L5.9 61.4M13 40L17.7 61.4M-23 43.8H23M-24.7 48.5H24.7M-26.9 54.4H26.9" stroke="#dedacb" stroke-width=".5"/>`
    + `<path d="${d}" fill="#cfcabb" fill-rule="evenodd" transform="translate(.7 1.3) ${at}"/>` + lay(.5, "#7d2017") + lay(.1, "#a02c22") + lay(-.3, "#7d2017") + lay(-.7, "#b5352a")
    + `<clipPath id="pTop"><rect class="pr-c" x="-60" y="0" width="${60 + hx}" height="90"/></clipPath><g clip-path="url(#pTop)">${lay(-1, "#7d2017") + lay(-1.4, "#d4473a")}</g>`
    + T(box(-29, 30, 58, 3.6, .6), "#9fb5bc", "#74898f")
    + `<path class="pr-f" d="${spool(hx)}" fill="none" stroke="#c1392d" stroke-width="1.3" stroke-linecap="round"/>`
    + `<g class="pr-h" transform="translate(${hx} 0)">${T("M-.7 47.4L-2.4 43V40.6H2.4V43L.7 47.4Z", "#dba840", "#a5803f", .2)}${T(box(-3.4, 37.6, 6.8, 3.2, .4), "#c9d4d5", "#93a3a6", .5)}${T(box(-7.6, 24, 15.2, 14, 1.6), "#2f4249", "#1a262b", 1)}<circle cy="31" r="4.6" fill="#1a262b"/><path d="M0 31L-3 28.4M0 31L3.4 29M0 31L1.4 34.6M0 31L-3.4 33" stroke="#7f949a" stroke-width="1.3" stroke-linecap="round"/><circle cy="31" r="1.2" fill="#c9d4d5"/></g>`;
}

/* ---------- 雷切 ---------- */
/* 齒輪：n 齒，外徑 a、齒根 b、中間的洞 c */
export const gear = (n, a, b, c, off = 0) => { const s = 2 * Math.PI / n, P = (r, t) => `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`; let d = ""; for (let i = 0; i < n; i++) { const t = off + i * s; d += `${i ? "L" : "M"}${P(b, t - s * .29)}L${P(a, t - s * .17)}L${P(a, t + s * .17)}L${P(b, t + s * .29)}`; } return d + "Z" + (c ? ring(0, 0, c) : ""); };
const wood = "#e0c193", burn = "#7a5232";
const GX = 3.4, GY = 49.4, RY = .44, KERF = .62, START = -43 * Math.PI / 180, TEETH = 12, teeth = gear(TEETH, 13, 10.4, 0, START);
/* 沿著齒輪走到幾成的地方，在畫面上是哪一點 */
const walk = (() => { const P = teeth.match(/-?[\d.]+ -?[\d.]+/g).map(s => s.split(" ").map(Number)), L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), all = L.reduce((a, b) => a + b, 0); return t => { let d = t * all, i = 0; while (i < P.length - 1 && d > L[i]) d -= L[i++]; const p = P[i], q = P[(i + 1) % P.length], k = L[i] ? d / L[i] : 0; return [GX + p[0] + (q[0] - p[0]) * k, GY - RY * (p[1] + (q[1] - p[1]) * k)]; }; })();
export function laser() {
  const [hx, hy] = walk(KERF), holes = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4; return ring(5.4 * Math.cos(a), 5.4 * Math.sin(a), 1.9); }).join(""), done = gear(12, 11.4, 9, 0) + holes + ring(0, 0, 1.6);
  const comb = []; for (let r = 0; r < 6; r++) { const y = 40 + r * 3.7, w = 24 + (y - 38) * 10 / 23 - 1.6, n = Math.floor(w / 1.75); for (let i = -n; i <= n; i++) if ((i + r) % 2) comb.push(`M${(i * 1.75).toFixed(1)} ${y.toFixed(1)}h.1`); }
  return `<path d="M-24 38H24L34 61H-34Z" fill="#33302f"/><path d="${comb.join("")}" stroke="#4d4845" stroke-width="1.5" stroke-linecap="round"/>`
    + T("M-20.5 41H20.5L28 58H-28Z", wood, burn, 1.5) + `<path d="M-22 44.5C-8 43 6 46 21.6 44M-24 49.4C-14 48 -2 51 10 49.6S20 48.4 24.4 50M-26.6 55C-12 53.4 4 57 26.8 54.6" fill="none" stroke="#c9a672" stroke-width=".6"/>`
    + `<g transform="translate(${GX} ${GY}) scale(1 ${-RY})" fill="none" stroke-linejoin="round"><path d="${teeth}" stroke="#b98f5c" stroke-width=".7" stroke-dasharray="1.6 1.2"/><path class="la-k" d="${teeth}" stroke="#4a2f1a" stroke-width="1.5" pathLength="100" stroke-dasharray="${KERF * 100} 100"/></g>`
    + T(box(-33, 60, 66, 10, 1.4), "#5c6a6b", "#364142", 1.4) + `<path d="${box(-29, 63, 9, 3.6, 1.8)}" fill="#364142"/><circle cx="-26.8" cy="64.8" r="1.1" fill="#9ccf96"/>`
    + T(box(-31, 21, 4, 21, .8), "#6d7c7d", "#475354") + T(box(27, 21, 4, 21, .8), "#6d7c7d", "#475354") + `<g class="la-g" transform="translate(0 ${(hy - GY).toFixed(2)})">${T(box(-32, 22.4, 64, 4.4, .8), "#93a1a1", "#6b7a7b")}</g>`
    + `<g class="la-h" transform="translate(${hx.toFixed(2)} ${(hy - GY).toFixed(2)})"><path d="M0 40V${GY}" stroke="#f08a5b" stroke-width="2.6" opacity=".45"/><path d="M0 40V${GY}" stroke="#e2401f" stroke-width="1"/><circle cy="${GY}" r="3" fill="#ffcf8a" opacity=".75"/><circle cy="${GY}" r="1.3" fill="#fff6e2"/><path d="M-4.6 ${GY - 2.4}l1.6 1M4.6 ${GY - 2.4}l-1.6 1M-2.6 ${GY - 4.6}l.8 1.7M2.6 ${GY - 4.6}l-.8 1.7" stroke="#e2703a" stroke-width=".8" stroke-linecap="round"/>${T("M-.8 40L-2 36H2L.8 40Z", "#c9d4d5", "#93a3a6", .2)}${T(box(-2.8, 33, 5.6, 3.4, .4), "#c9d4d5", "#93a3a6", .5)}${T(box(-6, 15, 12, 18.6, 1.6), "#33434b", "#1c272d", 1)}<path d="${box(-3.4, 18, 6.8, 3.4, .6)}" fill="#e2401f"/><path d="M-3 25.6h6M-3 28.4h6" stroke="#6f838c" stroke-width=".9" stroke-linecap="round"/></g>`
    + `<g transform="translate(21 60.4)"><path d="${done}" fill="${burn}" fill-rule="evenodd" transform="translate(.5 1.3)"/><path d="${done}" fill="#ecd3a8" fill-rule="evenodd" stroke="${burn}" stroke-width=".6"/></g>`;
}

/* ---------- 樂高：積木機器人 ---------- */
/* 一塊積木：x、y 左上角，n 顆凸點寬，h 高；one 是一顆凸點的寬 */
const U = 8, brick = (x, y, n, h, a, b, studs) => { let s = ""; if (studs) for (let i = 0; i < n; i++) if (studs === true || studs.includes(i)) s += `<path d="${box(x + i * U + 1.4, y - 2.4, 5.2, 3, .6)}" fill="${b}"/><path d="${box(x + i * U + 1.4, y - 2.4, 5.2, 1.7, .6)}" fill="${a}"/>`; return s + `<path d="${box(x + .25, y, n * U - .5, h - .1, .7)}" fill="${b}"/><path d="${box(x + .25, y, n * U - .5, h - 1.3, .7)}" fill="${a}"/>`; };
const C = { red: ["#c4493a", "#8a2c21"], yel: ["#dfab45", "#a67620"], teal: ["#4a8f8f", "#29595c"], blue: ["#5480a4", "#33546f"], bone: ["#efe8d6", "#b9b09a"], grey: ["#8d9ca3", "#5d6c73"], dark: ["#3a4a53", "#1f2b32"] };
/* 有孔的長條，像科技積木的樑 */
const beam = (x, y, n, a, b) => { const d = `M${x - 3.4} ${y}a3.4 3.4 0 0 1 6.8 0V${y + (n - 1) * 7}a3.4 3.4 0 0 1 -6.8 0Z`; let s = `<path d="${d}" fill="${b}" transform="translate(0 1.1)"/><path d="${d}" fill="${a}"/>`; for (let i = 0; i < n; i++) s += `<circle cx="${x}" cy="${y + i * 7}" r="2" fill="${b}"/><circle cx="${x}" cy="${y + i * 7 + .3}" r="1.5" fill="#14202a"/>`; return s; };
export function robot() {
  const B = (x, y, n, h, k, s) => brick(x, y, n, h, C[k][0], C[k][1], s), smile = [[0, 1], [4, 1], [0, 2], [4, 2], [1, 3], [2, 3], [3, 3]], led = []; for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) led.push(`<path d="${box(-6.2 + q * 2.6, 57 + r * 2.6, 2, 2, .3)}" fill="${smile.some(s => s[0] === q && s[1] === r) ? "#f0b64d" : "#2a3a44"}"/>`);
  const eye = x => { let seg = ""; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .16, b = a + Math.PI / 2 - .32, r = 7.5; seg += `M${(x + r * Math.cos(a)).toFixed(2)} ${(42.6 + r * Math.sin(a)).toFixed(2)}A${r} ${r} 0 0 1 ${(x + r * Math.cos(b)).toFixed(2)} ${(42.6 + r * Math.sin(b)).toFixed(2)}`; } return `<circle cx="${x}" cy="42.6" r="8.7" fill="#14202a"/><path d="${seg}" fill="none" stroke="#fbeccb" stroke-width="1"/><g class="lid"><circle cx="${x}" cy="42.6" r="6" fill="#f0b64d"/><ellipse data-pupil="${x}" data-y="42.6" data-k="2.6" cx="${x}" cy="42.6" rx="2.2" ry="3.4" fill="#0b161c"/><circle data-pupil="${x + 1}" data-y="41" data-k="2.6" cx="${x + 1}" cy="41" r=".8" fill="#fff6e2"/></g>`; };
  return B(8, 8.6, 1, 7.4, "red", true) + B(-16, 16, 4, 4, "teal", [0, 1, 2]) + B(-24, 20, 2, 9.6, "yel", [0]) + B(-8, 20, 2, 9.6, "blue") + B(8, 20, 2, 9.6, "yel", [1])
    + beam(-28.4, 34, 4, C.red[0], C.red[1]) + beam(28.4, 34, 4, C.red[0], C.red[1])
    + `<path d="${box(-24, 29.6, 48, 24, 2.6)}" fill="${C.bone[1]}"/><path d="${box(-24, 29.6, 48, 22.7, 2.6)}" fill="${C.bone[0]}"/>` + eye(-11.4) + eye(11.4)
    + B(-24, 53.6, 2, 9.6, "teal") + B(8, 53.6, 2, 9.6, "teal") + B(-24, 63.2, 2, 9.6, "blue") + B(8, 63.2, 2, 9.6, "blue") + `<path d="${box(-8.4, 53.8, 16.8, 19, 1.4)}" fill="#0f1a21"/>` + led.join("")
    + B(-40, 72.8, 4, 9.6, "red", [0, 1]) + B(-8, 72.8, 2, 9.6, "yel") + B(8, 72.8, 4, 9.6, "red", [2, 3]) + B(-40, 82.4, 3, 9.6, "blue") + B(-16, 82.4, 4, 9.6, "teal") + B(16, 82.4, 3, 9.6, "blue");
}

/* ---------- 桌上的影子：同一台機器的外形，y = 0 是機器站的地方，往上是負的 ---------- */
export function shade(scene) {
  if (scene === "day") return `<g transform="translate(0 -70)"><path fill-rule="nonzero" d="${box(-30, 8, 4.4, 56) + box(25.6, 8, 4.4, 56) + box(-31.4, 9, 62.8, 4.4) + box(-33, 60, 66, 10) + box(-29, 30, 58, 3.6) + box(-7.6 + PH, 24, 15.2, 14) + `M${PH - 3} 37H${PH + 3}V42L${PH} 48L${PH - 3} 42Z`}"/><path d="${ring(-12, 5.5, 9.4) + ring(-12, 5.5, 2.4)}"/><path d="${spool(PH)}" fill="none" stroke="#a99f8f" stroke-width="1.6"/></g>`;
  if (scene === "dawn") { const x = walk(KERF)[0]; return `<g transform="translate(0 -70)"><path fill-rule="nonzero" d="${box(-33, 56, 66, 14) + box(-31, 22, 4, 36) + box(27, 22, 4, 36) + box(-32, 22.4, 64, 4.4) + box(x - 6, 15, 12, 18.6) + `M${x - 2} 33H${x + 2}L${x} 42Z`}"/><g transform="translate(21 60.4)"><path d="${gear(12, 11.4, 9, 0)}"/></g></g>`; }
  let studs = ""; for (const [x, y] of [[8, 8.6], [-16, 16], [-8, 16], [0, 16], [-24, 20], [16, 20]]) studs += box(x + 1.4, y - 2.4, 5.2, 3);
  const arm = x => { let d = `M${x - 3.4} 34a3.4 3.4 0 0 1 6.8 0V55a3.4 3.4 0 0 1 -6.8 0Z`; for (let i = 0; i < 4; i++) d += ring(x, 34 + i * 7, 1.6); return d; };
  return `<g transform="translate(0 -78)"><path fill-rule="nonzero" d="${studs + box(8, 8.6, 8, 8) + box(-16, 16, 32, 4.4) + box(-24, 20, 48, 60)}"/><path d="${arm(-28.4) + arm(28.4)}"/></g>`;
}

/* ---------- 動一下：打開首頁時、滑鼠移過去時，機器各做一小段就停 ---------- */
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, quiet = matchMedia("(prefers-reduced-motion:reduce)");
const MOVES = {
  /* 噴頭回到左邊，再往右鋪一層 */
  print(s) { const h = s.querySelector(".pr-h"), f = s.querySelector(".pr-f"), c = s.querySelector(".pr-c"); return t => { const x = t < .16 ? PH + (-10 - PH) * ease(t / .16) : -10 + (PH + 10) * (t - .16) / .84; h.setAttribute("transform", `translate(${x.toFixed(2)} 0)`); f.setAttribute("d", spool(x.toFixed(2))); c.setAttribute("width", (60 + (t < .16 ? -10 : x)).toFixed(2)); }; },
  /* 雷射光沿著齒輪走，走到哪裡切到哪裡 */
  laser(s) { const h = s.querySelector(".la-h"), g = s.querySelector(".la-g"), k = s.querySelector(".la-k"); return t => { const q = KERF * t, [x, y] = walk(q); h.setAttribute("transform", `translate(${x.toFixed(2)} ${(y - GY).toFixed(2)})`); g.setAttribute("transform", `translate(0 ${(y - GY).toFixed(2)})`); k.setAttribute("stroke-dasharray", `${(q * 100).toFixed(1)} 100`); }; },
  /* 機器人左看右看 */
  lego(s) { const P = [...s.querySelectorAll("[data-pupil]")]; return t => { const d = t < .12 ? -ease(t / .12) : t < .42 ? -1 : t < .56 ? -1 + 2 * ease((t - .42) / .14) : t < .84 ? 1 : 1 - ease((t - .84) / .16); for (const p of P) p.setAttribute("cx", (+p.dataset.pupil + d * +p.dataset.k).toFixed(2)); }; }
};
export function play(a) {
  const s = a.querySelector("svg.pic"), k = a.dataset.k, go = MOVES[k]; if (!s || !go || quiet.matches || s.busy) return; s.busy = true; const f = go(s), T = { print: 2600, laser: 3000, lego: 2400 }[k], t0 = performance.now();
  const tick = n => { const t = Math.min(1, Math.max(0, (n - t0) / T)); if (!s.isConnected || s.closest("[hidden]")) { f(1); s.busy = false; return; } f(t); if (t < 1) requestAnimationFrame(tick); else s.busy = false; }; requestAnimationFrame(tick);
}
