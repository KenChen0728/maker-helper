/* 上課模式和講桌。
   上課模式＝大螢幕：左邊一張圖，右邊一句話，上面剩幾分鐘。鍵盤和簡報筆都能翻頁。
   講桌＝老師的手機：看得到大螢幕現在的樣子，加上只給老師看的提醒；在這裡換頁、點圖、拍照，大螢幕跟著動。 */
import { PLAN } from "./plan.js?v=2026.12.23.2";
import { VIS, HINT } from "./vis.js?v=2026.12.23.2";
import { theme, night, ended } from "./courses.js?v=2026.12.23.2";
import { pane, flat } from "./art.js?v=2026.12.23.2";
import { readPhoto } from "./photo.js?v=2026.12.23.2";
import { toPart, plateMin } from "./part.js?v=2026.12.23.2";
import { qr } from "./qr.js?v=2026.12.23.2";
import { signed, save } from "./teacher.js?v=2026.12.23.2";
import { time, state as store } from "./store.js?v=2026.12.23.2";
import * as K from "./klass.js?v=2026.12.23.2";

/* 孩子的號碼用到哪一天 */
const home = k => { const l = K.lent(k.id); return l ? `用到${night(l.till)}` : ""; };
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clock = s => s <= 0 ? "時間到" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/* 把一段的圖放進 box，回傳 { tap, paint } */
function mount(box, step, c) { box.className = "vis " + step.show[2]; box.innerHTML = ""; const tap = VIS[step.show[2]](box, c); return { tap: typeof tap === "function" ? tap : null, paint: tap && tap.paint }; }

/* 幾片就分成幾盤：5 片以內一盤，再多就平均分給兩台機器；一盤最多放 16 片 */
const MACHINES = 2, dishes = n => n <= 5 ? 1 : Math.max(MACHINES, Math.ceil(n / 16)), many = n => n === 1 ? "一盤" : n === 2 ? "兩盤" : `${n} 盤`;
/* 存成一盤一盤的列印檔。回傳一句話；沒存成就是空的 */
async function plates() {
  const P = K.cuts().filter(Boolean), d = dishes(P.length), { plate } = await import("./room.js?v=2026.12.23.2"), sets = Array.from({ length: d }, (_, i) => P.filter((_, j) => j % d === i)); if (!P.length || !await save("paper-cuts.zip", sets.map((s, i) => [`plate-${i + 1}.stl`, new Uint8Array(plate(s))]))) return "";
  const m = Math.max(...sets.map(plateMin)); return `存好了，${many(d)}。粗估一盤 ${m} 分鐘` + (m <= 45 ? "。" : m <= 66 ? "，怕印不完，切片時把高度改成 1.6 公釐。" : "，課上印不完，先印一半，其他下課後再印。");
}

