/* 記東西的地方：準備清單的勾、心得、新加的課、教室開著沒有。畫面只跟這個檔要資料，放在哪裡看 site.js：
     Claude 的樣張 → Claude 的資料庫
     自己的網站   → Firebase（連線的部分在 fire.js，要用到才載）
     都沒有       → 先記在這台裝置

   兩格抽屜：
     teacher  只有老師讀得到（日期、地點、心得、準備清單、備課筆記、改過的簡報）
     room     進了教室的人讀得到（現在上到第幾段、掛上去的剪紙、簡報裡自己放的照片）
   照片太大，另外放一疊，要看哪張才拿哪張（最下面那一段）。 */
import { FIRE } from "./site.js?v=2026.12.24.11";
const KEY = FIRE ? "mh-fire" : "mh-db", OUT = "mh-out", mem = { teacher: {}, room: {} }, subs = new Set();
let db = null, fire = null, me = false; // me＝這台登入了老師的帳號
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, peek = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const small = o => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith("pic-"))), keepLocal = () => keep(KEY, { teacher: mem.teacher, room: small(mem.room) }), readLocal = () => { const v = peek(KEY); for (const c in mem) mem[c] = v[c] || {}; };
const tell = (col, id) => { for (const f of [...subs]) f(col, id); }, nap = ms => new Promise(r => setTimeout(r, ms));
const later = (p, ms, or = null) => Promise.race([p, new Promise(r => setTimeout(r, ms, or))]);

/* owner：這個人是不是老師本人，null 是還不知道。lost＝沒存成。off＝斷線中。skew＝這台的時鐘差多少（別人的電腦常常不準） */
export const state = { owner: null, shared: false, lost: false, off: false, skew: 0 };
export const time = () => Date.now() + state.skew;
export const all = col => mem[col], get = (col, id) => mem[col][id];
export const watch = f => { subs.add(f); return () => subs.delete(f); };
const set = o => { let hit = false; for (const k in o) if (state[k] !== o[k]) { state[k] = o[k]; hit = true; } if (hit) tell("state"); };

/* 寫一筆；v 是 null 就刪掉。畫面馬上變，資料庫隨後才寫。回傳 Promise，true 才是真的存上去了 */
export function put(col, id, v) {
  const path = col + "/" + id, big = (mem.room.now || {}).big; if (v === null) delete mem[col][id]; else mem[col][id] = v; keepLocal(); tell(col, id);
  if (!db && !FIRE) return Promise.resolve(true); if (FIRE && !me) return Promise.resolve(false);
  if (FIRE && col === "room") return load().then(F => F.put(col, id, v, big)).then(() => { set({ lost: false }); return true; }, () => { set({ lost: true }); return false; });
  delete stuck[path]; wait[path] = v; keepOut(); return push(path);
}
/* 還沒存上去的：wait 排隊中、air 正在傳、stuck 沒存成。自己的網站會先記在這台，存上去才劃掉，寫到一半關掉也不會不見 */
const wait = {}, air = {}, stuck = {}, busy = {}, keepOut = () => { if (FIRE) keep(OUT, { ...stuck, ...air, ...wait }); };
const write = (path, v) => { const [col, id] = path.split("/"); return FIRE ? load().then(F => F.put(col, id, v)) : v === null ? db.doc(path).delete() : db.doc(path).set(v); };
/* 同一筆一次只寫一個，中間又改了就只寫最新的；心得等打字停一下再寫 */
const push = path => busy[path] || (busy[path] = (async () => {
  let ok = true;
  while (path in wait) {
    await nap(/^teacher\/(note|prep|deck)/.test(path) ? 700 : 0); const v = air[path] = wait[path]; delete wait[path]; ok = false;
    for (let k = 0; k < 3 && !ok && !(path in wait); k++) { if (k) await nap(500 + Math.random() * 900); try { await write(path, v); ok = true; } catch (e) { if (!e || e.code !== "unavailable") break; } }
    delete air[path]; if (path in wait) continue; if (!ok) stuck[path] = v; set({ lost: !ok }); keepOut();
  }
  delete busy[path]; return ok;
})());
/* 資料庫傳來整份新的：還沒存上去的那幾筆，留這台的 */
const take = v => { for (const c in v) { const mine = { ...stuck, ...air, ...wait }; for (const path in mine) { const [col, id] = path.split("/"); if (col === c) { if (mine[path] === null) delete v[c][id]; else v[c][id] = mine[path]; } } mem[c] = v[c]; } keepLocal(); for (const c in v) tell(c); };

