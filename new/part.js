/* 剪好的紙 → 可以印的零件（單位 mm）：太細的地方補粗、找一個最好掛的方向、加上掛環。 */
import { R } from "./geo.js?v=2026.12.23.3";
import { N, PPM } from "./paper.js?v=2026.12.23.3";

const GM = { nx: N, ny: N, ppm: PPM, W: N / PPM, H: N / PPM };
export const THICK = 2.4, LAYERS = 12;

/* 剪好的紙 → 可以印的零件（mm）：線條補粗一點、找一個最好掛的方向、加上掛環 */
export function toPart(F, plain) { // plain＝不要掛環（疊起來轉的圓片用）
  const core = R.dilate(GM, R.erode(GM, F, .55), .56), thin = R.sub(F, core), M = R.or(R.dilate(GM, F, .15), R.dilate(GM, thin, .5)), at = (x, y) => { const gx = Math.floor(R.toGx(GM, x) + .5), gy = Math.floor(R.toGy(GM, y) + .5); return gx >= 0 && gy >= 0 && gx < N && gy < N && M[gy * N + gx]; };
  let best = { t: -1, a: 0 };
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, c = Math.cos(a), s = Math.sin(a), p = (u, t) => at(u * c + t * s, u * s - t * c); // a = 從正上方順時針轉幾度
    for (let t = 31; t > 8; t -= .15) if (p(-1.3, t - 1.5) && p(0, t - 1.5) && p(1.3, t - 1.5) && p(0, t)) { if (t > best.t + .4) best = { t, a }; break; } }
  if (best.t < 0) best = { t: 20, a: 0 };
  const t = best.t + 1.1, lx = Math.sin(best.a) * t, ly = -Math.cos(best.a) * t, big = { nx: N + 80, ny: N + 80, ppm: PPM, W: (N + 80) / PPM, H: (N + 80) / PPM }, B = new Uint8Array(big.nx * big.ny);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (M[y * N + x]) B[(y + 40) * big.nx + x + 40] = 1;
  R.each(big, (i, x, y) => { if (plain) return; const r = Math.hypot(x - lx, y - ly); if (r < 1.9) B[i] = 0; else if (r <= 3.7) B[i] = 1; });
  const main = R.splitLargest(B, big.nx, big.ny).main;
  return { loops: R.trace(big, main, { eps: .35, iters: 3 }), turn: best.a, hang: t, area: R.areaMM(big, main) };
}
/* 列印時間和重量：和創客小幫手同一個粗估公式，還沒用基地的機器校正 */
export const plateMin = parts => Math.max(3, Math.round((parts.reduce((t, p) => t + p.area * THICK * .72, 0) / 7 + LAYERS * 2.5 + 120) / 60));
export const estimate = part => { const eff = part.area * THICK * .72; return { min: plateMin([part]), g: Math.round(eff / 1000 * 1.24 * 10) / 10 }; };

