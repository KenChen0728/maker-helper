/* 教室：老師在自己的手機按「開教室」，才會有兩個號碼。別人的電腦不用登入，輸入號碼就進來。
   號碼用到活動最後一天的半夜十二點；好幾天的活動，每天開都是同一組。
   按「下課」，大螢幕馬上關；孩子的號碼留著，回家還能玩，要提早關就按「現在就關掉」。 */
import { get, put, all, time } from "./store.js?v=2026.12.24.13";

export const MANY = 36; // 一堂最多收幾片剪紙
const four = no => { for (; ;) { const n = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000); if (!no.includes(n) && !/(\d)\1\1/.test(n)) return n; } };
export const midnight = (d = new Date(time()), more = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1 + more).getTime();
export const now = () => { const k = get("room", "now"); return k && k.on && time() < k.till ? k : null; };
/* 孩子的號碼，一個號碼一筆：id 是哪一堂，till 是用到什麼時候 */
const kids = () => Object.entries(all("room")).filter(([k, v]) => /^kid\d{4}$/.test(k) && v).map(([k, v]) => ({ n: k.slice(3), ...v }));
export const lent = id => kids().find(k => k.id === id && time() < k.till) || null;
export const revoke = id => { const k = lent(id); put("teacher", "code-" + id, null); if (k) put("room", "kid" + k.n, null); };
/* 這個號碼是哪一堂的；過期或沒有這個號碼就是 null */
export const who = n => { const k = now(); if (k && n === k.big) return { id: k.id, big: true }; const p = /^\d{4}$/.test(n) && get("room", "kid" + n); return p && time() < p.till ? { id: p.id } : null; };
/* t 是那堂課。名字、哪種機器也放進去：大螢幕沒登入，自己加的課它查不到 */
export const open = (t, minutes, till) => {
  const id = t.id;
  for (const k of kids()) if (time() >= k.till) put("room", "kid" + k.n, null);
  const c = get("teacher", "code-" + id), same = c && time() < c.till, used = kids().map(k => k.n), kid = same ? c.kid : four(used), big = same ? c.big : four([...used, kid]); clear(); till = Math.max(till, same ? c.till : 0);
  put("teacher", "code-" + id, { kid, big, till }); put("room", "kid" + kid, { id, till }); put("room", "now", { on: true, id, key: t.plan || "", name: t.name, course: t.course, pic: t.pic || "none", kid, big, i: -1, n: 0, left: minutes * 60, end: 0, till: midnight() });
};
export const set = patch => { const k = now(); if (k) put("room", "now", { ...k, ...patch }); };
export const close = () => { const k = get("room", "now"); clear(); if (k) put("room", "now", { on: false, id: k.id, till: 0 }); };
/* 老師拍的剪紙，一格一片，幾片都可以。形狀記成一串數字（千分之一公釐，太粗的話列印檔會破洞），一片大約 10 KB */
const cutId = i => "cut" + i, seen = new WeakMap();
/* 改成直徑 50 以前掃的（沒有 s）：掛環的洞先放大，縮小以後紅繩還是穿得過 */
const wider = (c, L) => c.s ? L : L.map(l => l.every(p => Math.hypot(p[0], p[1] + c.h) < 2.3) ? l.map(p => [p[0] * 1.2, (p[1] + c.h) * 1.2 - c.h]) : l);
const read = c => { if (!seen.has(c)) seen.set(c, { loops: wider(c, c.l.map(s => { const n = s.split(" ").map(Number), p = []; for (let j = 0; j < n.length; j += 2) p.push([n[j] / 1000, n[j + 1] / 1000]); return p; })), turn: c.t, hang: c.h, area: c.a }); return seen.get(c); };
export const cuts = () => { const at = Object.keys(all("room")).filter(k => /^cut\d+$/.test(k) && get("room", k)).map(k => +k.slice(3)); return Array.from({ length: Math.max(-1, ...at) + 1 }, (_, i) => { const c = get("room", cutId(i)); return c ? read(c) : null; }); };
const pack = part => ({ l: part.loops.map(l => l.map(p => `${Math.round(p[0] * 1000)} ${Math.round(p[1] * 1000)}`).join(" ")), t: part.turn, h: part.hang, a: Math.round(part.area), s: 50 });
export const hang = (i, part) => put("room", cutId(i), pack(part));
export const take = i => put("room", cutId(i), null);
/* 剪好的紙：每堂課一疊，只有老師看得到，下課了也留著，印完自己清。上課中掛在大螢幕上的也算 */
let nth = 0; const slot = id => `cut-${id}-${Date.now().toString(36)}${String(nth++ % 1000).padStart(3, "0")}`;
export const keep = (id, part) => put("teacher", slot(id), pack(part));
export const tray = id => { const k = get("room", "now"), pre = `cut-${id}-`; return [...Object.keys(all("teacher")).filter(x => x.startsWith(pre)).sort().map(x => ["teacher", x]), ...(k && k.id === id ? Object.keys(all("room")).filter(x => /^cut\d+$/.test(x)).sort((a, b) => a.slice(3) - b.slice(3)).map(x => ["room", x]) : [])].filter(([c, x]) => get(c, x)).map(([c, x]) => ({ c, x, raw: get(c, x), part: read(get(c, x)) })); };
export const toss = list => { for (const o of list) put(o.c, o.x, null); }, untoss = list => { for (const o of list) put(o.c, o.x, o.raw); };
/* 換一間或下課：掛著的收進那堂課的「剪好的紙」 */
const clear = () => { const k = get("room", "now"); for (const id of Object.keys(all("room"))) if (/^cut/.test(id)) { if (k && k.id) put("teacher", slot(k.id), get("room", id)); put("room", id, null); } else if (/^(deck$|pic-)/.test(id)) put("room", id, null); };
/* 這台裝置進的是哪一間：重新整理也還在，關掉分頁就沒有 */
const PASS = "mh-pass";
export const pass = v => { try { if (v === undefined) return sessionStorage.getItem(PASS) || ""; v ? sessionStorage.setItem(PASS, v) : sessionStorage.removeItem(PASS); } catch { } return v || ""; };
