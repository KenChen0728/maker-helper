/* 胡桃鉗騎木馬走下坡。外形在 horse.js（照老師的切割檔算出來的），這裡管怎麼放、怎麼走。 */
import { HORSE } from "./horse.js?v=2026.12.24.11";

/* 靜止的樣子：每一片木頭一組，前後順序就是疊的順序 */
export const rider = () => Object.entries(HORSE.g).map(([k, d]) => `<g data-p="${k}">${d}</g>`).join("");
/* 放進 100 × h 的畫面，回傳要往哪裡搬、縮多小、桌子的後緣在哪裡 */
export function seat(h) { const [x0, y0, x1, y1] = HORSE.box, z = Math.min(93 / (x1 - x0), h * .88 / (y1 - y0)), y = h - h * .055 - y1 * z; return { x: -(x0 + x1) / 2 * z, y, z, desk: y - 20 * z }; }

/* 每一片木頭都繞著同一根軸轉。畫面是斜斜看過去的，所以要照那個角度歪，看起來才像真的在轉。
   回傳 place(沿坡走多遠, 離坡面多高, 身體多轉幾度, 後腳多轉幾度) */
const joints = svg => {
  const { N: [a, b, c, d], V, c: O, at: [tilt, , sit], Y, tm } = HORSE, det = a * d - b * c, rad = Math.PI / 180;
  const set = (k, m) => { const g = svg.querySelector(`[data-p="${k}"]`); if (g) g.setAttribute("transform", m); }, mat = (M, x, y) => `matrix(${[...M, x, y].map(v => v.toFixed(4)).join(" ")})`;
  const axes = r => { const C = Math.cos(r), S = Math.sin(r); return [a * C + b * S, c * C + d * S, b * C - a * S, d * C - c * S]; }; // 轉了 r 之後，馬的前方和上方在畫面上朝哪裡
  const spin = r => { const [e, g, f, h] = axes(r); return [(e * d - f * c) / det, (g * d - h * c) / det, (f * a - e * b) / det, (h * a - g * b) / det]; };
  const [X, X2, Z, Z2] = axes(tilt * rad), w = V[0] * Z2 - V[1] * Z;
  return (go, up, body, back) => {
    const dx = a * go + b * up, dy = c * go + d * up, one = (k, M) => { const x = O[0] + Y[k] * V[0], y = O[1] + Y[k] * V[1]; set(k, mat(M, x + dx - M[0] * x - M[2] * y, y + dy - M[1] * x - M[3] * y)); };
    const A = spin(body * rad), L = spin(back * rad); for (const k of ["far", "tie", "near"]) one(k, A); for (const k of ["leg1", "leg2", "leg3"]) one(k, L);
    /* 士兵那片是橫的，左右不會跟著歪，只有上下跟著倒 */
    const [x, x2, z, z2] = axes((tilt + body) * rad), M = [(V[0] * Z2 - z * V[1]) / w, (V[1] * Z2 - z2 * V[1]) / w, (z * V[0] - V[0] * Z) / w, (z2 * V[0] - V[1] * Z) / w], px = O[0] + sit * X, py = O[1] + sit * X2, m = mat(M, O[0] + dx + sit * x - M[0] * px - M[2] * py, O[1] + dy + sit * x2 - M[1] * px - M[3] * py);
    set("sol", m); set("arm", m); set("rshade", `translate(${(a * go).toFixed(2)} ${(c * go).toFixed(2)})`); set("tmov", `translate(${(tm[0] * go).toFixed(2)} ${(tm[1] * go).toFixed(2)})`);
  };
};

/* 打開這堂課：馬先在坡頂，走兩步下來；點一下會放回坡頂再走一次。
   資料更新時整頁會重畫（fresh 是空的），走到一半就接著走，走完了就停在原地，不要又從頭來 */
const WALK = 2, BEAT = 820, LONG = t => t.lift + t.wait + WALK * BEAT; let trip = null, at = 0;
export function downhill(box, fresh) {
  const svg = box.querySelector("svg.pic"); if (!svg || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const S = HORSE.steps, n = S.length - 1, far = S[n][0], top = -WALK * far, place = joints(svg), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, now = () => performance.now();
  const step = x => { const k = Math.min(-1, Math.floor(x)), t = (x - k) * n, i = Math.min(n - 1, Math.floor(t)), v = j => S[i][j] + (S[i + 1][j] - S[i][j]) * (t - i); at = k * far + v(0); place(at, v(3), v(1), v(2)); };
  const go = () => { const me = trip, tick = () => { if (trip !== me || !svg.isConnected) return; const t = now() - me.t0; if (t < me.lift) { const e = ease(t / me.lift); at = me.from + (top - me.from) * e; place(at, 14 * Math.sin(Math.PI * e), 0, 0); } else step(WALK * (Math.min(1, Math.max(0, t - me.lift - me.wait) / (WALK * BEAT)) - 1)); if (t < LONG(me)) requestAnimationFrame(tick); }; tick(); };
  if (fresh) trip = { t0: now(), lift: 0, wait: 560, from: 0 }; if (trip && now() - trip.t0 < LONG(trip)) go(); else at = 0;
  box.classList.add("tap"); box.addEventListener("click", e => { if (e.target.closest("a")) return; trip = { t0: now(), lift: 460, wait: 160, from: at }; go(); });
}
