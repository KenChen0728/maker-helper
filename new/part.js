/* 剪好的紙 → 可以印的零件（單位 mm）：太細的地方補粗、在你選的地方加上掛環、轉到掛環朝上。 */
import { R } from "./geo.js?v=2026.12.23.12";
import { N, PPM } from "./paper.js?v=2026.12.23.12";

const GM = { nx: N, ny: N, ppm: PPM, W: N / PPM, H: N / PPM }, PAD = 54, big = { nx: N + 2 * PAD, ny: N + 2 * PAD, ppm: PPM, W: (N + 2 * PAD) / PPM, H: (N + 2 * PAD) / PPM };
export const THICK = 1.6, LAYERS = 8, SIZE = 50 / 60; // 畫面上照直徑 60 算，存列印檔時縮成 50（room.js）；他 2026-12-23 切片後嫌印太久改的
const mm = v => v / SIZE, HOLE = mm(1.9), RING = mm(3.8), SOFT = 3; // 掛環的洞、外圈的半徑；SOFT＝接合處兩邊補的弧

/* 哪些細的地方要補粗：兩頭都連著大塊的（橋）、或伸出去的一條。尖角磨掉的那一點點不用，補了會變一顆一顆 */
function weak(thin, core) {
  const o = new Uint8Array(thin.length); R.components(thin.slice(), N, N, l => {
    if (l.length < PPM * PPM * .9) { const rim = new Set(); for (const i of l) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const j = i + y * N + x; if (core[j]) rim.add(j); } let arcs = 0; while (rim.size) { arcs++; const st = [rim.values().next().value]; rim.delete(st[0]); while (st.length) { const i = st.pop(); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const j = i + y * N + x; if (rim.delete(j)) st.push(j); } } } if (arcs < 2) return false; }
    for (const i of l) o[i] = 1; return false; }); return o;
}
/* 同一張紙換掛環的位置，前面這一段只算一次 */
let last = null;
function base(F) {
  let sum = 0; for (let i = 0; i < F.length; i++) if (F[i]) sum = (sum + i * 7 + 1) % 1e9; if (last && last.F === F && last.sum === sum) return last;
  const core = R.dilate(GM, R.erode(GM, F, mm(.55)), mm(.56)), thin = weak(R.sub(F, core), core), M = R.or(R.dilate(GM, F, mm(.15)), R.dilate(GM, thin, mm(.5))), B = new Uint8Array(big.nx * big.ny);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (M[y * N + x]) B[(y + PAD) * big.nx + x + PAD] = 1;
  return last = { F, sum, M, B, solid: R.fillHoles(B, big.nx, big.ny) };
}
/* 從正上方順時針轉 a，那個方向最外面、接得住掛環的地方離中心多遠；接不住就是 0。中間剛好剪了缺口的，兩邊搭得到也可以 */
function reach(M, a) {
  const at = (x, y) => { const gx = Math.floor(R.toGx(GM, x) + .5), gy = Math.floor(R.toGy(GM, y) + .5); return gx >= 0 && gy >= 0 && gx < N && gy < N && M[gy * N + gx]; }, c = Math.cos(a), s = Math.sin(a), p = (u, t) => at(u * c + t * s, u * s - t * c);
  for (let t = 31; t > 8; t -= .15) if ((p(-1.3, t - 1.5) && p(0, t - 1.5) && p(1.3, t - 1.5) && p(0, t)) || (p(-2.8, t - 1.5) && p(2.8, t - 1.5) && p(-2.8, t) && p(2.8, t))) return t; return 0;
}
/* 可以放掛環的地方：角和邊的中點。摺三等份的有 12 個，其他 8 個 */
export function spots(F, six) { const { M } = base(F), n = six ? 12 : 8; const S = Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n; return { a, t: reach(M, a) }; }), far = Math.max(...S.map(s => s.t)); return S.filter(s => s.t && s.t > far * .62); } // 雪花兩片花瓣中間太裡面，掛起來線會卡住

/* spot：true＝不要掛環（疊起來轉的圓片用）；數字＝掛環放在哪個方向；沒寫就找最外面的那一點。出來的形狀掛環一定在正上方 */
export function toPart(F, spot) {
  const { M, B: B0, solid } = base(F), B = B0.slice(), plain = spot === true; let best = { t: 0, a: 0 };
  if (typeof spot === "number") best = { a: spot, t: reach(M, spot) }; else for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, t = reach(M, a); if (t > best.t + .4) best = { t, a }; }
  if (!best.t) best.t = 20; const t = best.t + 1.4, lx = Math.sin(best.a) * t, ly = -Math.cos(best.a) * t;
  if (!plain) {
    // 只拿掛環附近那一小塊來算：先接上圓環，再把兩邊的凹角補成弧，原本剪的洞不動
    const r = Math.ceil((RING + SOFT * 2 + 3) * PPM), gx = Math.round(R.toGx(big, lx)), gy = Math.round(R.toGy(big, ly)), n = 2 * r + 1, G = { nx: n, ny: n, ppm: PPM }, m = new Uint8Array(n * n), id = (x, y) => { const X = gx - r + x, Y = gy - r + y; return X >= 0 && Y >= 0 && X < big.nx && Y < big.ny ? Y * big.nx + X : -1; }, far = (x, y) => Math.hypot(x - r, y - r) / PPM;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = id(x, y); m[y * n + x] = (i >= 0 && solid[i]) || far(x, y) <= RING ? 1 : 0; }
    const soft = R.erode(G, R.dilate(G, m, SOFT), SOFT);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = id(x, y), d = far(x, y); if (i < 0) continue; if (d < HOLE) B[i] = 0; else if (d <= RING || (soft[y * n + x] && !solid[i] && d < RING + SOFT + 1.5)) B[i] = 1; }
  }
  const main = R.splitLargest(B, big.nx, big.ny).main, c = Math.cos(best.a), s = Math.sin(best.a), up = p => [p[0] * c + p[1] * s, p[1] * c - p[0] * s];
  return { loops: R.trace(big, main, { eps: .35, iters: 3 }).map(l => l.map(up)), turn: 0, at: best.a, hang: t, area: R.areaMM(big, main) };
}
/* 列印時間和重量：用他 2026-12-23 切片的結果校正（Bambu A1，直徑 60：三片厚 1.6 共 36 分鐘、五片厚 2.4 共 74 分鐘），還沒用基地的機器試過 */
export const plateMin = parts => Math.max(3, Math.round((parts.reduce((t, p) => t + p.area * SIZE * SIZE * THICK * .72, 0) / 3.45 + LAYERS * 2.5 + 480) / 60));
export const estimate = part => { const eff = part.area * SIZE * SIZE * THICK * .72; return { min: plateMin([part]), g: Math.round(eff / 1000 * 1.24 * 10) / 10 }; };
