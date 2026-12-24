/* 把翹翹的紙拉平。摺過再剪的紙，打開來每一份本來都一樣；拍起來不一樣，多半是紙凸起來。
   1 先找它摺了幾份、對稱的方向   2 找一個平滑的拉法，讓每一份疊得最像   3 只差一點點的邊修一下，差很多的是故意剪的，留著 */
import { N } from "./paper.js?v=2026.12.24.12";
import { R } from "./geo.js?v=2026.12.24.12";

const Z = 128, K = Z / N;
const blur = (a, n, s) => { const r = Math.ceil(s * 2.5), k = []; let t = 0; for (let i = -r; i <= r; i++) { const g = Math.exp(-i * i / (2 * s * s)); k.push(g); t += g; } let b = a; for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0; for (let i = -r; i <= r; i++) { const X = x + i * dx, Y = y + i * dy; if (X >= 0 && Y >= 0 && X < n && Y < n) q += k[i + r] * b[Y * n + X]; } o[y * n + x] = q / t; } b = o; } return b; };
const pick = (a, n, x, y, out = 0) => { const X = Math.floor(x), Y = Math.floor(y); if (X < 0 || Y < 0 || X >= n - 1 || Y >= n - 1) return out; const u = x - X, v = y - Y, i = Y * n + X; return (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (a[i + n] * (1 - u) + a[i + n + 1] * u) * v; };
/* 對稱的每一種動作：轉幾分之一圈，加上對著軸翻面 */
const moves = (n, f) => { const L = []; for (let k = 0; k < n; k++) { const t = 2 * Math.PI * k / n, c = Math.cos(t), s = Math.sin(t), C = Math.cos(t + 2 * f), S = Math.sin(t + 2 * f); L.push([c, -s, s, c], [C, S, S, -C]); } return L; };
const mean = (a, n, L, c, out) => { const o = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x - c, Y = y - c; let q = 0; for (const m of L) q += pick(a, n, m[0] * X + m[1] * Y + c, m[2] * X + m[3] * Y + c, out); o[y * n + x] = q / L.length; } return o; };
/* 有多像：1 是一模一樣 */
const like = (a, b, n) => { let s = 0, A = 0, B = 0, ma = 0, mb = 0, k = 0; const r = (n / 2 * .92) ** 2, on = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((x - n / 2) ** 2 + (y - n / 2) ** 2 < r) { const i = y * n + x; on.push(i); ma += a[i]; mb += b[i]; k++; } ma /= k; mb /= k; for (const i of on) { const p = a[i] - ma, q = b[i] - mb; s += p * q; A += p * p; B += q * q; } return s / Math.sqrt(A * B || 1); };
const D = 4, T = []; for (let i = 0; i <= D; i++) for (let j = 0; i + j <= D; j++) T.push([i, j]);
const BB = new Float64Array(Z * Z * T.length); for (let i = 0; i < Z * Z; i++) T.forEach(([a, b], k) => { BB[i * T.length + k] = ((i % Z - Z / 2 + .5) / (Z / 2 - .5)) ** a * (((i / Z | 0) - Z / 2 + .5) / (Z / 2 - .5)) ** b; });
const basis = (x, y) => T.map(([i, j]) => x ** i * y ** j);
function solve(A, b) { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; if (f) { for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } } } for (let i = n - 1; i >= 0; i--) { for (let c = i + 1; c < n; c++) b[i] -= A[i][c] * b[c]; b[i] /= A[i][i]; } return b; }
/* 到邊緣的距離，裡面是負的 */
function dist(F, n) { const one = want => { const g = new Float32Array(n * n), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let i = 0; i < g.length; i++) g[i] = (F[i] ? 1 : 0) === want ? 0 : 1e9; const run = (at, st) => { for (let i = 0; i < n; i++) f[i] = g[at + i * st]; let k = 0; v[0] = 0; z[0] = -1e18; z[1] = 1e18; for (let q = 1; q < n; q++) { let s; while ((s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k]) k--; v[++k] = q; z[k] = s; z[k + 1] = 1e18; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; g[at + q * st] = (q - v[k]) ** 2 + f[v[k]]; } }; for (let x = 0; x < n; x++) run(x, n); for (let y = 0; y < n; y++) run(y * n, 1); return g; }; const a = one(1), b = one(0), o = new Float32Array(n * n); for (let i = 0; i < o.length; i++) o[i] = F[i] ? .5 - Math.sqrt(b[i]) : Math.sqrt(a[i]) - .5; return o; }

