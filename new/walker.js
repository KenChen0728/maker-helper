/* 會走的機器：先挑一台已經會走的，換一個孔，馬上看到哪裡不一樣；再照著組。
   給大學生和國高中：每一格都能換，換了什麼、差多少、為什麼走不動，都用算的（linkage.js）。
   國小那一堂用的是 stroll.js：大架構固定，只換四格。
   三個畫面：挑一台（rack）、改改看（lab）、照著組（brick.js，有立體圖，可以拆開看）。組好直接連主機，讓它走 5 圈（link.js）。 */
import { BEAM, STUFF, START, LEGS, test, tips, shift, legTo, parts, rodOf, bolts } from "./linkage.js?v=2026.12.30.11";
import { Bench, beam, line, nick } from "./bench.js?v=2026.12.30.11";
import { steps, code, tags } from "./kit.js?v=2026.12.30.11";
import { Line, LINK } from "./link.js?v=2026.12.30.11";

/* 寫程式那一頁：學生改過的程式記在 MINE；主機回報的錯，找出是第幾行，再換成看得懂的話 */
const MINE = "mh-walk-code", WRONG = /^Traceback|^\w*(Error|Exception|Interrupt)\b/, HINT = [[/^IndentationError/, "縮排不對。同一段要縮一樣多（四個空格），冒號的下一行要多縮一層。"], [/^SyntaxError/, "寫法主機看不懂。看這一行和上一行：括號有沒有成對、冒號有沒有少、引號有沒有關。"], [/^NameError/, "有一個名字主機不認得。多半是打錯字，或還沒設定就拿來用。"], [/^AttributeError/, "沒有這個功能。檢查「點」後面那個字的拼法。"], [/^TypeError/, "給的東西不對：少給、多給，或該給數字的地方給了別的。"], [/^ValueError/, "給的數字或選項不能用。"], [/^ZeroDivisionError/, "除以 0 了。"], [/^ImportError/, "import 後面的名字打錯了，或主機沒有這個模組。"], [/^OSError/, "主機找不到那一個洞的零件。看線有沒有插緊，RIGHT、LEFT 的字母對不對。"]];
function wrong(log) {
  const at = log.map(t => /^Traceback/.test(t)).lastIndexOf(true), raw = log.slice(Math.max(0, at)), files = raw.filter(t => /line \d+/.test(t)), own = files.filter(t => /File "[^"]*(program|stdin|__main__|string)[^"]*"/i.test(t)), f = (own.length ? own : files).pop(), last = raw.filter(t => WRONG.test(t) && !/^Traceback/.test(t)).pop() || "";
  return { line: f ? +f.match(/line (\d+)/)[1] : 0, hint: (HINT.find(([r]) => r.test(last)) || [0, "看下面主機回報的字，最後一行寫的是原因。"])[1], raw };
}
const $ = id => document.getElementById(id), KEEP = "mh-lab", num = (v, n = 1) => (Math.round(v * 10 ** n) / 10 ** n).toFixed(n), cm = v => num(Math.abs(v) / 10), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const zee = d => d.leg === "Z", count = d => BEAM[d.leg].h.length, top = (d, i) => zee(d) ? count(d) - i : i + 1; // 從曲柄那一頭數來第幾孔
/* ---------- 可以換的七格 ----------
   v 現在是什麼；q 這一條在問什麼；w 換了多半會怎樣。w 是把 280 種走得動的組法各換一格，看變多還是變少，七成以上一樣才寫（walker/effect.mjs） */
const ROWS = {
  r: { n: "曲柄", v: d => d.r === 1 ? "直接插馬達" : "加一根 5 孔棍", q: "曲柄要多長", w: "曲柄越長，腳跨得越遠，身體也越晃。" },
  leg: { n: "腳", v: d => zee(d) ? d.f > 0 ? "黑色雙彎棍" : "雙彎棍，反著裝" : BEAM[d.leg].n, q: "腳用哪一根棍子", w: "直的棍子越長，通常走得越遠，也比較晃。" },
  a: { n: "曲柄插在", v: d => `腳的第 ${top(d, d.a)} 孔`, q: "曲柄插在腳的第幾孔", w: "越靠近腳尖，多半越不晃。" },
  b: { n: "膝蓋插在", v: d => `腳的第 ${top(d, d.b)} 孔`, q: "膝蓋插在腳的第幾孔", w: "越靠近腳尖，腳多半抬得越高，也比較晃。" },
  l: { n: "短棍", v: d => `${BEAM[rodOf(d)].n}，第 ${d.l + 1} 孔`, q: "短棍的第幾孔接膝蓋", w: "越長，多半越不晃。" },
  gx: { n: "支點插在", v: d => `長軌從外面數第 ${8 - d.gx} 孔`, q: "支點插在長軌的第幾孔", w: "越往外，四隻腳站得越開，步伐也越小。" },
  gy: { n: "長軌鎖在", v: d => `主機從下面數第 ${d.gy - 1} 排`, q: "長軌鎖在主機的第幾排孔", w: "高一排，多半走得比較短，也比較晃。" }
}, KEYS = Object.keys(ROWS);
const GOAL = { fast: ["走更遠", o => o.per, 0, 130], calm: ["更穩", o => 26 - o.sway, 0, 26], high: ["腳抬更高", o => o.lift, 0, 40] };
/* 走不了的原因，一句話 */
const WHY = {
  stuck: o => { const d = o.d, H = BEAM[d.leg].h, m = Math.hypot(H[d.a][0] - H[d.b][0], H[d.a][1] - H[d.b][1]), G = Math.hypot(d.gx, d.gy); return ["轉不過去", `轉到這裡，${G + d.r > d.l + m || m > d.l ? "短棍太短，拉不到膝蓋" : "短棍太長，被頂住了"}。`]; },
  hit: o => ["會撞到", `${nick(o.T.hit.who[0])}和${nick(o.T.hit.who[1])}在同一層，轉到這裡會卡住。`], low: () => ["不是腳尖在踩", "轉到這裡，紅圈的地方比腳尖還低，會先碰到桌面。"], tight: () => ["夾太緊", "膝蓋的地方快折平了，馬達推不動。"], fall: () => ["會倒", "重心跑到四隻腳圍起來的框外面。"],
  belly: () => ["肚子會磨到桌面", "腳撐得不夠高，馬達底下會碰到。"], plug: () => ["線沒地方插", "六個插座都在腳會掃到的地方。"], bolt: () => ["長軌鎖不牢", "這一孔要留著，把長軌鎖在主機上。"], cross: () => ["插銷不會轉", "這一孔是十字的，插銷在裡面轉不動。"]
}, SHORT = { stuck: "卡住", hit: "會撞", low: "碰地", tight: "太緊", fall: "會倒", belly: "磨底", plug: "擋線", bolt: "要鎖", cross: "十字" };

