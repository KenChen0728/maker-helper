/* 孩子那一頁：剪紙變立體。窗花（摺三次，8 層）和雪花（摺三等份，12 層）是同一套，只換紙和顏色。
   挑紙 → 摺 → 剪 → 打開 → 一層一層印 → 掛起來（窗花掛窗上，雪花掛樹上）。隨時可以換一張紙，也可以直接拍真的剪紙。 */
import { Paper, SHEETS, INKS, FOLDS } from "./paper.js?v=2026.12.23.5";
import { readPhoto } from "./photo.js?v=2026.12.23.5";
import { Scan } from "./scan.js?v=2026.12.23.5";
/* 手機、平板用相機掃；有滑鼠的電腦多半沒有好的鏡頭，選照片 */
export const snap = id => { const f = $("shot"); f.dataset.for = id; matchMedia("(hover:hover)").matches ? f.click() : Scan.open({ file: f, use: r => Make.use(r, id) }); };
import { SAMPLES, SNOW } from "./samples.js?v=2026.12.23.5";
import { toPart, estimate, LAYERS } from "./part.js?v=2026.12.23.5";
import { Bed } from "./bed.js?v=2026.12.23.5";
import { Tree } from "./tree.js?v=2026.12.23.5";
import { save } from "./teacher.js?v=2026.12.23.5";

const $ = id => document.getElementById(id);
export const wide = matchMedia("(min-width:600px) and (min-height:480px)"); const still = matchMedia("(prefers-reduced-motion:reduce)"), mouse = matchMedia("(hover:hover)");
const PICK = 0, FOLD = 1, CUT = 2, OPEN = 3, PRINT = 4, HANG = 5;
const KIT = {
  paper: { name: "窗花", way: "eight", ink: "red", sheets: ["round", "square", "flower"], demo: SAMPLES, up: "掛到窗上" },
  snow: { name: "雪花", way: "six", ink: "snow", sheets: ["hexa", "petal", "round"], demo: SNOW, up: "掛到樹上", tree: true }
};
/* 三維的窗子：整個網站共用一個。雪花的樹也是 */
let room = null, loading = null, tree = null;
const getTree = (svg, n) => { tree = tree || new Tree(svg); if (tree.cap !== n) tree.build(n); return tree; };
export const getRoom = (canvas, cols, rows) => (loading = loading || import("./room.js?v=2026.12.23.5")).then(({ Room }) => { if (room && room.cv === canvas && !room.dead) { if (room.cols !== cols || room.rows !== rows) room.build(cols, rows); } else { if (room) room.off(); room = new Room(canvas, cols, rows); } room.fit(); return room; }).catch(() => null);

