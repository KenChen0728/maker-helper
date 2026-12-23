import { all, get, put, time } from "./store.js?v=2026.12.23.12";
import { MINE } from "./mine.js?v=2026.12.23.12";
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
  { id: "robot", kind: "lego", name: "會看、會逃的怪獸", say: "裝上眼睛和鼻子，讓牠自己決定要衝還是要逃。" }
];
const THEMES = [
  { id: "nian", course: "paper", name: "不會破的窗花", tag: "過年", hours: "2 小時", pic: "cut", kid: "paper", plan: "paper",
    todo: ["試印一盤 5 片，記下幾分鐘", "剪一片真的紙，用手機拍拍看", "紅紙一人 3 張：印紅色形狀，或買色紙", "做樣品：印好的、紙的、打開就散的各一片，吊卡一張", "備齊紅繩、剪刀、膠水、打洞器、手電筒、B5 厚卡片", "問場地：大螢幕接的電腦能不能上網"],
    files: [["紅色形狀", "red-shapes.pdf", "彩色印表機，印好直接剪"], ["形狀的線", "line-shapes.pdf", "黑白印表機，印在紅紙上剪"], ["外框，畫圖用", "frames.pdf", "給不想剪的孩子"], ["流程表", "plan-paper.pdf", "網路不穩時用"], ["試印檔", "test-plate.zip", "一盤 5 片"]] },
  { id: "snow", course: "paper", name: "六個角的雪花", tag: "適合 12 月", idea: "雪花為什麼都是六個角？紙要先摺成三等份，剪一刀會出現 12 個。用白色線材印。", pic: "snow", kid: "snow" },
  { id: "kalei", course: "paper", name: "萬花筒", tag: "哪個月都能上", idea: "剪兩片，用不同顏色印，中間穿一根軸疊在一起。轉一下，圖案就變。十片兩兩疊，配得出 45 種。", pic: "kalei" },
  { id: "beast", course: "robot", name: "趕年獸", tag: "過年", build: ["https://education.lego.com/en-us/support/spike-prime/building-instructions", "樂高組裝說明", "官方網站，往下找 Hopper，先照著蓋一隻"], hours: "2 小時", pic: "beast", kid: "beast", plan: "beast",
    todo: ["照官方說明蓋一隻 Hopper，看感測器裝不裝得上、會不會倒著跑", "借一台要用的電腦（多半是 Chromebook），用 Chrome 連一次樂高", "每一套樂高各連一次，按「送給年獸」", "每一套都充飽電，主機改名編號", "紅、藍卡紙一組各 2 張，深色厚紙一人 1 張", "地上用紙膠帶貼出村子的線"],
    files: [["流程表", "plan-beast.pdf", "網路不穩時用"]] }
];
const kinds = id => KINDS.find(k => k.id === id);
/* 自己加的課放在資料庫，和寫好的課接在一起。還沒想好做法的，先放在那種機器底下 */
const vals = pre => Object.entries(all("teacher")).filter(([k]) => k.startsWith(pre)).map(x => x[1]);
export const themes = () => [...THEMES, ...MINE.themes, ...vals("theme-").filter(t => !MINE.themes.some(m => m.id === t.id))], theme = id => themes().find(t => t.id === id);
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

export const ticked = (t, i) => !!(get("teacher", "todo-" + t.id) || {})[i], left = t => (t.todo || []).filter((_, i) => !ticked(t, i)).length, tick = (t, i, on) => put("teacher", "todo-" + t.id, { ...(get("teacher", "todo-" + t.id) || {}), [i]: on });
/* 心得：n＝來了幾個人，min＝機器印了幾分鐘，good＝這次上得怎樣，next＝下次要改什麼。下次再排這堂課，next 會放在最上面 */
export const note = (t, x) => get("teacher", `note-${t.id}-${x.d}`), write = (t, x, v) => put("teacher", `note-${t.id}-${x.d}`, v), advice = t => { for (const x of been(t)) { const n = note(t, x); if (n && n.next) return [n.next, x]; } return null; };
export const addTheme = t => put("teacher", "theme-" + t.id, t), addDate = (t, x) => put("teacher", `date-${t.id}-${x.d}`, x);
/* 搜尋：主題、做法、節日、地點、對象、心得都找 */
export const match = (t, q) => { const c = course(t.course), hay = [t.name, t.tag, t.idea, t.note, c.name, c.say, kindOf(t).name, ...dates(t).flatMap(x => { const n = note(t, x) || {}; return [x.place, x.who, days(x, true), n.good, n.next, n.n && n.n + " 人"]; })].join(" ").toLowerCase(); return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w)); };
