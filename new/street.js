/* 除夕晚上的老街：拍照那一段的大螢幕，整面都是風景。
   窗戶一開始都是暗的。老師每拍一片，那一片先在畫面中間放大給大家看，再飛進一扇窗，那扇窗就亮起來，樓下的燈籠也亮。
   前 16 片鏡頭近一點，看得清楚自己剪的；再多就往後拉。按「看整條街」拉到最遠，燈籠全亮，放煙火。最多 36 片。
   圖是 art/street.py 畫的：street.webp 是燈沒開，street-lit.webp 是 36 扇亮的窗和一個亮的燈籠。位置抄自 art/street.json，圖重畫過這兩行要一起換。 */
import { toPath } from "./geo.js?v=2026.12.24.15";
import { asset } from "./deck.js?v=2026.12.24.15";

/* 畫布 320 × 180，網頁上一格畫成 10 點 */
const U = 10, T = 27, COLS = 8, WIN = [[160, 77, 13, 14.2], [143.91, 77, 13, 14.2], [176.09, 77, 13, 14.2], [160, 108.6, 13, 14.2], [143.91, 108.6, 13, 14.2], [176.09, 108.6, 13, 14.2], [120.06, 82, 14.2, 14.2], [199.94, 81, 14.2, 15.4], [100.94, 82, 14.2, 14.2], [219.06, 81, 14.2, 15.4], [110.5, 54.4, 11.8, 11.8], [209.5, 53.4, 11.8, 11.8], [120.06, 113.6, 14.2, 15.4], [199.94, 112.6, 14.2, 14.2], [100.94, 113.6, 14.2, 15.4], [219.06, 112.6, 14.2, 14.2], [75.92, 79, 14.2, 15.4], [244.07, 84, 14.2, 15.4], [58.08, 79, 14.2, 15.4], [261.93, 84, 14.2, 15.4], [67, 51.4, 11.8, 11.8], [253, 56.8, 11.4, 11.4], [75.92, 110.6, 14.2, 15.4], [244.07, 113.7, 14.2, 15.4], [58.08, 110.6, 14.2, 15.4], [261.93, 113.7, 14.2, 15.4], [32.77, 81, 14.2, 15.4], [287.23, 79, 14.2, 15.4], [13.22, 81, 14.2, 15.4], [306.77, 79, 14.2, 15.4], [23, 52.4, 11.8, 11.8], [297, 50.4, 11.8, 11.8], [32.77, 112.6, 14.2, 15.4], [287.23, 110.6, 14.2, 15.4], [13.22, 112.6, 14.2, 15.4], [306.77, 110.6, 14.2, 15.4]],
  LAMP = [[8.6, 140.4], [37.4, 140.4], [54.6, 140.4], [79.4, 140.4], [96.6, 140.4], [124.4, 140.4], [141.6, 140.4], [178.4, 140.4], [195.6, 140.4], [223.4, 140.4], [240.6, 140.4], [265.4, 140.4], [282.6, 140.4], [311.4, 140.4]], WALLS = [46, 88, 133, 187, 232, 274, 320];
