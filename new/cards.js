/* 賀卡：孩子剪的那一片貼上去，變成畫裡的一個東西。
   圖是 art/draw.py 畫的（先刷過顏色的紙剪下來，加蠟筆），存成兩層：card-代號-back.webp 在窗花下面，card-代號-front.webp 在窗花上面。
   中間那一片用真的：孩子掃好的外形，貼上紅紙的紋路。單位公釐，一張 A4 直的（210 × 297）；at 是窗花貼哪裡 [x, y, 半徑]；半徑 74 是真的大小：15 公分的色紙，剪好離中心最遠 74（描線板也是 74）。
   要印的範本 cards.pdf 由 cards.py 產生，只留一點點線。 */
import { asset } from "./deck.js?v=2026.12.24.10";
export const CARDS = [
  { id: "sheep", name: "一隻羊", at: [121, 113, 74] },
  { id: "lion", name: "一頭獅子", at: [105, 104, 74] },
  { id: "fire", name: "煙火", at: [105, 95, 74] },
  { id: "vase", name: "一朵花", at: [112, 94, 74] },
  { id: "table", name: "年夜飯", at: [105, 121, 74] }
];
export const BLANK = { id: "blank", at: [105, 122, 74], plain: true };
export const HOLES = [[62, 12], [148, 12], [105, 288]];
let n = 0;
/* 先把圖抓好，點下去才不會空一下 */
export const warm = () => { for (const f of [...CARDS.flatMap(C => [`card-${C.id}-back.webp`, `card-${C.id}-front.webp`]), "card-blank-back.webp", "card-red.webp"]) new Image().src = asset(f); };
/* 一張賀卡。d 是孩子剪的那一片（外形半徑差不多 30），turn 是要轉幾度 */
export function cardArt(C, d, turn = 0) {
  const id = "cut" + ++n, [x, y, r] = C.at, T = `translate(${x} ${y}) scale(${(r / 30).toFixed(3)}) rotate(${turn})`, img = k => `<image href="${asset(`card-${C.id}-${k}.webp`)}" width="210" height="297" preserveAspectRatio="none"/>`, dim = (o, a, b) => `<path d="${d}" fill="#15161b" fill-rule="evenodd" opacity="${o}" transform="translate(${a} ${b}) ${T}"/>`;
  return `<path d="M0 0H210V297H0Z" fill="#6d8280" opacity=".4" transform="translate(2.4 3.4)"/>${img("back")}${dim(.13, 1.1, 1.6)}${dim(.2, .4, .6)}<clipPath id="${id}"><path d="${d}" clip-rule="evenodd" transform="${T}"/></clipPath><image href="${asset("card-red.webp")}" x="${x - r - 3}" y="${y - r - 3}" width="${2 * r + 6}" height="${2 * r + 6}" preserveAspectRatio="none" clip-path="url(#${id})"/>${C.plain ? "" : img("front")}${HOLES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8" fill="#6d8280"/>`).join("")}`;
}
