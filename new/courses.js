import { all, get, put, time } from "./store.js?v=2026.12.30.10";
import { MINE } from "./mine.js?v=2026.12.30.10";
/* 所有的課都寫在這裡。加一堂新的課，就在 THEMES 加一筆。
   三層：機器（KINDS）→ 做法（COURSES）→ 主題（THEMES）。節日不是分類，只是標籤 tag。 */
export const KINDS = [
  { id: "print", name: "3D 列印", scene: "day" },
  { id: "laser", name: "雷切", scene: "dawn" },
  { id: "lego", name: "樂高", scene: "dusk" }
];
const COURSES = [
  { id: "paper", kind: "print", name: "剪紙變立體", say: "剪好的紙拍一張，印成拉不破的。" },
  { id: "tinker", kind: "print", name: "自己設計，自己印", say: "用 Tinkercad 畫，印成吊飾或教具。" },
  { id: "walk", kind: "laser", name: "會走下坡的玩具", say: "不用電池，放上斜坡自己走。" },
  { id: "robot", kind: "lego", name: "會看、會逃的怪獸", say: "裝上眼睛，讓牠自己決定要走還是要逃。兩隻腳的是基本款，四隻腳的留給做得快、想挑戰的。" },
  { id: "linkage", kind: "lego", name: "會走路的機器", say: "先挑一台會走的，換一個孔看哪裡不一樣，再照著組。" }
];
const THEMES = [
  { id: "nian", course: "paper", name: "不會破的窗花", tag: "過年", hours: "2 小時", pic: "cut", kid: "paper", plan: "paper",
    todo: ["試印一盤 5 片，記下幾分鐘", "剪一片真的紙，用手機拍拍看", "色紙一人 3 張，什麼顏色都可以", "做樣品：印好的、紙的、打開就散的各一片，賀卡一張", "備齊剪刀（要有左手的）、打洞器、膠水、彩色筆、紅繩", "問場地：大螢幕接的電腦能不能上網", "印賀卡範本，一人一張，多印幾張", "做描線板 3 組，自己描一張剪剪看"],
    files: [["賀卡範本", "cards.pdf", "5 款加一張空白，獅子的臉在第 3 頁", "see-cards.webp"], ["描線板", [["3D 列印", "trace-print.zip"], ["雷切", "trace-laser.svg"], ["紙版和用法", "trace-paper.pdf"]], "三種做法選一種，按了就存檔", "see-trace.webp"], ["外框，畫圖用", "frames.pdf", "給不想剪的孩子"], ["試印檔", "test-plate.zip", "一盤 5 片"], ["流程表", "plan-paper.pdf", "網路不穩時用"], ["空白的形狀", [["彩色印，直接剪", "red-shapes.pdf"], ["黑白印，印在紅紙上", "line-shapes.pdf"]], "沒有色紙的時候用"]] },
  { id: "snow", course: "paper", name: "六個角的雪花", tag: "適合 12 月", idea: "雪花為什麼都是六個角？紙要先摺成三等份，剪一刀會出現 12 個。用白色線材印。", pic: "snow", kid: "snow" },
  { id: "kalei", course: "paper", name: "萬花筒", tag: "哪個月都能上", idea: "剪兩片，用不同顏色印，中間穿一根軸疊在一起。轉一下，圖案就變。十片兩兩疊，配得出 45 種。", pic: "kalei" },
  /* id 叫 beast，是因為日期、待辦、改過的簡報都記在這個代號底下；2026-12-28 起這一堂用兩隻腳走路的（duo），四隻腳的另外一堂 */
  { id: "beast", course: "robot", name: "趕年獸", tag: "過年", build: ["duobuild", "組裝說明"], hours: "2 小時", pic: "beast", kid: "duo", plan: "duo",
    todo: [[13, "照「組裝說明」組一台兩隻腳的，記下花幾分鐘、哪一步難懂"], [14, "用手轉兩隻腳，看轉起來順不順（卡就把灰色套筒往外拉一點）、後面的輪子好不好轉"], [15, "連上主機，按「站好了」，看牠走不走得直"], [11, "換一孔，各走 5 圈，記下走多遠"], [1, "借一台要用的電腦（多半是 Chromebook），用 Chrome 連一次樂高"], [7, "每台主機先用 SPIKE App 更新到最新，要插 USB 線"], [2, "每一套樂高各連一次，看左右馬達和眼睛都打勾"], [3, "每一套都充飽電，主機改名編號"], [17, "先開一箱數數看，黃色彎棍有幾根（樂高官方寫 2 根，這一台剛好用 2 根）"], [16, "每一套先把 16 種零件挑好裝一袋，黑色短插銷 22 根另外數好；怕來不及就先裝好前四步"], [4, "用紅、藍、黃積木各做一支棒子，拿到牠眼睛前面，看認不認得顏色"], [5, "地上貼起跑線、每 10 公分一格的膠帶，和村子的線；線和電線先收乾淨"]],
    files: [["組裝說明書", "kit-duo.pdf", "四張，沒有網路也能照著組", "see-kit2.webp"], ["流程表", "plan-duo.pdf", "網路不穩時用"]] },
  { id: "beast4", course: "robot", name: "趕年獸，四隻腳", tag: "進階", build: ["beastbuild", "組裝說明"], hours: "2 小時", pic: "beast", kid: "beast", plan: "beast",
    todo: [[9, "照「組裝說明」組一台四隻腳的，記下花幾分鐘、哪一步難懂"], [10, "連上主機，按「站直了」，看牠走不走得直"], [11, "換一孔，各走 5 圈，記下走多遠"], [1, "借一台要用的電腦（多半是 Chromebook），用 Chrome 連一次樂高"], [7, "每台主機先用 SPIKE App 更新到最新，要插 USB 線"], [2, "每一套樂高各連一次，看左右馬達和眼睛都打勾"], [3, "每一套都充飽電，主機改名編號"], [12, "每一套先把 11 種零件挑好裝一袋，短插銷 28 根另外數好；怕來不及就先裝好前五步"], [4, "用紅、藍、黃積木各做一支棒子，拿到牠眼睛前面，看認不認得顏色"], [5, "地上貼起跑線、每 10 公分一格的膠帶，和村子的線；線和電線先收乾淨"]],
    files: [["組裝說明書", "kit-beast.pdf", "四張，沒有網路也能照著組", "see-kit4.webp"], ["流程表", "plan-beast.pdf", "網路不穩時用"]] },
  { id: "machine", course: "linkage", name: "會走的機器", tag: "給大學生、國高中", hours: "100 分鐘", pic: "walker", kid: "walker", plan: "walker",
    todo: ["自己照網頁組一台「大步走」，記下花幾分鐘", "轉 5 圈量走幾公分，跟網頁算的比比看", "數一下零件夠幾組，一組要的在「照著組」第一頁", "主機更新、充飽電", "地上貼起跑線和每 10 公分一格的膠帶"],
    files: [["流程表", "plan-walker.pdf", "網路不穩時用"]] }
];
/* 還能怎麼變：備課卡住的時候翻一翻。u 是別人做過的，沒有 u 的是我們想的、還沒試；need 是想試的話，加進準備清單的那一句 */
const MORE = {
  nian: [
    { a: "用印好的拓一張賀卡", b: "影印紙蓋在窗花上，蠟筆躺平輕輕塗，圖案就浮出來。先做完賀卡的孩子，拿樣品就能拓一張送人。", u: "https://makerworld.com/en/models/1384703-crayon-animal-rubbing-block", need: "試拓印：印好的一片、影印紙、蠟筆" },
    { a: "當模板拍顏色", b: "窗花壓在卡片上，海綿沾一點顏料拍一拍，拿起來就是一朵花。換個顏色疊著拍又不一樣。", need: "試拍色：印好的一片、海綿、水彩、厚紙" },
    { a: "跟同學換一片", b: "同一個檔印兩片，一片自己留，一片送人。剪的只有一片，印的才換得起。", need: "一人多印一片，先算機器時間夠不夠" },
    { a: "自己設計一片描線板", b: "會剪的孩子，把喜歡的外形畫成八分之一，切一片木板，下次大家都能用。從做窗花變成做工具。", need: "先請一個大孩子畫外形，切一片試試" }
  ],
  snow: [
    { a: "先看真的雪花", b: "一百多年前有個農夫，把相機接上顯微鏡，一片一片拍了五千多張。真的都是六個角，每一片都不一樣。先看照片再剪，就懂為什麼要摺成六份。照片可以自由使用。", u: "https://siarchives.si.edu/node/34179", need: "挑三張真的雪花照片放進簡報" },
    { a: "掛在窗邊會轉", b: "用白色或透明的線材印，上面綁釣魚線，風一吹就轉。", need: "試掛：透明線材印一片、釣魚線" }
  ],
  kalei: [
    { a: "做成會轉的杯墊", b: "有人把兩片格子疊起來做成杯墊，轉一下圖案就變。我們的格子換成孩子自己剪的。", u: "https://www.printables.com/model/769752-kaleidoscope-coaster", need: "印兩片不同顏色，中間穿一根軸轉轉看" }
  ],
  beast: [
    { a: "戴上舞獅的頭", b: "沒有樂高的班也上年獸：小紙箱當頭，邊邊黏一圈剪成條的色紙，嘴巴會開合。我們拿小紙盒套在主機上，感測器的地方留洞就好。", need: "找幾個小紙盒，套套看會不會太重" },
    { a: "兩隻面對面", b: "加裝耳朵（距離感測器）以後，牠們發現東西就往前衝。兩組的放在一起會怎樣？先猜，再放。", need: "試試兩隻年獸面對面，要先加裝耳朵" },
    { a: "規則反過來", b: "加裝耳朵，發現東西就逃，碰到紅色才停，就變成薑餅人。換個節日，同一套樂高再上一堂。這個要改程式，想上再跟 Claude 說。", need: "想一個「看到就逃」的角色" }
  ],
  machine: [
    { a: "真的仿生獸", b: "荷蘭藝術家用塑膠管做的沙灘怪獸，一隻腳有 11 根棍子，腳尖幾乎是平平地走。用樂高做四隻腳大約要 4 箱零件，有人算好了每一根多長。", u: "https://www.diywalkers.com/strandbeest-optimizer-for-lego.html", need: "想做仿生獸：先數零件夠不夠做一隻腳" },
    { a: "載東西比賽", b: "主機上面放橡皮擦，一次加一個，看誰載最多還走得動。重心會變高，本來很穩的也可能會倒。", need: "準備一樣大的橡皮擦 20 個" },
    { a: "走沙子、走毯子", b: "桌上走得好的，到毯子上常常會卡住。腳抬得高的這時候就贏了。", need: "找一塊短毛毯試走" }
  ],
  tag: [{ a: "做教室每天用的", b: "置物櫃名牌、點名牌、玩具籃的標籤。做法一樣，回去天天看得到。", need: "先問學員，教室裡最缺哪一種牌子" }],
  horse: [{ a: "換人來騎", b: "馬不動，上面換成孩子自己畫的人或動物，重心要重新找一次。", need: "切幾片空白的騎士，試試重心" }]
};
export const ideas = t => MORE[t.id] || [];
const kinds = id => KINDS.find(k => k.id === id);
/* 自己加的課放在資料庫，和寫好的課接在一起。還沒想好做法的，先放在那種機器底下 */
const vals = pre => Object.entries(all("teacher")).filter(([k]) => k.startsWith(pre)).map(x => x[1]);
export const themes = () => [...THEMES, ...MINE.themes, ...vals("theme-").filter(t => !MINE.themes.some(m => m.id === t.id))], theme = id => themes().find(t => t.id === id) || guest(id);
/* 大螢幕沒登入，查不到自己加的課：從開著的教室拿名字和機器 */
const guest = id => { const k = get("room", "now"); return k && k.on && k.id === id && k.name ? { id, name: k.name, course: k.course, pic: k.pic || "none" } : undefined; };
export const courses = () => [...COURSES, ...KINDS.map(k => ({ id: "mine" + k.id, kind: k.id, name: "還沒想好做法", say: "跟 Claude 討論過，再放進別排。" }))], course = id => courses().find(c => c.id === id), kindOf = t => kinds(course(t.course).kind);

