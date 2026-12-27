/* 連桿走路機的計算。單位是孔距（樂高兩個孔的中心相隔 8 公釐），x 往前、y 往上，原點在馬達中心。
   每邊一個曲柄，前腳和後腳照鏡子、共用同一根插銷；左右兩邊差半圈。
   孔位照 LDraw 零件庫，一箱幾個照樂高官方的 Element Overview（最少的那一份）。
   走路是「一步一步站穩」地算：每個瞬間找出是哪三隻腳在撐，身體跟著腳推出去。拿 MuJoCo 3D 對過，見 walker/check.py。 */
const line = n => Array.from({ length: n }, (_, i) => [i, 0]);
/* 每一種棍子：孔的位置、顏色、叫什麼、一箱幾根、哪幾個是十字孔 */
export const BEAM = {
  3: { h: line(3), c: "#e6b63d", n: "黃色 3 孔棍", q: 6 }, 5: { h: line(5), c: "#a8456b", n: "桃紅 5 孔棍", q: 4 }, 7: { h: line(7), c: "#5fb0cb", n: "藍色 7 孔棍", q: 6 }, 9: { h: line(9), c: "#1b2329", n: "黑色 9 孔棍", q: 4 }, 11: { h: line(11), c: "#a8456b", n: "桃紅 11 孔棍", q: 4 }, 13: { h: line(13), c: "#5fb0cb", n: "藍色 13 孔棍", q: 4 }, 15: { h: line(15), c: "#1b2329", n: "黑色 15 孔棍", q: 6 },
  Z: { h: [...line(7), [8, -2], [8, -3], [8, -4]], c: "#1b2329", n: "黑色雙彎棍", q: 4, x: [0, 9] }
};
export const TURN = 72, TIP = .5; // 一圈算幾格、棍子頭的半徑。腳尖包不包橡膠，MuJoCo 試過幾乎沒差，所以不放進來
const COM = [-1.98, 1.63]; let com = COM; // 主機、兩顆馬達、長軌合起來的重心（馬達軸裝在主機中心前面 2 格）。前面多裝了頭的，設計裡自己寫 com
/* 疊在第幾層：離主機中心幾格。曲柄 1 是直接插在馬達上，曲柄 2 要先裝一根 5 孔棍，所以整組往外一層 */
export const layer = d => d.r === 1 ? { fl: 5, rl: 6, fr: 6, rr: 5, rail: 4 } : { fl: 6, rl: 7, fr: 5, rr: 6, rail: 4, arm: 5 };
/* 曲柄轉到 t（弧度）時，長棍每個孔在哪、膝蓋在哪。轉不過去就回傳 null */
export function pose(d, t, rear) {
  const s = rear ? -1 : 1, u = rear ? Math.PI - t : t, H = BEAM[d.leg].h, A = H[d.a], B = H[d.b], m = Math.hypot(B[0] - A[0], B[1] - A[1]), cx = d.r * Math.cos(u), cy = d.r * Math.sin(u), dx = d.gx - cx, dy = d.gy - cy, D = Math.hypot(dx, dy); if (D > d.l + m - 1e-6 || D < Math.abs(d.l - m) + 1e-6) return null;
  const q = (m * m - d.l * d.l + D * D) / (2 * D), h = Math.sqrt(Math.max(0, m * m - q * q)), jx = cx + q * dx / D - d.br * h * dy / D, jy = cy + q * dy / D + d.br * h * dx / D, an = Math.atan2(jy - cy, jx - cx) - Math.atan2((B[1] - A[1]) * d.f, B[0] - A[0]), c = Math.cos(an), n = Math.sin(an), P = H.map(p => { const x = p[0] - A[0], y = (p[1] - A[1]) * d.f; return [s * (cx + c * x - n * y), cy + n * x + c * y]; });
  const ang = Math.acos(Math.max(-1, Math.min(1, (m * m + d.l * d.l - D * D) / (2 * m * d.l)))) * 180 / Math.PI; return { C: [s * cx, cy], J: [s * jx, jy], G: [s * d.gx, d.gy], H: P, F: P[d.c], ang: Math.min(ang, 180 - ang) };
}
/* 兩段棍子最近的距離 */
const pt = (p, a, b) => { const ux = b[0] - a[0], uy = b[1] - a[1], L = ux * ux + uy * uy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / L)) : 0; return Math.hypot(p[0] - a[0] - t * ux, p[1] - a[1] - t * uy); }, side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const apart = (a, b, c, e) => side(a, b, c) * side(a, b, e) < 0 && side(c, e, a) * side(c, e, b) < 0 ? 0 : Math.min(pt(a, c, e), pt(b, c, e), pt(c, a, b), pt(e, a, b)), near = (P, Q) => { let m = 9; for (let i = 1; i < P.length; i++) for (let j = 1; j < Q.length; j++) m = Math.min(m, apart(P[i - 1], P[i], Q[j - 1], Q[j])); return m; };
/* 短棍整根的兩頭在哪：支點接第 1 孔，膝蓋接第 l+1 孔，後面可能還多幾孔 */
const rod = (G, J, d) => { const k = (rodOf(d) - 1) / d.l; return [G, [G[0] + (J[0] - G[0]) * k, G[1] + (J[1] - G[1]) * k]]; };
export const rodOf = d => [3, 5, 7, 9, 11, 13, 15].find(n => n > d.l);
/* 整圈算一次：每一格前後腳的位置，順便檢查轉不轉得過去、會不會撞、腳尖是不是最低 */
export function trace(d) {
  const F = [], R = []; let ang = 90, hit = null, low = null; for (let i = 0; i < TURN; i++) { const t = i * 2 * Math.PI / TURN, a = pose(d, t, false), b = pose(d, t, true); if (!a || !b) return { ok: false, why: "stuck", at: i }; F.push(a); R.push(b); ang = Math.min(ang, a.ang); }
  const L = layer(d); for (let i = 0; i < TURN; i++) { const a = F[i], b = R[i], see = (w, m, lim) => { if (m < lim && !hit) hit = { at: i, who: w }; };
    see(["fl", "rr"], near(a.H, rod(b.G, b.J, d)), .980); see(["rl", "fr"], L.rl === L.fr ? near(b.H, rod(a.G, a.J, d)) : 9, .980); if (d.r === 2) see(["arm", "fr"], near([[-a.C[0], -a.C[1]], a.C], rod(a.G, a.J, d)), .980); see(["fl", "pin"], near(a.H, [d.r === 1 ? a.G : b.G, d.r === 1 ? a.G : b.G]), .800);
    for (let k = 0; k < a.H.length; k++) if (a.H[k][1] < a.F[1] - .020 && !low) low = { at: i, k }; if (rod(a.G, a.J, d)[1][1] < a.F[1] - .020 && !low) low = { at: i, k: -1 }; }
  const Y = F.map(p => p.F[1]); return { ok: !hit && !low && ang >= 20, why: hit ? "hit" : low ? "low" : ang < 20 ? "tight" : "", hit, low, ang, F, R, top: Math.max(...Y), deep: Math.min(...Y), path: F.map(p => p.F), back: R.map(p => p.F) };
}
/* ---------- 走一圈 ---------- */
export function walk(d, T = trace(d), dir = -1) {
  if (!T.F) return null; com = d.com || COM; const L = layer(d), N = TURN, half = N / 2, at = i => ((i % N) + N) % N, feet = i => [[...T.F[at(i)].F, L.fl], [...T.R[at(i)].F, L.rl], [...T.F[at(i + half)].F, -L.fl], [...T.R[at(i + half)].F, -L.rl]].map(p => [p[0], p[2], p[1] - TIP]);
  const out = []; let X = 0, Yaw = 0, Yl = 0, prev = null, v = [0, 0, 0], falls = 0, up = 0, clear = 9; for (let n = 0; n <= 2 * N; n++) { const P = feet(dir * n), s = stand(P); if (!s) { falls++; out.push(null); prev = null; continue; }
    if (prev) { // 站著的腳在桌上儘量不滑：找身體怎麼移動，三隻腳滑的總量最小
      const K = s.on.map((i, k) => ({ a: turnBy(prev.s, prev.P[i]), b: turnBy(s, P[i]), w: s.load[k] })); for (let it = 0; it < 8; it++) { let a11 = 1e-9, a12 = 0, a13 = 0, a22 = 1e-9, a23 = 0, a33 = 1e-6, b1 = 0, b2 = 0, b3 = 0; for (const { a, b, w } of K) { const dx = b[0] - a[0], dy = b[1] - a[1], sx = dx + v[0] - v[2] * b[1], sy = dy + v[1] + v[2] * b[0], g = Math.max(w, .02) / Math.max(.002, Math.hypot(sx, sy)); a11 += g; a22 += g; a13 -= g * b[1]; a23 += g * b[0]; a33 += g * (b[0] * b[0] + b[1] * b[1]); b1 -= g * dx; b2 -= g * dy; b3 -= g * (-dx * b[1] + dy * b[0]); } v = solve3(a11, a12, a13, a22, a23, a33, b1, b2, b3); }
      X += v[0] * Math.cos(Yaw) - v[1] * Math.sin(Yaw); Yl += v[0] * Math.sin(Yaw) + v[1] * Math.cos(Yaw); Yaw += v[2]; }
    for (const x of [1.5, -7.5]) clear = Math.min(clear, (-1.5 - s.z0 - s.A * x) / Math.sqrt(1 + s.A * s.A)); for (const q of P) up = Math.max(up, q[2] - s.z0 - s.A * q[0] - s.B * q[1]); prev = { s, P }; out.push({ edge: s.edge, x: X, y: Yl, yaw: Yaw, z: s.z, pitch: s.pitch, roll: s.roll, on: s.on, P }); }
  const G = out.slice(N).filter(Boolean); if (falls > 2 || G.length < N) return { falls, out }; const p = G.map(o => o.pitch * 180 / Math.PI), r = G.map(o => o.roll * 180 / Math.PI), z = G.map(o => o.z); return { falls: 0, out, lift: up * 8, clear: clear * 8, edge: Math.min(...G.map(o => o.edge)) * 8, per: (G[G.length - 1].x - G[0].x) * 8, yaw: (G[G.length - 1].yaw - G[0].yaw) * 180 / Math.PI, pitch: [Math.min(...p), Math.max(...p)], roll: [Math.min(...r), Math.max(...r)], bob: (Math.max(...z) - Math.min(...z)) * 8 };
}
const turnBy = (s, p) => [s.c * p[0] + s.n * p[2], s.e * p[1] - s.o * p[2]];
/* 哪三隻腳在撐：三點的平面上，其他腳都在上面，重心又落在三角形裡 */
function stand(P) {
  let best = null; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    const a = P[i], b = P[j], c = P[k], D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(D) < .5) continue; // z = z0 + A x + B y
    const A = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / D, B = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / D, z0 = a[2] - A * a[0] - B * a[1]; let worst = 0; for (const q of P) worst = Math.min(worst, q[2] - z0 - A * q[0] - B * q[1]); if (worst < -.002) continue;
    const nn = 1 / (1 + A * A + B * B), t = (com[1] - z0 - A * com[0]) * nn, gx = com[0] + A * t, gy = B * t; // 重心垂直落到平面上的點
    const w1 = ((b[0] - gx) * (c[1] - gy) - (b[1] - gy) * (c[0] - gx)) / D, w2 = ((c[0] - gx) * (a[1] - gy) - (c[1] - gy) * (a[0] - gx)) / D, w3 = 1 - w1 - w2, m = Math.min(w1, w2, w3); if (m < -.001) continue; if (!best || m > best.m) best = { m, on: [i, j, k], load: [w1, w2, w3], A, B, z0, gx, gy }; }
  if (!best) return null; const { A, B, z0, gx, gy } = best, H = hull(P); let edge = 9; for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length]; edge = Math.min(edge, ((b[0] - a[0]) * (gy - a[1]) - (b[1] - a[1]) * (gx - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1])); } // 重心離腳圍成的框邊還有多遠
  const pitch = -Math.atan(A), roll = Math.atan(B); // 桌面在身體看來斜了多少，身體就反過來斜多少
  return { ...best, edge, pitch, roll, z: -z0 / Math.sqrt(1 + A * A + B * B), c: Math.cos(pitch), n: -Math.sin(pitch), e: Math.cos(roll), o: Math.sin(roll) };
}
const hull = P => { const Q = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && side(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(Q), ...half(Q.reverse())]; };
function solve3(a, b, c, d, e, f, x, y, z) { const D = a * (d * f - e * e) - b * (b * f - c * e) + c * (b * e - c * d); if (Math.abs(D) < 1e-12) return [0, 0, 0]; return [(x * (d * f - e * e) - b * (y * f - e * z) + c * (y * e - d * z)) / D, (a * (y * f - e * z) - x * (b * f - c * e) + c * (b * z - y * c)) / D, (a * (d * z - y * e) - b * (b * z - y * c) + x * (b * e - c * d)) / D]; }

