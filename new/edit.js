/* 改簡報：換成自己的照片、改字、寫提醒、加一張、換順序、拿掉。
   改了馬上存，教室正開著的話，大螢幕也跟著變。原本的都還在，隨時放得回去。 */
import { steps, gone, change, deck, reveal, dark, planOf, phrase } from "./deck.js?v=2026.12.24.14";
import { theme } from "./courses.js?v=2026.12.24.14";
import { putPic, dropPic, pic } from "./store.js?v=2026.12.24.14";
import { VIS } from "./vis.js?v=2026.12.24.14";
import * as K from "./klass.js?v=2026.12.24.14";

const $ = id => document.getElementById(id), esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* 照片縮小：投影夠清楚、傳得快。小的那張給縮圖用 */
async function shrink(file) {
  const u = URL.createObjectURL(file), im = new Image(); im.src = u; try { await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  const at = (max, q) => { const z = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * z)); c.height = Math.max(1, Math.round(im.naturalHeight * z)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", q); }; return [at(1400, .72), at(220, .6)];
}
export const Edit = {
  run: 0, k: "",
  /* at：從第幾張開始改 */
  enter(id, at) { if (this.id !== id) this.k = ""; this.id = id; const S = steps(id); if (at != null && S[at]) this.k = S[at].k; this.old = null; this.paint(); },
  leave() { this.run++; },
  say(x) { const p = $("edS"); if (!p) return; clearTimeout(this.t); p.textContent = x; if (x) this.t = setTimeout(() => p.textContent = "", 6000); },
  /* 改一格。存好了才說存好了 */
  async set(f, quiet) { this.busy = true; const run = this.now = (this.now || 0) + 1, slow = setTimeout(() => this.say("還沒連上網路，先記在這台。"), 5000), going = change(this.id, f); this.busy = false; const ok = await going; clearTimeout(slow); if (run === this.now && !quiet) this.say(ok ? "存好了" : "沒有存成，先記在這台，下次打開會再試。"); return ok; },
  one(q, v) { return this.set(D => { (D.s[this.k] = D.s[this.k] || {})[q] = v; }); },
  paint() {
    const id = this.id, t = theme(id); if (!t) return location.hash = "kall"; const S = steps(id), el = $("edit"), out = gone(id); let i = S.findIndex(s => s.k === this.k); if (i < 0) i = Math.min(this.i || 0, S.length - 1); this.i = i; const s = S[i], strip = el.querySelector(".deck"), left = strip && el.dataset.id === id ? strip.scrollLeft : null, run = ++this.run, old = el.querySelector(".big16 .vis"); if (old && old.bye) old.bye(); if (s) this.k = s.k; el.dataset.id = id;
    /* room：旁邊有沒有位置放照片。標題在上面、圖佔滿的那幾張沒有 */
    const P = planOf(id), b = s && P && P.steps.find(x => x.id === s.k), own = s && s.show[2] === "own", live = s && !!s.photo, room = s && !live && !(s.wide && !s.ph) && !(own && !s.ph), btn = (d, x, c = "sub") => `<button type="button" class="${c}" data-e="${d}">${x}</button>`;
    el.innerHTML = `<header><a class="back" href="#c${id}">‹ ${esc(t.name)}</a><h1 tabindex="-1">改簡報</h1><p id="edS" role="status"></p></header>
      ${s ? `<div class="big16 ${dark(id) ? "night" : ""} ${s.show[2] === "street" ? "full" : own && !s.ph ? "plain" : !s.show[0] && !s.show[1] ? "only" : s.wide && !s.ph ? "asks" : ""}"><div class="vis ${s.show[2]}"></div><div class="tx"><b>${phrase(s.show[0])}</b><p>${phrase(s.show[1])}</p>${s.sp ? `<img class="sp" alt="">` : ""}</div></div>` : `<div class="blank"><p>還沒有簡報。拍一張照片，寫一句話，就是一張。</p>${btn("add", "做第一張", "main")}</div>`}
      ${s ? `<div class="strip">${deck(id, { look: i, more: `<li><button type="button" class="plus" data-e="add"><span class="mini"><em>＋</em></span><small>在第 ${i + 1} 張後面加</small></button></li>` })}</div>
      <form class="fix" autocomplete="off"><h2>第 ${i + 1} 張</h2>
        <div class="acts2">${live ? `<p class="d">這一張會掛上孩子剪的，圖不能換，字可以改。</p>` : own ? btn("photo", s.ph ? "換一張照片" : "放照片", s.ph ? "pill" : "pill hot") + (s.ph && b ? btn("undo", "放回原本的圖") : "") : btn("photo", "換成我的照片", "pill")}${room ? s.sp ? btn("side", "換旁邊的照片", "pill") + btn("noside", "旁邊的拿掉") : btn("side", "旁邊放一張照片", "pill") : ""}</div>
        <label>大字<input data-f="h" maxlength="40" value="${esc(s.show[0])}" placeholder="${b ? "空著就不放" : "一句話就好，例如 先猜猜看"}"></label>
        <label>小字<textarea data-f="p" rows="2" maxlength="90" placeholder="空著就不放">${esc(s.show[1])}</textarea></label>
        <label>我的提醒，只有手機看得到<textarea data-f="d" rows="2" maxlength="400" placeholder="上到這裡要說什麼、要拿什麼出來">${esc(s.my)}</textarea></label>
        ${s.mine ? `<label class="few1">大約幾分鐘<input data-f="m" inputmode="numeric" maxlength="3" value="${s.m || ""}"></label>` : ""}
        <div class="acts2">${i ? btn("up", "往前移") : ""}${i < S.length - 1 ? btn("down", "往後移") : ""}${btn("off", "拿掉這張")}${b && (s.show[0] !== b.show[0] || s.show[1] !== b.show[1]) ? btn("words", "字改回原本的") : ""}</div></form>` : ""}
      ${out.length ? `<section class="offs"><h2>拿掉的</h2><ul>${out.map(o => `<li><span>${esc(o.name)}</span>${`<button type="button" class="sub" data-back="${esc(o.k)}">放回來</button>`}${o.mine ? `<button type="button" class="sub red" data-kill="${esc(o.k)}">刪掉</button>` : ""}</li>`).join("")}</ul></section>` : ""}`;
    if (s && s.sp) pic(s.sp).then(v => { const g = el.querySelector(".big16 .sp"); if (v && g && this.run === run) g.src = v; });
    if (s) { const box = el.querySelector(".big16 .vis"), T = VIS[s.show[2]](box, { alive: () => this.run === run, small: true, look: true, say() { }, done() { }, cuts: K.cuts }, s); box.onclick = () => { if (typeof T === "function") T(); }; reveal(el, i, left); }
    el.onclick = e => { const d = e.target.closest(".deck [data-s]"), a = e.target.closest("[data-e]"), r = e.target.closest("[data-back]"), x = e.target.closest("[data-kill]"); if (d) { this.k = S[+d.dataset.s].k; return this.paint(); } if (r) { this.k = r.dataset.back; return this.act(D => { delete D.s[this.k].off; }); } if (x) return this.kill(x.dataset.kill); if (a) { e.preventDefault(); this.do(a.dataset.e, S, i); } };
    for (const f of el.querySelectorAll("[data-f]")) f.addEventListener("input", () => { const q = f.dataset.f, v = q === "d" ? f.value : q === "m" ? Math.min(240, +f.value.replace(/\D/g, "") || 0) : f.value.replace(/\n/g, " "), B = el.querySelector(".big16"); if (q === "h") { B.querySelector("b").innerHTML = phrase(v); const m = el.querySelector(".deck .look .mini b"); if (m) m.innerHTML = phrase(v); } if (q === "p") B.querySelector("p").innerHTML = phrase(v); this.one(q, b && (q === "h" && v === b.show[0] || q === "p" && v === b.show[1]) ? undefined : v); });
    const F = el.querySelector("form"); if (F) F.addEventListener("submit", e => e.preventDefault());
  },
  /* 改完重畫一次，焦點留在原本的按鈕附近 */
  async act(f) { const p = this.set(f); this.paint(); await p; },
  kill(k) { this.act(D => { const m = D.s[k] || {}; for (const p of [m.ph, m.sp]) if (p) dropPic(p); delete D.s[k]; D.o = D.o.filter(x => x !== k); }); },
  do(what, S, i) {
    const k = this.k; if (what === "add") { const n = "~" + Date.now().toString(36); this.k = n; return this.act(D => { D.s[n] = { n: 1, h: "", p: "" }; if (!planOf(this.id)) D.s[n].m = 5; D.o = D.o.filter(x => x !== n); const j = D.o.indexOf(k); D.o.splice(j < 0 ? D.o.length : j + 1, 0, n); }); }
    if (what === "up" || what === "down") { const other = S[i + (what === "up" ? -1 : 1)].k; return this.act(D => { const a = D.o.indexOf(k), b = D.o.indexOf(other); [D.o[a], D.o[b]] = [D.o[b], D.o[a]]; }); }
    if (what === "off") { this.k = (S[i + 1] || S[i - 1] || {}).k || ""; return this.act(D => { (D.s[k] = D.s[k] || {}).off = true; }); }
    if (what === "words") return this.act(D => { delete D.s[k].h; delete D.s[k].p; });
    if (what === "undo") return this.act(D => { const m = D.s[k]; dropPic(m.ph); delete m.ph; delete m.th; });
    if (what === "noside") return this.act(D => { const m = D.s[k]; dropPic(m.sp); delete m.sp; });
    if (what === "photo" || what === "side") { const q = what === "side" ? "sp" : "ph", f = $("shot4"); f.onchange = async () => { const p = f.files[0]; f.value = ""; if (!p) return; this.say("正在放照片"); let v; try { v = await shrink(p); } catch { return this.say("這個檔打不開，換一張試試。"); } const n = Date.now().toString(36), was = (S[i] || {})[q]; const up = putPic(n, v[0]); if (was) dropPic(was); this.k = k; const p2 = this.set(D => { const m = D.s[k] = D.s[k] || {}; m[q] = n; if (q === "ph") m.th = v[1]; }, true); this.paint(); this.say("正在傳"); const ok = (await Promise.all([up, p2])).every(Boolean); this.say(ok ? "照片放好了" : "照片先留在這台，連上網路會自己補。"); }; f.click(); }
  }
};
