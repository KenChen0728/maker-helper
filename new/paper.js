/* 摺紙剪窗花。
   F 是整張圓紙攤開的樣子（1 = 還有紙）。摺 k 次就是把每一格對到摺好的那一塊上，
   剪一刀會同時穿過每一層，所以攤開來一定左右對稱。 */
import { R, nest, area } from "./geo.js?v=2026.12.24.14";

export const N = 560, C = N / 2, RAD = 270, PPM = RAD / 30; // 成品半徑 30 mm，一公釐 9 格
const G1 = { nx: N, ny: N, ppm: 1, W: N, H: N };
/* 摺法：每一摺是一條通過中心的線，n 指向留下來的那一邊，另一邊翻過來。
   窗花對摺三次，變 8 層；雪花是六個角，要先對摺、再摺成三等份，變 6 層，再對摺一次變 12 層。 */
const s3 = Math.sqrt(3) / 2, s2 = Math.SQRT1_2;
export const FOLDS = {
  eight: { n: [[1, 0], [0, -1], [-s2, -s2]], tap: [1, 2, 3], layers: [1, 2, 4, 8], rot: [0, -90, -45, -22.5], wide: 45, crease: [[], [0], [0, 90], [0, 45, 90, 135]] },
  six: { n: [[0, -1], [-s3, -.5], [s3, -.5], [1, 0]], tap: [1, 3, 4], layers: [1, 2, 4, 6, 12], rot: [0, 0, 0, 0, -15], wide: 30, crease: [[], [90], [90], [30, 90, 150], [0, 30, 60, 90, 120, 150]] }
};
export const INKS = { red: { top: [193, 57, 45], turn: [140, 36, 28], dark: "#7d2119", edge: "#a02e23", chip: "#a93226", fold: "rgba(60,14,10,.34)" }, snow: { top: [241, 245, 246], turn: [168, 184, 192], dark: "#8d9fa8", edge: "#b4c3ca", chip: "#dfe7ea", fold: "rgba(92,116,128,.42)" } };
const rgb = c => `rgb(${c.map(Math.round).join()})`;

const fold = (sc, k, x, y) => { for (let i = 0; i < k; i++) { const n = sc.n[i], d = x * n[0] + y * n[1]; if (d < 0) { x -= 2 * d * n[0]; y -= 2 * d * n[1]; } } return [x, y]; };
/* 摺 k 次以後，摺好的那一塊攤平會出現在哪幾個地方：從最後一摺往回打開，每一摺多一倍 */
const TURNS = {};
function turnsOf(id, k) {
  const key = id + k; if (TURNS[key]) return TURNS[key]; let M = [[1, 0, 0, 1]];
  for (let i = k - 1; i >= 0; i--) { const [a, b] = FOLDS[id].n[i], p = 1 - 2 * a * a, q = -2 * a * b, r = 1 - 2 * b * b; M = M.concat(M.map(m => [p * m[0] + q * m[2], p * m[1] + q * m[3], q * m[0] + r * m[2], q * m[1] + r * m[3]])); }
  const seen = new Set(); return TURNS[key] = M.filter(m => { const t = m.map(v => Math.round(v * 50)).join(); return !seen.has(t) && seen.add(t); });
}
const MAP = {};
function mapOf(id, k) {
  const key = id + k; if (MAP[key]) return MAP[key];
  const m = new Int32Array(N * N), sc = FOLDS[id], cl = v => Math.max(0, Math.min(N - 1, Math.floor(v + C)));
  for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) { const [x, y] = fold(sc, k, gx + .5 - C, gy + .5 - C); m[gy * N + gx] = cl(y) * N + cl(x); }
  return MAP[key] = m;
}
const path = loops => { const p = new Path2D(); for (const l of loops) { l.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); } return p; };
const trace = m => path(R.trace(G1, m, { eps: .2, iters: 4 }));

const L = RAD * 1.25, half = (n, s, a) => { const d = [-n[1], n[0]], q = (u, v) => [d[0] * u + n[0] * v, d[1] * u + n[1] * v]; return [q(L, a), q(-L, a), q(-L, s * L), q(L, s * L)]; }; // 摺線一邊的整片，a 是多留一點點，免得有縫
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, mix = (a, b, t) => a + (b - a) * t;

