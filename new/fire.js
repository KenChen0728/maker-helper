/* 接 Firebase：老師用 Google 登入，聽整份；孩子和大螢幕不登入，只聽自己那個號碼。
   資料放在 class 底下，三格：
     teacher/…    只有老師
     kid/1234     孩子的號碼：是哪一堂、用到什麼時候
     big/5678     大螢幕的號碼：現在上到哪（now）、掛上去的剪紙（cut0、cut1…）、改過的簡報（deck）和裡面的照片（pic-…）
     photo/…      簡報裡自己放的照片，只有老師；不跟著聽，要看才拿
   誰能讀、誰能寫，寫在 Firebase 的規則裡（tools/sync/database.rules.json），這個檔只是照著走。 */
import * as B from "./firebase.js?v=2026.12.24.13";
import { FIRE } from "./site.js?v=2026.12.24.13";

const app = B.initializeApp(FIRE), db = B.getDatabase(app), at = p => B.ref(db, "class" + (p ? "/" + p : ""));
let auth = null, offs = []; const hush = () => { for (const f of offs) f(); offs = []; };
export const gate = () => { if (!auth) { auth = B.initializeAuth(app, { persistence: [B.indexedDBLocalPersistence, B.browserLocalPersistence], popupRedirectResolver: B.browserPopupRedirectResolver }); if (FIRE.hook) FIRE.hook(B, auth); } return auth; }; // hook 只有測試用的複本才有
export const user = async () => { await gate().authStateReady(); return gate().currentUser; };
export const login = () => { const p = new B.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); return B.signInWithPopup(gate(), p); };
export const logout = () => { hush(); return B.signOut(gate()); };
export const line = f => { B.onValue(B.ref(db, ".info/connected"), s => f({ on: !!s.val() })); B.onValue(B.ref(db, ".info/serverTimeOffset"), s => f({ skew: s.val() || 0 })); };

/* 沒變的那幾筆交回同一個物件，畫面才不會每換一頁就把剪紙全部重畫 */
const had = {}, same = (k, v) => { const j = JSON.stringify(v); return had[k] && had[k].j === j ? had[k].v : (had[k] = { j, v }).v; };
const hall = (n, b) => { const o = {}; if (b && b.now && b.now.on) for (const k in b) o[k] = same(n + k, b[k]); return o; };
/* 老師：聽三格，都到了才算。照片那一格不聽，不然每次打開都要全部下載。拿到了回 true；規則說不是老師回 false */
export const listen = on => new Promise(ok => { hush(); const got = {}; for (const c of ["teacher", "kid", "big"]) offs.push(B.onValue(at(c), s => {
  got[c] = s.val() || {}; if (!(got.teacher && got.kid && got.big)) return; const room = {}, B1 = Object.entries(got.big).filter(x => x[1] && x[1].now).sort((a, b) => b[1].now.till - a[1].now.till)[0]; for (const n in got.kid) if (got.kid[n]) room["kid" + n] = got.kid[n]; if (B1) Object.assign(room, hall(...B1)); on({ teacher: got.teacher, room }); ok(true);
}, () => { hush(); ok(false); })); });
export const photo = async k => { await gate().authStateReady(); return new Promise((ok, no) => B.onValue(at("photo/" + k), s => ok(s.val()), no, { onlyOnce: true })); };
export const putPhoto = async (k, v) => { await gate().authStateReady(); return v === null ? B.remove(at("photo/" + k)) : B.set(at("photo/" + k), v); };
/* 孩子、大螢幕：這個號碼是哪一種，兩邊都問，都有回答了才算 */
export const join = (n, on) => new Promise(ok => { hush(); const got = {}; for (const t of ["kid", "big"]) { const f = v => { got[t] = v; if (!("kid" in got && "big" in got)) return; const room = hall(n, got.big); if (got.kid) room["kid" + n] = got.kid; on({ room }); ok(); }; offs.push(B.onValue(at(t + "/" + n), s => f(s.val()), () => f(null))); } });
/* big：寫之前開著的那一間，大螢幕是幾號。先等登入狀態確定，不然會被當成沒登入的人 */
export const put = async (col, id, v, big) => {
  await gate().authStateReady();
  if (col === "teacher") return B.set(at("teacher/" + id), v); if (id.startsWith("kid")) return B.set(at("kid/" + id.slice(3)), v);
  if (id === "now") { const to = v && v.on ? v.big : null, old = big && big !== to ? B.remove(at("big/" + big)) : null; return to ? B.set(at(`big/${to}/now`), v) : Promise.resolve(old); }
  return big ? B.set(at(`big/${big}/${id}`), v) : Promise.resolve();
};
