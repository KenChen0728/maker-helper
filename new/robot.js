/* 年獸的身體：每個零件在哪裡、插在第幾孔、一步一步怎麼裝、要換的時候怎麼拆。
   照老師 2026-12-24 組的那一台。滾球座和感測器裝在第幾孔，是拿他的照片反推相機再比對出來的；孔位照官方零件的尺寸。
   單位是孔距（8 公釐）：馬達中心是原點，x 往前、y 往上、z 往牠的右邊。
   每一根插銷有沒有插到洞、零件會不會互撞，用 kid/check.mjs 檢查。這裡不用 three.js，立體的畫在 brick.js。
   這是兩隻腳划的那一台（課的代號 paddle）；四隻腳走路的在 four.js。零件的名字和小圖兩台共用，都在這裡。 */
import { beam, line } from "./bench.js?v=2026.12.30.10";

const AZ = "#5fb0cb", INK = "#1b2329", MAG = "#a8456b", GREY = "#aeb7ba", YEL = "#e6b63d";
/* 零件：叫什麼、一箱幾個。數字照樂高官方的 Element Overview（45678，2019），那是最少的那一份；BrickLink 的清單比較多（例如黃色彎棍 4 根），官方只有 2 根，照多的算會有人裝到一半沒零件（2026-12-28 查到的） */
export const KIT = {
  hub: ["主機", 1], motor: ["中的馬達", 2], nose: ["顏色感測器", 1], eye: ["距離感測器", 1], frame: ["桃紅色方框", 2], frame5: ["黑色方框", 2], ball: ["滾球座", 1], 15: ["黑色 15 孔棍", 6], 11: ["桃紅 11 孔棍", 4], Z: ["黑色雙彎棍", 4], J: ["黃色彎棍", 2], 9: ["黑色 9 孔棍", 4], 7: ["藍色 7 孔棍", 6], 5: ["桃紅 5 孔棍", 4], 3: ["黃色 3 孔棍", 6], L: ["藍色 L 形棍", 4],
  grey: ["灰色接頭", 12], b2: ["黑色短插銷", 72], b3: ["藍色長插銷", 10], tan: ["米色插銷", 20], ap: ["黑色軸插銷", 10], bush: ["灰色套筒", 10], big: ["大輪子", 4], small: ["小輪子", 2], band: ["黃色橡皮筋", 2]
};
/* 棍子：每一孔在哪、什麼顏色、哪幾孔是十字的 */
export const ROD = { Z: { h: [...line(7), [8, -2], [8, -3], [8, -4]], c: INK, x: [0, 9] }, 15: { h: line(15), c: INK }, 3: { h: line(3), c: YEL }, J: { h: [...line(7), [6.6, .8], [7.2, 1.6]], c: YEL, x: [0, 8] }, 9: { h: line(9), c: INK }, 11: { h: line(11), c: MAG }, 7: { h: line(7), c: AZ }, 5: { h: line(5), c: MAG }, L: { h: [[0, 4], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0]], c: AZ } };

/* ---------- 所有的零件 ----------
   k 種類，c 哪一根棍子或插銷，at 在哪裡，dir 洞朝哪個方向（x、y、z），on＝跟著圓盤轉，out＝拆開看的時候往哪裡移 */
