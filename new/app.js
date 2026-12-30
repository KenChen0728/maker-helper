/* 換頁和看門。每一頁是哪個檔畫的，看 GO 那一段。 */
import { FIRE, VERSION } from "./site.js?v=2026.12.30.10";
import { start, watch, state as store } from "./store.js?v=2026.12.30.10";
import { theme, themes, coming } from "./courses.js?v=2026.12.30.10";
import { steps, planOf, clock, asks } from "./deck.js?v=2026.12.30.10";
import { Edit } from "./edit.js?v=2026.12.30.10";
import { stage } from "./art.js?v=2026.12.30.10";
import { signed, setSigned, door, knock, home, greet, kind, folder, stale, make, shelve } from "./teacher.js?v=2026.12.30.10";
import { Show, Desk } from "./show.js?v=2026.12.30.10";
import { Make, wide, snap as shoot } from "./make.js?v=2026.12.30.10";
import { Chase } from "./beast.js?v=2026.12.30.10";
import { Stroll } from "./stroll.js?v=2026.12.30.10";
import { Pace } from "./pace.js?v=2026.12.30.10";
import { Body } from "./body.js?v=2026.12.30.10";
import { Bot, Kit } from "./bots.js?v=2026.12.30.10";
import { Lab } from "./walker.js?v=2026.12.30.10";
import * as K from "./klass.js?v=2026.12.30.10";
import { leave } from "./leave.js?v=2026.12.30.10";

