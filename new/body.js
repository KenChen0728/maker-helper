/* 組裝年獸的身體。一步一步照著裝（…build）；換零件（…swap）：從手上這一台，換成「換一孔走走看」（或「換腳試試看」）那一頁挑的那一台，先拆什麼、再裝什麼。
   現在是哪一台看 bots.js：零件、孔位、步驟在 duo.js（兩隻腳走路，duo/check.mjs 檢查過）、four.js（四隻腳，four/check.mjs）和 robot.js（兩隻腳划，kid/check.mjs）。
   立體圖是 brick.js；電腦畫不出立體圖，就改用拍好的（kit2.webp、kit4.webp、kit.webp，kid/shots.py 拍的）。 */
import { KIT, picture } from "./robot.js?v=2026.12.30.12";
import { Bot, Kit } from "./bots.js?v=2026.12.30.12";
import { asset } from "./deck.js?v=2026.12.30.12";

const $ = id => document.getElementById(id);
/* 一步要拿的零件：圖、名字、幾個 */
export const bag = (L, z = 13) => `<ul class="bag${z < 12 ? " all" : ""}">${L.map(([k, c]) => `<li>${picture(k, z)}<span>${KIT[k][0]}</span><b>${c}</b></li>`).join("")}</ul>`;
/* 拍好的照片，第 i 格 */
export const still = (i, B = Bot.now) => `<i class="kitpic" style="background-image:url(${asset(B.FILM.file)});--i:${i};--n:${B.FILM.n}"></i>`;

