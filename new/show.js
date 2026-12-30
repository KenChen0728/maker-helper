/* 上課模式和講桌。
   只按一顆：圖還有動畫就先放圖，放完才換下一張，按鈕寫等一下會發生什麼。手機、大螢幕、鍵盤、簡報筆都一樣（BEATS 在 vis.js）。
   上課模式＝大螢幕：左邊一張圖，右邊一句話。
   講桌＝老師的手機：看得到大螢幕現在的樣子，下面放大寫著現在可以怎麼說（cue）、這一步最容易錯哪裡（tip）；在這裡換頁、點圖、拍照，大螢幕跟著動。
         下面一排縮圖可以先看別張：那時候只有手機在動，按「大螢幕切到這張」才會真的切過去。 */
import { VIS, beatsOf, LOOPS } from "./vis.js?v=2026.12.30.12";
import { theme, kindOf, night, ended, them } from "./courses.js?v=2026.12.30.12";
import { pane, flat } from "./art.js?v=2026.12.30.12";
import { readPhoto } from "./photo.js?v=2026.12.30.12";
import { Scan } from "./scan.js?v=2026.12.30.12";
import { toPart } from "./part.js?v=2026.12.30.12";
import { choose } from "./choose.js?v=2026.12.30.12";
import { share, DECK } from "./share.js?v=2026.12.30.12";
import { qr } from "./qr.js?v=2026.12.30.12";
import { signed } from "./teacher.js?v=2026.12.30.12";
import { time, state as store, pic } from "./store.js?v=2026.12.30.12";
import * as K from "./klass.js?v=2026.12.30.12";
import { leave } from "./leave.js?v=2026.12.30.12";
import { deck, reveal, steps, dark, clock, asset, asks, phrase } from "./deck.js?v=2026.12.30.12";

/* 孩子的號碼用到哪一天 */
const home = k => { const l = K.lent(k.id); return l ? `用到${night(l.till)}` : ""; };
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* 立體圖用完要收掉，不然瀏覽器開太多個會壞 */
const shut = box => { if (box && box.bye) { box.bye(); box.bye = null; } };
/* 把一段的圖放進 box，回傳 { tap, paint } */
function mount(box, step, c) { shut(box); box.className = "vis " + step.show[2]; box.innerHTML = ""; const tap = VIS[step.show[2]](box, c, step); return { tap: typeof tap === "function" ? tap : null, paint: tap && tap.paint }; }

/* 這張圖還有幾下。pos＝放到第幾下；放完再點圖會從頭來，所以「幾下＋1」一輪 */
const beat = (s, n) => { const B = s && beatsOf(s) || [], pos = B.length ? n % (B.length + 1) : 0; return { B, pos, word: B[pos] || "" }; };
const dots = ({ B, pos }) => B.length > 6 ? `<li class="txt">${pos}／${B.length}</li>` : B.map((_, i) => `<li${i < pos ? ' class="on"' : ""}></li>`).join("");
/* 往回退到前一張，要看到放完的樣子；倒數的不要自己又開始數 */
const d0 = x => x.show[3][0];
const full = s => s.show[2] === "sixty" ? 0 : beat(s, 0).B.length;