const $ = id => document.getElementById(id), esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), still = matchMedia("(prefers-reduced-motion:reduce)"), mouse = matchMedia("(hover:hover)");
const VIEWS = ["door", "home", "kind", "folder", "new", "plan", "edit", "desk", "show", "cover", "papermake", "beastmake", "beastbuild", "beastwalk", "pacewalk", "walker"], PLAY = /cover|papermake|beast|pacewalk|walker/; // PLAY：孩子看的那幾頁
/* 網址 # 後面的名字 → [畫面, 誰能看, 怎麼畫]。誰能看：all 誰都行、me 老師、in 進了教室的人、big 大螢幕 */
const KIDS = { paper: "nian", snow: "snow", duo: "beast", beast: "beast4", paddle: "beast" }; // 有封面的；會走的機器（walker）沒有封面，直接就是那一頁
function route(h) {
  const m = h.match(/^(show|plan|deck|k|c)(\w+)$/), id = m && m[2];
  if (h === "login") return ["door", "all", () => door(true, word)];
  if (/^j\d{4}$/.test(h)) return ["door", "all", () => { door(false); knock(h.slice(1)); }];
  if (h === "home") return ["home", "me", home]; if (h === "new") return ["new", "me", make]; if (h === "desk") return ["desk", "me", () => Desk.enter(), () => Desk.leave()];
  if (h === "screen") return ["show", "big", () => Show.enter(K.now().id, "screen", PLAY.test(prior)), () => Show.leave()];
  if (KIDS[h]) return ["cover", "in", () => cover(h)]; if (h === "papermake" || h === "snowmake") return ["papermake", "in", () => Make.enter(h.slice(0, -4))]; /* 幾台年獸，同一套頁面：duo 兩隻腳走路，beast 四隻腳，paddle 兩隻腳划 */
  const b = h.match(/^(duo|beast|paddle)(fear|brain|link|make|build|swap|walk)$/); if (b) { const [, id, p] = b, run = { fear: "fear", brain: "brain", link: "link", make: "code" }[p], page = P => () => { Bot.use(id); P(); }; if (run) return ["beastmake", "in", page(() => { $("chB").href = "#" + id; Chase.enter(run); }), () => Chase.leave()]; if (p !== "walk") return ["beastbuild", "in", page(() => Body.enter(p)), () => Body.leave()]; const W = id === "paddle" ? Stroll : Pace; return [id === "paddle" ? "beastwalk" : "pacewalk", "in", page(() => W.enter()), () => W.leave()]; }
  if (h === "walker") return ["walker", "in", () => { const b = $("wmB"), kid = !signed.ok; b.dataset.out = kid ? "‹ 離開" : "‹ 會走的機器"; b.href = kid ? "#door" : "#cmachine"; b.onclick = e => { if (kid && b.textContent === b.dataset.out) leave(e); }; Lab.enter(); }, () => Lab.leave()];
  if (m && m[1] === "k") return ["kind", "me", () => kind(id)];
  if (m && theme(id)) { if (m[1] === "c") return ["folder", "me", n => folder(id, n)]; if (m[1] === "deck") return ["edit", "me", () => Edit.enter(id), () => Edit.leave()]; if (m[1] === "show" && steps(id).length) return ["show", "me", () => Show.enter(id, "home", PLAY.test(prior)), () => Show.leave()]; if (m[1] === "plan" && planOf(id)) return ["plan", "me", () => plan(id)]; }
  return ["door", "all", () => door(false, word)];
}
/* 拿號碼進來的人：號碼還能用，而且只能看自己那一堂 */
const inside = () => K.pass() ? K.who(K.pass()) : null;
const may = (who, h) => { if (who === "all") return true; if (who === "me") return signed.ok; const w = inside(); return who === "big" ? !!(w && w.big) : signed.ok || !!w && theme(w.id).kid === h.replace(/(make|walk|build|swap|link|fear|brain)$/, ""); };
/* 第一頁畫好了，載入中的畫面淡掉 */
const ready = () => { const w = $("wait"); if (w) requestAnimationFrame(() => { w.classList.add("off"); setTimeout(() => w.remove(), 320); }); };
/* 手機最上面放時間和電池的那一條，顏色跟著這一頁的最上面走（style.css 的 --top） */
const tint = el => { const c = getComputedStyle(el).getPropertyValue("--top").trim(), m = document.querySelector("meta[name=theme-color]"); document.body.style.backgroundColor = c; if (m && c) m.content = c; };
let at = null, view = "", out = null, word = "";
/* 從簡報打開互動頁：deckAt 記住是哪一份，左上角就是「回簡報」。手機叫大螢幕打開、或手機換了頁，大螢幕自己跟著走（led＝上次跟到哪裡） */
let prior = "", deckAt = "", led; const sign = () => { const k = K.now(); return k ? [k.i, k.n, k.open || ""].join() : ""; };
function follow() { const s = sign(), k = K.now(), from = view === "show" ? at : deckAt; if (!k || !from || s === led || view === "show" && !Show.live) return false; led = s; if (view === "show") { if (!k.open) return false; location.hash = k.open; return true; } if (k.open === at) return false; location.hash = k.open || deckAt; return true; }
const plain = () => { const b = $(view).querySelector(".back"); b.first = b.first || [b.textContent, b.getAttribute("href")]; [b.textContent] = b.first; b.setAttribute("href", b.first[1]); b.onclick = null; const f = $(view).querySelector(".fwd"); if (f) f.hidden = true; }; // 上次從簡報進來改過的字，先換回原本的
const homing = () => { const b = $(view).querySelector(".back"); b.textContent = "‹ 回簡報"; b.href = "#" + deckAt; b.onclick = null; if (b.dataset.out) b.dataset.out = b.textContent; let f = $(view).querySelector(".fwd"); if (!f) { f = document.createElement("a"); f.className = "fwd"; f.textContent = "下一張 ›"; f.onclick = () => { Show.hop = true; }; b.after(f); } f.href = b.href; f.hidden = false; };
function go(first) {
  let h = location.hash.slice(1); if (!h) h = signed.ok ? "home" : "door"; let r = route(h);
  if (!may(r[1], h)) { if (r[1] === "me") { signed.after = h; h = "login"; } else { const w = inside(); if (w && r[1] === "in") h = w.big ? "screen" : theme(w.id).kid; else { word = word || (K.pass() ? "這個號碼過期了，再跟老師拿新的。" : "先輸入老師給的號碼。"); K.pass(""); h = "door"; } } r = route(h); if (location.hash.slice(1) !== h) try { history.replaceState(null, "", "#" + h); } catch { } }
  if (!first && h === at && view === r[0]) return; const same = view === r[0];
  const swap = () => { if (out) out(); out = r[3] || null; for (const v of VIEWS) $(v).hidden = v !== r[0]; prior = view; if (!PLAY.test(r[0])) deckAt = ""; else if (prior === "show") deckAt = at; else if (!deckAt && !signed.ok && (inside() || {}).big) deckAt = "screen"; at = h; view = r[0]; net(); document.body.dataset.v = view; if (PLAY.test(view)) plain(); r[2](true); if (deckAt) homing(); if (led === undefined || view === "show" && !PLAY.test(prior)) led = sign(); word = ""; const el = $(view); document.body.className = /dusk|chase|stride/.test(el.className) ? "night" : ""; tint(el); if (view === "home") greet(); scrollTo(0, 0); };
  if (first) { swap(); return ready(); } const done = () => { const t = $(view).querySelector("h1"); if (t && !$(view).contains(document.activeElement)) t.focus({ preventScroll: true }); };
  if (document.startViewTransition && !still.matches && !(same && view === "kind")) { const v = document.startViewTransition(swap); v.ready.catch(() => { }); v.finished.then(done, done); } else { swap(); done(); }
}
addEventListener("hashchange", () => go());
/* 互動頁是從簡報打開的：簡報筆的下一頁、上一頁照樣有用 */
addEventListener("keydown", e => { if (!deckAt || !PLAY.test(view) || !/^Page(Down|Up)$/.test(e.key) || view === "beastbuild") return; const b = $(view).querySelector(e.key === "PageDown" ? ".fwd" : ".back"); if (b) { e.preventDefault(); b.click(); } });

