/* 從旁邊看兩隻腳走路的年獸在桌上走（duo.js 的 gait 算的）。用法跟 bench.js 的 Bench 一樣，「換一孔」那一頁和簡報才能共用同一條跑道。
   單位是孔距，x 往前（畫面右邊）、y 往上；尺上一格 1 公分。 */
import { beam, line } from "./bench.js?v=2026.12.30.12";
import { pose, gait, far, START, AXLE } from "./duo.js?v=2026.12.30.12";
import { ROD, SMALL } from "./robot.js?v=2026.12.30.12";

const f = n => (Math.round(n * 1000) / 1000).toString(), still = matchMedia("(prefers-reduced-motion:reduce)"), GREEN = "#2f8059", RED = "#c1392d", GREY = "#93a1a6", YEL = "#e6b63d", DARK = "#1b2329";
const box = (x, y, w, h, c, r = 0) => `<rect x="${f(x)}" y="${f(-y - h)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${c}"/>`, dot = (x, y, r, c) => `<circle cx="${f(x)}" cy="${f(-y)}" r="${r}" fill="${c}"/>`, tan = (x, y) => dot(x, y, .34, "#d3bd8c") + `<path d="M${f(x - .2)} ${f(-y)}h.4M${f(x)} ${f(-y - .2)}v.4" stroke="#8d7a4e" stroke-width=".12"/>`, blue = (x, y) => dot(x, y, .3, "#3f86c9");
/* 主機、馬達、臉、後面的棍子，從右邊看 */
const HUB = box(-7.5, -1.45, 5, 2.95, "#5fb0cb", .3) + box(-2.75, -1.5, 4.25, 3, "#f3efe2", .25) + box(-9.5, 1.5, 11, 3.1, YEL, .18) + box(-9.5, 4.4, 11, 1.1, "#f7f4ea", .3) + [-2, -4, -6].map(x => box(x - .78, 4.5, 1.56, .8, "#c9c4b6", .1) + box(x - .55, 4.62, 1.1, .34, "#4a5358", .05)).join("") + [[-8, 4], [-4, 2], [-6, 2]].map(([x, y]) => dot(x, y, .3, "#a87f22")).join("");
const HEAD = S => box(2.52, 5.6, .92, 4.9, "#5fb0cb", .4) + box(1.54, -1.46, .92, 10.92, "#a8456b", .2) + [0, 6, 8].map(y => dot(2, y, .3, "#642440")).join("") + box(2.5, -2.43, 1.36, 2.86, DARK, .16) + box(3.84, -2.46, 1.6, 2.92, "#fbf8ef", .4) + (S.eye === "yes" ? box(2.5, 1.56, 1.5, 2.88, DARK, .16) + box(3.98, 1.55, 2.46, 2.9, "#fbf8ef", .5) : "");
const FIX = beam(line(5).map(([x]) => [x - 2, 2]), "#a8456b") + beam(line(3).map(([x]) => [x, 4]), YEL) + beam(line(11).map(([x]) => [-8, x - 6]), "#a8456b"), POST = beam([[2, 2], [2, 3], [2, 4]], YEL) + blue(2, 2) + blue(2, 4);
const DISC = dot(0, 0, 1.45, "#7fc3d6") + [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => dot(x, y, .3, "#3a8199")).join("");
const wheel = a => `<g transform="translate(${AXLE[0]} ${-AXLE[1]}) rotate(${f(a)})">${SMALL}<path d="M-.300 0H.300M0 -.300V.300" stroke="#39454c" stroke-width=".240"/><path d="M-.260 0H.260M0 -.260V.260" stroke="#d3bd8c" stroke-width=".160"/></g>`; // 中間小小的十字是米色插銷
const J = ROD.J, leg = (p, shy) => beam(p.L, YEL, J.x, shy), rod = (p, shy) => beam(p.K, DARK, [], shy), cuff = (x, y) => dot(x, y, .44, "#aab3b6") + `<path d="M${f(x - .22)} ${f(-y)}h.44M${f(x)} ${f(-y - .22)}v.44" stroke="#3a464d" stroke-width=".17"/>`;
/* 畫一台：u 是走了幾圈。回傳轉好、放在桌上的 SVG，腳尖碰到 y＝0 */
export function drawn(S = START, u = 0, loop = true, was = null) {
  const g = gait(S), N = g.P.length, n = ((u % 1) + 1) % 1 * N, i = Math.floor(n), t = n - i, a = g.A[i], b = g.A[(i + 1) % N], mix = (x, y) => x + (y - x) * t, A = mix(a.a, b.a), near = pose(-u * 2 * Math.PI, S), away = pose(-u * 2 * Math.PI + Math.PI, S), roll = g.per * u / 1.5 * 57.3;
  /* 腳尖的圈：踩著的綠線、抬起來的紅點。上一種畫灰色 */
  const ring = (q, ghost) => { const G = gait(q); let d = "", r = ""; for (let k = 0; k < N; k++) { const p = G.P[k].L[8], o = G.P[(k + 1) % N].L[8]; if (G.A[k].k === 0) d += `M${f(p[0])} ${f(-p[1] + .47)}L${f(o[0])} ${f(-o[1] + .47)}`; else if (k % 2 === 0) r += dot(p[0], p[1] - .47, .11, ghost ? GREY : RED); } return `<path d="${d}" stroke="${ghost ? "#aab6ba" : GREEN}" stroke-width=".26" stroke-linecap="round" fill="none"/>` + r; };
  /* 上一種的圈：照牠自己那時候的斜度擺，才會剛好貼著桌面 */
  const ghost = () => { const G = gait(was).A, m = k => G.reduce((s, o) => s + o[k], 0) / N; return `<g transform="translate(0 ${f(-m("z"))}) rotate(${f(m("a") * 57.29578)})">${ring(was, true)}</g>`; };
  const x = mix(g.X[i], g.X[i + 1]) + g.per * Math.floor(u), z = mix(a.z, b.z);
  return { x, s: `<g transform="translate(0 ${f(-z)}) rotate(${f(A * 57.29578)})"><g>${wheel(roll)}${rod(away, true)}${leg(away, true)}</g>${HEAD(S)}${HUB}${FIX}<g transform="rotate(${f(u * 360)})">${DISC}</g>${wheel(roll)}${leg(near)}${POST}${rod(near)}${tan(...near.C)}${cuff(...near.J)}${cuff(2, 3)}${loop ? ring(S) : ""}</g>${loop && was ? ghost() : ""}` };
}
export class Roll {
  constructor(root, { mini = false } = {}) {
    this.mini = mini; root.innerHTML = `<svg class="bench${mini ? " tiny" : ""}" aria-hidden="true"><g class="floor"></g><g class="bot"></g></svg>`; this.svg = root.firstChild; [this.floor, this.bot] = [".floor", ".bot"].map(q => this.svg.querySelector(q)); this.u = 0; this.speed = 1; this.go = false;
    this.eye = new ResizeObserver(() => { if (this.svg.isConnected) this.fit(); else this.stop(); }); this.eye.observe(this.svg); this.see = new IntersectionObserver(E => { this.seen = E[E.length - 1].isIntersecting; if (this.seen && this.go) this.play(); }); this.see.observe(this.svg);
  }
  set(o, was = null) { this.o = o; this.S = o.S; this.was = was && was.S; this.fit(); this.draw(); }
  fit() { const r = this.svg.getBoundingClientRect(); if (!r.width || !r.height) return; const A = r.width / r.height, tape = this.mini ? 0 : Math.min(.4, 34 / r.height), H = Math.max((this.mini ? 20 : 20.6) / (1 - tape), (this.mini ? 23 : 25) / A), W = H * A, low = this.mini ? 1.1 : Math.max(1.4, H * tape); Object.assign(this, { W, k: r.height / H }); this.svg.setAttribute("viewBox", `${f(-W / 2)} ${f(low - H)} ${f(W)} ${f(H)}`); this.floor.innerHTML = `<rect x="${f(-W)}" y="0" width="${f(W * 2)}" height="${f(low + 1)}" fill="#c6baa8"/><path d="M${f(-W)} 0H${f(W)}" stroke="#8f8372" stroke-width=".09"/><g></g>`; this.tape = this.floor.lastChild; this.from = null; this.draw(); }
  draw() {
    if (!this.o || !this.W) return; const go = far(this.S) / 5 * 1.25, d = drawn(this.S, this.u, !this.mini, this.was), g = gait(this.S), x = this.u * go; this.bot.innerHTML = `<g transform="translate(${f(2.2 + d.x - g.per * this.u)} 0)">${d.s}</g>`; if (this.mini) { this.tape.setAttribute("transform", `translate(${f(-(x % 12.5))} 0)`); return; }
    /* 尺：從眼睛開始量，跟著往後退。走多遠照 MuJoCo 算的（duo.js 的 cm） */
    const at = Math.floor((x - this.W * .56) / 12.5) * 12.5, lead = 7.6; this.tape.setAttribute("transform", `translate(${f(at - x + lead)} 0)`); if (at === this.from) return; this.from = at; const t = 14 / this.k; let s = ""; for (let c = 0; c <= this.W / 1.25 + 24; c++) s += `<path d="M${f(c * 1.25)} 0v${c % 10 ? c % 5 ? .22 : .38 : .55}" stroke="#7a6f60" stroke-width=".06"/>`; for (let c = 0; c <= this.W / 12.5 + 2; c++) if (at + c * 12.5 >= -30) s += `<text x="${f(c * 12.5)}" y="${f(.62 + t * .86)}" font-size="${f(t)}" fill="#4f473b" text-anchor="middle" font-family="system-ui,sans-serif">${Math.round((at + c * 12.5) * .8)}</text>`; this.tape.innerHTML = s;
  }
  play() { this.go = true; if (this.job || this.seen === false || !this.o) return; if (still.matches) { this.u = .18; this.draw(); return; } let was = 0; const tick = n => { if (!this.go || this.seen === false || !this.svg.isConnected) { this.job = 0; return; } const dt = Math.min(.05, was ? (n - was) / 1000 : 0); was = n; this.u += dt * .62 * this.speed; this.draw(); if (this.tick) this.tick(); this.job = requestAnimationFrame(tick); }; this.job = requestAnimationFrame(tick); }
  stop() { this.go = false; if (this.job) cancelAnimationFrame(this.job); this.job = 0; }
}