/* ==================== 大螢幕 ==================== */
export const Show = {
  run: 0, own: null,
  /* who：home＝老師自己的電腦直接放；screen＝基地的大螢幕，輸入號碼進來的 */
  enter(id, who, room) { if (!this.ok) this.bind(); this.id = id; this.who = who; this.room = room; this.at = this.tapped = null; const t = theme(id); this.key = t.plan; this.own = null; const b = $("shB"); b.hidden = who === "screen"; b.textContent = "‹ " + t.name; b.href = "#c" + id; $("show").className = "v show " + (this.key === "beast" ? "dusk" : "day"); this.sync(); clearInterval(this.tm); this.tm = setInterval(() => this.time(), 500); },
  leave() { this.run++; this.at = null; clearInterval(this.tm); document.body.classList.remove("blackout"); },
  /* 現在上到哪：教室開著就跟著教室；沒開就自己記 */
  get live() { const k = K.now(); return k && k.id === this.id ? k : null; },
  get st() { const k = this.live; if (k && (!this.own || this.own.from !== k)) this.own = null; return this.own || k || (this.own = this.fresh(0)); },
  fresh(i) { return { i, n: 0, left: 0, end: time() + PLAN[this.key].steps[i].m * 6e4 }; },
  change(p) { const k = this.live; if (k && signed.ok) K.set(p); else { this.own = { ...this.st, ...p, from: k }; this.sync(); } },
  go(i) { const S = PLAN[this.key].steps; if (i < 0) return; if (i >= S.length) { if (!this.live) location.hash = signed.ok ? "c" + this.id : "door"; return; } this.change({ i, n: 0, left: 0, end: time() + S[i].m * 6e4 }); },
  sync() {
    const s = this.st, S = PLAN[this.key].steps, t = theme(this.id); if (this.at !== s.i) {
      this.at = s.i; this.tapped = s.n; const run = ++this.run; document.body.classList.remove("blackout"); $("show").classList.toggle("open", s.i < 0); $("show").classList.toggle("full", s.i >= 0 && S[s.i].show[2] === "wall");
      if (s.i < 0) { // 還沒開始：大家照著號碼進來
        const k = this.live; $("shV").className = "vis join"; $("shV").innerHTML = `<div class="code">${qr("j" + k.kid)}</div>`; $("shH").textContent = t.name; $("shP").innerHTML = `打開創客小幫手，輸入<b class="num4">${k.kid}</b>`; $("shG").hidden = true; this.vis = {};
      } else {
        const d = S[s.i].show, alive = () => this.run === run; $("shH").textContent = d[0]; $("shP").textContent = d[1]; $("shG").hidden = !d[3]; $("shG").removeAttribute("role"); if (d[3]) { $("shG").textContent = d[3][1]; $("shG").href = "#" + d[3][0]; }
        this.vis = mount($("shV"), S[s.i], { alive, say: (x, n) => { $("shP").textContent = x || d[1]; if (S[s.i].photo) { const g = $("shG"); g.hidden = !n; g.textContent = "列印檔存到這台電腦"; g.removeAttribute("href"); g.setAttribute("role", "button"); g.tabIndex = 0; } }, done: on => { $("shH").textContent = on && d[4] ? d[4] : d[0]; }, cuts: K.cuts, room: this.room, lean: matchMedia("(min-width:840px) and (min-height:480px) and (orientation:landscape)").matches });
      }
      $("shPrev").hidden = s.i < 1; $("shNext").hidden = s.i < 0 && this.who === "screen"; $("shNext").textContent = s.i < 0 ? "開始" : s.i < S.length - 1 ? "下一段" : "下課"; if (s.i === S.length - 1 && this.live) $("shNext").hidden = true;
      $("shR").innerHTML = S.map((x, j) => `<button type="button" data-j="${j}" ${j === s.i ? 'aria-current="step"' : ""} aria-label="${x.h}，${x.m} 分鐘" style="left:${x.t / 1.2}%;width:${x.m / 1.2}%"><i></i></button>`).join("");
    } else if (this.tapped !== s.n) { this.tapped = s.n; if (this.vis.tap) this.vis.tap(); }
    if (this.vis.paint) this.vis.paint(); this.time();
  },
  time() { const s = this.st, b = $("shT"); b.hidden = s.i < 0; const l = K.left(s); b.textContent = s.end ? clock(l) : clock(l) + "　停"; b.classList.toggle("over", l <= 0); const h = $("shV").querySelector("[data-clock]"); if (h) h.textContent = clock(l); },
  pause() { const s = this.st; this.change(s.end ? { left: Math.max(0, K.left(s)), end: 0 } : { end: time() + s.left * 1000 }); },
  tap() { if (this.vis.tap) this.change({ n: this.st.n + 1 }); },
  bind() {
    this.ok = 1; $("shNext").addEventListener("click", () => this.go(this.st.i + 1)); $("shPrev").addEventListener("click", () => this.go(this.st.i - 1)); $("shT").addEventListener("click", () => this.pause()); $("shG").addEventListener("click", async e => { const g = $("shG"); if (g.getAttribute("role") !== "button") return; e.preventDefault(); g.textContent = await plates() ? "存好了，解壓縮就能印" : "沒有存成，再按一次"; }); $("shG").addEventListener("keydown", e => { if (e.key === "Enter" && $("shG").getAttribute("role") === "button") $("shG").click(); }); $("shV").addEventListener("click", () => this.tap()); $("shR").addEventListener("click", e => { const b = e.target.closest("[data-j]"); if (b) this.go(+b.dataset.j); });
    document.addEventListener("click", e => { if (document.body.classList.contains("blackout") && !$("shV").contains(e.target)) { e.preventDefault(); e.stopPropagation(); this.tap(); } }, true);
    addEventListener("keydown", e => { if ($("show").hidden) return; const k = e.key; if (["ArrowRight", "PageDown"].includes(k) || (k === " " && !/BUTTON|A/.test(e.target.tagName))) { e.preventDefault(); if (this.st.i < PLAN[this.key].steps.length - 1) this.go(this.st.i + 1); } else if (["ArrowLeft", "PageUp"].includes(k)) { e.preventDefault(); if (this.st.i > 0) this.go(this.st.i - 1); } else if (k === "Escape" && this.who !== "screen") location.hash = "c" + this.id; });
  }
};

