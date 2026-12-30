/* 幾台年獸，用同一套網頁：組裝、連主機、換零件、改程式、簡報。
   duo 兩隻腳走路、後面兩顆輪子的，基本款（duo.js 零件，march.js 的 duo 程式，roll.js 從旁邊看）；beast 四隻腳走路的（four.js 零件，march.js 程式，pace.js 換一孔走走看）；paddle 兩隻腳划的（robot.js，spike.js，stroll.js）。
   網址開頭是哪一個（beastbuild、paddlebuild），現在就是哪一台：app.js 換頁的時候叫 use。每一台做到哪裡，各記各的。 */
import * as four from "./four.js?v=2026.12.30.11";
import * as two from "./robot.js?v=2026.12.30.11";
import * as duo from "./duo.js?v=2026.12.30.11";
import { Bench } from "./bench.js?v=2026.12.30.11";
import { Roll } from "./roll.js?v=2026.12.30.11";
import * as march from "./march.js?v=2026.12.30.11";
import * as spike from "./spike.js?v=2026.12.30.11";
import * as K from "./klass.js?v=2026.12.30.11";

/* 左邊、右邊的馬達，讀數往哪邊變才是往前走；按過「反了」就對調 */
const swing = (L, turn) => turn % 2 ? [1, -1] : [-1, 1];
export const BOTS = {
  /* stand：腳對齊那一步怎麼說（標題、說明、對了、按鈕、再來一次）；face：不用手轉，馬達自己先轉到記號對齊的 0 度，還不對就一次轉 90 度；hub：簡報上同一步怎麼說。acts：碰到怕的顏色只能選這幾種
     aim：要先把腳站直，記下馬達幾度，左右才對得齊。ways：走反了有幾種換法，記在 flip。first：剛組好，走一下看看 */
  duo: { id: "duo", ...duo, Side: Roll, ahead: swing, lap: S => duo.real(S) / 5, match: march.match(true), code: march.duo.code, laps: march.duo.laps, first: (o, p) => march.duo.laps({ ...o, n: 3 }, p), aim: true, ways: 2, flip: "mh-flip2-", walk: "換一孔走走看", short: "換一孔", acts: ["back", "stop"], stand: ["先把兩隻腳站好", "慢慢轉腳，左右兩根米色插銷都轉到最前面，跟圖一樣。", "對齊了", "站好了", "重新站好"], face: { go: "自己轉到最前面", hand: "我用手轉好了", more: ["左腳再轉 90 度", "右腳再轉 90 度"] }, zero: ["歸零，一腳前、一腳後", "正在歸零", "右腳到最前面，左腳到最後面，自己會停。"], reset: march.split, probe: march.probe, hub: ["兩隻腳站好", "米色插銷都在最前面"] },
  beast: { id: "beast", ...four, Side: Bench, ahead: swing, lap: S => four.far(S) / 5, match: march.match(false), stand: ["先把四隻腳站直", "慢慢轉腳，左右兩根藍色插銷都轉到最上面，跟圖一樣。", "直直的", "站直了", "重新站直"], reset: march.zero, zero: ["歸零，四隻腳轉回站直", "正在歸零", "四隻腳轉回站直，自己會停。"], hub: ["四隻腳站直", "兩根藍色插銷都在最上面"], code: march.code, laps: march.laps, first: (o, p) => march.laps({ ...o, n: 3 }, p), aim: true, ways: 2, flip: "mh-flip4-", walk: "換一孔走走看", short: "換一孔" },
  paddle: { id: "paddle", ...two, ahead: (L, turn) => [[-1, 1], [1, -1], [-1, -1], [1, 1]][turn % 4], lap: () => 8, code: spike.code, laps: spike.laps, first: spike.walk, aim: false, ways: 4, flip: "mh-flip-", walk: "換腳試試看", short: "換腳" }
};
export const Bot = { now: BOTS.duo, use(id) { this.now = BOTS[id] || BOTS.duo; return this.now; }, get id() { return this.now.id; }, to(page) { location.hash = this.id + page; } };
export const botOf = h => Object.keys(BOTS).find(k => h.startsWith(k));

/* 這一組做到哪裡：整堂課都記著，重新整理也還在。換一堂課（號碼不一樣）就從頭來。
   i 組到第幾步，made 組好了，went 連上主機走過了，now 手上這一台現在的樣子，to 想換成的樣子，j 換到第幾步，from 換完回哪一頁 */
const V = {}, key = () => "mh-body-" + Bot.id;
export const Kit = {
  get s() { const id = Bot.id; if (!V[id]) { let s = null; try { s = JSON.parse(sessionStorage.getItem(key())); } catch { } const p = K.pass() || ""; V[id] = { p, i: 0, made: false, went: false, now: { ...Bot.now.START }, to: null, j: 0, from: "", ...(s && s.p === p ? s : {}) }; } return V[id]; },
  put(o) { Object.assign(this.s, o); try { sessionStorage.setItem(key(), JSON.stringify(this.s)); } catch { } },
  forget() { for (const id in V) delete V[id]; try { for (const id in BOTS) sessionStorage.removeItem("mh-body-" + id); } catch { } }
};
/* 腳站直的時候，兩顆馬達各是幾度：「站直了」那一步記下來的。換了主機、馬達換了插座，就要重對一次，回傳 null */
export const upright = (name, legs) => { const t = Kit.s.top; return t && t.name === name && legs.length > 1 && legs.every(i => i in t.at) ? t.at : null; };
/* 四個洞隔 90 度，所以剛好在最上面的時候，馬達的度數一定是 90 的倍數：用眼睛對，差個十幾度沒關係，這裡拉到最近的那一個。差太多就照原本的 */
export const square = d => { const q = Math.round(d / 90) * 90; return Math.abs(d - q) <= 20 ? q : d; };
/* 離最近的 90 度還差幾度 */
export const slant = d => Math.abs(d - Math.round(d / 90) * 90);