const home = x => WALLS.findIndex(w => x < w), mid = i => ((WALLS[i - 1] || 0) + WALLS[i]) / 2;
/* 鏡頭：[左, 上, 右, 下] 這一塊一定看得到 */
const NEAR = [58, 27, 262, 155], SOME = [40, 20, 280, 162], FAR = [0, 0, 320, 180];
const nap = t => new Promise(r => setTimeout(r, t)), tile = i => `background-position:${-(i % COLS) * T * U}px ${-Math.floor(i / COLS) * T * U}px`, spot = (x, y, w, h = w) => `left:${(x - w / 2) * U}px;top:${(y - h / 2) * U}px;width:${w * U}px;height:${h * U}px`;
const red = (p, a, b) => { const d = toPath(p.loops), t = (p.turn * 180 / Math.PI).toFixed(1); return `<svg viewBox="-36 -40 72 80" aria-hidden="true"><g transform="rotate(${t})"><path d="${d}" fill="${b}" fill-rule="evenodd" transform="rotate(${-t}) translate(.5 1.2) rotate(${t})"/><path d="${d}" fill="${a}" fill-rule="evenodd"/></g></svg>`; };
/* 一片放進第 i 扇窗要多大：左右不碰到窗框，掛環貼著上面的框 */
const fit = (i, p) => { const [, , w, h] = WIN[i], up = (p.hang || 30) + 4, k = Math.min((w - .9) / 60, (h - .3) / (up + 30)); return { k, dy: (up - 30) / 2 * k }; };
/* 紙剪的煙火：一片一片細細的葉子排成一圈 */
const HUE = [["#f6cf6a", "#f0a94a"], ["#ee7b5a", "#f6cf6a"], ["#f7ecc8", "#ee7b5a"], ["#86c7bf", "#f7ecc8"]], SKY = [[47, 17, 12, 0], [272, 15, 12, 1], [113, 16, 10, 2], [213, 14, 11, 0], [160, 13, 10, 3], [22, 22, 8, 1], [301, 22, 8, 2]];
const boom = ([x, y, r, h]) => `<g transform="translate(${x} ${y})"><g class="boom">${Array.from({ length: 16 }, (_, i) => { const a = i * 22.5, q = r * (i % 2 ? .78 : 1); return `<path d="M0 ${-q * .3}Q${.62} ${-q * .74} 0 ${-q}Q${-.62} ${-q * .74} 0 ${-q * .3}Z" fill="${HUE[h][i % 2]}" transform="rotate(${a})"/>${i % 2 ? "" : `<circle cy="${-q - 1.3}" r=".5" fill="${HUE[h][1]}" transform="rotate(${a})"/>`}`; }).join("")}</g></g>`;