/* ==================== 大螢幕 ==================== */
export const Show = {
  run: 0, own: null,
  /* who：home＝老師自己的電腦直接放；screen＝基地的大螢幕，輸入號碼進來的。again＝剛剛從這裡打開互動頁，現在回來，停在原本那一張；hop＝在那一頁按了「下一張」，回來就直接換 */
  enter(id, who, again) { if (!this.ok) this.bind(); this.who = who; this.at = this.tapped = null; if (this.id !== id || !again) this.last = null; const t = theme(id); this.own = again && this.id === id && this.mine || null; this.id = id; if (this.from != null) { this.own = this.fresh(this.from); this.from = null; } const b = $("shB"); const out = who === "screen"; b.textContent = out ? "‹ 離開" : "‹ " + t.name; b.href = !out ? "#c" + id : signed.ok ? "#home" : "#door"; b.onclick = out ? leave : null; $("shS").hidden = out || !signed.ok; $("show").className = "v show " + (dark(id) ? "dusk" : "day"); this.wake(); if (this.hop) { this.hop = false; this.go(this.st.i + 1); } this.sync(); if (!this.got && this.S.some(s => s.show[2] === "street")) this.got = setTimeout(() => { for (const f of ["street.webp", "street-lit.webp"]) new Image().src = asset(f); }, 4000); },
  leave() { this.run++; shut($("shV")); this.mine = this.own; this.at = null; this.want = ""; clearTimeout(this.nap); },
  /* 滑鼠停著不動，按鈕就先藏起來，像放簡報；動一下就回來。用手指的不藏 */
  wake() { const el = $("show"); el.classList.remove("idle"); clearTimeout(this.nap); if (matchMedia("(hover:hover)").matches) this.nap = setTimeout(() => el.classList.add("idle"), 3500); },
  get S() { return steps(this.id); },
  /* 現在上到哪：教室開著就跟著教室；沒開就自己記 */
  get live() { const k = K.now(); return k && k.id === this.id ? k : null; },
  get st() { const k = this.live; if (k && (!this.own || this.own.from !== k)) this.own = null; return this.own || k || (this.own = this.fresh(0)); },
  fresh(i) { const s = this.S[i]; return { i: s ? i : 0, n: 0, left: 0, end: time() + (s ? s.m : 0) * 6e4 }; },
  change(p) { const k = this.live; if (k && signed.ok) K.set(p); else { this.own = { ...this.st, ...p, from: k }; this.sync(); } },
  go(i, end) { const S = this.S; if (i < 0) return; if (i >= S.length) { if (!this.live) location.hash = signed.ok ? "c" + this.id : "door"; return; } this.change({ i, n: end ? full(S[i]) : 0, left: 0, open: "", end: time() + S[i].m * 6e4 }); },
  /* 下一步：圖還沒放完就放圖，放完才換下一張。上一步倒過來 */
  next() { const s = this.st; if (s.i >= 0 && beat(this.S[s.i], s.n).word) this.change({ n: s.n + 1, open: "" }); else this.go(s.i + 1); },
  back() { const s = this.st; if (s.i >= 0 && beat(this.S[s.i], s.n).pos) this.change({ n: s.n - 1, open: "" }); else if (s.i > 0) this.go(s.i - 1, true); },
  sync() {
    const s = this.st, S = this.S, t = theme(this.id), i = Math.min(s.i, S.length - 1), x = S[i], at = i < 0 ? "door" : [i, x.k, x.show.slice(0, 3), x.ph, x.sp].join("|"), el = $("show"); if (!S.length) return;
    const was = this.last; this.last = i; if (x && x.auto && !x.ph && was != null && was < i) { this.at = at; this.tapped = s.n; setTimeout(() => { if ($("show").hidden || Math.min(this.st.i, S.length - 1) !== i) return; this.at = null; location.hash = d0(x); }, 0); return; } // 換到這張就直接打開互動頁；從那一頁回來、往回翻，都不再自己打開
    if (this.at !== at) {
      this.at = at; this.tapped = s.n; const run = ++this.run, d = x && x.show, words = x && (d[0] || d[1]); el.classList.toggle("open", i < 0); const street = !!x && d[2] === "street" && !x.sp, night = dark(this.id) || street; el.classList.toggle("dusk", night); el.classList.toggle("day", !night); for (const [k, on] of Object.entries({ full: street, asks: x && x.wide && !x.ph, only: x && !words && !x.sp, beside: x && x.sp, plain: x && d[2] === "own" && !x.ph })) el.classList.toggle(k, !!on);
      const eg = $("shE"), own = x && x.sp; eg.classList.remove("bagged"); eg.dataset.sp = ""; eg.innerHTML = ""; eg.hidden = !(own || x && x.eg && !x.ph); if (!eg.hidden && !own) eg.innerHTML = `<img src="${asset(x.eg[0])}" alt=""><figcaption>${x.eg[1]}</figcaption>`;
      if (i < 0) { shut($("shV")); // 還沒開始：大家照著號碼進來。自己加的課沒有孩子那一頁，就只放課名
        const k = this.live, kid = t.kid; $("shV").className = "vis join"; $("shV").innerHTML = kid ? `<div class="code">${qr("j" + k.kid)}</div>` : pane(t.pic === "none" ? kindOf(t).id : t.pic, 78); $("shH").textContent = t.name; $("shP").innerHTML = kid ? `打開創客小幫手，輸入<b class="num4">${k.kid}</b>` : "等一下就開始。"; $("shG").hidden = true; this.vis = {};
      } else {
        const alive = () => this.run === run; $("shH").innerHTML = phrase(d[0]); $("shP").innerHTML = phrase(d[1]); $("shG").hidden = !d[3]; if (d[3]) { $("shG").textContent = d[3][1]; $("shG").href = "#" + d[3][0]; }
        this.vis = mount($("shV"), x, { alive, say: w => { if (alive()) $("shP").innerHTML = phrase(w || d[1]); }, done: on => { if (alive()) $("shH").innerHTML = phrase(typeof on === "string" ? on : on && d[4] ? d[4] : d[0]); }, bag: h => { if (!alive() || x.sp) return; eg.classList.toggle("bagged", !!h); eg.innerHTML = h; eg.hidden = !h; }, n: s.n, cuts: K.cuts });
      }
      /* 下面那條：一段多寬就是多久；自己加的沒寫幾分鐘，給一小格 */
      const W = S.map(s => s.m || 2), all = W.reduce((a, b) => a + b, 0); let left = 0; $("shR").innerHTML = S.map((s, j) => { const l = left / all * 100, w = W[j] / all * 100; left += W[j]; return `<button type="button" data-j="${j}" ${j === i ? 'aria-current="step"' : ""} aria-label="${esc(s.show[0] || s.h)}${s.m ? `，${s.m} 分鐘` : ""}" style="left:${l}%;width:${w}%"><i></i></button>`; }).join(""); $("shR").style.setProperty("--end", `"${clock(S.reduce((a, s) => a + s.m, 0))}"`);
    } else if (this.tapped !== s.n) { this.tapped = s.n; if (this.vis.tap) this.vis.tap(s.n); }
    const b = beat(x, s.n), end = i === S.length - 1; $("shN").innerHTML = dots(b); $("shN").setAttribute("aria-label", b.B.length ? `這張圖 ${b.B.length} 步，放到第 ${b.pos} 步` : ""); $("shPrev").hidden = i < 1 && !b.pos; $("shPrev").textContent = b.pos ? "上一步" : "上一張"; $("shNext").hidden = i < 0 && this.who === "screen" || end && !b.word && !!this.live; $("shNext").textContent = i < 0 ? "開始" : b.word || (end ? "下課" : "下一張");
    if (this.vis.paint) this.vis.paint(); this.beside(x && x.sp); this.file();
  },
  /* 字的下面放老師找來的照片，左邊的圖照樣能點。照片還沒傳到就先空著，到了再補 */
  async beside(k) { const e = $("shE"); this.want = k; if (!k || e.dataset.sp === k) return; const v = await pic(k); if (this.want !== k || e.dataset.sp === k) return; if (!v) return void setTimeout(() => this.want === k && this.beside(k), 800); e.dataset.sp = k; e.innerHTML = `<img src="${v}" alt="">`; },
  /* 接大螢幕的電腦不用登入，也能下載剪紙的列印檔：滑鼠動一下，右上角就有 */
  file() { const n = K.cuts().filter(Boolean).length, s = this.S[this.st.i], b = $("shF"); b.hidden = !n || !s; if (!b.hidden && !b.busy) b.textContent = `下載列印檔，${n} 片`; },
  tap() { if (this.vis.tap) this.change({ n: this.st.n + 1 }); },
  bind() {
    this.ok = 1; addEventListener("pointermove", e => { if (e.pointerType === "mouse" && !$("show").hidden) this.wake(); }); $("shS").addEventListener("click", () => share("show" + this.id, "「" + theme(this.id).name + "」簡報", DECK)); $("shF").addEventListener("click", async () => { const b = $("shF"); if (b.busy) return; b.busy = true; const ok = await choose(K.cuts().filter(Boolean)); if (ok) b.textContent = "存好了"; setTimeout(() => { b.busy = false; this.file(); }, ok ? 4000 : 0); }); $("shNext").addEventListener("click", () => this.next()); $("shPrev").addEventListener("click", () => this.back()); $("shV").addEventListener("click", () => this.tap()); $("shR").addEventListener("click", e => { const b = e.target.closest("[data-j]"); if (b) this.go(+b.dataset.j); });
    addEventListener("keydown", e => { if ($("show").hidden) return; const k = e.key; if (["ArrowRight", "ArrowDown", "PageDown"].includes(k) || (/^( |Enter)$/.test(k) && !/BUTTON|A/.test(e.target.tagName))) { e.preventDefault(); const s = this.st; if (s.i < this.S.length - 1 || beat(this.S[s.i], s.n).word) this.next(); } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(k)) { e.preventDefault(); this.back(); } else if (k === "Escape" && this.who !== "screen") location.hash = "c" + this.id; });
  }
};

