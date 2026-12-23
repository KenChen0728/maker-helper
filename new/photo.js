/* 拍一張剪好的紙 → 和螢幕上剪的一樣的紙。先找紅色；沒有紅色，就找和底色不一樣的那一塊，
   所以白紙放深色桌上、藍紙黑紙放白紙上都可以。要從正上方拍，紙的四邊留一點底色。 */
import { R } from "./geo.js?v=2026.12.23.3";
import { N } from "./paper.js?v=2026.12.23.3";

const C = N / 2, RAD = 270;
export async function readPhoto(file) {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" }), k = Math.min(1, 1100 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); return readPixels(x.getImageData(0, 0, w, h).data, w, h);
}
/* 自動找分界（Otsu）：把「像紙」和「不像紙」切開 */
function split(v, min) {
  const H = new Uint32Array(256); let n = v.length, sum = 0; for (let i = 0; i < n; i++) H[Math.min(255, v[i] * 255 | 0)]++; for (let i = 0; i < 256; i++) sum += i * H[i];
  let wb = 0, sb = 0, best = 0, th = 0; for (let i = 0; i < 256; i++) { wb += H[i]; if (!wb) continue; const wf = n - wb; if (!wf) break; sb += i * H[i]; const m = sb / wb - (sum - sb) / wf, s = wb * wf * m * m; if (s > best) { best = s; th = i; } } return Math.max(min, (th + 1) / 255);
}
/* 紅的程度：紅比綠、藍多多少，再除以亮度，陰影裡也認得出來 */
function redness(d, n) { const v = new Float32Array(n); for (let i = 0; i < n; i++) { const r = d[4 * i]; v[i] = Math.max(0, r - Math.max(d[4 * i + 1], d[4 * i + 2])) / Math.max(r, 60); } return v; }
/* 紅紙的第二遍：紙會翹，洞裡的陰影會反射一點紅光，只看比例會被當成紙。
   拿旁邊真的紙當標準，紅的分量不到七成就是洞。big 是第一遍找到的那一塊 */
