/* 印：噴頭走到哪，線就擠到哪。先描邊，再來回填滿，下一層換個方向，一層一層疊起來。
   站在機器前面往下看的樣子：板子是平的，列印頭正面對著你，掛在一根橫桿上（照 ARCO 畫，蓋著殼；裡面長什麼樣子，簡報前一張拆開看過了）。
   真的線只有 0.4 公釐寬，這裡畫成 1.7 公釐，才看得到是怎麼擠的；列印頭畫成真的四成大，才不會把窗花擋住。 */
import { toPath } from "./geo.js?v=2026.12.24.11";
import { THICK, LAYERS } from "./part.js?v=2026.12.24.11";
import { COVER, FAN, TIP, RINGS } from "./head.js?v=2026.12.24.11";

const FLAT = .58, TALL = .81, HEAD = .4, HALF = 37, // FLAT＝往前後多扁，TALL＝往上多高
  Q = Math.PI / 4, ROAD = 1.7, GAP = 1.95, still = matchMedia("(prefers-reduced-motion:reduce)");
const TINT = { red: { side: "#7d2017", now: "#d9523f", top: "#b5352a", line: "rgba(255,214,202,.5)", hot: "#ffb48a" }, snow: { side: "#8d9fa8", now: "#ffffff", top: "#e1e8ea", line: "rgba(255,255,255,.75)", hot: "#ffe2c4" } };

/* 一層的路線：[x0, y0, x1, y1, 有沒有在擠] */
function route(loops, g) {
  const out = [], c = Math.cos(g), s = Math.sin(g); let at = null; const go = (x, y, on) => { if (at && (at[0] !== x || at[1] !== y)) out.push([at[0], at[1], x, y, on]); at = [x, y]; };
  for (const l of loops) { l.forEach((p, i) => go(p[0], p[1], i > 0)); go(l[0][0], l[0][1], true); } const edge = out.length;
  const L = loops.map(l => l.map(([x, y]) => [x * c + y * s, y * c - x * s])); let back = false;
  for (let v = -40; v <= 40; v += GAP) { const X = []; for (const l of L) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; if ((a[1] > v) !== (b[1] > v)) X.push(a[0] + (v - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); } X.sort((a, b) => a - b); const S = []; for (let i = 0; i + 1 < X.length; i += 2) if (X[i + 1] - X[i] > 3.4) S.push([X[i] + 1.5, X[i + 1] - 1.5]); if (!S.length) continue; if (back) S.reverse(); for (const [a, b] of S) { const [p, q] = back ? [b, a] : [a, b]; go(p * c - v * s, p * s + v * c, false); go(q * c - v * s, q * s + v * c, true); } back = !back; }
  let len = 0, rim = 0; const R = out.map((o, i) => { const d = Math.hypot(o[2] - o[0], o[3] - o[1]) * (o[4] ? 1 : .3); len += d; if (i < edge) rim = len; return { o, d, end: len }; }); // 空走比較快
  const all = [new Path2D(), new Path2D()]; R.forEach(({ o }, i) => { if (o[4]) { const p = all[i < edge ? 0 : 1]; p.moveTo(o[0], o[1]); p.lineTo(o[2], o[3]); } }); return { R, len, rim: rim / len, edge, all };
}

