/* 簡報：一堂課有哪幾張、每張寫什麼、放哪張圖，全部從 steps() 拿。
   寫好的在 plan.js；老師自己改過的（換照片、改字、加一張、拿掉、換順序）記在 deck-課的代號，蓋在上面。
   大螢幕沒有登入，讀不到老師那一格，所以開教室時抄一份到 room/deck，照片抄到 room/pic-…。
   縮圖是 slides.py 先拍好的（slides-paper.webp、slides-beast.webp），plan.js 或 vis.js 改過要重跑一次。 */
import { PLAN } from "./plan.js?v=2026.12.24.14";
import { get, put, pic } from "./store.js?v=2026.12.24.14";
import { theme, kindOf } from "./courses.js?v=2026.12.24.14";
import { now } from "./klass.js?v=2026.12.24.14";

const VER = (import.meta.url.split("?")[1] || ""), esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* 大螢幕上的字：換行只換在標點後面，不要把「可以」「怎麼」切成兩半。一句比格子還長才會在中間斷 */
export const phrase = s => esc(s).replace(/[^，。！？、]+[，。！？、]*/g, m => `<span class="nb">${m}</span>`);
export const asset = f => f + (VER && "?" + VER); // 圖檔也帶版本號，更新時才不會拿到舊的
export const clock = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
export const planOf = id => { const t = theme(id); return t && t.plan ? PLAN[t.plan] : null; };
const raw = id => { const m = get("teacher", "deck-" + id); if (m) return m; const r = get("room", "deck"); return r && r.id === id ? r : {}; };
/* 每一張都有自己的代號：寫好的用 plan.js 的 id，自己加的是 a 開頭。順序照 o，沒寫到的接在原本的後面 */
const keys = (B, D) => { const S = D.s || {}, has = k => k[0] === "~" ? !!S[k] : B.some(b => b.id === k), o = (D.o || []).filter(has); B.forEach((b, i) => { if (!o.includes(b.id)) { const j = i ? o.indexOf(B[i - 1].id) : -1; o.splice(j + 1, 0, b.id); } }); for (const k in S) if (k[0] === "~" && !o.includes(k)) o.push(k); return o; };
export function steps(id) {
  const P = planOf(id), B = P ? P.steps : [], D = raw(id), S = D.s || {}; let t = 0;
  return keys(B, D).filter(k => !(S[k] || {}).off).map(k => {
    const b = B.find(x => x.id === k), m = S[k] || {}, show = b ? [...b.show] : ["", "", "own"]; if (m.h != null) show[0] = m.h; if (m.p != null) show[1] = m.p; if (m.ph) show[2] = "own";
    const s = { ...(b || { d: "" }), k, t, m: b ? b.m : +m.m || 0, h: b ? b.h : m.h || "自己加的", show, ph: m.ph || "", th: m.th || "", sp: m.sp || "", my: m.d || "", mine: !b, nth: B.indexOf(b), grown: !!(P && P.grown) }; t += s.m; return s;
  });
}
/* 拿掉的，可以放回來 */
export const gone = id => { const P = planOf(id), D = raw(id), S = D.s || {}; return keys(P ? P.steps : [], D).filter(k => (S[k] || {}).off).map(k => { const b = P && P.steps.find(x => x.id === k); return { k, mine: !b, name: S[k].h || (b ? b.show[0] : S[k].p || "自己加的") }; }); };
/* 改簡報：f 拿到一份可以直接改的。教室正開著，大螢幕那份也一起換 */
export function change(id, f) {
  const P = planOf(id), D = JSON.parse(JSON.stringify(raw(id))); delete D.id; D.s = D.s || {}; D.o = keys(P ? P.steps : [], D); f(D);
  for (const k in D.s) { const m = D.s[k]; for (const q in m) if (m[q] === undefined || m[q] === false || m[q] === "" && q !== "h" && q !== "p") delete m[q]; if (!Object.keys(m).length) delete D.s[k]; }
  const k = now(), ok = put("teacher", "deck-" + id, D); if (k && k.id === id) lend(id); return ok;
}
/* 開教室：把改過的簡報和照片抄給大螢幕 */
export function lend(id) { const D = get("teacher", "deck-" + id); if (!D) return; put("room", "deck", { ...D, id }); for (const m of Object.values(D.s || {})) for (const p of m.off ? [] : [m.ph, m.sp]) if (p && !get("room", "pic-" + p)) pic(p).then(v => { const k = now(); if (v && k && k.id === id) put("room", "pic-" + p, v); }); }

/* 只給老師看的三行：問大的什麼、問小的什麼、帶孩子要注意什麼 */
export const asks = s => { const L = [["big", s.grown ? "進階" : "大的"], ["small", s.grown ? "入門" : "小的"], ["care", "注意"]].filter(([k]) => s[k]).map(([k, w]) => `<p class="${k}"><b>${w}</b>${s[k]}</p>`).join(""); return L && `<div class="pair">${L}</div>`; };

/* 一格縮圖：自己放的照片用照片；寫好的從長條圖切；都沒有就只有字 */
const thumb = (id, s) => { const P = planOf(id), n = P ? P.steps.length : 1, bg = s.th ? `background-image:url(${esc(s.th)});background-size:cover;background-position:center` : s.nth >= 0 && !s.ph ? `background-image:url(${asset(`slides-${theme(id).plan}.webp`)});--x:${(s.nth / Math.max(1, n - 1) * 100).toFixed(3)}%;--n:${n}` : ""; return `<span class="mini ${bg ? s.show[0] || s.show[1] ? s.wide && s.nth >= 0 && !s.ph ? "wide " + s.show[2] : "" : "bare" : "text"}">${bg ? `<i style="${bg}"></i>` : ""}<b>${phrase(s.show[0] || s.show[1])}</b></span>`; };
export const dark = id => { const t = theme(id); return !!t && kindOf(t).scene === "dusk"; };
/* 簡報的縮圖列：課的頁面、改簡報、講桌共用。now＝大螢幕現在這張，look＝正在看的那張，more＝最後面多一格「加一張」 */
export const deck = (id, { now = -1, look = -1, more = "" } = {}) => { const S = steps(id), n = S.length; return `<ol class="deck ${dark(id) ? "dark" : ""}" aria-label="簡報，${n} 張">${S.map((s, i) => `<li><button type="button" data-s="${i}" class="${i === now ? "now" : ""} ${i === look ? "look" : ""}" ${i === look ? 'aria-current="true"' : ""} aria-label="第 ${i + 1} 張，${esc(s.show[0] || s.h)}${s.m ? `，${s.m} 分鐘` : ""}${i === now ? "，大螢幕現在這張" : ""}">${thumb(id, s)}<small><b>${i + 1}</b>${i === now ? "大螢幕現在這張" : s.my ? "有提醒" : s.m ? clock(s.t) : ""}</small></button></li>`).join("")}${more}</ol>`; };
/* 這一列先回到原本捲到的地方，那一張還是看不到才捲過去；只動這一列，不動整頁 */
export const reveal = (box, i, left) => { const L = box.querySelector(".deck"), b = L && L.querySelector(`[data-s="${i}"]`); if (!b) return; if (left !== null) L.scrollLeft = left; const x = b.parentElement.offsetLeft - L.offsetLeft, w = b.offsetWidth; if (left === null || x < L.scrollLeft || x + w > L.scrollLeft + L.clientWidth) L.scrollLeft = x - 20; };