/* 三種紙。都要左右、上下、斜的對稱，摺起來邊才會對齊 */
export const SHEETS = {
  round: ["圓的", (x, y) => Math.hypot(x, y) <= RAD],
  square: ["方的", (x, y) => Math.max(Math.abs(x), Math.abs(y)) <= RAD * .74],
  flower: ["海棠", (x, y) => { x = Math.abs(x); y = Math.abs(y); return Math.min(Math.hypot(x - RAD * .46, y), Math.hypot(x, y - RAD * .46)) <= RAD * .54; }],
  hexa: ["六角的", (x, y) => { x = Math.abs(x); y = Math.abs(y); return Math.max(x, x * .5 + y * s3) <= RAD * .88; }],
  petal: ["六瓣的", (x, y) => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; if (Math.hypot(x - Math.sin(a) * RAD * .56, y + Math.cos(a) * RAD * .56) <= RAD * .44) return true; } return Math.hypot(x, y) < RAD * .5; }]
};

export class Paper {
  constructor(canvas) {
    this.cv = canvas; this.x = canvas.getContext("2d"); this.chips = []; this.line = null; this.busy = false; this.top = 0; this.way = "eight"; this.ink = INKS.red; this.quick = matchMedia("(prefers-reduced-motion:reduce)").matches;
    this.reset(true); new ResizeObserver(() => this.draw()).observe(canvas);
  }
  reset(quiet, sheet) {
    this.sheet = sheet || this.sheet || "round"; const f = SHEETS[this.sheet][1], F = new Uint8Array(N * N); for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) if (f(gx + .5 - C, gy + .5 - C)) F[gy * N + gx] = 1;
    this.load(F); if (!quiet) this.draw();
  }
  load(F) { this.F = F; this.k = this.top = this.cuts = 0; this.old = []; this.ext = []; this.vc = {}; this.refresh(); }
  /* 這張紙摺 k 次以後、轉 rot 角度，佔多大的範圍（沒剪之前量一次，剪的時候才不會一直跳） */
  box(k, rot) {
    const id = this.way + k + ":" + rot.toFixed(2); if (this.ext[id]) return this.ext[id]; const f = SHEETS[this.sheet][1], c = Math.cos(rot), s = Math.sin(rot), b = [1e9, 1e9, -1e9, -1e9];
    for (let y = -C; y <= C; y += 6) for (let x = -C; x <= C; x += 6) { const q = fold(this.sc, k, x, y); if (Math.abs(q[0] - x) > .01 || Math.abs(q[1] - y) > .01 || !f(x, y)) continue; const u = x * c - y * s, v = x * s + y * c; b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v); } return this.ext[id] = b;
  }
  get sc() { return FOLDS[this.way]; }
  get layers() { return this.sc.layers[this.k]; }
  get max() { return this.sc.n.length; }
  refresh() { this.full = trace(this.F); this.U = this.folded(this.k); this.shape = this.k ? trace(this.U) : this.full; this.under = this.k ? this.below() : null; }
  /* 剪過又多摺一次：最上面那一層的洞，看到的是下面那一層的紙 */
  below() {
    const n = this.sc.n[this.k - 1], o = new Uint8Array(N * N); let any = 0;
    for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) { const i = gy * N + gx; if (!this.U[i]) continue; const x = gx + .5 - C, y = gy + .5 - C, d = 2 * (x * n[0] + y * n[1]), u = Math.floor(x - d * n[0] + C), v = Math.floor(y - d * n[1] + C); if (u >= 0 && v >= 0 && u < N && v < N && !this.F[v * N + u]) { o[i] = 1; any++; } }
    return any > 400 ? trace(o) : null;
  }
  folded(k) { const F = this.F, m = mapOf(this.way, k), U = new Uint8Array(N * N); for (let i = 0; i < F.length; i++) if (F[i]) U[m[i]] = 1; return U; }
  pieces() { return R.pieces(this.F, N, N, 60).length; }
  /* 數洞：太小、印不出來的不算 */
  holes() { return nest(R.trace(G1, this.F, { eps: .5, iters: 1 })).reduce((t, g) => t + g.holes.filter(h => Math.abs(area(h)) > 45).length, 0); }

  /* ---------- 剪 ---------- */
  cut(poly) {
    let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } if (Math.abs(a / 2) < 160) return { small: true };
    const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d", { willReadFrequently: true }); x.translate(C, C); x.beginPath(); poly.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill();
    const d = x.getImageData(0, 0, N, N).data, before = this.U, m = mapOf(this.way, this.k), F = this.F.slice(); let n = 0, edge = false;
    for (let i = 0; i < before.length; i++) if (before[i] && d[4 * i + 3] >= 128) { n++; if (!edge && (!before[i - 1] || !before[i + 1] || !before[i - N] || !before[i + N])) edge = true; }
    if (n < 60) return { small: true };
    for (let i = 0; i < F.length; i++) if (F[i] && d[4 * m[i] + 3] >= 128) F[i] = 0;
    // 剪斷的那幾塊會掉下去，只留最大的一塊
    const U = new Uint8Array(N * N); for (let i = 0; i < F.length; i++) if (F[i]) U[m[i]] = 1;
    let best = null; const all = []; R.components(U.slice(), N, N, l => { all.push(l); if (!best || l.length > best.length) best = l; return false; });
    if (!best || best.length < before.reduce((s, v) => s + v, 0) * .12) return { all: true };
    const keep = new Uint8Array(N * N); for (const p of best) keep[p] = 1;
    for (let i = 0; i < F.length; i++) if (F[i] && !keep[m[i]]) F[i] = 0;
    this.old.push(this.F); if (this.old.length > 24) this.old.shift(); this.F = F; this.cuts++;
    const gone = new Uint8Array(N * N); for (let i = 0; i < gone.length; i++) gone[i] = before[i] && !keep[i] ? 1 : 0;
    this.refresh(); if (!this.quick) this.drop(gone); this.draw(); return { hole: !edge, n };
  }
  undo() { if (!this.old.length) return false; this.F = this.old.pop(); this.cuts--; this.refresh(); this.draw(); return true; }
  drop(gone) { for (const p of R.pieces(gone, N, N, 40)) { const c = R.centroid(G1, p); this.chips.push({ p: trace(p), c, t: 0, r: (Math.random() - .5) * 2.4, vx: (Math.random() - .5) * 60 }); } if (!this.falling) { this.falling = true; let last = performance.now(); const f = now => { const dt = Math.min(.04, (now - last) / 1000); last = now; this.chips = this.chips.filter(k => (k.t += dt) < .75); this.draw(); if (this.chips.length) requestAnimationFrame(f); else { this.falling = false; } }; requestAnimationFrame(f); } }

  /* ---------- 摺、打開 ---------- */
  step(to) { // 一次只翻一摺；to 是翻完的摺數
    const from = this.k, up = to > from, j = Math.max(from, to), ms = this.quick ? 0 : 430;
    return new Promise(done => { const t0 = performance.now(); const f = now => { const t = ms ? Math.min(1, (now - t0) / ms) : 1, e = ease(t); this.anim = { j, s: up ? mix(1, -1, e) : mix(-1, 1, e), a: from, b: to, e }; this.draw(); if (t < 1) requestAnimationFrame(f); else { this.anim = null; this.k = to; this.refresh(); this.draw(); done(); } }; requestAnimationFrame(f); });
  }
  async foldOnce() { if (this.busy || this.k >= this.max) return false; this.busy = true; const to = this.sc.tap.find(t => t > this.k); while (this.k < to) await this.step(this.k + 1); this.top = Math.max(this.top, this.k); this.busy = false; return true; }
  async foldTo(k) { if (this.busy) return; this.busy = true; while (this.k < k) await this.step(this.k + 1); this.busy = false; }
  async open() { if (this.busy) return; this.busy = true; while (this.k > 0) await this.step(this.k - 1); this.busy = false; }

  /* ---------- 畫 ---------- */
  size() { return [this.cv.clientWidth, this.cv.clientHeight]; } // 不受搖晃的旋轉影響
  view(k, w, h) { // 摺好的紙放在哪裡、放多大
    if (this.hang) { const top = h * .13, s = Math.min(w * .43, (h - top) * .47) / RAD; return { s, rot: 0, cx: w / 2, cy: top + RAD * s * 1.03 }; } // 掛在窗上
    const I = k && this.inset ? this.inset(w, h) : null, key = [this.way, this.sheet, k, w, h, I ? I[0] : 0].join(); if (this.vc[key]) return this.vc[key]; let v = this.fit(k, w, h);
    if (I && this.hits(k, v, w - I[0], h - I[1])) { const a = this.fit(k, w - I[0], h), b = this.fit(k, w, h - I[1]); v = a.s > b.s ? a : b; } return this.vc[key] = v; // 右下角放「打開會像這樣」，壓到就讓開
  }
  hits(k, v, X, Y) { const f = SHEETS[this.sheet][1], c = Math.cos(v.rot) * v.s, s = Math.sin(v.rot) * v.s; for (let y = -C; y <= C; y += 9) for (let x = -C; x <= C; x += 9) { const q = fold(this.sc, k, x, y); if (Math.abs(q[0] - x) < .01 && Math.abs(q[1] - y) < .01 && f(x, y) && v.cx + x * c - y * s > X && v.cy + x * s + y * c > Y) return true; } return false; }
  fit(k, w, h) {
    const r0 = this.sc.rot[k] * Math.PI / 180; let best = null; for (const rot of this.sc.wide * (k === this.max ? 1 : 9) <= 45 ? [r0, r0 + Math.PI / 2] : [r0]) { const b = this.box(k, rot), s = Math.min(w * .9 / (b[2] - b[0]), h * .88 / (b[3] - b[1])); if (!best || s > best.s * 1.18) best = { s, rot, cx: w / 2 - s * (b[0] + b[2]) / 2, cy: h / 2 - s * (b[1] + b[3]) / 2 }; } return best; // 墊子又寬又扁時橫著放，紙才夠大
  }
  now(w, h) { const a = this.anim; if (!a) return this.view(this.k, w, h); const p = this.view(a.a, w, h), q = this.view(a.b, w, h); return { s: mix(p.s, q.s, a.e), rot: mix(p.rot, q.rot, a.e), cx: mix(p.cx, q.cx, a.e), cy: mix(p.cy, q.cy, a.e) }; }
  toPaper(px, py) { const [w, h] = this.size(), v = this.view(this.k, w, h), x = (px - v.cx) / v.s, y = (py - v.cy) / v.s, c = Math.cos(-v.rot), s = Math.sin(-v.rot); return [x * c - y * s, x * s + y * c]; }
  hit(px, py) { const [x, y] = this.toPaper(px, py), gx = Math.floor(x + C), gy = Math.floor(y + C); return gx >= 0 && gy >= 0 && gx < N && gy < N && !!this.U[gy * N + gx]; }
  draw() {
    const [w, h] = this.size(); if (!w || !h) return; const d = Math.min(2.5, devicePixelRatio || 1), cv = this.cv, x = this.x;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    const v = this.now(w, h), a = this.anim, hi = a ? a.j : 0, lo = hi - 1, form = a ? this.full : this.shape;
    const base = oy => { x.setTransform(d, 0, 0, d, 0, 0); x.translate(v.cx, v.cy + (oy || 0)); x.rotate(v.rot); x.scale(v.s, v.s); };
    const clip = p => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.clip(); };
    const sc = this.sc, I = this.ink, only = k => { for (let i = 0; i < k; i++) clip(half(sc.n[i], 1, -.6)); };
    const paint = (p, col) => { x.fillStyle = col; x.fill(p, "evenodd"); };
    const n = Math.log2(sc.layers[a ? lo : this.k]) * 1.6; // 摺越多層，邊緣看起來越厚
    if (this.hang) { x.setTransform(d, 0, 0, d, 0, 0); x.strokeStyle = "#97291f"; x.lineWidth = 2.4; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, v.cy - RAD * v.s * .955); x.stroke(); }
    x.save(); base(this.hang ? 2 : 3 + n); if (!this.hang) x.shadowColor = "rgba(18,30,30,.4)"; if (!this.hang) { x.shadowBlur = 16 * d; x.shadowOffsetY = 7 * d; } if (a) only(hi); paint(form, I.dark); x.restore();
    for (let i = n; i > 0; i -= 1.25) { x.save(); base(i); if (a) only(hi); paint(form, Math.round(i / 1.25) % 2 ? I.edge : I.dark); x.restore(); }
    x.save(); base(); if (a) only(hi); paint(form, rgb(I.top)); this.grain(x, form); x.restore();
    if (a) { // 正在翻的那一片：沿著摺線縮放，立起來的時候最窄、最暗
      const [nx, ny] = sc.n[hi - 1], m = a.s - 1, k = Math.abs(a.s), lift = 10 * Math.sqrt(1 - k * k);
      x.save(); base(-lift); x.transform(1 + m * nx * nx, m * nx * ny, m * nx * ny, 1 + m * ny * ny, 0, 0); only(lo); clip(half(sc.n[hi - 1], -1, .6));
      paint(form, rgb(I.turn.map((c, i) => mix(c, I.top[i], k)))); this.grain(x, form); x.restore();
    }
    if (!a && this.under) { x.save(); base(); x.clip(this.under, "evenodd"); paint(this.under, rgb(I.top.map((c, i) => mix(c, I.turn[i], .5)))); x.strokeStyle = I.dark; x.lineWidth = 7 / v.s; x.stroke(this.under); x.restore(); }
    if (!a && !this.k && this.top) { // 打開以後看得到摺痕
      x.save(); base(); x.clip(form, "evenodd"); x.lineWidth = 1.1 / v.s;
      for (const [c, o] of [[I.fold, 0], ["rgba(255,235,230,.4)", 1.2 / v.s]]) { x.strokeStyle = c; x.beginPath(); for (const g of sc.crease[this.top] || []) { const t = g * Math.PI / 180, X = Math.sin(t) * L, Y = -Math.cos(t) * L; x.moveTo(X + o, Y + o); x.lineTo(-X + o, -Y + o); } x.stroke(); }
      x.restore();
    }
    for (const c of this.chips) { const t = c.t / .75; x.save(); x.setTransform(d, 0, 0, d, 0, 0); x.translate(v.cx + c.vx * c.t, v.cy + 420 * c.t * c.t + 30 * c.t); x.rotate(v.rot); x.scale(v.s, v.s); x.translate(c.c[0], c.c[1]); x.rotate(c.r * t); x.translate(-c.c[0], -c.c[1]); x.globalAlpha = 1 - t * t; paint(c.p, I.chip); x.restore(); }
    if (this.line && this.line.length > 1) {
      x.setTransform(d, 0, 0, d, 0, 0); x.beginPath(); this.line.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.lineJoin = x.lineCap = "round";
      x.fillStyle = "rgba(255,255,255,.22)"; x.fill(); x.strokeStyle = "rgba(40,8,6,.55)"; x.lineWidth = 4.5; x.stroke(); x.strokeStyle = "#fff"; x.lineWidth = 2; x.setLineDash([7, 6]); x.stroke(); x.setLineDash([]);
    }
    this.peek();
  }
  /* 打開會像這樣：攤平的樣子，正在圈的那一刀先挖空給你看 */
  peek() {
    if (this.pq || !this.pv || !this.pv.clientWidth) return; this.pq = requestAnimationFrame(() => {
      this.pq = 0; const cv = this.pv, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d), o = this.po = this.po || document.createElement("canvas"), I = this.ink, s = Math.min(w, h) * .465 / RAD * d;
      for (const q of [cv, o]) if (q.width !== W || q.height !== H) { q.width = W; q.height = H; } const y = o.getContext("2d"), x = cv.getContext("2d");
      y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, W, H); y.setTransform(s, 0, 0, s, W / 2, H / 2 - d); y.fillStyle = rgb(I.top); y.fill(this.full, "evenodd"); this.grain(y, this.full);
      y.save(); y.clip(this.full, "evenodd"); y.lineWidth = 1.2 * d / s; y.strokeStyle = I.fold; y.beginPath(); for (const g of this.sc.crease[this.k] || []) { const t = g * Math.PI / 180, X = Math.sin(t) * L, Y = -Math.cos(t) * L; y.moveTo(X, Y); y.lineTo(-X, -Y); } y.stroke(); y.restore();
      if (this.line && this.line.length > 3) { const p = path([this.line.map(q => this.toPaper(q[0], q[1]))]); y.save(); y.globalCompositeOperation = "destination-out"; for (const m of turnsOf(this.way, this.k)) { y.save(); y.transform(m[0], m[2], m[1], m[3], 0, 0); y.fill(p); y.restore(); } y.restore(); }
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); for (const [c, b, f] of [["rgba(18,30,30,.4)", 9, 5], [I.dark, 0, 2]]) { x.shadowColor = c; x.shadowBlur = b * d; x.shadowOffsetY = f * d; x.drawImage(o, 0, 0); } x.shadowColor = "transparent";
    });
  }
  grain(x, p) { if (!Paper.g) { const c = document.createElement("canvas"); c.width = c.height = 160; const q = c.getContext("2d"), im = q.createImageData(160, 160); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = s / 0x7fffffff; im.data[i] = im.data[i + 1] = im.data[i + 2] = v > .5 ? 255 : 0; im.data[i + 3] = 7 + v * 9; } q.putImageData(im, 0, 0); Paper.g = c; } x.save(); x.fillStyle = x.createPattern(Paper.g, "repeat"); x.fill(p, "evenodd"); x.restore(); }
}

/* 示範用的剪法：cuts 裡每個點是 [0–1 的角度, 0–1 的半徑]，用在樣品和老師的大螢幕 */
export function autoCut(p, k, cuts, way = "eight", sheet = "round") {
  p.way = way; p.reset(true, sheet); p.k = p.top = k; p.refresh(); const q = p.quick, w = (way === "six" ? { 1: 180, 3: 60, 4: 30 }[k] : 360 / Math.pow(2, k)) * Math.PI / 180, a0 = way === "six" && k < 4 ? -w / 2 : 0; p.quick = true;
  for (const c of cuts) p.cut(c.map(([u, r]) => { const a = a0 + u * w; return [Math.sin(a) * r * RAD, -Math.cos(a) * r * RAD]; }));
  p.quick = q; return p.F;
}