export class Bed {
  constructor(canvas) { this.cv = canvas; this.x = canvas.getContext("2d"); this.n = 0; this.zoom = 0; this.park = 1; this.part = null; new ResizeObserver(() => this.draw()).observe(canvas); }
  set(part, ink = "red") { this.part = part; this.tint = TINT[ink]; this.path = new Path2D(toPath(part.loops)); this.ways = [route(part.loops, -Q), route(part.loops, Q)]; { const P = part.loops.flat(), r = i => Math.max(...P.map(p => p[i])) - Math.min(...P.map(p => p[i])); this.wide = r(0); this.deep = r(1) * FLAT; } this.n = 0; this.zoom = 0; this.park = 1; this.draw(); }
  /* n 可以有小數：5.4 = 第 6 層走到四成 */
  to(n) { this.n = Math.max(0, Math.min(LAYERS, n)); this.park = this.n ? 0 : 1; if (this.n >= LAYERS) this.zoom = 0; this.draw(); }
  get rim() { return this.n % 1 < this.ways[Math.floor(this.n) % 2].rim; } // 還在描邊
  /* 過了 dt 秒。慢：一秒擠 80 公釐左右，眼睛跟得上；快：一秒一層多 */
  tick(dt, slow) {
    dt = Math.max(0, dt); // 第一格的時間有時候會是負的
    if (this.park > 0) { this.park = Math.max(0, this.park - dt * 2.2); return this.draw(); } // 還沒開始時停在板子中間，整顆看得到；先移到起點才開始擠
    const way = this.ways[Math.floor(this.n) % 2], next = Math.floor(this.n + 1e-6) + 1, n = this.n + dt * (slow ? 80 / way.len : 1.4); this.n = Math.min(LAYERS, slow ? Math.min(next, n) : n);
    const want = slow && !still.matches && this.n < LAYERS ? 1 : 0; this.zoom += (want - this.zoom) * Math.min(1, dt * (want ? 1.2 : 2.5)); if (this.n >= LAYERS) this.rest(); this.draw();
  }
  /* 印好了：鏡頭慢慢退回來 */
  rest() { const f = () => { if (this.n < LAYERS || this.zoom < .004) { if (this.n >= LAYERS) this.zoom = 0; return this.draw(); } this.zoom *= .86; this.draw(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  /* 噴頭現在在哪、走到第幾段 */
  head() { const w = this.ways[Math.floor(this.n) % 2], d = (this.n % 1) * w.len; let a = 0, b = w.R.length - 1; while (a < b) { const m = a + b >> 1; if (w.R[m].end < d) a = m + 1; else b = m; } const { o, d: l, end } = w.R[a], t = l ? Math.max(0, Math.min(1, 1 - (end - d) / l)) : 1; return [o[0] + (o[2] - o[0]) * t, o[1] + (o[3] - o[1]) * t, a, o[4]]; }
  draw() {
    const b = this.cv.getBoundingClientRect(), w = b.width, h = b.height; if (!w || !h) return; const d = Math.min(2.5, devicePixelRatio || 1), cv = this.cv, x = this.x;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    const s0 = Math.min(w / 84, h / 68), near = this.part && !this.whole ? Math.max(1, Math.min(1.5, w * .9 / this.wide / s0, h * .6 / this.deep / s0)) : 1, s = s0 * (1 + this.zoom * (near - 1)), up = s * THICK / LAYERS * 3.5, cx = w / 2, cy = h * .63; // 慢慢看的時候靠近一點，但整片都在畫面裡。 厚度畫成實際的 3.5 倍，才看得到層
    const iso = lift => x.setTransform(d * s, 0, 0, d * s * FLAT, d * cx, d * (cy - lift));
    const plate = c => { x.beginPath(); rr(x, -HALF, -HALF, 2 * HALF, 2 * HALF, 3.5); x.fillStyle = c; x.fill(); };
    x.save(); iso(-s * 1.8); plate("#171d20"); x.restore();
    x.save(); iso(0); plate("#353e42"); x.clip(); x.strokeStyle = "rgba(255,255,255,.06)"; x.lineWidth = .2; x.beginPath(); for (let i = -40; i <= 40; i += 5) { x.moveTo(i, -40); x.lineTo(i, 40); x.moveTo(-40, i); x.lineTo(40, i); } x.stroke(); x.restore();
    if (!this.part) return; const T = this.tint, full = Math.floor(this.n + 1e-6), busy = this.n - full > 1e-6; x.lineCap = "round"; x.lineJoin = "round";
    /* 擠出來的線：底下一條深的，上面一條亮的，看起來是圓圓的一條 */
    const roads = (i, rim, fill, c) => { const lines = (lift, col, wd) => { x.save(); iso(lift); x.clip(this.path, "evenodd"); x.strokeStyle = col; x.lineWidth = wd * 2; x.stroke(rim); x.lineWidth = wd; x.stroke(fill); x.restore(); }; lines(i * up, T.side, ROAD); lines(i * up + up * .62, c, ROAD - .1); x.save(); iso(i * up + up * .75); x.clip(this.path, "evenodd"); x.strokeStyle = T.line; x.lineWidth = .3; x.stroke(fill); x.restore(); };
    for (let i = 0; i < full; i++) { x.save(); iso(i * up); x.fillStyle = T.side; x.fill(this.path, "evenodd"); x.restore(); if (i < full - 1) { x.save(); iso(i * up + up * .62); x.fillStyle = T.top; x.fill(this.path, "evenodd"); x.restore(); } else roads(i, this.ways[i % 2].all[0], this.ways[i % 2].all[1], T.top); }
    if (this.n >= LAYERS) return; const p = this.head(), q = this.park * this.park * (3 - 2 * this.park); p[0] *= 1 - q; p[1] += (12 - p[1]) * q;
    if (busy) {
      const { R, edge } = this.ways[full % 2], rim = new Path2D(), fill = new Path2D(), hot = new Path2D(); let left = 9;
      for (let i = 0; i <= p[2]; i++) { const o = R[i].o; if (!o[4]) continue; const q = i < edge ? rim : fill; q.moveTo(o[0], o[1]); if (i === p[2]) q.lineTo(p[0], p[1]); else q.lineTo(o[2], o[3]); } roads(full, rim, fill, T.now);
      if (p[3]) { let e = [p[0], p[1]]; for (let i = p[2]; i >= 0 && left > 0 && R[i].o[4]; i--) { const o = R[i].o, l = Math.hypot(e[0] - o[0], e[1] - o[1]), t = Math.min(1, left / (l || 1)); hot.moveTo(e[0], e[1]); hot.lineTo(e[0] + (o[0] - e[0]) * t, e[1] + (o[1] - e[1]) * t); left -= l; e = [o[0], o[1]]; } x.save(); iso(full * up + up * .7); x.clip(this.path, "evenodd"); x.strokeStyle = T.hot; x.globalAlpha = .75; x.lineWidth = p[2] < edge ? 2.6 : 1.1; x.stroke(hot); x.restore(); } // 剛擠出來的還是熱的
    }
    head(x, d, cx + p[0] * s, cy - (full + (busy && !p[3] ? 1.6 : .8)) * up + p[1] * s * FLAT, s * HEAD, w, still.matches ? 0 : performance.now() / 130);
  }
}
function rr(x, l, t, w, h, r) { x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
/* 列印頭：後面一根橫桿，上面一條白管子把線送進來。k 是風扇轉到哪 */
const cache = {}, P2 = d => cache[d] = cache[d] || new Path2D(d);
function head(x, d, X, Y, s, w, k) {
  const v = s * TALL; x.setTransform(d, 0, 0, d, 0, 0);
  for (const [a, b, c] of [[-74, -50, "#1f2629"], [-74, -71, "#3a454a"], [-66, -63, "#6d4637"], [-60, -57, "#6d4637"]]) { x.fillStyle = c; x.fillRect(0, Y + a * v, w, (b - a) * v); }
  const top = Y - 110 * v, bend = (X - w / 2) * .5; x.lineCap = "round"; for (const [c, q] of [["#c3cccd", 6.4], ["#eef1ef", 4.2]]) { x.strokeStyle = c; x.lineWidth = q * s; x.beginPath(); x.moveTo(X, top); x.bezierCurveTo(X, top - 46 * v, w / 2 + bend * .4, top - 40 * v, w / 2 + bend * .2, -40); x.stroke(); }
  x.setTransform(d * s, 0, 0, d * v, d * X, d * Y); const all = L => { for (const [p, f, c, q] of L) { if (f) { x.fillStyle = f; x.fill(P2(p), "evenodd"); } if (c) { x.strokeStyle = c; x.lineWidth = q; x.stroke(P2(p)); } } };
  all(RINGS); all(TIP); all(COVER); x.translate(0, -62); x.rotate(k); all(FAN);
}