const DAY = 864e5, noon = s => new Date(s + "T12:00:00");
export const today = () => { const q = new URLSearchParams(location.search).get("today"); return q ? noon(q) : new Date(time()); };
export const iso = (d = today()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const gap = d => { const a = today(), b = noon(d); return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / DAY); };
/* 一個主題可以上很多次，一次一筆。日子過了，或當天按了下課，就算上過 */
const dates = t => { const V = vals("date-" + t.id + "-"); return [...[...(t.dates || []), ...(MINE.dates[t.id] || [])].filter(x => !V.some(v => v.d === x.d)), ...V]; }, last = x => x.to || x.d, over = (t, x) => gap(last(x)) < 0 || !!get("teacher", `over-${t.id}-${x.d}`);
export const coming = t => dates(t).filter(x => !over(t, x)).sort((a, b) => a.d.localeCompare(b.d))[0], been = t => dates(t).filter(x => over(t, x)).sort((a, b) => b.d.localeCompare(a.d));
export const daysTo = x => Math.max(0, gap(x.d)), ago = x => -gap(last(x)), state = t => coming(t) ? "next" : been(t).length ? "done" : "idea";
export const say = (s, year) => { const d = noon(s); return (year ? d.getFullYear() + " 年 " : "") + `${d.getMonth() + 1} 月 ${d.getDate()} 日`; };
/* 一天就寫一天；好幾天的寫「1 月 26 日到 27 日」 */
export const days = (x, year) => say(x.d, year) + (x.to ? "到 " + (x.to.slice(0, 7) === x.d.slice(0, 7) ? noon(x.to).getDate() + " 日" : say(x.to)) : "");
/* 號碼用到什麼時候：活動最後一天的半夜十二點。還沒到那一天就先開（排演），用到今天半夜 */
export const until = t => { const x = coming(t), d = x && gap(x.d) <= 0 ? noon(last(x)) : today(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); };
export const night = v => { const d = iso(new Date(v - 1)); return (d === iso() ? "今天" : " " + say(d)) + "晚上十二點"; };
export const ended = t => { const x = coming(t); if (x && gap(last(x)) === 0) put("teacher", `over-${t.id}-${x.d}`, { at: time() }); };

