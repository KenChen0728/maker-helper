/* 印：把同一個形狀一層一層疊起來。畫成斜斜看的樣子，看得到每一層。 */
import { toPath } from "./geo.js?v=2026.12.23.4";
import { THICK, LAYERS } from "./part.js?v=2026.12.23.4";

const A = Math.sqrt(3) / 2, E = .5, HALF = 35, Q = Math.PI / 4;
const TINT = { red: { side: "#7d2017", now: "#cb4433", top: "#b5352a", line: "rgba(255,208,196,.4)" }, snow: { side: "#8d9fa8", now: "#ffffff", top: "#e1e8ea", line: "rgba(110,132,142,.34)" } };

export class Bed {
  constructor(canvas) { this.cv = canvas; this.x = canvas.getContext("2d"); this.n = 0; this.part = null; new ResizeObserver(() => this.draw()).observe(canvas); }
  set(part, ink = "red") { this.part = part; this.tint = TINT[ink]; const p = new Path2D(); p.addPath(new Path2D(toPath(part.loops)), new DOMMatrix().rotate(part.turn * 180 / Math.PI)); this.path = p; this.n = 0; this.draw(); }
  /* n 可以有小數：5.4 = 第 6 層印到四成 */
  to(n) { this.n = Math.max(0, Math.min(LAYERS, n)); this.draw(); }
  draw() {
    const b = this.cv.getBoundingClientRect(), w = b.width, h = b.height; if (!w || !h) return; const d = Math.min(2.5, devicePixelRatio || 1), cv = this.cv, x = this.x;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    const s = Math.min(w / 100, h * .9 / 78), up = s * THICK / LAYERS * 2.4, cx = w / 2, cy = h * .53; // 厚度畫成實際的 2.4 倍，才看得到層
    const iso = lift => x.setTransform(d * s * A, d * s * E, -d * s * A, d * s * E, d * cx, d * (cy - lift));
    const plate = c => { x.beginPath(); rr(x, -HALF, -HALF, 2 * HALF, 2 * HALF, 3.5); x.fillStyle = c; x.fill(); };
    x.save(); iso(-s * 1.8); plate("#171d20"); x.restore();
    x.save(); iso(0); plate("#353e42"); x.clip(); x.strokeStyle = "rgba(255,255,255,.06)"; x.lineWidth = .2; x.beginPath(); for (let i = -40; i <= 40; i += 5) { x.moveTo(i, -40); x.lineTo(i, 40); x.moveTo(-40, i); x.lineTo(40, i); } x.stroke(); x.restore();
    if (!this.part) return; const full = Math.floor(this.n + 1e-6), f = this.n - full, busy = f > 0;
    const sweep = i => { const g = (i % 2 ? 1 : -1) * Q, c = Math.cos(g), q = Math.sin(g), v = -36 + 72 * f, P = (u, t) => [u * c - t * q, u * q + t * c]; x.beginPath(); [P(-70, -70), P(70, -70), P(70, v), P(-70, v)].forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.clip(); };
    const lay = (i, now) => {
      if (!now) { x.save(); iso(i * up); x.fillStyle = this.tint.side; x.fill(this.path, "evenodd"); x.restore(); }
      x.save(); iso(i * up + up * .62); if (now) sweep(i); x.fillStyle = now ? this.tint.now : this.tint.top; x.fill(this.path, "evenodd"); x.restore();
    };
    for (let i = 0; i < full; i++) lay(i, false); if (busy) lay(full, true);
    const top = busy ? full : full - 1; // 最上面那一層看得到噴頭畫的線
    if (top >= 0) { x.save(); iso(top * up + up * .62); if (busy) sweep(top); x.clip(this.path, "evenodd"); x.rotate((top % 2 ? 1 : -1) * Q); x.strokeStyle = this.tint.line; x.lineWidth = .22; x.beginPath(); for (let y = -36; y <= 36; y += .8) { x.moveTo(-40, y); x.lineTo(40, y); } x.stroke(); x.restore(); }
    if (this.n < LAYERS) { const g = (full % 2 ? 1 : -1) * Q, u = Math.sin(this.n * 46) * 25 * Math.sqrt(Math.max(.08, 1 - Math.pow(2 * f - 1, 2))), v = -30 + 60 * f, px = u * Math.cos(g) - v * Math.sin(g), py = u * Math.sin(g) + v * Math.cos(g); nozzle(x, d, cx + (px - py) * s * A, cy - (full + .7) * up + (px + py) * s * E, s * 1.15); }
  }
}
function rr(x, l, t, w, h, r) { x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
function nozzle(x, d, X, Y, s) {
  x.setTransform(d * s, 0, 0, d * s, d * X, d * Y); const p = (c, ...n) => { x.beginPath(); for (let i = 0; i < n.length; i += 2) i ? x.lineTo(n[i], n[i + 1]) : x.moveTo(n[i], n[i + 1]); x.closePath(); x.fillStyle = c; x.fill(); };
  p("#c9a25f", -.35, 0, .35, 0, 2.2, -3.2, 2.2, -5, -2.2, -5, -2.2, -3.2); p("#a5803f", 0, 0, .35, 0, 2.2, -3.2, 2.2, -5, .5, -5);
  p("#b4bdbf", -4, -5, 4, -5, 4, -9.6, -4, -9.6); p("#8f9a9d", 1.2, -5, 4, -5, 4, -9.6, 1.2, -9.6); p("#e2e6e4", -2.7, -9.6, 2.7, -9.6, 2.7, -90, -2.7, -90); p("#c5cdcd", 1, -9.6, 2.7, -9.6, 2.7, -90, 1, -90);
}
