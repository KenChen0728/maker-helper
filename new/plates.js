/* 剪紙 → 列印檔。勾哪幾片，就是一個檔，裡面剛好那幾片，檔名寫第幾片。
   以前超過 5 片會自動拆成兩個檔給兩台機器，他打開只看到三片、看不懂（2026-12-24），所以不拆了：要兩台一起印，就分兩次存。 */
import { plateMin } from "./part.js?v=2026.12.24.14";
import { save } from "./teacher.js?v=2026.12.24.14";

export const MOST = 16; // 一盤放得下 16 片（4 排 4 列，228 × 248 公釐）
/* 時間是照 Bambu A1 的切片結果估的（學校那台），別的機器不一樣，所以一定要寫出來 */
export const roughly = P => `照 A1 估，約 ${plateMin(P)} 分鐘`;
/* nth 是第幾片。回傳一句話；沒存成就是空的 */
export async function plates(P, nth) {
  if (!P.length) return ""; const { plate } = await import("./room.js?v=2026.12.24.14"), f = `剪紙_${span(nth)}`, name = await save(f + ".zip", [[f + ".stl", new Uint8Array(plate(P))]]); if (!name) return "";
  return `存好了，${P.length} 片在同一個檔，${opened(name)}。${roughly(P)}。`;
}
/* 1,2,3,5 → 1-3_5：連在一起的寫頭尾，檔名才不會太長 */
const span = L => { const o = []; for (const n of L) { const q = o[o.length - 1]; if (q && n === q[1] + 1) q[1] = n; else o.push([n, n]); } return "第" + o.map(([a, b]) => a === b ? a : a + "-" + b).join("_") + "片"; };
/* 只有一個檔就直接給 STL，好幾個才包起來 */
export const opened = name => /\.stl$/.test(name) ? "用切片軟體打開就能印" : "先解壓縮，再用切片軟體打開";