/* 這堂課的人怎麼叫：國小的叫孩子，大學的叫學生 */
export const them = t => t.course === "linkage" ? "學生" : "孩子";
/* 準備清單：寫好的照順序編號，自己加的放在 add 底下。勾過的是照編號記的，所以在中間插一條新的時，要自己寫編號（[編號, 文字]），舊的編號不要動 */
const list = t => get("teacher", "todo-" + t.id) || {}, stamp = () => "k" + Date.now().toString(36);
export const things = t => [...(t.todo || []).map((o, i) => Array.isArray(o) ? o : [i, o]).map(([i, x]) => ({ k: String(i), x, on: !!list(t)[i] })), ...Object.entries(list(t).add || {}).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => ({ k, x: v.x, on: !!v.on, mine: true }))], left = t => things(t).filter(o => !o.on).length;
export const tick = (t, k, on) => { const L = { ...list(t) }; if (/^\d+$/.test(k)) L[k] = on; else L.add = { ...L.add, [k]: { ...(L.add || {})[k], on } }; return put("teacher", "todo-" + t.id, L); };
export const addThing = (t, x) => put("teacher", "todo-" + t.id, { ...list(t), add: { ...list(t).add, [stamp()]: { x, on: false } } }), dropThing = (t, k) => { const A = { ...list(t).add }; delete A[k]; return put("teacher", "todo-" + t.id, { ...list(t), add: A }); };
/* 備課筆記，一堂課一格 */
export const jot = t => (get("teacher", "prep-" + t.id) || {}).t || "", setJot = (t, v) => put("teacher", "prep-" + t.id, { ...get("teacher", "prep-" + t.id), t: v });
/* 來幾個人：自己調過就用那個數字，不然看那一天寫的「國小混齡 10 人」 */
export const heads = t => { const x = coming(t) || been(t)[0], m = String((x && x.who) || "").match(/(\d+)\s*[個人位]/); return (get("teacher", "prep-" + t.id) || {}).n || (m ? +m[1] : 10); }, setHeads = (t, n) => put("teacher", "prep-" + t.id, { ...get("teacher", "prep-" + t.id), n });
/* 別的地方做好的簡報、影片：把連結貼在那堂課。只存在登入後的資料庫，公開的網頁裡沒有 */
const HOST = [[/(^|\.)canva\.(com|link|site)$/, "Canva 簡報"], [/^docs\.google\.com$/, "Google 文件"], [/^drive\.google\.com$/, "雲端硬碟的檔案"], [/(^|\.)(youtube\.com|youtu\.be)$/, "影片"], [/(^|\.)tinkercad\.com$/, "Tinkercad"]];
export const links = t => Object.entries(get("teacher", "link-" + t.id) || {}).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => ({ k, ...v })), dropLink = (t, k) => { const L = { ...get("teacher", "link-" + t.id) }; delete L[k]; return put("teacher", "link-" + t.id, Object.keys(L).length ? L : null); };
/* 貼上來的可能連前面的字一起，只取網址。看不懂就回 false */
export const addLink = (t, text) => { const m = String(text).match(/https?:\/\/[^\s"'<>，。、）]+/); let u; try { u = new URL(m[0]); } catch { return false; } const h = HOST.find(x => x[0].test(u.hostname)), base = h ? /presentation/.test(u.pathname) ? "Google 簡報" : h[1] : u.hostname.replace(/^www\./, ""), n = links(t).filter(l => l.n.startsWith(base)).length; put("teacher", "link-" + t.id, { ...get("teacher", "link-" + t.id), [stamp()]: { u: u.href, n: base + (n ? " " + (n + 1) : "") } }); return true; };
/* 心得：n＝來了幾個人，min＝機器印了幾分鐘，good＝這次上得怎樣，next＝下次要改什麼。下次再排這堂課，next 會放在最上面 */
export const note = (t, x) => get("teacher", `note-${t.id}-${x.d}`), write = (t, x, v) => put("teacher", `note-${t.id}-${x.d}`, v), advice = t => { for (const x of been(t)) { const n = note(t, x); if (n && n.next) return [n.next, x]; } return null; };
export const addTheme = t => put("teacher", "theme-" + t.id, t), addDate = (t, x) => put("teacher", `date-${t.id}-${x.d}`, x);
/* 搜尋：主題、做法、節日、地點、對象、心得都找；要印的東西（賀卡範本、描線板、說明書）叫什麼也找得到，才不用記它放在哪一堂 */
export const match = (t, q) => { const c = course(t.course), hay = [t.name, t.tag, t.idea, t.note, jot(t), ...(t.files || []).flatMap(f => [f[0], typeof f[2] === "string" ? f[2] : ""]), ...things(t).filter(o => o.mine).map(o => o.x), c.name, c.say, kindOf(t).name, ...dates(t).flatMap(x => { const n = note(t, x) || {}; return [x.place, x.who, days(x, true), n.good, n.next, n.n && n.n + " 人"]; })].join(" ").toLowerCase(); return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w)); };