/* 連接的地方剪得太細，照片裡會斷掉。離不到兩公釐的大塊，接回去；其他掉下來的碎屑不要 */
export function join(F) {
  const T = () => { const L = []; R.components(F.slice(), N, N, l => { if (l.length > 1200) L.push(l.slice()); return false; }); return L.sort((a, b) => b.length - a.length); }; let L = T();
  for (let k = 0; k < 12 && L.length > 1; k++) { const A = new Uint8Array(N * N); for (const i of L[0]) A[i] = 1; const a = dist(A, N); let near = null, m = 20; for (const l of L.slice(1)) { let g = 1e9; for (const i of l) if (a[i] < g) g = a[i]; if (g < m) { m = g; near = l; } } if (!near) break; const B = new Uint8Array(N * N); for (const i of near) B[i] = 1; const b = dist(B, N); const at = []; for (let q = 0; q < 4; q++) { let c = -1, e = m + (q ? 1.5 : 99); for (let i = 0; i < F.length; i++) { const g = a[i] + b[i]; if (g < e && a[i] > 0 && b[i] > 0 && at.every(j => Math.hypot(i % N - j % N, (i / N | 0) - (j / N | 0)) > 60)) { e = g; c = i; } } if (c < 0) break; at.push(c); } // 只在最近的幾個地方搭橋，不要整條縫都填掉
    for (let i = 0; i < F.length; i++) if (a[i] + b[i] < m + 6 && a[i] > -4 && b[i] > -4 && at.some(j => Math.hypot(i % N - j % N, (i / N | 0) - (j / N | 0)) < 11 + m / 2)) F[i] = 1; L = T(); }
  const O = new Uint8Array(N * N); if (L[0]) for (const i of L[0]) O[i] = 1; return O;
}
/* F 是 N×N 的紙（1 有紙、0 沒有）。回傳 { F, n 幾份, before, after 有多對稱 }；看不出對稱就原樣還你，n 是 1；線畫的圖不修，n 是 0 */
export function flatten(F) {
  let sx = 0, sy = 0, sn = 0; for (let i = 0; i < F.length; i++) if (F[i]) { sx += i % N; sy += i / N | 0; sn++; } const mx = sx / sn, my = sy / sn, c = Z / 2 - .5; if (sn < N * N * .2) return { F, n: 0 };
  const S = new Float32Array(Z * Z), full = Float32Array.from(F), soft = blur(full, N, 1.6 / K / 2.4); for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) S[y * Z + x] = pick(soft, N, (x - c) / K + mx, (y - c) / K + my);
  /* 幾份、什麼方向：糊一點、縮小一半再比，翹翹的也認得出來 */
  const H = Z / 2, near = blur(S, Z, 3), far = new Float32Array(H * H).map((_, i) => near[(i / H | 0) * 2 * Z + i % H * 2]), h = H / 2 - .25, best = []; for (const n of [6, 4, 3, 2]) { let b = { s: -1 }; for (let a = 0; a < 180 / n; a += 3) { const f = a * Math.PI / 180, s = like(far, mean(far, H, moves(n, f), h), H); if (s > b.s) b = { s, f, n }; } best.push(b); }
  const order = [...best].sort((a, b) => b.s - a.s), tries = best.filter(b => b.s > .6 && b.s > order[0].s - .22).sort((a, b) => b.s + b.n * .015 - a.s - a.n * .015).slice(0, 2); let win = null;
  for (const t of tries) {
    const L = moves(t.n, t.f); let p = new Float64Array(T.length * 2); const at = (q, x, y) => { const B = basis(x, y); let u = 0, v = 0; for (let i = 0; i < T.length; i++) { u += q[i] * B[i]; v += q[i + T.length] * B[i]; } return [u, v]; };
    const pull = (img, q) => { const o = new Float32Array(Z * Z), t = T.length; for (let i = 0; i < o.length; i++) { let u = 0, v = 0; for (let k = 0; k < t; k++) { const z = BB[i * t + k]; u += q[k] * z; v += q[k + t] * z; } o[i] = pick(img, Z, i % Z + u, (i / Z | 0) + v); } return o; };
    for (const [s, times] of [[4, 8], [2.5, 8], [1.4, 10]]) { const img = blur(S, Z, s); for (let k = 0; k < times; k++) {
      const W = pull(img, p), M = mean(W, Z, L, c), m = T.length * 2, A = Array.from({ length: m }, () => new Float64Array(m)), b = new Float64Array(m); let cnt = 0;
      for (let y = 2; y < Z - 2; y += 2) for (let x = 2; x < Z - 2; x += 2) { const i = y * Z + x, gx = (W[i + 1] - W[i - 1]) / 2, gy = (W[i + Z] - W[i - Z]) / 2; if (Math.abs(gx) + Math.abs(gy) < .004) continue; const r = M[i] - W[i], B = basis((x - c) / c, (y - c) / c), j = new Float64Array(m); for (let q = 0; q < T.length; q++) { j[q] = gx * B[q]; j[q + T.length] = gy * B[q]; } const w = 1 / (1 + (r / .25) ** 2); for (let q = 0; q < m; q++) { b[q] += w * r * j[q]; for (let z = 0; z <= q; z++) A[q][z] += w * j[q] * j[z]; } cnt++; }
      if (!cnt) break; let tr = 0; for (let q = 0; q < m; q++) tr += A[q][q]; for (let q = 0; q < m; q++) { for (let z = q + 1; z < m; z++) A[q][z] = A[z][q]; const deg = T[q % T.length][0] + T[q % T.length][1]; A[q][q] += tr / m * (deg < 2 ? .002 : .01); b[q] -= tr / m * (deg < 2 ? 0 : .0004) * p[q]; } const dp = solve(A, b); for (let q = 0; q < m; q++) p[q] += dp[q]; if (Math.max(...dp.map(Math.abs)) < .02) break;
    } }
    const img = blur(S, Z, 1), W = pull(img, p), after = like(W, mean(W, Z, L, c), Z); let big = 0; for (const [x, y] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7], [.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]]) { const [u, v] = at(p, x, y), [u0, v0] = at(p, 0, 0); big = Math.max(big, Math.hypot(u - u0, v - v0)); }
    const r = { n: t.n, f: t.f, before: t.s, after, big, p, L, at }; if (big < Z * .16 && (!win || after + t.n * .01 > win.after + win.n * .01)) win = r;
  }
  if (!win || win.after < .8) return { F, n: 1, before: order[0].s, after: win ? win.after : 0 };
  /* 照拉法重畫一張 */
  const gap = Math.PI / win.n, tilt = Math.PI / 2 - win.f, turn = tilt - Math.round(tilt / gap) * gap, tc = Math.cos(turn), ts = Math.sin(turn); // 順便轉正：對稱的軸轉到正上方
  /* 摺紙是剪一份、打開變好幾份。所以不拿每一份去平均（疊住的細縫會被填掉、尖角會變圓），
     挑剪得最清楚的那一份，照摺法翻出整片。每一份都試，跟整片像、細縫看得最清楚的贏 */
  const fu = new Float32Array(Z * Z), fv = new Float32Array(Z * Z); for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) { const [u, v] = win.at(win.p, (x - c) / c, (y - c) / c); fu[y * Z + x] = u / K; fv[y * Z + x] = v / K; } // 拉法先算好一張表
  const src = (X, Y) => { const a = Math.max(0, Math.min(Z - 1.01, X * K + c)), b = Math.max(0, Math.min(Z - 1.01, Y * K + c)); return pick(full, N, X + mx + pick(fu, Z, a, b), Y + my + pick(fv, Z, a, b)); }, axis = win.f, one = Math.PI / win.n;
  const cell = (k, X, Y) => { let a = Math.atan2(Y, X) - axis; const r = Math.hypot(X, Y); a -= Math.floor(a / (2 * one)) * 2 * one; if (a > one) a = 2 * one - a; const b = axis + (k % 2 ? (k + 1) * one - a : k * one + a); return src(r * Math.cos(b), r * Math.sin(b)); };
  const draw = (f, st = 1) => { const n = N / st, o = new Uint8Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const x0 = (x + .5) * st - N / 2, y0 = (y + .5) * st - N / 2; o[y * n + x] = f(x0 * tc + y0 * ts, y0 * tc - x0 * ts) > .5 ? 1 : 0; } return o; };
  const G = { nx: N / 2, ny: N / 2, ppm: 1, W: N / 2, H: N / 2 }, base = draw(src, 2), tiny = 3.2 * N / 2 / 62, list = [];
  for (let k = 0; k < 2 * win.n; k++) { const t = draw((X, Y) => cell(k, X, Y), 2); let both = 0, any = 0, gaps = 0; const shut = R.erode(G, R.dilate(G, t, tiny / 2), tiny / 2); for (let i = 0; i < t.length; i++) { both += t[i] & base[i]; any += t[i] | base[i]; gaps += shut[i] && !t[i] ? 1 : 0; } list.push({ k, same: both / any, gaps: gaps / any }); }
  const top = Math.max(...list.map(l => l.same)), pickOne = list.filter(l => l.same > top - .05).sort((a, b) => b.gaps + b.same - a.gaps - a.same)[0], g1 = { nx: N, ny: N, ppm: 1, W: N, H: N };
  const P = draw(src), O = R.smoothMask(g1, draw((X, Y) => cell(pickOne.k, X, Y)), 3);
  /* 只有一邊有、而且夠大塊的，是打開以後又剪的，留著 */
  const diff = new Uint8Array(N * N); for (let i = 0; i < diff.length; i++) diff[i] = P[i] !== O[i] ? 1 : 0; const real = R.dilate(g1, R.erode(g1, diff, N * .02), N * .024); for (let i = 0; i < O.length; i++) if (real[i]) O[i] = P[i];
  /* 縫剪到快到中心的（像四片花瓣）：中間連得太細會斷。從中心補一個小圓，補到夠粗就停；補了沒用就不補 */
  const mm = N / 62, G2 = { nx: N, ny: N, ppm: mm, W: N / mm, H: N / mm }, off = (x, y) => Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / mm, round = (F, r) => { const T = F.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (off(x, y) < r) T[y * N + x] = 1; return T; };
  const parts = F => { let n = 0; R.components(R.erode(G2, F, .42), N, N, l => { if (l.length > N * N * .02) n++; return false; }); return n; };
  let few = parts(O), hub = 0, whole = O; if (few > 1) for (let r = 1.2; r <= 4.4; r += .8) { const q = parts(round(O, r)); if (q < few) { few = q; hub = Math.max(3, r + 1); } if (q === 1) break; }
  if (hub) whole = round(O, hub);
  return { F: join(whole), hub, few, n: win.n, before: win.before, after: win.after, big: win.big / Z, list, k: pickOne.k };
}