const typing = () => { const a = document.activeElement; return !!a && $(view).contains(a) && (a.tagName === "TEXTAREA" || a.tagName === "INPUT" && a.type !== "checkbox"); };
/* 別的裝置改了什麼：教室關了，孩子和大螢幕就回大門；開著，大螢幕就跟著換頁 */
watch((col, id) => {
  if (!at) return; if (col === "state") { net(); if (store.owner === false && signed.ok) { if (FIRE) { setSigned(false); if (view !== "door" && !PLAY.test(view)) { signed.after = at; word = "再登入一次。"; location.hash = "login"; } } else if (view === "door") signed.ok = false; } return; }
  if (col === "room") { if (!signed.ok && (view === "show" || PLAY.test(view)) && !inside()) { K.pass(""); word = view === "show" ? "下課了，謝謝大家。" : "這個號碼不能用了，再跟老師拿新的。"; location.hash = "door"; return; } if (follow()) return; if (view === "show") return at === "screen" && !K.now() ? void (location.hash = "door") : Show.sync(); if (view === "door" && !FIRE && K.now() && /^j\d{4}$/.test(location.hash.slice(1))) return knock(location.hash.slice(2)); if (view === "desk") return K.now() ? Desk.sync() : void (location.hash === "#desk" && (location.hash = "home")); if (view === "home") home(); if (view === "folder") stale() && !typing() ? folder(at.slice(1)) : shelve(at.slice(1)); return; }
  if (view === "folder" && /^cut-/.test(id || "")) return shelve(at.slice(1));
  if (view === "edit") return Edit.busy || typing() || id && !id.startsWith("deck-") ? undefined : Edit.paint();
  if (/^(home|kind|folder)$/.test(view) && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && $(view).contains(document.activeElement))) route(at)[2]();
});

/* 斷線或沒存成，只告訴需要知道的人：老師，和接大螢幕的那台 */
function net() { const p = $("net"), bad = store.off || store.lost, say = view === "show" && !signed.ok ? "網路斷了，手機先遙控不到，用鍵盤左右鍵，一樣一步一步放。" : signed.ok && !PLAY.test(view) ? store.off ? "網路斷了，先記在這台，連上會自己補。" : "有東西沒存成，下次打開會再試。" : ""; p.hidden = !(bad && say); p.textContent = p.hidden ? "" : say; }