const UP = 4, ANG = { bent: 17.3, short: -30.5, cross: 45, wheel: 0 };
export const START = { legs: "bent", shoe: "hard", tail: "ball", eye: "no" };
export function solids(S = START, wire = true) {
  const L = [], put = (id, o) => L.push({ id, ...o }), both = f => { for (const s of [1, -1]) f(s, s > 0 ? "R" : "L"); }, pin = (id, c, dir, at, out, o = {}) => put(id, { k: "pin", c, dir, at, out, ...o });
  put("hub", { k: "hub", at: [0, 0, 0], out: [0, UP, 0] });
  both((s, n) => {
    put("motor" + n, { k: "motor", s, at: [0, 0, 0], out: [0, -.6, 0] }); [[1, 1], [1, 3], [-7, 3]].forEach(([x, z], i) => pin("mp" + i + n, "b2", "y", [x, 1.5, z * s], [0, 1.4, 0]));
  });
  /* 前面：桃紅棍子 → 灰色接頭 → 眼睛。加裝耳朵（距離感測器）的時候，先在主機前面立一個黑色方框，眼睛往前一格，耳朵掛在方框最上面。
     整組都在主機的寬度裡面，腳和輪子在更外面，怎麼轉都碰不到（2026-12-24 他說的：裝不下就延伸出去） */
  const E = S.eye === "yes", F = E ? 1 : 0;
  both((s, n) => pin("fp" + n, E ? "b3" : "b2", "x", [1.5 + F / 2, 4, 2 * s], [1.3, UP, 0])); put("front", { k: "rod", c: "5", at: [2 + F, 4, 2], dir: "x", out: [2.6 + F, UP, 0] }); put("fgrey", { k: "grey", at: [3 + F, 4, 0], dir: "x", out: [4.6 + F, UP, 0] }); put("nose", { k: "nose", at: [3.5 + F, 4, 0], out: [6.8 + F, UP, 0] });
  if (E) { both((s, n) => pin("fq" + n, "b2", "x", [1.5, 2, 2 * s], [1.3, UP, 0])); put("stand", { k: "frame5", at: [2, 5, 0], out: [2, UP, 0] }); both((s, n) => { pin("ep" + n, "b2", "x", [2.5, 8, 2 * s], [2.8, UP + 1, 0]); pin("es" + n, "b2", "x", [3.5, 8, 3 * s], [4.6, UP + 1, 0]); }); put("eb", { k: "rod", c: "7", at: [3, 8, 3], dir: "x", out: [3.6, UP + 1, 0] }); put("eye", { k: "eye", at: [4, 8, 0], out: [6.2, UP + 1, 0] }); }
  /* 屁股 */
  if (S.tail === "ball") { both((s, n) => pin("bp" + n, "b2", "x", [-9.5, 2, 2 * s], [-1.5, UP, 0])); put("ball", { k: "ball", at: [-10, 1, 0], out: [-3.2, UP, 0] }); }
  else both((s, n) => { for (const y of [2, 3]) pin("lp" + y + n, "b2", "z", [-8, y, 3.5 * s], [0, UP, 1.6 * s]); put("ell" + n, { k: "rod", c: "L", at: [-8, -1, 4 * s], dir: "z", back: true, out: [0, UP, 3.4 * s] }); pin("ax" + n, "tan", "z", [-10, -1, 4.5 * s], [0, UP, 4.8 * s], { flip: s < 0 }); put("small" + n, { k: "small", at: [-10, -1, 5 * s], out: [0, UP, 6.6 * s] }); });
  /* 腳：跟著圓盤轉 */
  both((s, n) => {
    const o = { on: n, s }, D = -.6;
    if (S.legs === "bent" || S.legs === "short") { put("grey" + n, { k: "grey", at: [0, 0, 5 * s], dir: "z", out: [0, D, 2.4 * s], ...o }); put("leg" + n, { k: "rod", c: S.legs === "bent" ? "Z" : "7", at: [-2, 0, 6 * s], dir: "z", out: [0, D, 5 * s], ...o }); }
    if (S.legs === "cross") { for (const x of [1, -1]) { pin("ca" + (x > 0 ? 0 : 1) + n, "b2", "z", [x, 0, 4.5 * s], [0, D, 1.5 * s], o); pin("cb" + (x > 0 ? 0 : 1) + n, "b3", "z", [0, x, 5 * s], [0, D, 1.5 * s], { ...o, gap: true }); } put("leg" + n, { k: "rod", c: "9", at: [-4, 0, 5 * s], dir: "z", out: [0, D, 4 * s], ...o }); put("leg2" + n, { k: "rod", c: "9", at: [0, -4, 6 * s], dir: "z", up: true, out: [0, D, 6 * s], ...o }); }
    if (S.legs === "wheel") { pin("wa" + n, "b2", "z", [-1, 0, 4.5 * s], [0, D, 1.8 * s], o); pin("wb" + n, "tan", "z", [1, 0, 4.5 * s], [0, D, 1.8 * s], { ...o, flip: s < 0 }); put("big" + n, { k: "big", at: [1, 0, 5 * s], out: [0, D, 4.6 * s], ...o }); }
    if (S.shoe === "soft" && S.legs !== "wheel") tips(S.legs).forEach(([x, y, a], i) => put("band" + (i || "") + n, { k: "band", at: [x, y, (S.legs === "cross" && i > 1 ? 6 : S.legs === "cross" ? 5 : 6) * s], tilt: a, out: [x * .35, y * .35 + D, (S.legs === "cross" && i < 2 ? 4 : S.legs === "cross" ? 6 : 5) * s], ...o }));
  });
  if (wire) for (const [id, from, x, s] of [["wireR", "motor", -6, 1], ["wireL", "motor", -6, -1], ["wireN", "nose", -4, 1], ...(S.eye === "yes" ? [["wireE", "eye", -4, -1]] : [])]) put(id, { k: "wire", from, port: x, s, at: [0, 0, 0], out: [0, 0, 0], round: S.eye === "yes" });
  return L;
}
/* 腳尖在哪裡、棍子往哪個方向（度），橡皮筋繞在這裡 */
const tips = legs => legs === "bent" ? [[6, -3.5, 90]] : legs === "short" ? [[3.6, 0, 0]] : [[3.6, 0, 0], [-3.6, 0, 0], [0, 3.6, 90], [0, -3.6, 90]];
export const angle = S => ANG[S.legs] * Math.PI / 180;
export const LOW = -2.5; // 桌面：滾球的底
/* 圓盤轉過 a 以後，跟著轉的點在哪 */
const turn = (S, [x, y, z]) => { const a = angle(S), c = Math.cos(a), n = Math.sin(a); return [x * c - y * n, x * n + y * c, z]; };

/* ---------- 一步一步 ----------
   h 標題，p 給孩子看的，add 裝上去的，take 要拿的，mark 圖上標字，see 從哪裡看 [左右轉幾度, 上下幾度, 遠近]
   say 老師要說的，care 最容易錯的（講桌才看得到） */