/* ---------- 每一條有哪些可以選 ---------- */
function choices(d, k) {
  const B = BEAM[d.leg], n = B.h.length, put = (o, x) => ({ d: same({ ...d, ...o }, d) ? d : { ...d, ...o }, ...x });
  if (k === "r") return [1, 2].map(r => put({ r }, { t: ROWS.r.v({ ...d, r }) })); if (k === "leg") return LEGS.map(([g, f]) => { const e = legTo(d, g, f); return { d: same(e, d) ? d : e, t: g === "Z" ? f > 0 ? "雙彎棍" : "反著裝" : g + " 孔", leg: g, f }; }); if (k === "gy") return [2, 3].map(gy => put({ gy }, { t: `從下面數第 ${gy - 1} 排` }));
  if (k === "l") return Array.from({ length: 15 }, (_, i) => i < 2 ? { t: i + 1, off: true, pin: i === 0 ? "支點" : "" } : put({ l: i }, { t: i + 1 })); if (k === "gx") return Array.from({ length: 15 }, (_, i) => { const x = i - 7, g = Math.abs(x); return g < 3 ? { t: "", off: true, pin: x === 0 ? "馬達" : bolts(d).includes(x) ? "鎖主機" : "", bare: true } : put({ gx: g }, { t: 8 - g }); });
  const L = Array.from({ length: n }, (_, i) => zee(d) ? n - 1 - i : i), other = k === "a" ? d.b : d.a; return L.map(i => i === d.c ? { t: "", off: true, pin: "腳尖" } : i === other ? { t: top(d, i), off: true, pin: k === "a" ? "膝蓋" : "曲柄" } : put({ [k]: i }, { t: top(d, i) }));
}
/* 零件的小圖：棍子照孔數畫，插銷照長短和顏色畫 */
const PIN = { b2: `<rect x=".1" y="-.3" width="1.9" height=".6" rx=".12" fill="#20292f"/><path d="M1.050 -.420v.840M.400 0h.500M1.250 0h.500" stroke="#5d6c75" stroke-width=".100"/>`, b3: `<rect x=".1" y="-.3" width="2.9" height=".6" rx=".12" fill="#3f86c9"/><path d="M1.050 -.420v.840M1.250 0h1.500" stroke="#8fc0e6" stroke-width=".100"/>`, tan: `<rect x=".1" y="-.3" width="1" height=".6" rx=".12" fill="#cdb98c"/><rect x="1.050" y="-.120" width=".950" height=".240" fill="#b39d6c"/><path d="M1.050 -.420v.840" stroke="#8d7a4e" stroke-width=".100"/>` };
const photo = q => q.beam ? (() => { const B = BEAM[q.k], z = q.k === "Z"; return `<svg viewBox="-.600 ${z ? -.6 : -.6} ${z ? 9.2 : +q.k + .2} ${z ? 5.2 : 1.2}" style="width:${z ? 62 : ((+q.k + .2) * 6.6).toFixed(0)}px" aria-hidden="true">${beam(B.h, B.c, B.x)}</svg>`; })() : `<svg viewBox="0 -.500 ${q.k === "b3" ? 3.1 : 2.1} 1" style="width:${q.k === "b3" ? 42 : 29}px" aria-hidden="true">${PIN[q.k]}</svg>`;
const named = ([k, n]) => ({ k, c: n, beam: !!BEAM[k], n: BEAM[k] ? BEAM[k].n : STUFF[k][0] });