/* ---------- 孩子的封面 ---------- */
const COVER = {
  paper: ["不會破的窗花", "剪一片紙窗花，拍下來，印成拉不破的。", "cut"],
  snow: ["六個角的雪花", "雪花為什麼都是六個角？摺三等份，剪一刀出現 12 個。", "snow"],
  duo: ["趕年獸", "先蓋一隻會走路的，再改牠的腦袋。", "beast"],
  beast: ["趕年獸，四隻腳", "先蓋一隻會走路的，再改牠的腦袋。", "beast"],
  paddle: ["趕年獸", "先蓋一隻，讓牠走，再改牠的腦袋。", "beast"]
};
/* 樂高那一堂照順序四步。做完的打勾，接下來要做的那一步最亮 */
const FOUR = B => [["build", "組裝", "一步一步照著裝"], ["link", "連上主機", "讓牠走走看"], ["walk", B.walk, B.aim ? "只差一孔，差很多" : "怎麼換，才走得遠"], ["make", "改程式", "改顏色、改速度"]];
const four = id => { const B = Bot.use(id), s = Kit.s, at = !s.made ? 0 : !s.went ? 1 : 2, done = [s.made, s.went, !!s.tried || !B.same(s.now, B.START), false]; return FOUR(B).map(([h, t, p], i) => `<li><a href="#${id + h}" class="${i === (done[2] ? 3 : at) ? "next" : ""}${done[i] ? " did" : ""}"><i>${done[i] ? `<svg viewBox="0 0 16 16" aria-label="做好了"><path d="M3 8.5l3.4 3.4L13 4.700" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>` : i + 1}</i><b>${t}</b><span>${!i && s.i && !s.made ? `上次做到第 ${s.i} 步` : p}</span></a></li>`).join(""); };
function cover(id) {
  const [h, p, pic] = COVER[id], el = $("cover"), kidOnly = !signed.ok, one = $("co1"), two = $("co2"), snap = () => shoot(id), lego = pic === "beast"; el.className = "v cover " + (lego ? "dusk" : id === "snow" ? "cold" : "day"); $("coS").innerHTML = stage(pic, pic === "beast" ? "" : "swing"); $("coH").textContent = h; $("coP").textContent = p; $("shotSay").textContent = "";
  $("coB").textContent = kidOnly ? "‹ 離開" : "‹ " + theme(KIDS[id]).name; $("coB").href = kidOnly ? "#door" : "#c" + KIDS[id]; $("coB").onclick = kidOnly ? leave : null;
  const steps4 = $("co4"); steps4.hidden = !lego; one.parentElement.hidden = lego; if (lego) { steps4.innerHTML = four(id); return; } const go = () => location.hash = id + "make"; two.hidden = false;
  if (mouse.matches) { one.textContent = "先在螢幕上試剪"; one.onclick = go; two.textContent = "剪好了，放照片進來"; two.onclick = snap; } else { one.textContent = "拍我剪好的紙"; one.onclick = snap; two.textContent = "先在螢幕上試剪"; two.onclick = go; }
}
$("shot").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) Make.photo(f, view === "papermake" ? Make.id : $("shot").dataset.for || "paper"); });
/* 眼睛跟著手指看 */
addEventListener("pointermove", e => { if (view !== "home" && view !== "cover") return; for (const s of $(view).querySelectorAll("svg.pic")) { const L = s.querySelectorAll("[data-pupil]"); if (!L.length) continue; const r = s.getBoundingClientRect(), dx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 260)), dy = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * .55) / 260)); for (const p of L) { const k = +p.dataset.k || .95, y = p.dataset.y ? +p.dataset.y : -3; p.setAttribute("cx", +p.dataset.pupil + dx * k); p.setAttribute("cy", y + dy * k * .55); } } });