const RL = L => L.flatMap(k => [k + "R", k + "L"]), M = (at, t) => ({ at, t });
/* 馬達平的那一面從正上面看：6 個洞，圈起來的要對準插銷。立體圖裡這一面貼著主機，看不到，所以另外畫 */
export const motorFace = use => `<figure class="motorface"><svg viewBox="-8.4 -.05 11.2 4.8" role="img" aria-label="馬達平的那一面，圈起來的 3 個洞對準插銷"><rect x="-7.7" y=".5" width="4.9" height="3" rx=".3" fill="#5fb0cb"/><rect x="-2.8" y=".5" width="4.3" height="3" rx=".3" fill="#f2eee1" stroke="#c4bca8" stroke-width=".08"/><rect x="-1.45" y="3.5" width="2.9" height="1.16" rx=".2" fill="#86cbdf"/>${[1, -1, -7].flatMap(x => [1, 3].map(z => { const on = use.some(u => u[0] === x && u[1] === z); return `<circle cx="${x}" cy="${z}" r=".34" fill="${on ? "#20282b" : "#9aa7ab"}"/>${on ? `<circle cx="${x}" cy="${z}" r=".62" fill="none" stroke="#e39a1c" stroke-width=".2"/>` : ""}`; })).join("")}<text x="0" y="4.42" font-size=".95" text-anchor="middle" fill="#20282b">圓盤</text><text x="2.6" y="2.25" font-size=".95" text-anchor="end" fill="#59676b">前面 ›</text></svg></figure>`;
export function steps() {
  const S = START, at = (p, t) => M(turn(S, p), t);
  return [
    { h: "先把零件找齊", p: "照清單拿出來，放在盒蓋裡。插銷看顏色：黑色是短的，灰色接頭有四支腳。", add: [], all: true, see: [-30, 17, 1.05], say: "一個人唸清單，一個人找。找齊的舉手，我來看。", care: "黑色短插銷和藍色長插銷很像，先比一次長短給大家看。" },
    { h: "主機翻過來，插 6 根短插銷", p: "有大圓按鈕的那一頭是前面，先在那一頭貼一小段紙膠帶，再翻過來。最前面一排 4 個洞都插；從後面數來第 2 排只有左右兩個洞，也都插。", add: ["hub", ...RL(["mp0", "mp1", "mp2"])], take: [["b2", 6]], mark: [M([1, 1.5, -3], "最前面一排，4 根"), M([-7, 1.5, 3], "從後面數第 2 排，左右各 1 根")], see: [-38, -48, .78], lay: "hub", say: "把主機舉高：藍色圓圈這一頭是前面，等一下眼睛就裝這一頭。插銷要壓到底，會聽到喀一聲。", care: "插銷沒壓到底，馬達就裝不平。後面那兩根要插在最外面，不是最後面一排。" },
    { h: "壓上兩顆馬達", p: "馬達平的那一面有 6 個洞，用 3 個對準插銷：圓盤那一頭 2 個，尾巴那一頭靠外面的 1 個。圓盤朝外面、在前面，用力壓到底。", add: RL(["motor"]), take: [["motor", 2]], pic: motorFace([[1, 1], [1, 3], [-7, 3]]), mark: [M([0, -2.6, 4.6], "圓盤朝外"), M([1, 1.5, 2], "圓盤這一頭的 2 個洞"), M([-7, 1.5, 3], "尾巴這一頭，靠外面的 1 個洞")], see: [-42, -34, .82], lay: "motor", say: "先不要壓，擺好給隔壁看：兩個圓盤都朝外面、都在前面。對了才壓。", care: "最常裝反的一步：圓盤朝裡面，或一顆在前、一顆在後。" },
    { h: "翻回來，前面裝桃紅棍子", p: "主機前面最上面一排，左右各插 1 根短插銷。5 孔棍的頭尾兩孔壓上去。", add: ["fpR", "fpL", "front"], take: [["5", 1], ["b2", 2]], mark: [M([2.5, 4, 2], "第 1 孔"), M([2.5, 4, -2], "第 5 孔")], see: [-62, 15, .8], say: "翻回正面，前面看得到兩排直的洞，用最上面那兩個。", care: "插在最上面一排。插到中間那排，眼睛會太低，腳會踢到。" },
    { h: "灰色接頭插在中間", p: "灰色接頭的兩支腳，插進桃紅棍子的第 2 孔和第 4 孔。", add: ["fgrey"], take: [["grey", 1]], mark: [M([3.5, 4, 1], "第 2 孔"), M([3.5, 4, -1], "第 4 孔")], see: [-62, 15, .74], say: "數孔：從左邊數過來，第二個和第四個。中間空一個。", care: "" },
    { h: "裝上眼睛", p: "顏色感測器的背面有兩個洞，對準灰色接頭壓上去。白色那一面朝前面。", add: ["nose"], take: [["nose", 1]], mark: [M([6.4, 4, 0], "白色朝前")], see: [-56, 13, .82], say: "這是牠的眼睛，會認顏色。等一下牠看到紅色就會逃。", care: "" },
    { h: "後面裝滾球", p: "主機後面最下面一排，左右各插 1 根短插銷。滾球座最上面兩個洞壓上去，球在下面。", add: ["bpR", "bpL", "ball"], take: [["ball", 1], ["b2", 2]], mark: [M([-10.5, 2, 2], "最上面的洞"), M([-10, -2, 0], "球朝下")], see: [50, 11, .84], say: "後面沒有腳，用一顆球撐著，才不會往後翻。", care: "壓在滾球座最上面那兩個洞，球才夠低，碰得到桌子。" },
    { h: "圓盤裝上灰色接頭", p: "灰色接頭的兩支腳，壓進圓盤前後兩個洞。左右兩邊都要，方向一樣。", add: RL(["grey"]), take: [["grey", 2]], mark: [at([1, 0, 5.5], "前面的洞"), at([-1, 0, 5.5], "後面的洞")], see: [-24, 12, .72], say: "圓盤有四個洞，用前面和後面那兩個。左邊、右邊要裝得一模一樣。", care: "一邊橫的、一邊直的，走起來會歪掉。用手把圓盤轉到一樣再裝。" },
    { h: "裝上兩隻腳", p: "黑色雙彎棍，從直的那一頭數，第 2 孔和第 4 孔壓上灰色接頭。兩隻腳尖都朝前、朝下。", add: RL(["leg"]), take: [["Z", 2]], mark: [at([-1, 0, 6.5], "第 2 孔"), at([1, 0, 6.5], "第 4 孔")], see: [-24, 12, .92], say: "彎的那一頭是腳尖。兩隻腳要像照鏡子一樣，一起往前。", care: "一隻朝前、一隻朝後就會原地打轉。" },
    { h: "插線", p: "右邊馬達的線插主機右邊的洞，左邊的插左邊，一邊有三個洞，哪一個都可以。眼睛的線插在剩下空的洞。", add: ["wireR", "wireL", "wireN"], see: [-38, 32, 1.1], say: "右邊的線插右邊，左邊的插左邊，插第幾個都可以，電腦會自己找。多出來的線用手撥到上面。", care: "左右插反了會倒著走。線垂下來會被腳捲進去。" },
    { h: "放在桌上檢查", p: "後面的球碰得到桌子，兩隻腳一樣高，用手轉一圈都不會卡到，就好了。", add: [], go: true, see: [-30, 14, 1.18], say: "放在桌上站好，用手把腳轉一圈，不會卡到就舉手。好了的先去幫隔壁找零件。", care: "先不要開機，等大家都好了一起連。" }
  ];
}

