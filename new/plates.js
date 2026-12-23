/* 剪紙 → 一盤一盤的列印檔 */
import { plateMin } from "./part.js?v=2026.12.23.7";
import { save } from "./teacher.js?v=2026.12.23.7";

/* 幾片就分成幾盤：5 片以內一盤，再多就平均分給兩台機器；一盤最多放 16 片 */
const MACHINES = 2, split = P => { const d = dishes(P.length); return Array.from({ length: d }, (_, i) => P.filter((_, j) => j % d === i)); };
export const dishes = n => n <= 5 ? 1 : Math.max(MACHINES, Math.ceil(n / 16)), many = n => n === 1 ? "一盤" : n === 2 ? "兩盤" : `${n} 盤`;
export const longest = P => Math.max(...split(P).map(plateMin));
/* 回傳一句話；沒存成就是空的 */
export async function plates(P) {
  if (!P.length) return ""; const { plate } = await import("./room.js?v=2026.12.23.7"), sets = split(P), name = await save("paper-cuts.zip", sets.map((s, i) => [`plate-${i + 1}.stl`, new Uint8Array(plate(s))])); if (!name) return "";
  const m = longest(P); return `存好了，${many(sets.length)}，${opened(name)}。粗估一盤 ${m} 分鐘` + (m <= 45 ? "。" : m <= 66 ? "，怕印不完，切片時把高度改成 1.6 公釐。" : "，課上印不完，先印一半，其他下課後再印。");
}
/* 只有一個檔就直接給 STL，好幾個才包起來 */
export const opened = name => /\.stl$/.test(name) ? "用切片軟體打開就能印" : "先解壓縮，再用切片軟體打開";