export const Lab = {
  enter() { if (!this.ok) this.bind(); this.on = true; Line.kind = { flip: "mh-flip-", ways: 4 }; Line.on = (e, x) => this.hear(e, x); Line.ready(); if (!this.S) this.load(); this.screen(this.S.d ? this.S.at : "rack", true); },
  leave() { this.on = false; for (const m of this.minis || []) m.stop(); if (this.bench) this.bench.stop(); if (this.brick) this.brick.stop(); Line.on = () => { }; if (Line.hub && Line.hub.running) Line.stop(); },
  load() { let s = null; try { s = JSON.parse(sessionStorage.getItem(KEEP)); } catch { } this.S = s && s.d && BEAM[s.d.leg] ? s : { d: null, row: "b", goal: "fast", many: false, back: [], at: "rack" }; },
  save() { try { const { d, base, name, row, goal, many, at, step, solid } = this.S; sessionStorage.setItem(KEEP, JSON.stringify({ d, base, name, row, goal, many, at, step, solid, back: this.S.back.slice(-12) })); } catch { } },
  bind() {
    this.ok = true; $("wmB").addEventListener("click", e => { if (this.S.at === "rack") return; e.preventDefault(); this.screen("rack"); });
    $("wmT").addEventListener("click", e => { const b = e.target.closest("[data-at]"); if (b) this.screen(b.dataset.at); });
    $("wmP").addEventListener("click", e => { if (e.target.closest("#wmC")) return this.screen("lab"); const b = e.target.closest("[data-i]"); if (b) this.pick(+b.dataset.i); });
    $("wmA").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const D = b.dataset; if (D.row) this.row(D.row); else if (D.step) this.turnTo(+D.step); else if (D.goal) this.ask(D.goal); else if (D.do) this[D.do](); });
    $("wm3T").addEventListener("click", () => { if (this.S.at === "build") return this.open3(); this.S.solid = !this.S.solid; this.scene(); this.save(); }); const H = $("wmH"); H.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b) this[b.dataset.do](b.dataset.by); });
    /* 棍子上的孔：點一下，或按住滑過去 */
    const at = e => { const L = [...H.querySelectorAll(".hole")], b = L.find(b => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX < r.right; }); return b && !b.disabled ? +b.dataset.i : -1; }; let drag = null;
    H.addEventListener("pointerdown", e => { if (!e.target.closest(".holes")) return; drag = { id: e.pointerId, x: e.clientX, i: -1 }; });
    H.addEventListener("pointermove", e => { if (!drag || e.pointerId !== drag.id || Math.abs(e.clientX - drag.x) < 8 && drag.i < 0) return; const i = at(e); if (i > -1 && i !== drag.i) { drag.i = i; this.take(i, true); } });
    for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { if (drag && drag.i > -1) this.settle(); drag = null; }); H.addEventListener("click", e => { const b = e.target.closest(".hole"); if (b && !b.disabled) this.take(+b.dataset.i); });
    H.addEventListener("keydown", e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by && e.target.closest(".hole")) { e.preventDefault(); this.nudge(by, true); } });
  },
  /* ---------- 三個畫面 ---------- */
  screen(at, first) {
    const S = this.S; S.at = at; const rack = at === "rack", el = $("walker"); el.dataset.at = at; $("wmP").hidden = !rack; $("wmT").hidden = rack; $("wmL").hidden = rack || at === "code"; $("wmK").hidden = at !== "code"; if (at !== "code" && this.wrote && Line.hub && Line.hub.running) Line.stop(); $("wmB").textContent = rack ? $("wmB").dataset.out : "‹ 換一台"; $("wmN").hidden = rack; for (const b of $("wmT").children) b.setAttribute("aria-selected", b.dataset.at === at);
    if (this.bench) this.bench.stop(); if (this.brick) this.brick.stop(); for (const m of this.minis || []) rack ? m.play() : m.stop(); if (rack) { this.rack(); return scrollTo(0, 0); } if (!first) scrollTo(0, 0);
    if (at === "code") this.coder(); else if (at === "build") this.build(); else this.lab(); this.save();
  },
  rack() {
    const S = this.S, more = $("wmC"), on = !!S.d && KEYS.some(k => !same(S.d[k], START[S.base].d[k])); if (more) { more.hidden = !on; more.textContent = `接著改剛剛那台「${S.name}」`; } if (this.minis) return; $("wmP").innerHTML = `<header><h1 tabindex="-1">先挑一台會走的</h1><p>四台都走得動，一箱零件就組得起來。挑好再改成你要的。</p><button type="button" class="sub" id="wmC" ${on ? "" : "hidden"}>${on ? `接著改剛剛那台「${S.name}」` : ""}</button></header><ul>${START.map((s, i) => { const o = test(s.d); return `<li><button type="button" data-i="${i}"><span class="stall"></span><b>${s.n}</b><span class="t">${s.p}<em>一圈走 ${cm(o.per)} 公分</em></span></button></li>`; }).join("")}</ul>`;
    this.minis = [...$("wmP").querySelectorAll(".stall")].map((e, i) => { const m = new Bench(e, { mini: true }); m.set(test(START[i].d)); m.u = i * .17; m.speed = .8; m.play(); return m; });
  },
  pick(i) { const s = START[i]; Object.assign(this.S, { d: { ...s.d }, base: i, name: s.n, back: [], row: "b", step: 0 }); this.was = null; this.look = null; this.said = ""; this.screen("lab"); },
  /* ---------- 改改看 ---------- */
  lab() {
    $("wmL").className = "lab"; if (!this.bench) this.bench = new Bench($("wmS"), { pick: k => this.row(k) }); this.draw(true);
  },
  /* 現在畫面上的是哪一台：先看看的，或真的換上去的 */
  get d() { return this.look ? this.look.d : this.S.d; },
  draw(fresh) {
    const S = this.S, o = this.o = test(this.d), prev = this.look ? test(S.d) : this.was ? test(this.was) : null; this.before = prev && !same(prev.d, o.d) ? prev : null; this.bench.set(o, this.before, fresh ? "" : this.hot || ""); this.bench.mark(S.row); this.hot = ""; this.scene();
    const n = KEYS.filter(k => !same(S.d[k], START[S.base].d[k])).length; $("wmN").innerHTML = `<b>${S.name}</b>${n ? `<span>改過 ${n} 格</span>` : ""}`; this.side(); this.strip(); this.save();
  },
  /* 從旁邊看，或立體的。走不了的一律從旁邊看，才看得到卡在哪裡 */
  async scene() { const S = this.S, deep = S.solid && this.o.ok, run = this.turnNo = (this.turnNo || 0) + 1; if (deep) { const b = await this.solid(); if (run !== this.turnNo || S.at !== "lab" || !this.on) return; if (!b) { S.solid = false; return this.scene(); } } $("wmS").hidden = !!deep; $("wm3D").hidden = !deep; $("wm3T").textContent = deep ? "從旁邊看" : "立體的"; $("wm3T").hidden = !this.o.ok || this.flat3; if (deep) { this.bench.stop(); this.brick.fit(); this.brick.set(this.o); this.brick.goal = null; this.brick.walk(); } else { if (this.brick) this.brick.stop(); this.bench.play(); } },
  async solid() { if (!this.brick && !this.flat3) try { const { Brick } = await import("./brick.js?v=2026.12.30.11"); this.brick = this.brick || new Brick($("wm3D")); } catch { this.flat3 = true; } return this.brick; },
  /* ---------- 照著組 ---------- */
  async build() {
    const S = this.S, o = this.o = test(S.d); this.look = null; this.open = false; $("wmL").className = "lab kitting"; $("wm3T").hidden = true; const n = KEYS.filter(k => !same(S.d[k], START[S.base].d[k])).length; $("wmN").innerHTML = `<b>${S.name}</b>${n ? `<span>改過 ${n} 格</span>` : ""}`;
    if (!o.ok) { $("wmS").hidden = false; $("wm3D").hidden = true; if (!this.bench) this.bench = new Bench($("wmS"), { pick: k => this.row(k) }); this.bench.set(o); this.bench.play(); $("wmA").innerHTML = ""; $("wmH").innerHTML = `<header><h2>這一台還走不動</h2></header><p class="doit">${WHY[o.why](o)[1]}先改到走得動，再照著組。</p><footer><button type="button" class="main" data-do="fixit">回去改</button></footer>`; return; }
    this.book = steps(o); S.step = Math.min(S.step || 0, this.book.length - 1); $("wmS").hidden = true; $("wm3D").hidden = false; this.page(true); const b = await this.solid(); if (S.at !== "build" || !this.on) return; if (b) { b.fit(); b.set(o); b.step(this.book, S.step, true); $("wm3T").hidden = false; $("wm3T").textContent = "拆開看"; } else { $("wmS").hidden = false; $("wm3D").hidden = true; if (!this.bench) this.bench = new Bench($("wmS"), { pick: k => this.row(k) }); this.bench.set(o); this.bench.play(); }
  },
  fixit() { this.screen("lab"); },
  /* 拆開看：每一種零件標名字；再按一次裝回去 */
  open3() { this.open = !this.open; $("wm3T").textContent = this.open ? "裝回去" : "拆開看"; if (this.open) this.brick.explode(true, tags(this.o)); else this.brick.step(this.book, this.S.step, true); },
  /* ---------- 連主機，走 5 圈 ---------- */
  hear(e) { if (this.S.at === "code") return this.hubsaid(e); if (this.S.at !== "build" || !this.book || !this.book[this.S.step].go || e === "parts" && !this.fresh()) return; if (e === "stop" && this.ran) { this.ran = false; this.done5 = true; } if (Line.broke) this.done5 = false; this.drive(); },
  fresh() { const k = [Line.legs, Line.linked].join(); if (k === this.seen) return false; this.seen = k; return true; },
  /* 主按鈕現在是什麼、旁邊寫什麼 */
  drive() {
    const b = $("wmH").querySelector("[data-do=run5]"), box = $("wmX"); if (!b || !box) return; const run = Line.hub && Line.hub.running, none = Line.known && !Line.any, o = this.o, say = (h, p, t, more = "") => { box.innerHTML = `<h2>${h}</h2><p>${p}</p>${more}`; b.textContent = t; b.hidden = !t; };
    if (none) return say("要讓它走，請用電腦", "這台不能連樂高。用電腦或 Chromebook 的 Chrome 開同一頁，或複製下面的程式，貼到 SPIKE App。", ""); if (Line.busy) return say(Line.busy, Line.linked ? "很快，不用一秒。" : "跳出來的視窗，選你們的主機。", "");
    if (!Line.linked) return say(Line.fail ? "還沒連上" : "連上主機，直接走", Line.fail || "", LINK, `<div class="hubpic">${Line.guide()}</div>`); if (Line.legs < 2) return say(Line.legs ? "只找到一顆馬達" : "還沒找到馬達", "線要插到底，會聽到喀一聲。", "");
    if (run) return say("在走了", "看四隻腳有沒有輪流踩。", "停"); const [l, r] = Line.parts.legs.map(i => "ABCDEF"[i]), flip = `<button type="button" class="sub" data-do="other">左右相反，換過來</button>`; if (this.done5) return say("走完了，量量看", `電腦算的是 ${num(Math.abs(o.per) * 5 / 10, 0)} 公分，你們量到幾公分？`, "再走一次", flip);
    if (Line.broke) return say("程式停住了", "看馬達的線有沒有插緊，再按一次。", "走 5 圈");
    say("馬達找到了", `左邊 ${l}，右邊 ${r}。先把右邊的曲柄轉到前面、左邊的轉到後面，放在起跑線上。`, "走 5 圈");
  },
  async run5() { if (!Line.linked) return Line.link(); if (Line.hub.running) { this.ran = false; return Line.stop(); } this.done5 = false; this.ran = true; if (!await Line.run((p, turn) => { const L = p.legs.map(i => "ABCDEF"[i]); return code(this.o, 5, turn % 2 ? [L[1], L[0]] : L); }) && Line.linked) { this.ran = false; $("wmX").querySelector("p").textContent = "沒有傳成功，再按一次。"; } },
  other() { Line.flip(); this.done5 = false; this.drive(); },
  tocode() { this.screen("code"); },
  /* ---------- 寫程式：打開就是能跑的那一份，學生自己改，按一下傳進主機；主機說什麼、錯在第幾行，寫在旁邊 ---------- */
  made() { const p = Line.linked && Line.legs > 1 ? Line.parts.legs.map(i => "ABCDEF"[i]) : null; return p ? code(this.o, 5, Line.turn % 2 ? [p[1], p[0]] : p) : code(this.o); },
  coder() {
    const S = this.S, o = this.o = test(S.d), E = $("wmE"), n = KEYS.filter(k => !same(S.d[k], START[S.base].d[k])).length; $("wmN").innerHTML = `<b>${S.name}</b>${n ? `<span>改過 ${n} 格</span>` : ""}`;
    if (!this.typed) { this.typed = true; try { this.mine = sessionStorage.getItem(MINE); } catch { } const K = $("wmK");
      E.addEventListener("input", () => { this.mine = E.value; this.bad = 0; try { sessionStorage.setItem(MINE, this.mine); } catch { } this.gutter(); });
      E.addEventListener("scroll", () => { $("wmG").scrollTop = E.scrollTop; });
      E.addEventListener("keydown", e => { if (e.key === "Escape") return E.blur(); if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); E.setRangeText("    ", E.selectionStart, E.selectionEnd, "end"); E.dispatchEvent(new Event("input")); });
      K.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b) this[b.dataset.do](); }); }
    E.value = this.mine ?? this.made(); this.bad = 0; this.gutter(); this.hubsaid();
  },
  gutter() { const E = $("wmE"), n = E.value.split("\n").length; $("wmG").innerHTML = Array.from({ length: n }, (_, i) => i + 1 === this.bad ? `<b>${i + 1}</b>` : i + 1).join("\n"); $("wmG").scrollTop = E.scrollTop; $("wmK").querySelector("[data-do=reset]").hidden = this.mine == null; },
  reset() { this.mine = null; this.wrote = this.ended = false; try { sessionStorage.removeItem(MINE); } catch { } const E = $("wmE"); E.value = this.made(); this.bad = 0; this.gutter(); this.hubsaid(); },
  async copy() { const b = $("wmK").querySelector("[data-do=copy]"), E = $("wmE"); try { await navigator.clipboard.writeText(E.value); b.textContent = "複製好了"; } catch { E.select(); b.textContent = "選好了，長按複製"; } setTimeout(() => { b.textContent = "複製"; }, 2400); },
  async send() { if (!Line.linked) return Line.link(); if (Line.hub.running) return Line.stop(); const text = $("wmE").value; this.bad = 0; this.wrote = true; this.ended = false; this.gutter(); if (!await Line.run(() => text) && Line.linked) { this.wrote = false; this.hubsaid(); $("wmO").querySelector("p").textContent = "沒有傳成功，再按一次。"; } },
  /* 主機那邊現在怎麼了 */
  hubsaid(e) {
    if (e === "say" && !Line.broke) { if (this.soon) return; this.soon = requestAnimationFrame(() => { this.soon = 0; if (this.S.at === "code") this.hubsaid(); }); return; } if (e === "stop" && this.wrote && !Line.broke) this.ended = true; if (e === "gone") this.wrote = this.ended = false;
    const b = $("wmK").querySelector("[data-do=send]"), box = $("wmO"), E = $("wmE"), run = Line.hub && Line.hub.running, none = Line.known && !Line.any, esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;"), said = Line.log.filter(t => !WRONG.test(t) && !/^File /.test(t)).slice(-8), out = said.length ? `<h3>主機說</h3><pre>${esc(said.join("\n"))}</pre>` : "", say = (h, p, t, more = "") => { box.innerHTML = `<h2>${h}</h2><p>${p}</p>${more}`; b.textContent = t; b.hidden = !t; };
    if (!this.mine && !run && !Line.busy && E.value !== this.made()) { E.value = this.made(); this.gutter(); } // 連上以後，左右兩顆馬達插在哪，換成真的
    if (none) return say("這台不能連樂高", "用電腦或 Chromebook 的 Chrome 開同一頁。也可以改好按「複製」，貼到 SPIKE App 的 Python 專案。", ""); if (Line.busy) return say(Line.busy, Line.linked ? "很快，不用一秒。" : "跳出來的視窗，選你們的主機。", "");
    if (!Line.linked) return say(Line.fail ? "還沒連上" : "先連上主機", Line.fail || (this.mine == null ? "連上以後，程式裡 RIGHT、LEFT 的字母會自動換成你們插的那兩個洞。" : "連上以後，會告訴你馬達插在哪兩個洞。"), LINK, `<div class="hubpic">${Line.guide()}</div>`);
    if (run) return say("在跑了", "要它停，就按「停」。", "停", out);
    if (Line.broke && this.wrote) { const w = wrong(Line.log); if (w.line !== this.bad) { this.bad = w.line; this.gutter(); if (w.line) { const L = E.value.split("\n"), at = L.slice(0, w.line - 1).join("\n").length + (w.line > 1 ? 1 : 0); E.scrollTop = Math.max(0, (w.line - 4) * parseFloat(getComputedStyle(E).lineHeight)); try { E.setSelectionRange(at, at + (L[w.line - 1] || "").length); } catch { } } } return say(w.line ? `第 ${w.line} 行有錯` : "程式出錯，停住了", w.hint, "改好了，再傳一次", `<h3>主機回報</h3><pre class="err">${esc(w.raw.join("\n"))}</pre>${out}`); }
    const legs = Line.legs, [l, r] = legs > 1 ? Line.parts.legs.map(i => "ABCDEF"[i]) : [];
    const at = k => (E.value.match(new RegExp("^" + k + "\\s*=\\s*port\\.([A-F])", "m")) || [])[1], off = legs > 1 && this.mine != null && at("RIGHT") && at("LEFT") && [at("RIGHT"), at("LEFT")].sort().join() !== [l, r].sort().join(); // 改過程式以後才連上：字母不會自己換
    say(this.ended ? "跑完了" : legs > 1 ? "馬達找到了" : legs ? "只找到一顆馬達" : "還沒找到馬達", off ? `馬達插在 ${l} 和 ${r}，程式裡寫的是 ${at("LEFT")} 和 ${at("RIGHT")}。把 RIGHT、LEFT 那兩行改過來，或按「還原」。` : this.ended ? "改一個地方，再傳一次，看哪裡不一樣。" : legs > 1 ? `左邊 ${l}，右邊 ${r}。走之前先把右邊的曲柄轉到前面、左邊的轉到後面。` : "線要插到底，會聽到喀一聲。程式還是可以傳。", "傳進主機", out);
  },
  page(quiet) {
    this.open = false; $("wm3T").textContent = "拆開看"; const S = this.S, i = S.step, L = this.book, x = L[i], o = this.o, all = x.all, list = all ? o.parts.map(q => ({ ...q })) : Object.entries((x.take || []).reduce((m, [k, c]) => (m[k] = (m[k] || 0) + c, m), {})).map(named).sort((a, b) => b.beam - a.beam), over = o.boxes > 1;
    $("wmH").innerHTML = `<header><h2 tabindex="-1">${i ? `${i}. ` : ""}${x.h}</h2></header><p class="doit">${x.p}</p><footer>${i ? `<button type="button" class="sub" data-do="prev">上一步</button>` : `<span></span>`}${this.brick && !all && !x.go ? `<button type="button" class="sub" data-do="again">再裝一次</button>` : ""}${i < L.length - 1 ? `<button type="button" class="main" data-do="next">${i ? "下一步" : "開始組"}</button>` : `<button type="button" class="sub" data-do="fixit">再改改看</button><button type="button" class="main" data-do="run5"></button>`}</footer>`;
    $("wmA").innerHTML = `<section class="now"><h2>${all ? "全部的零件" : x.go ? "電腦算的，組好自己量量看" : list.length ? "這一步要拿" : "不用拿零件"}</h2>${x.go ? `<ul class="calc"><li><span>轉一圈走</span><b>${cm(o.per)} 公分</b></li><li><span>身體晃</span><b>${num(o.sway, 0)} 度</b></li></ul><div class="hubbox" id="wmX"></div><p class="d walkmore">走得動了，接下來可以自己改：<button type="button" class="sub" data-do="tocode">打開程式</button></p><ul class="walknext"><li>腳尖包一圈橡皮筋，會走更遠嗎？先猜，再量。</li><li>腳尖用插銷接一根 3 孔棍當腳掌，再量一次。轉一圈，看會不會卡到。</li></ul>` : `<ul class="bag">${list.map(q => `<li>${photo(q)}<span>${q.n}</span><b>${q.c}</b></li>`).join("")}</ul>`}${all ? `<p class="d">${over ? `要 ${o.boxes} 箱：${o.parts.filter(q => q.c > q.q).map(q => `${q.n}一箱只有 ${q.q} 根`).join("，")}。` : "還有主機 1 個、中的馬達 2 顆。一箱就夠。"}</p>` : ""}</section>
      <section class="pages"><h2>每一步</h2><ol>${L.map((y, j) => `<li><button type="button" data-step="${j}" ${j === i ? 'aria-current="step"' : ""}>${j ? `<i>${j}</i>` : "<i></i>"}${y.h}</button></li>`).join("")}</ol></section>`; const c = $("wmA").querySelector("[aria-current]"); if (c && matchMedia("(min-width:900px) and (min-height:480px)").matches) c.scrollIntoView({ block: "nearest" }); if (x.go) { this.done5 = this.ran = false; this.drive(); } if (!quiet) { const h = $("wmH").querySelector("h2"); if (h) h.focus({ preventScroll: true }); }
  },
  turnTo(i) { const L = this.book; if (!L || i < 0 || i >= L.length) return; this.S.step = i; this.page(); this.save(); if (this.brick) this.brick.step(L, i); }, next() { this.turnTo(this.S.step + 1); }, prev() { this.turnTo(this.S.step - 1); }, again() { if (this.brick) this.brick.again(); },
  /* 換上去。live＝手指還按著在滑，先不要記一步 */
  put(d, k, live) { const S = this.S; if (same(d, S.d)) return; this.look = null; if (!this.live) { this.live = S.d; S.back.push(S.d); } this.was = this.live; S.d = d; this.hot = k; this.told = k; if (!live) this.settle(); this.draw(); },
  settle() { this.live = null; },
  undo() { const S = this.S; if (this.look) { this.look = null; return this.draw(); } if (!S.back.length) return; const d = S.back.pop(); this.was = S.d; S.d = d; this.told = "back"; this.draw(); },
  row(k) { this.S.row = k; this.bench.mark(k); this.side(); this.strip(); this.save(); },
  take(i, live) { const c = this.L[i]; if (c && !c.off) this.put(c.d, this.S.row, live); },
  nudge(by, focus) { const L = this.L, i = L.findIndex(c => c.d === this.S.d); let j = i; do j += +by; while (L[j] && L[j].off); if (L[j]) { this.take(j); if (focus) { const b = $("wmH").querySelector(`[data-i="${j}"]`); if (b) b.focus(); } } },
  box() { this.S.many = !this.S.many; this.side(); this.strip(); this.save(); },
  /* ---------- 問它 ---------- */
  ask(g) { const S = this.S, again = S.goal === g && this.T && this.T.g === g && this.T.L.length > 1; if (again) this.T.i = (this.T.i + 1) % this.T.L.length; else this.T = { g, i: 0, key: JSON.stringify(S.d) + S.many, L: tips(S.d, g, S.many ? 99 : 1) }; S.goal = g; const t = this.T.L[this.T.i]; this.look = t ? { d: t.d, moves: t.moves, o: t.o } : null; if (t) { S.row = t.moves[0][0]; this.hot = S.row; } this.draw(); },
  yes() { const l = this.look; this.look = null; this.T = null; this.put(l.d, l.moves[0][0]); }, no() { this.look = null; this.T = null; this.draw(); },
  /* 一步改法用說的 */
  say([k, by], d) { const e = shift(d, k, by), go = by > 0; return { r: go ? "曲柄加一根 5 孔棍" : "拿掉曲柄的棍子，直接插馬達", leg: `腳換成${ROWS.leg.v(e || d)}`, a: `曲柄往${go ? "腳尖" : "上"}移一孔`, b: `膝蓋往${go ? "腳尖" : "上"}移一孔`, l: `短棍${go ? "加長" : "縮短"}一孔`, gx: `支點往${go ? "外" : "裡"}移一孔`, gy: `長軌往${go ? "上" : "下"}一排` }[k]; },
  /* 跟前一台比，差在哪裡 */
  diff(a, b) {
    if (!b.ok) return WHY[b.why](b)[1]; if (!a || !a.ok) return `走得動了，一圈走 ${cm(b.per)} 公分。`; const p = (b.per - a.per) / 10, s = b.sway - a.sway, h = (b.lift - a.lift) / 10, out = [Math.abs(p) < .15 ? "走的差不多遠" : `一圈${p > 0 ? "多" : "少"}走 ${num(Math.abs(p))} 公分`, Math.abs(s) < .8 ? "" : `${s > 0 ? "多" : "少"}晃 ${num(Math.abs(s), 0)} 度`, Math.abs(h) < .3 ? "" : `腳抬得${h > 0 ? "高" : "低"}一點`].filter(Boolean).join("，") + "。", R = o => { const Y = o.T.path.map(q => q[1]); return Math.max(...Y) - Math.min(...Y); }, r = R(b) - R(a);
    return out + (Math.abs(r) > .25 && Math.abs(s) >= .8 && r * s > 0 ? r > 0 ? "腳尖畫的圈變高了，所以比較晃。" : "腳尖畫的圈變扁了，所以比較穩。" : "");
  },
  /* ---------- 右邊：走得怎樣、想要什麼、換哪裡 ---------- */
  side() {
    const S = this.S, o = this.o, p = this.before && this.before.ok ? this.before : null, need = o.boxes, short = o.parts.filter(q => q.c > q.q), look = this.look, bar = (v, a, b) => Math.max(1.5, Math.min(100, (v - a) / (b - a) * 100)).toFixed(1);
    const read = (n, v, u, x, was, max) => `<li><span>${n}</span><b>${v}<small>${u}</small></b><i style="--w:${bar(x, 0, max)}%"><s></s>${was == null ? "" : `<u style="left:${bar(was, 0, max)}%"></u>`}</i></li>`, steady = o.edge > 30 ? "很穩" : o.edge > 18 ? "還可以" : "容易倒";
    const good = o.ok ? `<ul class="read">${read("一圈走", cm(o.per), "公分", o.per, p && p.per, 130)}${read("身體晃", num(o.sway, 0), "度", o.sway, p && p.sway, 26)}${read("腳抬起", cm(o.lift), "公分", o.lift, p && p.lift, 40)}${read("會不會倒", steady, "", o.edge, p && p.edge, 60)}</ul>` : `<div class="cant"><h2>${WHY[o.why](o)[0]}</h2><p>${WHY[o.why](o)[1]}</p></div>`;
    const goals = `<div class="goals" role="group" aria-label="想讓牠怎樣">${Object.entries(GOAL).map(([k, g]) => `<button type="button" data-goal="${k}" aria-pressed="${S.goal === k}">${g[0]}</button>`).join("")}</div>`, T = this.T, none = T && !T.L.length && T.key === JSON.stringify(S.d) + S.many;
    const tip = look ? `<div class="tip2"><p><b>${look.moves.map((m, i) => this.say(m, i ? shift(S.d, ...look.moves[0]) : S.d)).join("，")}</b>${this.diff(test(S.d), o)}</p><div><button type="button" class="yes" data-do="yes">就換這樣</button><button type="button" class="sub" data-do="no">不要</button>${T && T.L.length > 1 ? `<button type="button" class="sub" data-goal="${S.goal}">別的辦法</button>` : ""}</div></div>` : none ? `<p class="d">${o.ok ? "換一格、換兩格都不會更好了。換一台當起點，或先挑別的目標。" : "換一格、換兩格都救不回來。先按「換回來」。"}</p>` : "";
    $("wmA").innerHTML = `<section class="now">${good}${o.ok ? `<p class="d">電腦算的，真的走起來會差一點。</p>` : ""}</section><section class="want"><h2>${o.ok || look ? "想讓牠" : "走不了？問它怎麼修"}</h2>${goals}${tip || `<p class="d">按一個，它會先換給你看，不喜歡再換回來。</p>`}</section><section class="where"><h2>換哪裡</h2><ul>${KEYS.map(k => `<li><button type="button" data-row="${k}" aria-pressed="${S.row === k}"><span>${ROWS[k].n}</span><b>${ROWS[k].v(this.d)}</b></button></li>`).join("")}</ul></section>
      <section class="kit"><p>${need > 1 ? `<b>要 ${need} 箱零件</b>${short.map(q => `${q.n}要 ${q.c} 根，一箱只有 ${q.q} 根`).join("；")}。` : "<b>一箱零件就夠</b>"}</p><button type="button" class="sub" data-do="box">${S.many ? "我只有一箱" : "我有很多箱"}</button></section>`; const ul = $("wmA").querySelector(".where ul"), on = ul.querySelector("[aria-pressed=true]"); ul.scrollLeft = on.offsetLeft - ul.offsetLeft - (ul.clientWidth - on.offsetWidth) / 2;
  },
  /* ---------- 下面那一條：真的棍子，每一孔下面是換過去會怎樣 ---------- */
  strip() {
    const S = this.S, k = S.row, d = S.d, look = this.look, R = ROWS[k], g = GOAL[S.goal], L = this.L = choices(d, k), O = L.map(c => c.off ? null : test(c.d)), val = O.map(o => o && o.ok ? Math.max(0, g[1](o)) : null), hi = Math.max(g[3] * .45, ...val.filter(v => v !== null)), now = O[L.findIndex(c => c.d === d)], base = now && now.ok ? g[1](now) : null, few = L.length < 8;
    const cell = (c, i) => { const o = O[i], on = c.d === d, lit = look && c.d && same(c.d, look.d), dear = o && o.boxes > (S.many ? 99 : 1), v = val[i], up = base !== null && v !== null && !on ? Math.sign(Math.round((v - base) * 2)) : 0, unit = { fast: () => cm(o.per), calm: () => num(o.sway, 0) + "°", high: () => cm(o.lift) }[S.goal], word = !o ? "" : !o.ok ? SHORT[o.why] : dear ? "不夠" : unit(); return `<button type="button" class="hole${on ? " on" : ""}${lit ? " lit" : ""}${o && !o.ok ? " bad" : ""}${dear ? " dear" : ""}${up > 0 ? " up" : up < 0 ? " down" : ""}" data-i="${i}" ${c.off ? "disabled" : ""} ${on ? 'aria-current="true"' : ""} tabindex="${on ? 0 : -1}" aria-label="${c.off ? c.pin || "" : `${R.q}：${c.t}${few ? "" : " 孔"}，${o.ok ? `一圈走 ${cm(o.per)} 公分` : WHY[o.why](o)[0]}`}"><em>${few ? "" : c.t}</em><span class="h">${few ? this.icon(k, c, d) : on ? `<i class="peg"></i>` : c.pin && !c.bare ? `<i class="peg set"></i>` : ""}</span>${few ? `<strong>${c.t}</strong>` : ""}<span class="b">${v === null ? "" : `<i style="height:${(v / hi * 100).toFixed(1)}%"></i>`}</span><small>${c.pin && c.off ? c.pin : word}</small></button>`; };
    const told = this.told && this.before && !look ? this.diff(this.before, this.o) : "", first = (R.w || ""), mid = L.findIndex(c => c.d === d), name = { fast: "長條是一圈走多遠", calm: "長條越高越穩", high: "長條是腳抬多高" }[S.goal];
    const focus = document.activeElement && $("wmH").contains(document.activeElement) && document.activeElement.classList.contains("hole");
    $("wmH").innerHTML = `<header><h2>${R.q}</h2><p>${name}</p>${few ? "" : `<div class="arrows"><button type="button" data-do="nudge" data-by="-1" aria-label="往左一孔">‹</button><button type="button" data-do="nudge" data-by="1" aria-label="往右一孔">›</button></div>`}</header><div class="holes ${few ? "sorts" : ""}" data-k="${k}" style="--n:${L.length}">${few ? "" : this.rod(k, d, L)}${L.map(cell).join("")}</div><footer><p aria-live="polite">${told || first}</p>${S.back.length && !look ? `<button type="button" class="sub" data-do="undo">換回來</button>` : ""}</footer>`;
    if (focus) { const b = $("wmH").querySelector(".hole.on"); if (b) b.focus({ preventScroll: true }); }
  },
  /* 襯在孔後面的那根棍子，顏色和孔數跟真的一樣 */
  rod(k, d, L) { const n = L.length, leg = BEAM[d.leg], B = k === "l" ? BEAM[rodOf(d)] : k === "gx" ? BEAM[15] : leg, len = k === "l" ? rodOf(d) : n, x = k === "a" || k === "b" ? (leg.x || []).map(i => zee(d) ? n - 1 - i : i) : [], bend = zee(d) && (k === "a" || k === "b") ? `<path d="M2.500 -.480v.960" stroke="#f4f1e6" stroke-width=".160"/>` : "", ghost = k === "l" && len < n ? `<path d="M${len} 0H${n - 1}" stroke="#a99a83" stroke-width=".960" stroke-linecap="round" opacity=".45"/>` : "", hold = k === "gx" ? [...bolts(d).map(v => `<circle cx="${v + 7}" r=".330" fill="#e6b63d" stroke="#1b2329" stroke-width=".080"/>`), `<path d="M6.700 0h.600M7 -.300v.600" stroke="#5fb0cb" stroke-width=".200"/>`].join("") : ""; return `<svg class="rod" viewBox="-.5 -.55 ${n} 1.1" preserveAspectRatio="none" aria-hidden="true">${ghost}${beam(line(len), B.c, x)}${bend}${hold}</svg>`; },
  /* 只有兩三種可以選的，畫出來 */
  icon(k, c, d) {
    if (k === "leg") { const B = BEAM[c.leg], z = c.leg === "Z", H = B.h.map(([x, y]) => [x, y * c.f]); return `<svg viewBox="-.700 ${z ? c.f > 0 ? -.7 : -4.7 : -2.7} 15.400 5.400" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g transform="translate(${z ? 3 : (15 - +c.leg) / 2} 0)">${beam(H, B.c, B.x)}</g></svg>`; }
    if (k === "r") return `<svg viewBox="-3 -1.800 6 3.600" aria-hidden="true"><circle r="1.450" fill="#7fc3d6"/>${[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".300" fill="#3a8199"/>`).join("")}${c.d.r === 2 ? beam(line(5).map(([x]) => [x - 2, 0]), BEAM[5].c) : ""}<circle cx="${c.d.r}" r=".380" fill="#3f7fbf" stroke="#f4f1e6" stroke-width=".090"/></svg>`;
    return `<svg viewBox="-7.700 -5.700 11.400 4.600" aria-hidden="true"><rect x="-7.500" y="-4.600" width="11" height="3.100" rx=".200" fill="#e6b63d"/><rect x="-7.500" y="-5.500" width="11" height="1.100" rx=".300" fill="#f7f4ea" stroke="#c4bca8" stroke-width=".090"/>${[2, 3, 4].map(y => [2, -6].map(x => `<circle cx="${x}" cy="${-y}" r=".300" fill="#a87f22"/>`).join("")).join("")}${beam(line(15).map(([x]) => [x - 7, c.d.gy]), "#1b2329")}</svg>`;
  }
};