export const Body = {
  enter(mode) {
    if (!this.ok) this.bind(); const s = Kit.s; this.mode = mode; this.on = true; this.open = false; this.shown = null;
    const B = this.B = Bot.now, L = B.steps();
    if (mode === "swap") { const P = s.to ? B.plan(s.now, s.to) : []; if (!P.length) { this.on = false; return void Bot.to("walk"); } this.pages = P.flatMap(p => p.steps.map((x, k) => ({ ...x, L: p.steps, k, v: p.duo ? p.duo : p.o ? { o: p.o } : { L: p.solids, turn: 0 } }))); const Z = [{ h: "換好了", p: "用手把腳轉一圈，不會卡到就好。", add: [], go: true, see: L[L.length - 1].see }]; this.pages.push({ ...Z[0], L: Z, k: 0, v: B.view(s.to) }); this.end = s.to; s.j = Math.min(s.j || 0, this.pages.length - 1); }
    else { const v = B.view(B.START); this.pages = L.map((x, k) => ({ ...x, L, k, v })); this.end = B.START; s.i = Math.min(s.i || 0, L.length - 1); }
    $("bdB").textContent = mode === "swap" ? "‹ " + B.short : "‹ 年獸"; $("bdB").href = "#" + B.id + (mode === "swap" ? "walk" : ""); $("bdL").classList.toggle("flatpic", !!this.flat && mode !== "swap"); this.page(true); this.solid();
  },
  leave() { this.on = false; if (this.b) this.b.stop(); },
  get i() { return this.mode === "swap" ? Kit.s.j : Kit.s.i; }, set i(v) { Kit.put(this.mode === "swap" ? { j: v } : { i: v }); },
  bind() {
    this.ok = true; $("bdH").addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b) this[b.dataset.do](); }); $("bdA").addEventListener("click", e => { const b = e.target.closest("[data-step]"); if (b) this.to(+b.dataset.step); }); $("bdX").addEventListener("click", () => this.apart()); $("bdT").addEventListener("click", () => this.above());
    addEventListener("keydown", e => { if (!this.on || $("beastbuild").hidden) return; if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); if (this.i < this.pages.length - 1) this.next(); } if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); this.prev(); } });
  },
  /* 立體圖第一次才載。載不到或這台畫不出來，就用拍好的圖 */
  async solid() {
    if (!this.b && !this.flat) { $("bdL").classList.add("wait3"); try { const { Brick } = await import("./brick.js?v=2026.12.30.12"); this.b = this.b || new Brick($("bd3D")); } catch { this.flat = true; } $("bdL").classList.remove("wait3"); }
    if (!this.on) return; if (this.b) { this.b.fit(); this.show(true); } else { $("bdL").classList.add("flatpic"); this.photo(); } $("bdX").hidden = !this.b; this.level();
  },
  photo() { $("bd3D").innerHTML = this.mode === "swap" ? `<p class="noview">這台電腦畫不出立體圖，照旁邊的字換也可以。</p>` : still(this.i); },
  show(quick) { const x = this.pages[this.i], b = this.b; if (!b) return this.photo(); if (this.shown !== x.L) { this.B.mount(b, x.v); this.shown = x.L; quick = true; } b.step(x.L, x.k, quick); },
  /* 拆開看：每個零件叫什麼、從哪一邊裝上去 */
  apart() { if (!this.b) return; this.open = !this.open; const S = this.end; if (this.open) { this.B.mount(this.b, this.B.view(S)); this.shown = null; this.b.explode(true, this.B.tags(S)); } else this.show(true); this.page(true); this.level(); },
  back() { this.apart(); }, again() { if (this.b) this.b.again(); this.level(); },
  /* 從上面看：分不出哪一層的時候用。再按一次就回到斜斜的 */
  above() { if (!this.b || this.open) return; this.up = !this.up; this.up ? this.b.top() : this.b.again(); this.level(this.up); },
  level(up = false) { this.up = up; const t = $("bdT"), x = this.pages[this.i] || {}; t.textContent = up ? "斜斜的看" : "從上面看"; t.setAttribute("aria-pressed", up); t.hidden = !this.b || this.open || !!x.all || !!x.go; },
  to(i) { if (i < 0 || i >= this.pages.length) return; this.open = false; this.i = i; this.page(); this.show(); this.level(); if (matchMedia("(max-width:899px)").matches) scrollTo(0, 0); },
  next() { const n = this.pages.length; if (this.open) return this.apart(); if (this.i < n - 1) return this.to(this.i + 1); this.done(); }, prev() { if (this.open) return this.apart(); this.to(this.i - 1); },
  /* 做完了，往下一件事走 */
  done() { if (this.mode === "swap") { const from = Kit.s.from; Kit.put({ now: { ...Kit.s.to }, to: null, j: 0, from: "", swapped: true }); from ? location.hash = from : Bot.to("walk"); } else { Kit.put({ made: true }); Bot.to("link"); } },
  page(quiet) {
    const { count, lack } = this.B, i = this.i, L = this.pages, n = L.length, x = L[i], swap = this.mode === "swap", all = this.open || x.all, list = all ? count(this.end).map(q => [q.k, q.c]) : x.take || [], more = swap ? lack(this.end) : [], last = i === n - 1, head = this.open ? "拆開來看" : swap || !i ? x.h : `${i}. ${x.h}`;
    $("bdN").textContent = this.open ? "" : swap ? `第 ${i + 1} 步，一共 ${n} 步` : i ? `第 ${i} 步，一共 ${n - 1} 步` : `一共 ${n - 1} 步`; $("bdX").textContent = this.open ? "裝回去" : "拆開看"; $("bdL").style.setProperty("--done", `${(swap ? i + 1 : i) / (swap ? n : n - 1) * 100}%`);
    $("bdH").innerHTML = `<header><h2 tabindex="-1">${head}</h2></header><p class="doit">${this.open ? "每一種零件都標了名字。用手指轉一轉，看它從哪一邊裝上去。" : x.p}</p>${!this.open && x.pic || ""}<footer>${this.open ? `<span></span><button type="button" class="main" data-do="back">裝回去</button>` : `${i ? `<button type="button" class="sub" data-do="prev">上一步</button>` : "<span></span>"}${this.b && !x.all && !x.go ? `<button type="button" class="sub" data-do="again">再看一次</button>` : ""}<button type="button" class="main" data-do="next">${last ? swap ? "換好了" : "組好了" : !i && !swap ? "找齊了，開始組" : "下一步"}</button>`}</footer>`;
    $("bdA").innerHTML = `<section class="now"><h2>${all ? swap ? "整台的零件" : `全部的零件，${list.length} 種` : x.go ? "組好了" : list.length ? "這一步要拿" : x.off ? "先拆，不用拿零件" : "不用拿零件"}</h2>${x.go && !this.open ? `<p class="d">${swap ? "放回地上，讓牠走走看，跟剛剛差多少。" : "等大家都好了，再一起開機。"}</p>` : bag(list, all ? 9.5 : 13)}${more.length && i === 0 && !this.open ? `<p class="d"><b>一箱不夠：</b>${more.map(q => `${q.n}要 ${q.c} 個，一箱只有 ${q.q} 個`).join("，")}。跟別組借，或少裝一點。</p>` : ""}</section>
      <section class="pages"><h2>每一步</h2><ol>${L.map((y, j) => `<li><button type="button" data-step="${j}" ${j === i && !this.open ? 'aria-current="step"' : ""}><i>${swap ? j + 1 : j || ""}</i>${y.h}</button></li>`).join("")}</ol></section>`; const c = $("bdA").querySelector("[aria-current]"); if (all && list.length > 8) $("bdA").scrollTop = 0; else if (c && matchMedia("(min-width:900px) and (min-height:480px)").matches) c.scrollIntoView({ block: "nearest" }); if (!quiet) { const h = $("bdH").querySelector("h2"); if (h) h.focus({ preventScroll: true }); }
  }
};