/* ==================== 講桌：老師的手機 ==================== */
export const Desk = {
  run: 0,
  enter(room) { this.room = room; this.at = null; const k = K.now(); if (!k) return location.hash = "home"; if (!this.ok) this.bind(); this.sync(); clearInterval(this.tm); this.tm = setInterval(() => this.time(), 500); },
  leave() { this.run++; this.at = null; clearInterval(this.tm); },
  sync() {
    const k = K.now(), el = $("desk"); if (!k) return; const t = theme(k.id), S = PLAN[k.key].steps, s = S[k.i]; el.className = "v desk " + (k.key === "beast" ? "dusk" : "day");
    if (this.at !== k.i) {
      this.at = k.i; this.tapped = k.n; const run = ++this.run, ids = `<p class="ids"><span>孩子<b>${k.kid}</b></span><span>大螢幕<b>${k.big}</b></span></p>`, last = k.i === S.length - 1;
      el.innerHTML = s ? `<header><a class="back" href="#c${k.id}">‹ ${esc(t.name)}</a><button type="button" class="clock" data-do="pause" aria-label="按一下暫停"></button></header>
        ${s.photo ? `<div class="see"><span class="vis"></span></div>` : `<button type="button" class="see" data-do="tap" aria-label="大螢幕現在的畫面"><span class="vis"></span></button>`}<p class="hint"></p>
        <div class="notes"><h1 tabindex="-1">${s.h}</h1><p class="d">${s.d}</p>${s.big || s.small ? `<div class="pair">${s.big ? `<p><b>大的</b>${s.big}</p>` : ""}${s.small ? `<p><b>小的</b>${s.small}</p>` : ""}</div>` : ""}${s.photo ? `<div class="snap"><p role="status"></p></div>` : ""}</div>
        <footer>${ids}<div class="act"><button type="button" class="sub" data-do="prev">${k.i ? "上一段" : "回到號碼"}</button>${s.photo ? `<button type="button" class="sub" data-do="next">下一段</button><button type="button" class="main" data-do="shot">拍一張</button>` : `<button type="button" class="main" data-do="${last ? "ask" : "next"}">${last ? "下課" : "下一段"}</button>`}</div></footer>`
        : `<header><a class="back" href="#c${k.id}">‹ ${esc(t.name)}</a><button type="button" class="sub" data-do="ask">關教室</button></header>
        <div class="notes lobby"><h1 tabindex="-1">教室開了</h1><p class="d">在他們的電腦打開創客小幫手，輸入號碼就進來，不用登入。</p><dl><div><dt>孩子的電腦</dt><dd>${k.kid}</dd><dt class="till">${home(k)}</dt></div><div><dt>接大螢幕的電腦</dt><dd>${k.big}</dd><dt class="till">按下課就關掉</dt></div></dl><p class="d">換頁、點圖都在這支手機上按，大螢幕會跟著動。</p></div>
        <footer><div class="act"><button type="button" class="main" data-do="next">開始第一段</button></div></footer>`;
      if (s) { const box = el.querySelector(".vis"), alive = () => this.run === run, hint = el.querySelector(".hint"), base = s.photo ? "拍好的會掛在這裡，點一片可以拿掉重拍" : HINT[s.show[2]] ? `點圖，大螢幕會${HINT[s.show[2]]}` : "大螢幕現在的畫面"; hint.textContent = base; this.vis = mount(box, s, { alive, small: true, say: x => { hint.textContent = s.photo ? base : x || base; }, done: () => { }, cuts: K.cuts, room: this.room }); }
      if (s && s.photo) this.photos(); scrollTo(0, 0);
    } else if (s && this.tapped !== k.n) { this.tapped = k.n; if (this.vis.tap) this.vis.tap(); }
    if (s && this.vis.paint) { this.vis.paint(); this.photos(); } this.time();
  },
  time() { const k = K.now(), b = $("desk").querySelector(".clock"); if (!k || !b) return; const l = K.left(k); b.textContent = clock(l) + (k.end ? "" : "　停"); b.classList.toggle("over", l <= 0); const h = $("desk").querySelector("[data-clock]"); if (h) h.textContent = clock(l); },
  /* 拍幾片了，按鈕就寫什麼 */
  photos() {
    const box = $("desk").querySelector(".snap"); if (!box) return; const n = K.cuts().filter(Boolean).length, m = $("desk").querySelector(".act .main"); m.textContent = n ? `拍第 ${n + 1} 張` : "拍一張";
    let b = box.querySelector(".sub"); if (n && !b) { b = document.createElement("button"); b.type = "button"; b.className = "sub"; b.dataset.do = "plate"; box.append(b); } if (b) { if (n) b.textContent = `拍完了，存成${many(dishes(n))}`; else b.remove(); }
  },
  tell(x) { const p = $("desk").querySelector(".snap [role=status]"); if (p) p.textContent = x; },
  async shot(file) { this.tell("正在看照片"); let r; try { r = await readPhoto(file); } catch { r = { why: "none" }; } if (!r.F) return this.tell(r.why === "edge" ? "紙要整張拍進去，四邊留一點空白，再拍一次。" : "找不到剪紙。放在顏色不一樣的素色紙上，從正上方再拍一次。"); const C = K.cuts(), gap = C.findIndex(p => !p), i = gap < 0 ? C.length : gap; if (i >= K.MANY) return this.tell(`一次最多 ${K.MANY} 片，先存成列印檔，再拿掉幾片。`); K.hang(i, toPart(r.F)); this.tell(`第 ${i + 1} 片掛上去了，看一下形狀對不對。`); },
  async plate() { this.tell(await plates() || "沒有存成，再按一次。"); },
  do(what) {
    const k = K.now(); if (!k) return; const S = PLAN[k.key].steps, go = i => K.set({ i, n: 0, left: 0, end: i < 0 ? 0 : time() + S[i].m * 6e4 });
    if (what === "next") go(k.i + 1); if (what === "prev") go(k.i - 1); if (what === "tap" && this.vis.tap) K.set({ n: k.n + 1 }); if (what === "pause") K.set(k.end ? { left: Math.max(0, K.left(k)), end: 0 } : { end: time() + k.left * 1000 }); if (what === "shot") $("shot2").click(); if (what === "plate") this.plate();
    if (what === "ask") { const f = $("desk").querySelector("footer"); f.innerHTML = `<div class="ask" role="alertdialog" aria-label="下課"><p>大螢幕會關掉。孩子回家還能玩，${home(k)}。</p><div class="act"><button type="button" class="sub" data-do="stay">還沒</button><button type="button" class="main" data-do="shut">下課</button></div></div>`; f.querySelector(".main").focus(); }
    if (what === "stay") { this.at = null; this.sync(); } if (what === "shut") { const id = k.id, t = theme(id); if (k.i >= 0) ended(t); location.hash = "c" + id; K.close(); }
  },
  bind() { this.ok = 1; $("desk").addEventListener("click", e => { const t = e.target.closest("[data-take]"); if (t) return K.take(+t.dataset.take); const b = e.target.closest("[data-do]"); if (b) this.do(b.dataset.do); }); $("shot2").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) this.shot(f); }); }
};