export const Make = {
  step: PICK, who: 0, parts: [null, null], paper: null, kit: null,
  init() { if (this.paper) return; this.paper = new Paper($("cv")); this.bed = new Bed($("bed")); this.bind(); },
  on() { return !$("papermake").hidden; },
  /* id：paper 或 snow。換了一種就從頭來 */
  enter(id) {
    this.init(); if (this.id !== id) { this.id = id; const K = this.kit = KIT[id], P = this.paper; P.way = K.way; P.ink = INKS[K.ink]; this.parts = [null, null]; this.step = PICK; this.shot = false; $("papermake").className = "v make " + id; $("mkB").textContent = "‹ " + K.name; $("mkB").href = "#" + id; this.sheets(); if (this.room) for (let i = 0; i < 2; i++) this.room.take(i); this.room = null; }
    if (this.step === HANG) this.main(); this.show(); if (wide.matches) this.window();
  },
  async window() { const n = wide.matches ? 2 : 1, T = !!this.kit.tree; $("room").hidden = T; $("tree").toggleAttribute("hidden", !T); const r = T ? getTree($("tree"), n) : await getRoom($("room"), n, 1); if (!r || !this.on()) return null; this.room = r; for (let i = 0; i < n; i++) if (this.parts[i] && !r.items[i]) r.hang(i, this.parts[i], { still: 1 }); return r; },
  tell(h, p) { $("mkH").textContent = h; $("mkP").textContent = p || ""; },
  /* 現在不能按的就不出現；一個畫面最多兩個，加上「換一張紙」 */
  btn(b1, b2) { for (const [id, t] of [["b1", b1], ["b2", b2]]) { $(id).textContent = t || ""; $(id).hidden = !t; } },
  show() {
    const s = this.step, P = this.paper, L = P.layers; [...$("steps").children].forEach((li, i) => { li.className = i < s ? "done" : i === s ? "now" : ""; if (i === s) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    $("papermake").dataset.step = s; $("mat").className = "mat" + (s === FOLD ? " folding" : s === CUT ? " cutting" : ""); $("pick").hidden = s !== PICK; $("cv").hidden = s < FOLD || s > OPEN; $("bed").hidden = s < PRINT; $("swap").hidden = s === PICK || s > OPEN;
    if (s === PICK) { this.tell("挑一張紙", "先在螢幕上試剪，再拿真的紙剪。"); this.btn("", mouse.matches ? "剪好了，放照片進來" : "剪好了，拍照"); }
    if (s === FOLD) this.folded();
    if (s === CUT) { this.tell(this.msg || "圈一塊，剪掉", this.sub || (mouse.matches ? "按住滑鼠圍一圈，放開就剪下來。" : "用手指圍一圈，放開就剪下來。")); this.btn(P.cuts ? "打開看看" : "", P.cuts ? "退回一刀" : ""); }
    if (s === OPEN) { const n = P.pieces(), holes = P.holes(); if (this.shot) { this.tell(holes ? `讀到了，有 ${holes} 個洞` : "讀到了", this.even === 1 ? "看起來歪歪的。壓平一點，從正上方再拍一次。" : this.even ? "幫你拉平了。和你剪的一樣嗎？" : "和你畫的一樣嗎？有缺角就再拍一次。"); this.btn("拿去印", "再拍一次"); } else if (n > 1) { this.tell(`散成 ${n} 片了`, "摺起來的那一邊全剪掉，就連不住。要留一點邊。"); this.btn("退回一刀"); } else { this.tell(holes ? `${P.cuts} 刀，變成 ${holes} 個洞` : "打開，左右都一樣", "滿意就拿去印，不夠再剪幾刀。"); this.btn("拿去印", "再剪幾刀"); } }
    if (s === PRINT) { const n = Math.floor(this.bed.n + 1e-6), full = n >= LAYERS; this.tell(full ? "12 層，印好了" : n ? `疊到第 ${n} 層` : "按住按鈕，一層一層印", full ? "2.4 公釐厚的塑膠，拉拉看，拉不破。" : "一層 0.2 公釐，大約兩張影印紙厚。"); this.btn(full ? this.kit.up : "按住印", full ? "" : this.shot ? "再拍一次" : "回去剪"); }
    if (s === HANG) { const next = wide.matches && this.parts.some(p => !p); this.kit.tree ? this.tell("搖搖看這棵樹", (mouse.matches ? "在樹上按住左右拖" : "手指在樹上左右滑") + "，雪會掉下來。") : this.tell("推推看太陽", (mouse.matches ? "在窗戶上按住左右拖" : "手指在窗戶上左右滑") + "，影子就在桌上跑。"); this.btn(next ? "換旁邊的人剪" : "再剪一片", "存成列印檔"); }
  },
  /* 摺幾次、幾層。雪花第二下是摺成三等份 */
  folded() {
    const P = this.paper, L = P.layers, more = P.k < P.max, six = P.way === "six";
    if (!P.k) this.tell("點一下紙，摺一次", six ? "雪花有六個角，要先對摺，再摺成三等份。" : "可以摺一次、兩次或三次。");
    else if (six && P.k === 1) this.tell("對摺，2 層", "再點一下，摺成三等份，才會有六個角。"); else this.tell(six && P.k === 3 ? "摺成三等份，6 層" : `摺 ${FOLDS[P.way].tap.indexOf(P.k) + 1} 次，${L} 層`, `剪一個洞，打開會有 ${L} 個。` + (more ? "還可以再摺。" : ""));
    this.btn(P.k && !(six && P.k === 1) ? "拿剪刀" : "", P.k ? "攤平重摺" : "");
  },
  to(s) { this.step = s; this.msg = this.sub = ""; this.show(); },
  pick(k) { this.shot = false; this.paper.reset(true, k); this.paper.draw(); this.to(FOLD); },
  async main() {
    const P = this.paper; if (P.busy) return;
    if (this.step === FOLD) return this.to(CUT);
    if (this.step === CUT) { this.step = OPEN; this.btn(); await P.open(); if (this.on()) this.show(); return; }
    if (this.step === OPEN) { if (P.pieces() > 1 && !this.shot) { this.btn(); await P.foldTo(P.top); P.undo(); return this.to(CUT); } this.part = toPart(P.F); this.bed.set(this.part, this.kit.ink); return this.to(PRINT); }
    if (this.step === PRINT) { if (this.bed.n >= LAYERS) this.hang(); return; }
    if (this.step === HANG) { this.who = this.parts.findIndex(p => !p); if (this.who < 0 || !wide.matches) this.who = this.last === 0 && wide.matches ? 1 : 0; if (!wide.matches) { if (this.room) this.room.take(0); this.parts[0] = null; } this.to(PICK); }
  },
  async second() {
    const P = this.paper; if (P.busy) return; if (this.step === PICK || (this.shot && this.step < HANG)) return snap(this.id);
    if (this.step === FOLD) { await P.open(); return this.show(); }
    if (this.step === CUT) { P.undo(); this.msg = this.sub = ""; return this.show(); }
    if (this.step === OPEN || this.step === PRINT) { this.halt(); this.step = CUT; this.msg = this.sub = ""; this.show(); this.btn(); await P.foldTo(P.top); return this.show(); }
    if (this.step === HANG) return this.save();
  },
  /* 拍一張真的剪好的紙，直接跳到「開」。什麼顏色的紙都可以 */
  async photo(file, id) {
    const at = this.on(), say = (h, p) => { if (at) this.tell(h, p); else $("shotSay").textContent = p; }; say("正在看照片", "正在看照片"); let r; try { r = await readPhoto(file); } catch { r = { why: "none" }; }
    if (!r.F) return say("再拍一次", r.why === "edge" ? "紙要整張拍進去，四邊留一點空白。" : "找不到剪紙。墊一張顏色不一樣的紙，從正上方拍。"); this.use(r, id);
  },
  use(r, id) {
    const at = this.on(); $("shotSay").textContent = ""; if (!at) { this.init(); if (this.id !== id) this.enter(id); } this.shot = true; this.even = r.n; this.paper.reset(true, "round"); this.paper.load(r.F); this.step = OPEN; this.msg = this.sub = ""; if (at) this.show(); else location.hash = id + "make"; this.paper.draw();
  },
  async hang() { this.last = this.who; this.parts[this.who] = this.part; const p = this.part, i = this.who; this.to(HANG); const r = await this.window(); if (!r) return this.tell("掛好了", "這台裝置畫不出立體的窗戶，一樣可以存成列印檔。"); r.take(i); r.hang(i, p); if (!wide.matches) r.rise(); },
  /* 按住就一直印；只點一下就印一層 */
  press() { if (this.step !== PRINT || this.timer || this.bed.n >= LAYERS) return; this.goal = 0; let last = performance.now(); const f = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; const b = Math.floor(this.bed.n + 1e-6); this.bed.to(this.bed.n + dt * (still.matches ? 6 : 2.7)); const a = Math.floor(this.bed.n + 1e-6); if (a !== b || a >= LAYERS) this.show(); if (this.bed.n >= LAYERS) return this.halt(); if (this.goal && this.bed.n >= this.goal) { this.bed.to(this.goal); return this.halt(); } this.timer = requestAnimationFrame(f); }; this.timer = requestAnimationFrame(f); },
  release() { if (this.timer && !this.goal) this.goal = Math.max(1, Math.ceil(this.bed.n + .02)); },
  halt() { cancelAnimationFrame(this.timer); this.timer = 0; this.goal = 0; },
  async save() { const p = this.parts[this.last || 0]; if (!p) return; const { toSTL } = await import("./room.js?v=2026.12.23.5"), e = estimate(p); await save(this.id === "snow" ? "snowflake.zip" : "window-flower.zip", [[this.id === "snow" ? "snowflake.stl" : "window-flower.stl", new Uint8Array(toSTL(p))]]) ? this.tell("存好了，解壓縮就能印", `直徑 6 公分、厚 2.4 公釐，估計一片 ${e.min} 分鐘左右，等試印才準。`) : this.tell("沒有存成", "再按一次「存成列印檔」，跳出來的視窗要按允許。"); },
  sheets() {
    const C = INKS[this.kit.ink], c = `rgb(${C.top})`; $("pick").innerHTML = ""; for (const k of this.kit.sheets) { const b = document.createElement("button"), f = SHEETS[k][1], t = []; b.type = "button"; for (let i = 0; i < 180; i++) { const g = i * Math.PI / 90; let r = 300; while (r > 0 && !f(Math.cos(g) * r, Math.sin(g) * r)) r -= 1; t.push((Math.cos(g) * r).toFixed(1) + " " + (Math.sin(g) * r).toFixed(1)); } const d = "M" + t.join("L") + "Z"; b.innerHTML = `<svg viewBox="-290 -290 580 600" aria-hidden="true"><path d="${d}" transform="translate(3 13)" fill="#3f5a54"/><path d="${d}" transform="translate(0 5)" fill="${C.dark}"/><path d="${d}" fill="${c}"/></svg>${SHEETS[k][0]}`; b.addEventListener("click", () => this.pick(k)); $("pick").append(b); }
  },
  bind() {
    const cv = $("cv"), P = this.paper, at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const fold = async () => { if (P.k < P.max && await P.foldOnce()) this.show(); };
    cv.addEventListener("pointerdown", e => { if (P.busy) return; if (this.step === FOLD) return fold(); if (this.step !== CUT) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); P.line = [at(e)]; });
    cv.addEventListener("pointermove", e => { if (!P.line) return; for (const q of e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) { const p = at(q), l = P.line[P.line.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2.5) P.line.push(p); } P.draw(); });
    const end = () => { const l = P.line; if (!l) return; P.line = null; if (l.length < 4) { P.draw(); this.msg = "圈一塊，剪掉"; this.sub = ""; return this.show(); } this.cut(P.cut(l.map(p => P.toPaper(p[0], p[1])))); };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", () => { P.line = null; P.draw(); });
    // 用鍵盤：按 Enter 摺一次；剪的時候照樣品剪一刀
    cv.addEventListener("keydown", e => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (this.step === FOLD) fold(); else if (this.step === CUT) { const D = this.kit.demo, s = D[(P.cuts + 3) % D.length].cuts, c = s[1 + P.cuts % (s.length - 1)], a = 2 * Math.PI / P.layers; this.cut(P.cut(c.map(([u, r]) => [Math.sin(u * a) * r * 270, -Math.cos(u * a) * r * 270]))); } });
    const b = $("b1"); let held = false; b.addEventListener("pointerdown", e => { if (this.step === PRINT && this.bed.n < LAYERS) { held = true; b.setPointerCapture(e.pointerId); this.press(); } }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, () => this.release());
    b.addEventListener("contextmenu", e => e.preventDefault()); b.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && this.step === PRINT && this.bed.n < LAYERS) { e.preventDefault(); held = true; if (!e.repeat) this.press(); } }); b.addEventListener("keyup", () => this.release());
    b.addEventListener("click", () => { if (held) { held = false; return; } this.main(); }); $("b2").addEventListener("click", () => this.second()); $("swap").addEventListener("click", () => { if (P.busy) return; this.shot = false; this.to(PICK); });
    const rc = $("win"); let d = null; rc.addEventListener("pointerdown", e => { if (!this.room) return; rc.setPointerCapture(e.pointerId); d = [e.clientX, e.clientY, this.room.az, this.room.el]; }); rc.addEventListener("pointermove", e => { if (d) this.room.setSun(d[2] - (e.clientX - d[0]) * .28, d[3] - (e.clientY - d[1]) * .16); }); for (const n of ["pointerup", "pointercancel"]) rc.addEventListener(n, () => d = null);
    rc.addEventListener("keydown", e => { const k = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (k && this.room) { e.preventDefault(); this.room.setSun(this.room.az + k[0], this.room.el + k[1]); } });
    wide.addEventListener("change", () => { if (this.on()) { this.show(); if (wide.matches || this.step === HANG) this.window(); } });
  },
  cut(r) {
    if (r.small) { this.msg = "圈大一點"; this.sub = "剪刀要圍住紙的一小塊。"; } else if (r.all) { this.msg = "這樣會整片剪掉"; this.sub = "換個地方，圈小一點。"; }
    else if (r.hole) { this.msg = "這個洞，剪刀很難剪"; this.sub = "真的紙要先戳洞才剪得到。用印的，直接就有。"; } else { this.msg = `剪了 ${this.paper.cuts} 刀`; this.sub = this.paper.cuts < 3 ? "靠摺線剪一塊，再靠另一邊剪一塊。" : "想看就打開，不滿意還能摺回來。"; } this.show();
  }
};