/* ---------- 換零件 ----------
   from 現在的組法，k 換哪一格，to 換成什麼。回傳一步一步怎麼拆、怎麼裝。off＝先拆下來的 */
const KEY = ["tail", "legs", "shoe", "eye"]; // 一次要換好幾樣的時候，照這個順序換
export const same = (a, b) => KEY.every(k => a[k] === b[k] || k === "shoe" && a.legs === "wheel" && b.legs === "wheel");
export function swap(from, k, to) {
  const now = { ...from, [k]: to }, A = solids(from, false), had = new Set(A.map(o => o.id)), at = M, L = []; // 換零件的圖，圓盤都先轉正，前後上下的洞才對得起來
  const SIDE = [-26, 12, .95], see = SIDE;
  if (k === "legs") {
    const thin = q => q === "bent" || q === "short", bands = [...had].filter(i => /^band/.test(i));
    if (from.shoe === "soft" && from.legs !== "wheel") L.push({ h: "先拿下橡皮筋", p: "等一下新的腳還要用，先放在盒蓋裡。", off: bands, see });
    if (thin(from.legs) && thin(to)) L.push({ h: "只拔掉棍子", p: "灰色接頭留在圓盤上，兩邊都一樣。", off: RL(["leg"]), see });
    else L.push({ h: "整隻腳拔掉", p: from.legs === "cross" ? "兩根棍子和四根插銷都拔掉，兩邊都要。" : from.legs === "wheel" ? "大輪子和兩根插銷都拔掉，兩邊都要。" : "連灰色接頭一起拔，兩邊都要。", off: [...had].filter(i => /^(leg|leg2|grey|ca|cb|wa|wb|big)\d?[RL]$/.test(i)), see });
    if (thin(to)) { if (!thin(from.legs)) L.push({ h: "圓盤裝上灰色接頭", p: "兩支腳壓進圓盤前後兩個洞。", add: RL(["grey"]), take: [["grey", 2]], mark: [at([1, 0, 5.5], "前面的洞"), at([-1, 0, 5.5], "後面的洞")], see: [-24, 12, .74] });
      L.push(to === "bent" ? { h: "換上黑色雙彎棍", p: "從直的那一頭數，第 2 孔和第 4 孔壓上灰色接頭。腳尖朝前、朝下。", add: RL(["leg"]), take: [["Z", 2]], mark: [at([-1, 0, 6.5], "第 2 孔"), at([1, 0, 6.5], "第 4 孔")], see } : { h: "換上藍色 7 孔棍", p: "第 2 孔和第 4 孔壓上灰色接頭，長的那一頭朝前、朝下。", add: RL(["leg"]), take: [["7", 2]], mark: [at([-1, 0, 6.5], "第 2 孔"), at([1, 0, 6.5], "第 4 孔")], see }); }
    if (to === "cross") L.push({ h: "第一根直棍", p: "圓盤前後兩個洞插黑色短插銷，壓上 9 孔棍的第 4 孔和第 6 孔，正中間剛好對著馬達中間。", add: RL(["ca0", "ca1", "leg"]), take: [["9", 2], ["b2", 4]], mark: [at([-1, 0, 5.5], "第 4 孔"), at([1, 0, 5.5], "第 6 孔")], see }, { h: "第二根疊成十字", p: "圓盤上下兩個洞插藍色長插銷，會穿出來一截，壓上另一根 9 孔棍，也是第 4 孔和第 6 孔。", add: RL(["cb0", "cb1", "leg2"]), take: [["9", 2], ["b3", 4]], mark: [at([0, 1, 6.5], "第 4 孔"), at([0, -1, 6.5], "第 6 孔")], see });
    if (to === "wheel") L.push({ h: "插兩根不一樣的插銷", p: "圓盤後面的洞插黑色短插銷。前面的洞插米色插銷，圓的那一頭進去，十字那一頭露在外面。", add: RL(["wa", "wb"]), take: [["b2", 2], ["tan", 2]], mark: [at([-1, 0, 5.4], "黑色"), at([1, 0, 5.4], "米色，十字朝外")], see: [-24, 12, .74] }, { h: "大輪子歪一格壓上去", p: "輪子正中間的十字洞，對準米色插銷，不是對準馬達中間。黑色插銷會剛好進到最外圈的洞。", add: RL(["big"]), take: [["big", 2]], mark: [at([1, 0, 5.9], "輪子的正中間")], see });
    if (now.shoe === "soft" && to !== "wheel") L.push(bandStep(now, at, see));
  }
  if (k === "shoe") L.push(to === "soft" ? bandStep(now, at, see) : { h: "拆掉橡皮筋", p: "兩隻腳都拆，放回盒子。", off: [...had].filter(i => /^band/.test(i)), see });
  if (k === "eye") { const nose = ["front", "fgrey", "nose"], eyes = ["eye", "eb", "esR", "esL", "epR", "epL"], fp = ["fpR", "fpL"];
    if (to === "yes") L.push({ h: "眼睛整組先拔下來", p: "桃紅棍子、灰色接頭、眼睛連在一起拔。兩根黑色插銷也拔掉。", off: [...nose, ...fp], see: [-56, 13, .86], say: "整組一起拔，不用拆開，等一下還要裝回去。" }, { h: "前面立一個黑色方框", p: "主機前面最下面一排插黑色短插銷，最上面一排插藍色長插銷。方框直的壓上去，藍色的會穿出來一截。", add: ["fqR", "fqL", ...fp, "stand"], take: [["frame5", 1], ["b2", 2], ["b3", 2]], mark: [M([2.5, 4, 2], "藍色長插銷"), M([2.5, 2, -2], "黑色短插銷")], see: [-56, 13, .9], say: "耳朵要伸到最上面，腳和輪子才碰不到。先立一個架子。" }, { h: "眼睛裝回去", p: "剛剛那一組，桃紅棍子的頭尾兩孔，壓在藍色插銷上。", add: nose, mark: [M([3.5, 4, 2], "第 1 孔"), M([3.5, 4, -2], "第 5 孔")], see: [-56, 13, .9] }, { h: "耳朵掛在方框上面", p: "藍色 7 孔棍橫的，第 2 孔和第 6 孔壓在方框最上面那一排。距離感測器背後有兩個洞，壓在頭尾兩孔。線插進空的洞。", add: ["epR", "epL", "eb", "esR", "esL", "eye"], take: [["eye", 1], ["7", 1], ["b2", 4]], mark: [M([3.5, 8, 2], "第 2 孔"), M([4.5, 8, -3], "第 7 孔")], see: [-52, 14, .95], say: "這是牠的耳朵，跟蝙蝠一樣聽回音，量前面多遠有東西。" });
    else L.push({ h: "耳朵和方框拆下來", p: "先拔耳朵和藍色棍子，再拔眼睛那一組，最後拔方框和插銷。", off: [...eyes, ...nose, "stand", ...fp, "fqR", "fqL"], see: [-52, 14, .95] }, { h: "眼睛裝回主機上", p: "最上面一排，左右各插 1 根黑色短插銷，桃紅棍子的頭尾兩孔壓上去。", add: [...fp, ...nose], take: [["5", 1], ["grey", 1], ["nose", 1], ["b2", 2]], mark: [M([2.5, 4, 2], "第 1 孔"), M([2.5, 4, -2], "第 5 孔")], see: [-62, 15, .8] }); }
  if (k === "tail") to === "wheels" ? L.push({ h: "拔掉滾球", p: "滾球座和兩根短插銷一起拔下來。", off: ["ball", "bpR", "bpL"], see: [50, 11, .9] }, { h: "兩邊各裝一根 L 形棍", p: "主機側面最後面那一排直的洞，下面兩個插短插銷。L 形棍長的那一邊朝下壓上去，短的那一邊朝後面。", add: RL(["lp2", "lp3", "ell"]), take: [["L", 2], ["b2", 4]], mark: [M([-8, 3, 4.5], "第 1 孔"), M([-8, 2, 4.5], "第 2 孔")], see: [34, 10, .84] }, { h: "裝上小輪子", p: "米色插銷圓的那一頭，插進 L 形棍最後面的洞；十字那一頭插進小輪子。白色輪框要先套上黑色輪胎。撥一下，要很好轉。", add: RL(["ax", "small"]), take: [["tan", 2], ["small", 2]], mark: [M([-10, -1, 5.6], "最後面的洞")], see: [34, 10, .84] })
    : L.push({ h: "拔掉小輪子和 L 形棍", p: "兩邊都拔，插銷一起拿下來。", off: RL(["small", "ax", "ell", "lp2", "lp3"]), see: [34, 10, .84] }, { h: "裝回滾球", p: "主機後面最下面一排，左右各插 1 根短插銷。滾球座最上面兩個洞壓上去，球在下面。", add: ["bpR", "bpL", "ball"], take: [["ball", 1], ["b2", 2]], mark: [M([-10.5, 2, 2], "最上面的洞")], see: [50, 11, .84] });
  /* 新舊兩組零件放在同一張圖裡。名字一樣、東西不一樣的（換了一根棍子），新的加一個星號 */
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), all = [...A], new2 = {}; for (const o of solids(now, false)) { const q = A.find(a => a.id === o.id); if (q && same(q, o)) continue; if (q) new2[o.id] = o.id + "*"; all.push({ ...o, id: new2[o.id] || o.id }); }
  for (const s of L) if (s.add) s.add = s.add.map(i => new2[i] || i); L.had = had; return { now, had, steps: L, solids: all };
}
/* 從現在這一台換到想要的那一台，一次換一樣，回傳每一段怎麼換 */
export const plan = (from, to) => { const L = []; let at = { ...START, ...from }; for (const k of KEY) { if (at[k] === to[k] || k === "shoe" && to.legs === "wheel") { at = { ...at, [k]: to[k] }; continue; } L.push({ k, from: at, to: to[k], ...swap(at, k, to[k]) }); at = { ...at, [k]: to[k] }; } return L; };
/* 拆開看的時候，每一種零件標一個名字 */
export const tags = S => { const seen = new Set(), a = angle(S), c = Math.cos(a), n = Math.sin(a); return solids(S, false).filter(o => { const k = o.k === "pin" || o.k === "rod" ? o.c : o.k; if (seen.has(k) || o.id.endsWith("L")) return false; seen.add(k); return true; }).map(o => { const k = o.k === "pin" || o.k === "rod" ? o.c : o.k; let [x, y, z] = k === "hub" ? [-4, 5.5, 0] : k === "motor" ? [-5, 0, 3.5] : k === "nose" ? [5, 5.4, 0] : k === "eye" ? [5.5, 9.3, 0] : o.k === "rod" && o.dir === "x" ? [2, 4.4, 1] : o.k === "rod" ? [o.at[0] + ROD[o.c].h[o.c === "Z" ? 5 : o.c === "L" ? 1 : 0][0], o.at[1] + ROD[o.c].h[o.c === "Z" ? 5 : o.c === "L" ? 1 : 0][1], o.at[2]] : o.at; if (o.on) [x, y] = [x * c - y * n, x * n + y * c]; return M([x + o.out[0], y + o.out[1], z + o.out[2]], KIT[k][0]); }); };
const bandStep = (S, at, see) => { const T = tips(S.legs), n = T.length * 2; return { h: "腳尖繞橡皮筋", p: `黃色橡皮筋在腳尖繞三四圈，繞緊才不會掉。${S.legs === "cross" ? "四個腳尖都要，兩邊一共 8 條。" : "兩隻腳都要。"}`, add: T.flatMap((_, i) => RL(["band" + (i || "")])), take: [["band", n]], mark: [at([T[0][0], T[0][1], 6.6], "繞在腳尖")], see }; };
export const ORDER = ["hub", "motor", "nose", "eye", "frame", "frame5", "ball", "small", "big", "15", "11", "Z", "J", "9", "7", "5", "3", "L", "grey", "b2", "b3", "tan", "ap", "bush", "band"]; // 清單照這個順序，大的先
/* 一箱的零件夠不夠：這種組法從頭到尾一共要幾個 */
export function count(S) { const n = {}; for (const o of solids(S, false)) { const k = o.k === "pin" || o.k === "rod" ? o.c : o.k; n[k] = (n[k] || 0) + 1; } return ORDER.filter(k => n[k]).map(k => ({ k, c: n[k], n: KIT[k][0], q: KIT[k][1] })); }
export const lack = S => count(S).filter(p => p.c > p.q);
/* ---------- 零件的小圖 ---------- */
/* 小輪子：白色輪框（56903）套黑色輪胎（61254），直徑 24 公釐。照零件庫的真零件畫：十字孔很小，盤面六組淺淺的紋路。單位是孔距 */
export const SMALL = (() => { const at = (r, a) => `${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`, all = (n, g) => Array.from({ length: n }, (_, i) => g(i * 2 * Math.PI / n)).join(""); return `<circle r="1.480" fill="#20292f"/><path d="${all(28, a => `M${at(1.250, a)}L${at(1.460, a)}`)}" stroke="#46535b" stroke-width=".090"/><circle r="1.050" fill="#f7f5ec"/><circle r="1" fill="none" stroke="#d6d1c2" stroke-width=".050"/><path d="${all(6, a => [-.095, .095].map(d => `M${at(.520, a + d * 1.900)}L${at(.900, a + d)}`).join(""))}" stroke="#d3cdbc" stroke-width=".085"/>`; })();
const HOLE10 = c => `<path d="M-.300 0H.300M0 -.300V.300" stroke="${c}" stroke-width=".210"/>`;
const hole = (x, y, r = .3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(0,0,0,.45)"/>`, cross = (x, y, c = "rgba(0,0,0,.5)") => `<path d="M${x - .3} ${y}h.6M${x} ${y - .3}v.6" stroke="${c}" stroke-width=".2"/>`;
/* 方框，躺著看：外圈一格寬，中間是空的。洞在正面，一格隔一個 */
const plate = (w, h, c) => { const x = -w / 2, y = -h / 2, H = []; for (let a = x + .5; a < w / 2; a += 2) for (const b of [y + .5, h / 2 - .5]) H.push([a, b]); if (h > 5) for (const b of [-1, 1]) for (const a of [x + .5, w / 2 - .5]) H.push([a, b]); return `<path d="M${x + .5} ${y}h${w - 1}a.5 .5 0 0 1 .5 .5v${h - 1}a.5 .5 0 0 1 -.5 .5h${1 - w}a.5 .5 0 0 1 -.5 -.5v${1 - h}a.5 .5 0 0 1 .5 -.5ZM${x + 1} ${y + 1}v${h - 2}h${w - 2}v${2 - h}Z" fill="${c}" fill-rule="evenodd"/>${H.map(([a, b]) => `<circle cx="${a}" cy="${b}" r=".300" fill="${c === INK ? "#5d6c75" : "rgba(0,0,0,.45)"}"/>`).join("")}`; };
const PIC = {
  hub: [[-.2, -.2, 11.4, 7.4], `<rect width="11" height="7" rx=".7" fill="#e6b63d"/><rect x=".25" y=".25" width="10.5" height="6.5" rx=".6" fill="#f6f3ea"/>${[0, 1, 2, 3, 4].flatMap(i => [0, 1, 2, 3, 4].map(j => `<rect x="${3.6 + i * .8}" y="${1.55 + j * .8}" width=".62" height=".62" rx=".1" fill="#ddd9cc"/>`)).join("")}<circle cx="1.800" cy="3.500" r=".800" fill="#ddd9cc"/><circle cx="9.400" cy="1.500" r=".650" fill="#2c7fd0"/><circle cx="9.400" cy="1.500" r=".400" fill="#f6f3ea"/>`],
  motor: [[-7.7, -1.8, 9.500, 3.6], `<rect x="-7.500" y="-1.500" width="5" height="3" rx=".350" fill="${AZ}"/><path d="M-2.700 -1.500H1.200a.3 .3 0 0 1 .3 .3V1.200a.3 .3 0 0 1 -.3 .3H-2.700Z" fill="#f4f1e6" stroke="#c4bca8" stroke-width=".090"/><circle r="1.420" fill="#8fd0e2"/>${[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => hole(x, y)).join("")}${cross(0, 0)}`],
  nose: [[-1.800, -1.800, 3.600, 3.600], `<rect x="-1.500" y="-1.500" width="3" height="3" rx=".500" fill="#fbf9f1" stroke="#c4bca8" stroke-width=".090"/><circle r="1" fill="${INK}"/><circle r=".700" fill="none" stroke="#fff" stroke-width=".260"/>`],
  eye: [[-3.700, -1.700, 7.400, 3.400], `<rect x="-3.500" y="-1.450" width="7" height="2.900" rx=".600" fill="#fbf9f1" stroke="#c4bca8" stroke-width=".090"/>${[-1.900, 1.900].map(x => `<circle cx="${x}" r="1.050" fill="${INK}"/><circle cx="${x}" r=".760" fill="none" stroke="#fff" stroke-width=".200"/>`).join("")}`],
  ball: [[-2.800, -1.700, 5.600, 5.400], `<circle cy="2.400" r="1.150" fill="#fff" stroke="#b9c2c4" stroke-width=".090"/><path d="M-1.400 2.700A1.400 1.400 0 1 1 1.400 2.700Z" fill="${AZ}"/><rect x="-2.500" y="-.450" width="5" height=".900" fill="${AZ}"/><rect x="-2.470" y="-1.470" width=".940" height="2.940" rx=".470" fill="${AZ}"/><rect x="1.530" y="-1.470" width=".940" height="2.940" rx=".470" fill="${AZ}"/>${[-1, 0, 1].flatMap(y => [-2, 2].map(x => hole(x, y))).join("")}${hole(0, 0)}`],
  grey: [[-1.800, -1.700, 3.600, 3.400], `${[-1, 1].map(x => `<rect x="${x - .280}" y="-1.500" width=".560" height="3" rx=".120" fill="#8f999d"/><path d="M${x - .280} -1h.560M${x - .280} 1h.560" stroke="#6f7a7e" stroke-width=".090"/>`).join("")}<rect x="-1.480" y="-.480" width="2.960" height=".960" rx=".480" fill="${GREY}" stroke="#7d888c" stroke-width=".080"/>${hole(-1, 0, .280)}${hole(1, 0, .280)}`],
  frame: [[-5.700, -3.700, 11.400, 7.400], plate(11, 7, MAG)],
  frame5: [[-3.700, -2.700, 7.400, 5.400], plate(7, 5, INK)],
  big: [[-3.700, -3.700, 7.400, 7.400], `<circle r="3.500" fill="${AZ}"/><circle r="2.750" fill="${INK}"/><path d="M-2.300 -2.300A3.200 3.200 0 0 1 -.700 -2.500V-.700H-2.500A3.200 3.200 0 0 1 -2.300 -2.300Z" fill="#dfe6e6"/><path d="M2.300 -2.300A3.200 3.200 0 0 0 .700 -2.500V-.700H2.500A3.200 3.200 0 0 0 2.300 -2.300Z" fill="#dfe6e6"/><path d="M-2.300 2.300A3.200 3.200 0 0 0 -.700 2.500V.700H-2.500A3.200 3.200 0 0 0 -2.300 2.300Z" fill="#dfe6e6"/><path d="M2.300 2.300A3.200 3.200 0 0 1 .700 2.500V.700H2.500A3.200 3.200 0 0 1 2.300 2.300Z" fill="#dfe6e6"/>${[1, 2].flatMap(r => [[r, 0], [-r, 0], [0, r], [0, -r]]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".300" fill="#7b888d"/>`).join("")}${cross(0, 0, "#9fabaf")}`],
  small: [[-1.700, -1.700, 3.400, 3.400], SMALL + HOLE10("#39454c")],
  band: [[-2.200, -1.400, 4.400, 2.800], `<ellipse rx="1.900" ry="1.050" fill="none" stroke="#e8b92f" stroke-width=".380"/>`]
};
const PINS = { b2: [2.1, `<rect x=".1" y="-.3" width="1.900" height=".6" rx=".12" fill="#20292f"/><path d="M1.050 -.420v.840M.400 0h.500M1.250 0h.500" stroke="#5d6c75" stroke-width=".100"/>`], b3: [3.1, `<rect x=".1" y="-.3" width="2.900" height=".6" rx=".12" fill="#3f86c9"/><path d="M1.050 -.420v.840M1.250 0h1.500" stroke="#8fc0e6" stroke-width=".100"/>`], tan: [2.1, `<rect x=".1" y="-.3" width="1" height=".6" rx=".12" fill="#cdb98c"/><rect x="1.050" y="-.120" width=".950" height=".240" fill="#b39d6c"/><path d="M1.050 -.420v.840" stroke="#8d7a4e" stroke-width=".100"/>`],
  ap: [3.1, `<rect x=".1" y="-.3" width="1" height=".6" rx=".12" fill="#20292f"/><rect x="1.050" y="-.140" width="1.950" height=".280" fill="#3a464d"/><path d="M1.050 -.420v.840" stroke="#5d6c75" stroke-width=".100"/><path d="M1.250 0H2.900" stroke="#6d7a82" stroke-width=".060"/>`],
  bush: [1.2, `<circle cx=".600" r=".440" fill="#aab3b6"/><circle cx=".600" r=".300" fill="#c9d0d1"/><path d="M.360 0h.480M.600 -.240v.480" stroke="#4b585f" stroke-width=".170"/>`] };
/* z：一個孔距畫幾 px */
export const picture = (k, z = 8) => { let b, s; if (PINS[k]) { b = [0, -.5, PINS[k][0], 1]; s = PINS[k][1]; z *= 1.700; } else if (ROD[k]) { const R = ROD[k], X = R.h.map(p => p[0]), Y = R.h.map(p => -p[1]); b = [Math.min(...X) - .6, Math.min(...Y) - .6, Math.max(...X) - Math.min(...X) + 1.200, Math.max(...Y) - Math.min(...Y) + 1.200]; s = beam(R.h, R.c, R.x || []); } else [b, s] = PIC[k]; return `<svg viewBox="${b.join(" ")}" preserveAspectRatio="xMinYMid meet" style="width:${(b[2] * z).toFixed(0)}px;--w:${(b[2] * z).toFixed(0)}px" aria-hidden="true">${s}</svg>`; };
/* 立體圖要畫哪一台（bots.js 用：兩台年獸叫法一樣） */
export const view = S => ({ L: solids(S), turn: angle(S) });
export const mount = (b, v) => b.load(v.L, { angle: v.turn });
export const FILM = { file: "kit.webp", n: 11 }; // 拍好的照片：檔名、幾格（0 是整台）