/* ---------- 老師：兩小時怎麼上。手機一次一段，大一點的螢幕看整堂 ---------- */
const step = {};
function plan(id) {
  const t = theme(id), P = planOf(id), S = steps(id), box = $("plan"), all = S.reduce((n, s) => n + s.m, 0), prep = `<ul class="prep">${P.prep.map(p => `<li><b>${p[0]}</b>${p[1]}</li>`).join("")}</ul>`, back = `<a class="back" href="#c${id}">‹ ${esc(t.name)}</a>`, links = `<p class="links">${P.src.map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`).join("")}</p>`, fix = `<a class="sub" href="#deck${id}">改簡報、寫提醒</a>`, my = s => s.my ? `<p class="my"><b>我的提醒</b>${esc(s.my)}</p>` : ""; if (!(id in step) || step[id] >= S.length) step[id] = -1;
  box.innerHTML = `<div class="one"></div><div class="whole">${back}<div class="hd"><h1 tabindex="-1">${esc(P.name)}，${all === 120 ? "兩小時" : all + " 分鐘"}</h1><p>${coming(t) && coming(t).who ? esc(coming(t).who) + "。" : ""}${P.need}。</p>${fix}</div>
    <div class="cols"><table><tbody>${S.map(s => `<tr><td class="t">${s.m ? clock(s.t) : ""}</td><td class="w"><b>${esc(s.h)}</b>${my(s)}<p>${s.d}</p></td><td class="a">${asks(s)}</td></tr>`).join("")}</tbody></table>
    <aside><section><h2>課前準備</h2>${prep}</section><section><h2>萬一機器壞了</h2><p class="bare">${P.bare}</p></section><section><h2>${P.grown ? "學生" : "孩子"}會學到</h2><ul class="prep">${P.learn.map(p => `<li><b>${p[0]}</b>${p[1]}</li>`).join("")}</ul></section><section><h2>參考的資料</h2>${links}</section></aside></div></div>`;
  const one = () => {
    const i = step[id], s = S[i], n = S.length, W = S.map(s => s.m || 2), sum = W.reduce((a, b) => a + b, 0); let left = 0; const ruler = `<div class="ruler" role="group" aria-label="${all} 分鐘" style="--end:'${clock(all)}'">${S.map((s, j) => { const l = left / sum * 100; left += W[j]; return `<button type="button" data-i="${j}" ${j === i ? 'aria-current="step"' : ""} aria-label="${clock(s.t)} ${esc(s.h)}" style="left:${l}%;width:${W[j] / sum * 100}%"><i></i></button>`; }).join("")}</div>`;
    box.querySelector(".one").innerHTML = `<div>${back}${ruler}</div>` + (s ? `<p class="time">${clock(s.t)}<span>${s.m ? s.m + " 分鐘" : ""}</span></p><div><h1 tabindex="-1">${esc(s.h)}</h1>${my(s)}<p class="d">${s.d}</p>${asks(s)}${fix}</div>` : `<p class="time">課前準備<span>${P.need}</span></p><div>${prep}<h2>萬一機器壞了</h2><p class="bare">${P.bare}</p>${links}</div>`)
      + `<div class="pager">${i > -1 ? `<button class="sub" type="button" data-i="${i - 1}">${i ? "上一段" : "課前準備"}</button>` : "<span></span>"}${i < n - 1 ? `<button class="main" type="button" data-i="${i + 1}">${i < 0 ? "看第一段" : "下一段"}</button>` : `<a class="main" href="#c${id}">看完了</a>`}</div>`;
  }; box.onclick = e => { const b = e.target.closest("[data-i]"); if (b) { step[id] = +b.dataset.i; one(); scrollTo(0, 0); } }; one();
}

/* 樣張更新時這一頁會自己重新載入：「接到新的課」打到一半的字放回去 */
const hot = window.claude && window.claude.hot, typed = () => [...$("new").querySelectorAll("input,textarea")];
function keepTyped() {
  if (!hot || !hot.snapshot) return; addEventListener("input", () => hot.snapshot(() => ({ h: at, v: typed().map(e => e.type === "radio" ? e.checked : e.value) })));
  if (hot.ready) hot.ready(d => { const T = typed(); if (d && d.v && d.h === "new" && at === "new" && d.v.length === T.length) T.forEach((e, i) => { if (e.type === "radio") e.checked = d.v[i]; else e.value = d.v[i]; }); });
}

/* 這台記的先拿來畫，連上資料庫再更新；拿號碼進來的，這台什麼都沒記就等連上 */
/* 網站換新版：開著沒動的頁面自己換；孩子做到一半、老師在講桌或打字，就先不動，換頁的時候再換 */
const mineV = (String(VERSION || "").match(/[\d.]+$/) || [""])[0]; let fresh = "", asked = 0;
const idle = () => !/papermake|beastmake|beastbuild|beastwalk|pacewalk|walker|desk|new/.test(view) && $("scan").hidden && !$("leave") && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.value);
const renew = () => { if (!fresh || !idle()) return; try { if (sessionStorage.getItem("mh-tried") === fresh) return; sessionStorage.setItem("mh-tried", fresh); } catch { return; } location.reload(); };
async function look() { if (!mineV || document.hidden || Date.now() - asked < 60000) return; asked = Date.now(); try { const v = (await (await fetch("version.json", { cache: "no-store" })).json()).version; if (v && v !== mineV) { fresh = v; renew(); } } catch { } }
if (mineV) { setInterval(look, 300000); document.addEventListener("visibilitychange", look); addEventListener("focus", look); addEventListener("hashchange", () => setTimeout(renew, 900)); setTimeout(look, 4000); }

const first = start({ mine: signed.ok, pass: K.pass() }), begin = () => go(true); addEventListener("mh-back", () => route(at)[2]());
if (FIRE && !signed.ok && K.pass() && !inside()) first.then(begin, begin); else begin();
first.then(() => { if (view === "door" && !FIRE && /^j\d{4}$/.test(location.hash.slice(1))) knock(location.hash.slice(2)); else if (/^(home|kind|folder)$/.test(view)) route(at)[2](); else if (view === "door" && location.hash.slice(1) !== at) go(); }); keepTyped();