/* ==================== 講桌：老師的手機 ==================== */
export const Desk = {
  run: 0,
  look: null, // 正在先看哪一張；沒有就是跟著大螢幕
  enter() { this.at = null; const k = K.now(); if (!k) return location.hash = "home"; if (!this.ok) this.bind(); this.sync(); },
  leave() { this.run++; shut($("desk").querySelector(".vis")); this.at = this.look = null; },
  sync() {
    const k = K.now(), el = $("desk"); if (!k) return; const t = theme(k.id), S = steps(k.id), cur = Math.min(k.i, S.length - 1); if (this.look !== null && (this.look === cur || this.look >= S.length)) this.look = null; const far = this.look !== null, i = far ? this.look : cur, s = S[i], at = i + (s ? s.k + s.show[2] + s.ph + s.my + s.show[0] : "") + (far ? "先看" + k.i : ""); el.className = "v desk " + (dark(k.id) ? "dusk" : "day");
    if (this.at !== at) {
      const was = this.at; this.at = at; this.tapped = k.n; const run = ++this.run, ids = `<p class="ids">${t.kid ? `<span>${them(t)}<b>${k.kid}</b></span>` : ""}<span>大螢幕<b>${k.big}</b></span></p>`, last = i === S.length - 1, side = (what, x) => `<button type="button" class="sub" data-do="${what}">${x}</button>`, big = (what, x) => `<button type="button" class="main" data-do="${what}">${x}</button>`;
      const strip = el.querySelector(".deck"), left = was === null || !strip ? null : strip.scrollLeft, talk = `<section class="talk"><h2>簡報</h2><p class="d">${far ? k.i < 0 ? "只有你看得到，大螢幕還在等大家進來。" : `只有你看得到，大螢幕還在第 ${cur + 1} 張。` : "點一張先看，大螢幕不會動。"}</p>${deck(k.id, { now: cur, look: i })}</section>`;
      el.innerHTML = s ? `<header><a class="back" href="#c${k.id}">‹ ${esc(t.name)}</a><span class="mins">${far ? `先看第 ${i + 1} 張` : s.m ? `約 ${s.m} 分鐘` : ""}</span></header>
        ${s.photo ? `<div class="see"><span class="vis"></span></div>` : `<button type="button" class="see" data-do="tap" aria-label="${far ? "這一張的畫面" : "大螢幕現在的畫面"}"><span class="vis"></span></button>`}<div class="hint"><ol class="beats" role="img"></ol><p></p>${far ? "" : `<button type="button" class="sub" data-do="skip">直接下一張</button>`}</div>
        <div class="notes"><div class="cue" aria-live="polite" hidden></div><h1 tabindex="-1">${esc(s.h)}</h1>${s.my ? `<p class="my"><b>我的提醒</b>${esc(s.my)}</p>` : ""}${s.d ? `<p class="d">${s.d}</p>` : ""}${asks(s)}${s.show[3] && !far ? `<button type="button" class="sub page" data-do="page"></button>` : ""}${s.photo && !far ? `<div class="snap"><p role="status"></p></div>` : ""}</div>${talk}
        <footer>${ids}<div class="act">${far ? side("near", k.i < 0 ? "回到號碼" : "回到現在") + big("jump", k.i < 0 ? "從這張開始" : "大螢幕切到這張") : side("prev", "上一張") + (s.photo ? side("next", "下一張") + big("shot", "掃一張") : big("next", "下一張"))}</div></footer>`
        : `<header><a class="back" href="#c${k.id}">‹ ${esc(t.name)}</a><button type="button" class="sub" data-do="ask">關教室</button></header>
        <div class="notes lobby"><h1 tabindex="-1">教室開了</h1><p class="d">在${t.kid ? "他們的" : "接大螢幕的"}電腦打開創客小幫手，輸入號碼就進來，不用登入。</p><dl>${t.kid ? `<div><dt>${them(t)}的電腦</dt><dd>${k.kid}</dd><dt class="till">${home(k)}</dt></div>` : ""}<div><dt>接大螢幕的電腦</dt><dd>${k.big}</dd><dt class="till">按下課就關掉</dt></div></dl><div class="oneb"><h2>上課只按右下角那一顆</h2><p>圖有動畫，就先放動畫；放完，才換下一張。按鈕上寫著等一下會發生什麼，大螢幕跟著動。</p><p>接大螢幕的電腦用鍵盤左右鍵、簡報筆也一樣。</p></div></div>${talk}
        <footer><div class="act">${big("next", "開始第一張")}</div></footer>`;
      if (s) { const box = el.querySelector(".vis"), alive = () => this.run === run, hint = el.querySelector(".hint p"), base = far ? beat(s, 0).B.length ? "點圖，自己先看一次動畫" : "" : s.photo ? "拍好的會掛在這裡，點一片可以拿掉重拍" : LOOPS.test(s.show[2]) ? "圖會一直動，點圖可以停住" : "大螢幕現在的畫面"; hint.textContent = base; this.vis = mount(box, s, { alive, small: true, say: x => { if (alive()) hint.textContent = s.photo ? base : x || base; }, done: () => { }, n: far ? 0 : k.n, cuts: K.cuts }); }
      if (s && s.photo && !far) this.photos(); reveal(el, Math.max(0, i), left); scrollTo(0, 0);
    } else if (s && !far && this.tapped !== k.n) { this.tapped = k.n; if (this.vis.tap) this.vis.tap(k.n); }
    if (s && this.vis.paint) { this.vis.paint(); if (!far) this.photos(); } if (s) this.cue(s, far ? 0 : beat(s, k.n).pos); if (s && !far) this.foot(k, S, s);
  },
  /* 現在可以怎麼說：圖有幾步，就一步一句 */
  cue(s, pos) { const e = $("desk").querySelector(".cue"), at = v => Array.isArray(v) ? v[pos] : v, say = at(s.cue), tip = at(s.tip); if (!e) return; e.hidden = !say; const h = say ? `<p class="cueq">${esc(say)}</p>${tip ? `<p class="cuet"><b>容易錯</b>${esc(tip)}</p>` : ""}` : ""; if (e.was !== h) { e.was = h; e.innerHTML = h; } },
  /* 右下角那一顆：等一下會發生什麼，就寫什麼 */
  foot(k, S, s) {
    const el = $("desk"), b = beat(s, k.n), end = k.i >= S.length - 1, q = x => el.querySelector(x), D = q(".beats"), main = q(".act .main"), prev = q('[data-do="prev"]'), skip = q('[data-do="skip"]'), page = q(".page"); if (!main || el.querySelector(".ask")) return;
    D.innerHTML = dots(b); D.hidden = !b.B.length; D.setAttribute("aria-label", `這張圖 ${b.B.length} 步，放到第 ${b.pos} 步`); skip.hidden = !b.word || end || !!k.open; if (prev) prev.textContent = b.pos ? "上一步" : k.i > 0 ? "上一張" : "回到號碼";
    if (page) page.textContent = k.open ? `大螢幕開著「${s.show[3][1]}」` : `大螢幕打開「${s.show[3][1]}」`, page.disabled = !!k.open;
    const nx = s.photo && q('[data-do="next"]'); if (nx) nx.textContent = b.word || (end ? "下課" : "下一張");
    if (!s.photo) { main.dataset.do = k.open ? "fold" : b.word || !end ? "next" : "ask"; main.textContent = k.open ? "回到簡報" : b.word || (end ? "下課" : "下一張"); }
  },
  /* 拍幾片了，按鈕就寫什麼 */
  photos() {
    const box = $("desk").querySelector(".snap"); if (!box) return; const n = K.cuts().filter(Boolean).length, m = $("desk").querySelector(".act .main"); m.textContent = n ? `掃第 ${n + 1} 張` : "掃一張";
    if (!matchMedia("(hover:hover)").matches) { let p = box.querySelector(".where"); if (!p) { p = document.createElement("p"); p.className = "where"; box.append(p); } p.textContent = n ? `${n} 片都收好了。接大螢幕的那台電腦就能下載列印檔，下課前先存好。` : ""; return; } // 手機上存檔沒有用
    let b = box.querySelector(".sub"); if (n && !b) { b = document.createElement("button"); b.type = "button"; b.className = "sub"; b.dataset.do = "plate"; box.append(b); } if (b) { if (n) b.textContent = "掃完了，挑要印的"; else b.remove(); }
  },
  tell(x) { const p = $("desk").querySelector(".snap [role=status]"); if (p) p.textContent = x; },
  async shot(file) { this.tell("正在看照片"); let r; try { r = await readPhoto(file); } catch { r = { why: "none" }; } if (!r.F) return this.tell(r.why === "edge" ? "紙要整張拍進去，四邊留一點空白，再拍一次。" : "找不到剪紙。墊一張顏色不一樣的紙，從正上方再拍一次。"); this.put(r); },
  /* 掛上大螢幕第一個空的格子 */
  put(r) { const C = K.cuts(), gap = C.findIndex(p => !p), i = gap < 0 ? C.length : gap; if (i >= K.MANY) return this.tell(`一次最多 ${K.MANY} 片，先存成列印檔，再拿掉幾片。`); K.hang(i, r.part || toPart(r.F)); this.tell(r.n === 1 ? `第 ${i + 1} 片掛上去了，但看起來歪歪的。點它拿掉，壓平再拍一次。` : `第 ${i + 1} 片拉平掛上去了，看一下形狀對不對。`); },
  async plate() { const x = await choose(K.cuts().filter(Boolean)); if (x) this.tell(x); },
  do(what) {
    const k = K.now(); if (!k) return; const S = steps(k.id), go = (i, end) => K.set({ i, n: end && i >= 0 ? full(S[i]) : 0, left: 0, open: "", end: i < 0 ? 0 : time() + S[i].m * 6e4 }), b = beat(S[k.i], k.n);
    /* 剛按完圖的最後一步，手指又多點一下，不要直接跳到下一張 */
    if (what === "next") { if (k.i >= 0 && b.word) { K.set({ n: k.n + 1, open: "" }); this.last = Date.now(); } else if (Date.now() - (this.last || 0) > 450) { this.last = 0; go(k.i + 1); } } if (what === "skip") go(k.i + 1); if (what === "prev") k.i >= 0 && b.pos ? K.set({ n: k.n - 1, open: "" }) : go(k.i - 1, true); if (what === "page") K.set({ open: S[k.i].show[3][0] }); if (what === "fold") K.set({ open: "" });
    if (what === "tap" && this.vis.tap) this.look === null ? K.set({ n: k.n + 1, open: "" }) : this.vis.tap(); if (what === "near") { this.look = null; this.sync(); } if (what === "jump") go(this.look); if (what === "shot") matchMedia("(hover:hover)").matches ? $("shot2").click() : Scan.open({ file: $("shot2"), keep: "掛上去", use: r => this.put(r) }); if (what === "plate") this.plate();
    if (what === "ask") { const f = $("desk").querySelector("footer"); f.innerHTML = `<div class="ask" role="alertdialog" aria-label="下課"><p>大螢幕會關掉。${theme(k.id).kid ? `${them(theme(k.id))}回家還能玩，${home(k)}。` : ""}</p><div class="act"><button type="button" class="sub" data-do="stay">還沒</button><button type="button" class="main" data-do="shut">下課</button></div></div>`; f.querySelector(".main").focus(); }
    if (what === "stay") { this.at = null; this.sync(); } if (what === "shut") { const id = k.id, t = theme(id); if (k.i >= 0) ended(t); location.hash = "c" + id; K.close(); }
  },
  bind() { this.ok = 1; $("desk").addEventListener("click", e => { const t = e.target.closest("[data-take]"); if (t) return K.take(+t.dataset.take); const d = e.target.closest(".deck [data-s]"); if (d) { this.look = +d.dataset.s; return this.sync(); } const b = e.target.closest("[data-do]"); if (b) this.do(b.dataset.do); }); $("shot2").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) this.shot(f); }); }
};