/* ---------- 可以改的七格 ---------- */
export const ROWS = [2, 3], LEGS = [["9", 1], ["11", 1], ["13", 1], ["15", 1], ["Z", 1], ["Z", -1]]; // 主機側面從下面數第 1、2 排孔，離馬達中心 2、3 格。第 3 排緊貼插頭（插頭高 7.5 公釐），長軌裝不下
/* 從哪裡開始：都是一箱就夠、算過也用 3D 物理引擎走過的。a 曲柄、b 膝蓋、c 腳尖是長棍的第幾孔（從 0 數） */
export const START = [
  { id: "calm", n: "穩穩走", p: "身體幾乎不晃，步伐也小。", d: { leg: "13", a: 0, b: 10, c: 12, f: 1, r: 1, gx: 6, gy: 2, l: 10, br: -1 } },
  { id: "bent", n: "彎彎腿", p: "黑色雙彎棍當腳，直接插在馬達上。", d: { leg: "Z", a: 8, b: 2, c: 0, f: 1, r: 1, gx: 4, gy: 3, l: 8, br: -1 } },
  { id: "far", n: "大步走", p: "腳最長、曲柄也加長，走得最遠。", d: { leg: "15", a: 0, b: 11, c: 14, f: 1, r: 2, gx: 7, gy: 2, l: 10, br: -1 } },
  { id: "high", n: "抬高腳", p: "腳抬得最高，跨得過小東西。", d: { leg: "11", a: 0, b: 8, c: 10, f: 1, r: 2, gx: 6, gy: 2, l: 6, br: -1 } }
];
/* 主機側面可以鎖長軌的孔，離馬達中心前後幾格（LDraw：第 1 排有四個，第 2 排只有兩個）。支點占掉的那一孔不能再鎖，兩個都要有才鎖得牢 */
export const bolts = d => (d.gy === 2 ? [2, -6, -4, 0] : [2, -6]).filter(x => x !== -d.gx).slice(0, 2);
/* 六個插座在主機側面上半部，插頭凸出來一格、線再往上彎（philohome 量的：13.9 × 7.5 公釐，凸出 7.9）。找一個腳不會掃到的：前 0、中 1、後 2 */
export const plugs = T => [0, -2, -4].map((x, i) => [i, [...T.F, ...T.R].every(p => p.H.every((h, k) => !k || !inBox(p.H[k - 1], h, x)))]).filter(o => o[1]).map(o => o[0]);
const inBox = (a, b, x) => { for (let i = 0; i <= 8; i++) { const u = a[0] + (b[0] - a[0]) * i / 8, v = a[1] + (b[1] - a[1]) * i / 8; if (Math.abs(u - x) < 1.3 && v > 4.1 && v < 7) return true; } return false; };
const isX = (d, k) => (BEAM[d.leg].x || []).includes(k);
/* 每一格往前、往後換一個，換不下去回傳 null。直棍的腳尖永遠是最後一孔 */
export function shift(d, k, by) {
  const o = { ...d }, H = BEAM[d.leg].h.length; if (k === "r") { o.r = d.r + by; if (o.r < 1 || o.r > 2) return null; }
  if (k === "gx") { o.gx += by; if (o.gx < 3 || o.gx > 7) return null; } if (k === "gy") { o.gy += by; if (!ROWS.includes(o.gy)) return null; } if (k === "l") { o.l += by; if (o.l < 2 || o.l > 14) return null; }
  if (k === "a" || k === "b") { const s = d.c > 0 ? 1 : -1; let v = d[k]; do v += by * s; while (v === d[k === "a" ? "b" : "a"] || k === "a" && isX(d, v)); if (v < 0 || v >= H || v === d.c) return null; o[k] = v; } // 曲柄的插銷要讓兩根棍子轉，不能用十字孔
  if (k === "leg") { const i = LEGS.findIndex(([g, f]) => g === d.leg && f === d.f) + by; return LEGS[i] ? legTo(d, ...LEGS[i]) : null; }
  return o;
}
/* 換一種棍子當腳：孔數不一樣，曲柄和膝蓋的位置跟著挪，離腳尖儘量一樣遠；附近有走得動的就用走得動的 */
export function legTo(d, g, f) {
  if (g === d.leg && f === d.f) return d; const n = BEAM[g].h.length, z = g === "Z", base = z ? { a: 8, b: 2, c: 0 } : { a: 0, b: Math.max(1, d.leg === "Z" ? n - 3 : n - 1 - Math.abs(d.c - d.b)), c: n - 1 }, o = { ...d, leg: g, f, ...base }, L = []; if (d.leg !== "Z" && !z) o.a = Math.min(d.a, o.b - 1);
  for (const da of [0, 1, -1, 2]) for (const db of [0, 1, -1, 2, -2, 3]) { const e = { ...o, a: o.a + (z ? -da : da), b: o.b + db }; if (e.a < 0 || e.a >= n || e.b < 0 || e.b >= n || e.a === e.b || e.b === e.c || e.a === e.c || isX(e, e.a)) continue; L.push([Math.abs(da) + Math.abs(db), e]); }
  L.sort((x, y) => x[0] - y[0]); const good = L.find(x => { const t = test(x[1]); return t.ok && t.edge > 18; }); return good ? good[1] : o;
}
/* 要哪些零件，總共幾個；一箱有幾個 */
export const BOX = { b2: 72, b3: 10, tan: 20 };
export const STUFF = { b2: ["黑色短插銷", "#1b2329"], b3: ["藍色長插銷", "#3f7fbf"], tan: ["米色插銷，一頭是十字", "#cdb98c"] };
export function parts(d) {
  const n = {}, add = (k, c) => n[k] = (n[k] || 0) + c; add("15", 2); add(d.leg, 4); add(String(rodOf(d)), 4); if (d.r === 2) { add("5", 2); add("b2", 4); }
  add("b2", 6 + 4 + 2); add("b3", 4); add(isX(d, d.b) ? "tan" : "b2", 4);
  return Object.entries(n).map(([k, c]) => { const B = BEAM[k], q = B ? B.q : BOX[k]; return { k, n: B ? B.n : STUFF[k][0], c, q, col: B ? B.c : STUFF[k][1], beam: !!B, box: Math.ceil(c / q) }; }).sort((a, b) => b.beam - a.beam || (b.beam ? +b.k - +a.k || 0 : 0));
}
/* 這樣組，走起來怎麼樣 */
const memo = new Map();
export function test(d) {
  const key = JSON.stringify(d); if (memo.has(key)) return memo.get(key); const T = trace(d), P = parts(d), o = { d, T, parts: P, boxes: Math.max(...P.map(p => p.box)), why: T.why, ok: false };
  if (T.F) { const W1 = walk(d, T, -1), W2 = walk(d, T, 1), W = !W1.falls && (W2.falls || W1.per >= W2.per) ? W1 : W2; W.dir = W === W1 ? -1 : 1; o.W = W; // 馬達往哪邊轉，挑會往前走的那一邊
    if (W.falls) o.why = o.why || "fall"; else { o.per = W.per; o.lift = W.lift; o.sway = Math.max(W.pitch[1] - W.pitch[0], W.roll[1] - W.roll[0]); o.edge = W.edge; if (!o.why && W.edge < 8) o.why = "fall"; } if (!o.why && W.clear < 3) o.why = "belly"; if (!o.why && !plugs(T).length) o.why = "plug"; } if (!o.why && bolts(d).length < 2) o.why = "bolt"; if (isX(d, d.a)) o.why = "cross";
  o.ok = !o.why; if (memo.size > 3000) memo.clear(); memo.set(key, o); return o;
}
/* 想走更快、更穩、腳抬更高：每一格都試著換一下（不行就試換兩格），挑最好的 */
export const GOALS = { fast: ["走更快", o => o.per - 4 * Math.max(0, o.sway - 14)], calm: ["更穩", o => -o.sway + Math.min(0, o.per - 25) * .5], high: ["腳抬更高", o => o.lift * 4 - 3 * Math.max(0, o.sway - 14) + Math.min(0, o.per - 25)] };
const MOVES = ["r", "gx", "gy", "l", "a", "b", "leg"].flatMap(k => [[k, 1], [k, -1]]);
export function tips(d, goal, boxes = 99) {
  const now = test(d), f = GOALS[goal] ? GOALS[goal][1] : () => 0, base = now.ok ? f(now) : -1e9, fine = o => o.ok && o.boxes <= boxes && o.edge > 18, out = []; const one = MOVES.map(m => [m, shift(d, ...m)]).filter(x => x[1]);
  for (const [m, e] of one) { const o = test(e); if (fine(o) && f(o) > base + .8) out.push({ d: e, o, moves: [m], s: f(o) }); }
  if (out.length < 2) for (const [m, e] of one) for (const m2 of MOVES) { if (m2[0] === m[0] && m2[1] !== m[1]) continue; const g = shift(e, ...m2); if (!g) continue; const o = test(g); if (fine(o) && f(o) > base + .8) out.push({ d: g, o, moves: [m, m2], s: f(o) - 2 }); }
  const seen = new Set(); return out.sort((a, b) => b.s - a.s).filter(t => { const k = JSON.stringify(t.d); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 4);
}