export class Street {
  constructor(box) {
    this.box = box; this.quick = matchMedia("(prefers-reduced-motion:reduce)").matches; this.now = []; this.line = []; this.all = this.gone = false;
    box.innerHTML = `<div class="town"><div class="cam" style="background-image:url(${asset("street.webp")})">${WALLS.map((_, i) => `<i class="pool" data-h="${i}" style="${spot(mid(i), 160, 52, 17)}"></i>`).join("")}${LAMP.map(([x, y]) => `<i class="lamp" data-h="${home(x)}" style="${spot(x, y, T)};${tile(WIN.length)}"></i>`).join("")}${WIN.map(([x, y], i) => `<div class="pane" style="${spot(x, y, T)}"><i style="${tile(i)}"></i></div>`).join("")}<svg class="fire" viewBox="0 0 320 180" aria-hidden="true"></svg></div><div class="veil"></div></div>`;
    this.el = box.firstChild; this.cam = this.el.firstChild; this.P = [...this.el.querySelectorAll(".pane")]; for (const e of this.el.querySelectorAll(".lamp,.pane>i")) e.style.backgroundImage = `url(${asset("street-lit.webp")})`;
    this.ro = new ResizeObserver(() => this.aim(true)); this.ro.observe(this.el); box.bye = () => this.stop();
  }
  stop() { this.gone = true; this.ro.disconnect(); this.line = []; }
  get n() { return this.now.filter(Boolean).length; }
  /* 鏡頭對哪裡。螢幕比畫高的時候，上面接夜空、下面接地上 */
  aim(jump, n = this.n) {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return this.view || { s: 1, x: 0, y: 0 }; const last = this.now.length, [a, b, c, d] = this.all || !n ? FAR : last <= 16 ? NEAR : last <= 26 ? SOME : FAR, s = Math.max(Math.min(w / (c - a), h / (d - b)), w / 320), W = 320 * s, H = 180 * s;
    const x = Math.min(0, Math.max(w - W, w / 2 - (a + c) / 2 * s)), y = H < h ? (h - H) * .62 : Math.min(0, Math.max(h - H, h / 2 - (b + d) / 2 * s)); this.view = { s, x, y, w, h };
    if (jump) this.cam.style.transition = "none"; this.cam.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(s / U).toFixed(5)})`; if (jump) { this.cam.offsetWidth; this.cam.style.transition = ""; } return this.view;
  }
  /* 有人回家的那一間，樓下的燈籠也亮；看整條街的時候全部都亮 */
  lamps() { const on = new Set(this.now.map((p, i) => p && home(WIN[i][0]))); for (const e of this.el.querySelectorAll("[data-h]")) e.classList.toggle("on", this.all || on.has(+e.dataset.h)); }
  light(i, p, still) { const e = this.P[i], old = e.querySelector("svg"), { k, dy } = fit(i, p); if (old) old.remove(); e.insertAdjacentHTML("beforeend", red(p, "#b92c1d", "#74190f")); const s = e.lastChild.style; s.width = 72 * k * U + "px"; s.height = 80 * k * U + "px"; s.top = `calc(50% + ${(dy * U).toFixed(1)}px)`; e.classList.toggle("still", !!still); e.classList.add("on"); this.lamps(); }
  dim(i) { const e = this.P[i]; e.classList.remove("on", "still"); this.lamps(); setTimeout(() => { if (!e.classList.contains("on")) e.querySelector("svg")?.remove(); }, 700); }
  /* 現在掛了哪些：第一次直接亮，後來多的一片一片飛進去。tell(n) 是亮了幾扇 */
  set(P, tell) {
    const first = !this.was, key = p => p ? p.area + ":" + p.loops.length : "", K = P.slice(0, WIN.length).map(key); this.tell = tell;
    if (first) { this.was = K; this.now = P.slice(0, WIN.length); this.now.forEach((p, i) => p && this.light(i, p, true)); this.aim(true); this.lamps(); return tell(this.n); }
    for (let i = 0; i < Math.max(K.length, this.was.length); i++) { if ((K[i] || "") === (this.was[i] || "")) continue; this.line = this.line.filter(q => q.i !== i); if (P[i]) this.line.push({ i, p: P[i] }); if (this.now[i]) { this.now[i] = null; this.dim(i); } }
    this.was = K; while (this.now.length && !this.now[this.now.length - 1]) this.now.pop(); if (!this.line.length) this.aim(); if (!this.busy) this.run(); if (!this.busy) tell(this.n);
  }
  async run() { this.busy = true; while (this.line.length && !this.gone) await this.fly(this.line.shift()); this.busy = false; }
  /* 一片：先在中間放大，再飛進窗戶。排隊的多就快一點 */
  async fly({ i, p }) {
    while (this.now.length <= i) this.now.push(null); this.now[i] = p; const v = this.aim(), { k, dy } = fit(i, p);
    if (!this.quick && v.w) {
      const e = document.createElement("div"), D = Math.min(v.w * .8, v.h * .62), rush = this.line.length > 1, t = rush ? 1500 : 3000, a = rush ? .22 : .16, b = rush ? .5 : .68; e.className = "flyer"; e.style.cssText = `width:${D * .9}px;height:${D}px;margin:${-D / 2}px 0 0 ${-D * .45}px`; e.innerHTML = red(p, "#c6392a", "#7d1f14"); this.el.append(e); this.el.classList.add("held");
      const at = (x, y, z, r = 0) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${z.toFixed(4)}) rotate(${r}deg)`, cx = v.w / 2, cy = v.h * .46, wx = v.x + WIN[i][0] * v.s, wy = v.y + (WIN[i][1] + dy) * v.s;
      const run = e.animate([{ transform: at(cx, cy + v.h * .06, .72, -7), opacity: 0, easing: "cubic-bezier(.2,.8,.3,1)" }, { transform: at(cx, cy, 1), opacity: 1, offset: a }, { transform: at(cx, cy, 1.03, 2), opacity: 1, offset: b, easing: "cubic-bezier(.55,0,.35,1)" }, { transform: at(wx, wy, 80 * k * v.s / D), opacity: 1 }], { duration: t, fill: "forwards" });
      setTimeout(() => this.el.classList.remove("held"), t * b); await Promise.race([run.finished.catch(() => { }), nap(t + 300)]); if (this.gone) return; e.remove();
    }
    if (this.now[i] !== p) return; this.light(i, p); if (this.tell) this.tell(this.n); if (!this.quick) await nap(this.line.length > 1 ? 150 : 700);
  }
  /* 看整條街：拉到最遠，燈籠全亮，放三輪煙火 */
  grand(on, jump) { if (this.all === on) return; this.all = on; this.aim(jump); this.lamps(); const f = this.el.querySelector(".fire"), me = this.show = {}; f.innerHTML = on ? SKY.map(boom).join("") : ""; if (!on || jump && !this.n) return; const B = [...f.querySelectorAll(".boom")]; if (this.quick) return B.forEach(b => b.classList.add("stay"));
    (async () => { await nap(jump ? 200 : 1500); for (let r = 0; r < 3; r++) for (const j of [0, 3, 1, 4, 2, 6, 5]) { if (this.gone || this.show !== me) return; B[j].classList.remove("pop"); B[j].getBoundingClientRect(); B[j].classList.add("pop"); await nap(520); } })(); }
}