function holes(d, w, big) {
  const c = i => Math.max(0, d[4 * i] - Math.max(d[4 * i + 1], d[4 * i + 2])), n = d.length / 4, h = n / w, r = Math.max(8, Math.round(Math.sqrt(big.length) / 9)), W1 = w + 1; let v = new Float32Array(n); const on = new Uint8Array(n); for (const i of big) on[i] = 1;
  for (let k = 0; k < 3; k++) { // 先跟附近平均比，把明顯是洞的拿掉，再算一次平均
    const A = new Float64Array(W1 * (h + 1)), K = new Uint32Array(W1 * (h + 1)); for (let y = 0; y < h; y++) { let a = 0, m = 0; for (let x = 0; x < w; x++) { const i = y * w + x; if (on[i]) { a += c(i); m++; } const j = (y + 1) * W1 + x + 1; A[j] = A[j - W1] + a; K[j] = K[j - W1] + m; } }
    v = new Float32Array(n); for (const i of big) { const x = i % w, y = i / w | 0, l = Math.max(0, x - r), q = Math.min(w, x + r + 1), u = Math.max(0, y - r) * W1, b = Math.min(h, y + r + 1) * W1, m = K[b + q] - K[u + q] - K[b + l] + K[u + l]; if (m) v[i] = c(i) / ((A[b + q] - A[u + q] - A[b + l] + A[u + l]) / m); } for (const i of big) on[i] = v[i] > .8 ? 1 : 0;
  } return v;
}
/* 不是紅的：先從照片四邊估出底色（亮度會漸層，所以用一個斜面去配），再看每一點和底色差多少 */
function unlike(d, w, h) {
  const E = Math.max(4, Math.round(Math.min(w, h) * .025)), P = []; for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) if (x < E || y < E || x >= w - E || y >= h - E) P.push(y * w + x);
  const fit = (c, keep) => { let S = [0, 0, 0, 0, 0, 0], B = [0, 0, 0]; for (const i of keep) { const x = (i % w) / w - .5, y = (i / w | 0) / h - .5, z = d[4 * i + c]; S[0]++; S[1] += x; S[2] += y; S[3] += x * x; S[4] += x * y; S[5] += y * y; B[0] += z; B[1] += z * x; B[2] += z * y; } const [a, b, e, f, g, k] = S, D = a * (f * k - g * g) - b * (b * k - g * e) + e * (b * g - f * e); return [(B[0] * (f * k - g * g) - b * (B[1] * k - g * B[2]) + e * (B[1] * g - f * B[2])) / D, (a * (B[1] * k - g * B[2]) - B[0] * (b * k - g * e) + e * (b * B[2] - B[1] * e)) / D, (a * (f * B[2] - B[1] * g) - b * (b * B[2] - B[1] * e) + B[0] * (b * g - f * e)) / D]; };
  let M = [0, 1, 2].map(c => fit(c, P)); const at = (c, i) => M[c][0] + M[c][1] * ((i % w) / w - .5) + M[c][2] * ((i / w | 0) / h - .5), off = P.map(i => Math.abs(d[4 * i] - at(0, i)) + Math.abs(d[4 * i + 1] - at(1, i)) + Math.abs(d[4 * i + 2] - at(2, i))), cut = off.slice().sort((a, b) => a - b)[Math.floor(off.length * .8)] + 1; M = [0, 1, 2].map(c => fit(c, P.filter((_, k) => off[k] <= cut)));
  const v = new Float32Array(w * h); for (let i = 0; i < v.length; i++) { const R0 = at(0, i), G0 = at(1, i), B0 = at(2, i), Y0 = .3 * R0 + .59 * G0 + .11 * B0, r = d[4 * i], g = d[4 * i + 1], b = d[4 * i + 2], Y = .3 * r + .59 * g + .11 * b, k = Y / Math.max(Y0, 1), dr = r - Y - (R0 - Y0) * k, db = b - Y - (B0 - Y0) * k; v[i] = Math.min(1, Math.hypot(.6 * (Y - Y0), 1.6 * dr, 1.6 * db) / 150); } return v;
}
export function readPixels(d, w, h) {
  let v = redness(d, w * h), th = split(v, .3), m, big = null; const G = { nx: w, ny: h, ppm: 1, W: w, H: h };
  const pick = () => { m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = v[i] > th ? 1 : 0; big = null; R.components(m.slice(), w, h, l => { if (!big || l.length > big.length) big = l; return false; }); return !!big && big.length >= w * h * .02; };
  if (!pick()) { v = unlike(d, w, h); th = split(v, .15); if (!pick()) return { why: "none" }; } else { v = holes(d, w, big); th = .66; if (!pick()) return { why: "none" }; }
  m = new Uint8Array(w * h); let l = w, r = 0, t = h, b = 0; for (const i of big) { m[i] = 1; const px = i % w, py = i / w | 0; if (px < l) l = px; if (px > r) r = px; if (py < t) t = py; if (py > b) b = py; } if (l < 2 || t < 2 || r > w - 3 || b > h - 3) return { why: "edge" };
  const P = [], v2 = [0, 0, 0, 0, 0]; for (const i of big) { const px = i % w, y = i / w | 0; v2[0] += px; v2[1] += y; v2[2] += px * px; v2[3] += y * y; v2[4] += px * y; if (!m[i - 1] || !m[i + 1] || !m[i - w] || !m[i + w]) P.push([px + .5, y + .5]); }
  const k = big.length, mx = v2[0] / k, my = v2[1] / k, a = v2[2] / k - mx * mx, c = v2[3] / k - my * my, e = v2[4] / k - mx * my;
  /* 手機沒拿正，圓的會拍成扁的。摺兩次以上剪的紙，轉四分之一圈會一樣，所以可以把扁的拉回來；拉了真的更對稱才用。 */
  const sd = Math.sqrt(a * c - e * e), T = Math.sqrt(a + c + 2 * sd), I = [1, 0, 1], S = [(a + sd) / T, e / T, (c + sd) / T].map(z => z / Math.sqrt(sd)); // S＝把正的壓成照片裡那樣
  const take = M => {
    const D = M[0] * M[2] - M[1] * M[1], Q = P.map(p => { const x = p[0] - mx, y = p[1] - my; return [(M[2] * x - M[1] * y) / D, (M[0] * y - M[1] * x) / D]; }); let cx = 0, cy = 0, rad = 0;
    for (let s = .05; s > 1e-5; s *= .985) { let f = null; rad = 0; for (const q of Q) { const z = Math.hypot(q[0] - cx, q[1] - cy); if (z > rad) { rad = z; f = q; } } cx += (f[0] - cx) * s; cy += (f[1] - cy) * s; } // 剛好包住整片紙的圓：一直往最遠的點靠過去一點
    const F = new Uint8Array(N * N), q = rad / RAD; for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) { const ux = cx + (gx + .5 - C) * q, uy = cy + (gy + .5 - C) * q, sx = mx + M[0] * ux + M[1] * uy - .5, sy = my + M[1] * ux + M[2] * uy - .5, ix = Math.floor(sx), iy = Math.floor(sy); if (ix < 0 || iy < 0 || ix >= w - 1 || iy >= h - 1) continue; const u = sx - ix, z = sy - iy, i = iy * w + ix, val = (v[i] * (1 - u) + v[i + 1] * u) * (1 - z) + (v[i + w] * (1 - u) + v[i + w + 1] * u) * z; if (val > th && (m[i] || m[i + 1] || m[i + w] || m[i + w + 1])) F[gy * N + gx] = 1; }
    let both = 0, any = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = F[y * N + x], q = F[x * N + N - 1 - y]; both += p & q; any += p | q; } return { F, same: both / any };
  };
  let R1 = take(I); const flat = Math.max(...[S[0], S[2]]) / Math.min(...[S[0], S[2]]); if (sd > 0 && flat < 1.6) { const R2 = take(S); if (R2.same > R1.same + .012 && R2.same > .55) R1 = R2; } const F = R1.F;
  const g = { nx: N, ny: N, ppm: 1, W: N, H: N }, main = R.splitLargest(R.smoothMask(g, F, 2.2), N, N).main; // 小雜點和小破洞補起來
  const inv = new Uint8Array(N * N); for (let i = 0; i < inv.length; i++) inv[i] = main[i] ? 0 : 1; R.components(inv, N, N, z => { if (z.length < 60) for (const i of z) main[i] = 1; return false; }); return { F: main };
}