/* ---------- 自己的網站：Firebase ---------- */
function load() {
  if (fire) return fire; let t;
  fire = import("./fire.js?v=2026.12.24.11").then(F => { F.line(x => { if ("skew" in x) return set(x); clearTimeout(t); if (x.on) set({ off: false }); else t = setTimeout(set, 4000, { off: true }); }); return F; }); fire.catch(() => { fire = null; }); return fire;
}
const listen = async F => { const ok = await F.listen(take); if (ok) { const old = peek(OUT); for (const path in old) if (!(path in wait) && !(path in air)) { const [c, id] = path.split("/"); put(c, id, old[path]); } for (const k in peek(OWE)) sendPic(k); } return ok; }; // 上次沒存完的，現在補
export const warm = () => { if (FIRE) load().then(F => F.gate(), () => { }); }; // 登入頁先載好，按下去才不會被瀏覽器擋
const WHY = { "auth/popup-blocked": "瀏覽器擋住了登入的視窗，再按一次。", "auth/popup-closed-by-user": "登入的視窗關掉了，再按一次。", "auth/cancelled-popup-request": "登入的視窗已經開著，看一下是不是被蓋住了。", "auth/network-request-failed": "連不上網路，等一下再按。", "auth/unauthorized-domain": "這個網址還沒加進 Firebase 的授權網域。", "auth/operation-not-allowed": "Firebase 還沒打開 Google 登入。" };
/* 登入。回傳空的＝可以進去；不然是一句要告訴他的話 */
export async function login() {
  if (!FIRE) return state.owner === false ? "這個帳號不是老師，進不去。" : ""; let F;
  try { F = await load(); await F.login(); } catch (e) { return WHY[e.code] || (F ? `沒有登入成功（${e.code || e.message}）。` : "連不上網路，等一下再按。"); }
  me = true; const ok = await later(listen(F), 9000, "slow"); if (ok === true) { set({ owner: true }); return ""; } me = false; if (ok === "slow") return "登入了，但是連不上資料庫。等一下再按一次。"; await F.logout(); return "這個帳號不是老師，進不去。換一個再試。";
}
/* 登出：這台記的老師資料一起清掉 */
export const logout = () => { if (!FIRE) return; me = false; for (const o of [wait, stuck]) for (const k in o) delete o[k]; mem.teacher = {}; mem.room = {}; keepLocal(); keep(OUT, {}); state.owner = null; shots.clear(); keep(OWE, {}); album().then(() => caches.delete(ALBUM)).catch(() => { }); load().then(F => F.logout()).catch(() => { }); };
/* 拿號碼進來的人：只聽自己那個號碼。回傳 false＝連不上 */
export const join = async n => !FIRE || me || await later(load().then(F => F.join(n, take)).then(() => true).catch(() => false), 9000, false);

/* 一打開：mine＝這台登入過，pass＝這個分頁輸入過的號碼 */
export async function start({ mine, pass }) {
  readLocal();
  if (FIRE) {
    if (!mine) return pass ? void await join(pass) : undefined; me = true; let ok = null; try { ok = await later(load().then(async F => await F.user() ? listen(F) : false), 5000); } catch { }
    if (ok === false) { me = false; mem.teacher = {}; mem.room = {}; keepLocal(); set({ owner: false }); } else if (ok) set({ owner: true }); return;
  }
  if (!(window.claude && window.claude.use)) { addEventListener("storage", e => { if (e.key === KEY) { readLocal(); tell("room", "now"); tell("teacher"); } }); return; }
  const user = claude.use("user").then(async u => { if (u) set({ owner: await u.isOwner() }); }).catch(() => { });
  const conn = claude.use("db").then(d => { if (!d) return; db = d; state.shared = true;
    return Promise.all(Object.keys(mem).map(col => new Promise(ok => d.collection(col).onSnapshot(s => { if (!s.metadata.fromCache) { const v = {}; for (const x of s.docs) v[x.id] = x.data(); take({ [col]: v }); ok(); } }, () => { set({ lost: true }); ok(); })))); }).catch(() => { });
  await later(Promise.all([user, conn]), 3500);
}

/* ---------- 照片：簡報裡自己放的 ---------- */
/* 看過的留在這台，下次不用再下載；沒網路時放的，連上再補 */
const ALBUM = "mh-photo", OWE = "mh-pic-out", shots = new Map(), album = async () => { if (!window.caches) throw 0; return caches.open(ALBUM); }, at = k => "/mh-photo/" + k;
export async function pic(k) {
  if (shots.has(k)) return shots.get(k); let v = mem.room["pic-" + k] || "";
  if (!v) try { const r = await (await album()).match(at(k)); if (r) v = await r.text(); } catch { }
  if (!v && FIRE && me) try { v = await later(load().then(F => F.photo(k)), 12000, "") || ""; if (v) (await album()).put(at(k), new Response(v)); } catch { }
  if (v) shots.set(k, v); return v;
}
const sendPic = async k => { try { const v = await pic(k); if (v) await (await load()).putPhoto(k, v); const o = peek(OWE); delete o[k]; keep(OWE, o); return true; } catch { return false; } };
/* 放一張進來。回傳 false＝還沒傳上去，先留在這台 */
export async function putPic(k, v) { shots.set(k, v); try { await (await album()).put(at(k), new Response(v)); } catch { } if (!FIRE) return true; keep(OWE, { ...peek(OWE), [k]: 1 }); return later(sendPic(k), 15000, false); }
export async function dropPic(k) { shots.delete(k); try { await (await album()).delete(at(k)); } catch { } if (FIRE && me) load().then(F => F.putPhoto(k, null)).catch(() => { }); }

/* ---------- 備份：老師那一格整份存成檔案，也放得回來。簡報裡自己放的照片也在裡面 ---------- */
const MINE = /^(todo|note|theme|date|over|prep|link|deck)-[\w-]+$/, used = o => Object.values((o && o.s) || {}).flatMap(x => x ? [x.ph, x.sp] : []).filter(Boolean);
export const backup = async () => { const T = Object.fromEntries(Object.entries(mem.teacher).filter(([k]) => MINE.test(k))), P = {}; for (const k in T) if (k.startsWith("deck-")) for (const p of used(T[k])) { const v = await pic(p); if (v) P[p] = v; } return JSON.stringify({ app: "maker-helper", teacher: T, photos: P }, null, 1); };
/* 回傳放回了幾筆；不是備份檔就是 -1 */
export const restore = text => { let v; try { v = JSON.parse(text); } catch { return -1; } if (!v || v.app !== "maker-helper" || !v.teacher) return -1; const K = Object.entries(v.teacher).filter(([k, x]) => MINE.test(k) && x && typeof x === "object"); for (const [k, x] of K) put("teacher", k, x); for (const [k, x] of Object.entries(v.photos || {})) if (/^\w+$/.test(k) && /^data:image\/jpeg;base64,/.test(x)) putPic(k, x); return K.length; };
