/* 孩子那一頁：剪紙變立體。窗花（摺三次，8 層）和雪花（摺三等份，12 層）是同一套，只換紙和顏色。
   挑紙 → 摺、剪、打開（順序自己決定，打開了還能再摺再剪）→ 選掛環的位置 → 一層一層印 → 掛起來（窗花掛窗上，雪花掛樹上）。隨時可以換一張紙，也可以直接拍真的剪紙。 */
import { Paper, SHEETS, INKS, FOLDS } from "./paper.js?v=2026.12.24.13";
import { readPhoto } from "./photo.js?v=2026.12.24.13";
import { Scan } from "./scan.js?v=2026.12.24.13";
/* 手機、平板用相機掃；有滑鼠的電腦多半沒有好的鏡頭，選照片 */
export const snap = id => { const f = $("shot"); f.dataset.for = id; matchMedia("(hover:hover)").matches ? f.click() : Scan.open({ file: f, use: r => Make.use(r, id) }); };
import { SAMPLES, SNOW } from "./samples.js?v=2026.12.24.13";
import { toPart, estimate, LAYERS } from "./part.js?v=2026.12.24.13";
import { Bed } from "./bed.js?v=2026.12.24.13";
import { Ring } from "./ring.js?v=2026.12.24.13";
import { opened } from "./plates.js?v=2026.12.24.13";
import { themes } from "./courses.js?v=2026.12.24.13";
import * as K from "./klass.js?v=2026.12.24.13";
import { Tree } from "./tree.js?v=2026.12.24.13";
import { save, signed } from "./teacher.js?v=2026.12.24.13";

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
export const getRoom = (canvas, cols, rows) => (loading = loading || import("./room.js?v=2026.12.24.13")).then(({ Room }) => { if (room && room.cv === canvas && !room.dead) { if (room.cols !== cols || room.rows !== rows) room.build(cols, rows); } else { if (room) room.off(); room = new Room(canvas, cols, rows); } room.fit(); return room; }).catch(() => null);

export const Make = {
  step: PICK, tool: "fold", ring: false, who: 0, parts: [null, null], paper: null, kit: null,
  init() { if (this.paper) return; const P = this.paper = new Paper($("cv")); P.pv = $("pv"); new ResizeObserver(() => P.peek()).observe(P.pv);
    P.inset = (w, h) => { if (wide.matches) return null; const z = Math.round(Math.max(88, Math.min(w * .3, h * .36, 150))); $("peek").style.setProperty("--pw", z + "px"); return [z + 14, z + 28]; };
    this.bed = new Bed($("bed")); this.hook = new Ring($("ring"), p => { this.part = p; }); this.bind(); },
  on() { return !$("papermake").hidden; },
  /* id：paper 或 snow。換了一種就從頭來 */
  enter(id) {
    this.init(); if (this.id !== id) { this.id = id; const K = this.kit = KIT[id], P = this.paper; P.way = K.way; P.ink = INKS[K.ink]; this.parts = [null, null]; this.step = PICK; this.shot = false; $("papermake").className = "v make " + id; this.sheets(); if (this.room) for (let i = 0; i < 2; i++) this.room.take(i); this.room = null; } $("mkB").textContent = "‹ " + this.kit.name; $("mkB").href = "#" + id;
    if (this.step === HANG) this.main(); this.show(); if (wide.matches) this.window();
  },
  async window() { const n = wide.matches ? 2 : 1, T = !!this.kit.tree; $("room").hidden = T; $("tree").toggleAttribute("hidden", !T); const r = T ? getTree($("tree"), n) : await getRoom($("room"), n, 1); if (!r || !this.on()) return null; this.room = r; for (let i = 0; i < n; i++) if (this.parts[i] && !r.items[i]) r.hang(i, this.parts[i], { still: 1 }); return r; },
  tell(h, p) { $("mkH").textContent = h; $("mkP").textContent = p || ""; },
  /* 現在不能按的就不出現；一個畫面最多兩個，加上「換一張紙」 */
  btn(b1, b2) { for (const [id, t] of [["b1", b1], ["b2", b2]]) { $(id).textContent = t || ""; $(id).hidden = !t; } },
  show() {
    const s = this.step, P = this.paper, L = P.layers; [...$("steps").children].forEach((li, i) => { li.className = i < s ? "done" : i === s ? "now" : ""; if (i === s) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    $("papermake").dataset.step = s; $("mat").className = "mat" + (!this.free() ? "" : this.tool === "fold" ? " folding" : " cutting"); $("pick").hidden = s !== PICK; $("cv").hidden = s < FOLD || s > OPEN; $("bed").hidden = s < PRINT || this.ring; $("ring").hidden = s !== PRINT || !this.ring; $("swap").hidden = s === PICK; $("swap").textContent = s > OPEN ? "上一步" : "換一張紙";
    const free = this.free(), up = free && P.k > 0; $("tools").hidden = !free; $("undo").hidden = !free || !P.cuts; $("tF").setAttribute("aria-pressed", this.tool === "fold"); $("tC").setAttribute("aria-pressed", this.tool === "cut"); $("peek").hidden = !up; $("papermake").classList.toggle("peeking", up); if (up) P.peek();
    if (s === PICK) { this.tell("挑一張紙", "先在螢幕上試剪，再拿真的紙剪。"); this.btn("", mouse.matches ? "剪好了，放照片進來" : "剪好了，拍照"); }
    if (s === FOLD) this.folded();
    if (s === CUT) { this.tell(this.msg || "圈一塊，剪掉", this.sub || (P.k ? (mouse.matches ? "按住滑鼠圍一圈" : "用手指圍一圈") + "，先看打開的樣子，放開就剪下來。" : "沒有摺，剪一刀只有一個洞。")); this.go(); }
    if (s === OPEN) { const n = P.pieces(), holes = P.holes(); if (this.shot) { this.tell(holes ? `讀到了，有 ${holes} 個洞` : "讀到了", this.even === 1 ? "看起來歪歪的。壓平一點，從正上方再拍一次。" : this.even ? "幫你拉平了。和你剪的一樣嗎？" : "和你畫的一樣嗎？有缺角就再拍一次。"); this.btn("拿去印", "再拍一次"); } else if (n > 1) { this.tell(`散成 ${n} 片了`, "摺起來的那一邊全剪掉，就連不住。要留一點邊。"); this.go(); } else { this.tell(this.msg || (holes ? `${P.cuts} 刀，變成 ${holes} 個洞` : "打開，左右都一樣"), this.sub + "滿意就拿去印，還想改就再摺、再剪。"); this.go(); } }
    if (s === PRINT && this.ring) { this.tell("掛環要放哪裡？", this.hook.S.length > 1 ? "點一個圓點，那一邊就朝上。" : "只有這裡接得牢。"); this.btn("就放這裡"); }
    else if (s === PRINT) {
      const B = this.bed, n = Math.floor(B.n + 1e-6), full = n >= LAYERS, i = n + 1;
      if (full) this.tell(`${LAYERS} 層，印好了`, "才 10 張紙那麼厚，拉拉看，拉不破。"); else if (!B.n) this.tell("看它怎麼印", "塑膠加熱變軟，從噴頭擠出來，像擠牙膏。"); else if (this.fast) this.tell(`印到第 ${i} 層`, "一層大約是兩張影印紙那麼厚。"); else this.tell(`第 ${i} 層，${B.rim ? "先描邊" : "來回填滿"}`, B.rim ? "真的線比自動鉛筆的筆芯還細，這裡畫粗一點才看得到。" : n % 2 ? "換個方向，跟下面那層交叉，才黏得牢。" : "碰到洞就不擠，跳過去再接著擠。");
      this.btn(full ? this.kit.up : this.timer ? "停一下" : B.n ? "繼續印" : "開始印", full ? "再看一次" : B.n ? this.fast ? "慢慢看" : "快一點" : "");
    }
    if (s === HANG) { const next = wide.matches && this.parts.some(p => !p); this.kit.tree ? this.tell("搖搖看這棵樹", (mouse.matches ? "在樹上按住左右拖" : "手指在樹上左右滑") + "，雪會掉下來。") : this.tell("推推看太陽", (mouse.matches ? "在窗戶上按住左右拖" : "手指在窗戶上左右滑") + "，影子就在桌上跑。"); this.btn(next ? "換旁邊的人剪" : "再剪一片", this.far() ? this.sent === this.parts[this.last || 0] ? "" : "傳到電腦" : "存成列印檔"); }
  },
  /* 摺和剪的時候：要摺還是要剪自己決定，隨時可以換 */
  free() { return this.step >= FOLD && this.step <= OPEN && !this.shot; },
  go() { const P = this.paper; this.btn(P.k ? "打開看看" : !P.cuts ? "" : P.pieces() > 1 ? "退回一刀" : "拿去印"); },
  hold(t) { const P = this.paper; if (P.busy) return; this.tool = t; this.msg = this.sub = ""; this.step = t === "cut" ? CUT : P.cuts && !P.k ? OPEN : FOLD; this.show(); },
  /* 打開以後數洞：只多剪一刀，就說那一刀多了幾個 */
  count() { const P = this.paper, n = P.holes(), w = this.seen, one = w && w.cuts && P.cuts === w.cuts + 1 && n > w.n; this.seen = { cuts: P.cuts, n }; this.msg = one ? `多了 ${n - w.n} 個洞` : ""; this.sub = one ? `現在一共 ${n} 個。` : ""; },
  back1() { const P = this.paper; if (P.busy || !P.undo()) return; if (this.seen && P.cuts < this.seen.cuts) this.seen = null; this.msg = this.sub = ""; if (this.step === OPEN && !P.cuts) this.step = FOLD; this.show(); },
  /* 摺幾次、幾層。雪花第二下是摺成三等份 */
  folded() {
    const P = this.paper, L = P.layers, more = P.k < P.max, six = P.way === "six";
    if (!P.k) this.tell("點一下紙，摺一次", six ? "雪花有六個角，要先對摺，再摺成三等份。" : "可以摺一次、兩次或三次。");
    else if (six && P.k === 1) this.tell("對摺，2 層", "再點一下，摺成三等份，才會有六個角。"); else this.tell(six && P.k === 3 ? "摺成三等份，6 層" : `摺 ${FOLDS[P.way].tap.indexOf(P.k) + 1} 次，${L} 層`, `剪一個洞，打開會${P.cuts ? "多" : "有"} ${L} 個。` + (more ? "可以再摺，也可以剪。" : "要剪就按「剪」。")); this.go();
  },
  to(s) { this.step = s; if (s <= OPEN) this.tool = s === CUT ? "cut" : "fold"; this.msg = this.sub = ""; this.show(); },
  pick(k) { this.shot = false; this.seen = null; this.paper.reset(true, k); this.paper.draw(); this.to(FOLD); },
  async main() {
    const P = this.paper; if (P.busy) return;
    if (this.free() && P.k) { this.btn(); $("peek").hidden = true; $("papermake").classList.remove("peeking"); await P.open(); if (!this.on()) return; this.to(P.cuts ? OPEN : FOLD); if (P.cuts) { this.count(); this.show(); } return; }
    if (this.free() && !P.cuts) return; if (this.free() && P.pieces() > 1) return this.back1();
    if (this.step <= OPEN) { this.part = this.hook.set(P.F, this.shot ? this.even === 6 || this.even === 3 : P.way === "six", this.kit.ink); this.ring = true; return this.to(PRINT); }
    if (this.step === PRINT) { if (this.ring) { this.ring = false; this.bed.set(this.part, this.kit.ink); this.fast = still.matches; this.told = false; return this.show(); } if (this.bed.n >= LAYERS) return this.hang(); if (this.timer) this.halt(); else this.run(); return this.show(); }
    if (this.step === HANG) { this.who = this.parts.findIndex(p => !p); if (this.who < 0 || !wide.matches) this.who = this.last === 0 && wide.matches ? 1 : 0; if (!wide.matches) { if (this.room) this.room.take(0); this.parts[0] = null; } this.to(PICK); }
  },
  async second() {
    const P = this.paper; if (P.busy) return; if (this.step === PICK || (this.shot && this.step < PRINT)) return snap(this.id);
    if (this.step === PRINT) { if (this.bed.n >= LAYERS) { this.bed.set(this.part, this.kit.ink); this.fast = still.matches; this.told = false; this.run(); } else { this.fast = !this.fast; this.told = true; } return this.show(); }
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
  /* 印：前兩層慢慢擠給你看，看懂了自己變快；自己按過快慢就照你的 */
  run() { let last = performance.now(); const key = () => this.bed.n && Math.floor(this.bed.n + 1e-6) + "" + this.bed.rim + this.fast; const f = n => { if (!this.on() || this.step !== PRINT) return this.halt(); const k = key(); this.bed.tick(Math.min(.05, (n - last) / 1000), !this.fast); last = n; if (this.bed.n >= 2 && !this.told) { this.fast = true; this.told = true; } if (this.bed.n >= LAYERS) { this.halt(); return this.show(); } if (key() !== k) this.show(); this.timer = requestAnimationFrame(f); }; this.timer = requestAnimationFrame(f); },
  halt() { cancelAnimationFrame(this.timer); this.timer = 0; },
  /* 上一步：掛好 → 印好的樣子 → 選掛環 → 打開的紙 */
  back() { if (this.step === HANG) { if (this.last !== undefined) this.who = this.last; return this.to(PRINT); } this.halt(); if (this.ring) { this.ring = false; this.to(OPEN); return this.paper.draw(); } this.ring = true; this.show(); },
  /* 老師自己的手機：列印檔存在手機裡沒有用，傳到電腦那邊 */
  far() { return signed.ok && !mouse.matches; },
  async save() {
    const p = this.parts[this.last || 0]; if (!p) return; if (this.far()) { const t = themes().find(t => t.kid === this.id), ok = this.sent === p || await K.keep(t.id, p); this.sent = p; this.show(); return this.tell(ok ? "傳過去了" : "先記著了", (ok ? "" : "連上網路會自己傳。") + `電腦打開「${t.name}」，在「剪好的紙」下載。`); }
    const { toSTL } = await import("./room.js?v=2026.12.24.13"), e = estimate(p), name = await save(this.id === "snow" ? "snowflake.zip" : "window-flower.zip", [[this.id === "snow" ? "snowflake.stl" : "window-flower.stl", new Uint8Array(toSTL(p))]]); name ? this.tell("存好了", `${opened(name)}。5 公分寬，大約印 ${e.min} 分鐘。`) : this.tell("沒有存成", "再按一次「存成列印檔」，跳出來的視窗要按允許。");
  },
  sheets() {
    const C = INKS[this.kit.ink], c = `rgb(${C.top})`; $("pick").innerHTML = ""; for (const k of this.kit.sheets) { const b = document.createElement("button"), f = SHEETS[k][1], t = []; b.type = "button"; for (let i = 0; i < 180; i++) { const g = i * Math.PI / 90; let r = 300; while (r > 0 && !f(Math.cos(g) * r, Math.sin(g) * r)) r -= 1; t.push((Math.cos(g) * r).toFixed(1) + " " + (Math.sin(g) * r).toFixed(1)); } const d = "M" + t.join("L") + "Z"; b.innerHTML = `<svg viewBox="-290 -290 580 600" aria-hidden="true"><path d="${d}" transform="translate(3 13)" fill="#3f5a54"/><path d="${d}" transform="translate(0 5)" fill="${C.dark}"/><path d="${d}" fill="${c}"/></svg>${SHEETS[k][0]}`; b.addEventListener("click", () => this.pick(k)); $("pick").append(b); }
  },
  bind() {
    const cv = $("cv"), P = this.paper, at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const fold = async () => { if (P.k >= P.max) return this.tell("不能再摺了", "太厚就剪不動。要剪就按「剪」。"); this.step = FOLD; this.msg = this.sub = ""; if (await P.foldOnce()) this.show(); };
    cv.addEventListener("pointerdown", e => { if (P.busy || !this.free()) return; if (this.tool === "fold") return fold(); e.preventDefault(); cv.setPointerCapture(e.pointerId); P.line = [at(e)]; });
    cv.addEventListener("pointermove", e => { if (!P.line) return; for (const q of e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) { const p = at(q), l = P.line[P.line.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2.5) P.line.push(p); } P.draw(); });
    const end = () => { const l = P.line; if (!l) return; P.line = null; if (l.length < 4) { P.draw(); this.msg = "圈一塊，剪掉"; this.sub = ""; return this.show(); } this.cut(P.cut(l.map(p => P.toPaper(p[0], p[1])))); };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", () => { P.line = null; P.draw(); });
    // 用鍵盤：按 Enter 摺一次；剪的時候照樣品剪一刀
    cv.addEventListener("keydown", e => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (P.busy || !this.free()) return; if (this.tool === "fold") fold(); else { const D = this.kit.demo, s = D[(P.cuts + 3) % D.length].cuts, c = s[1 + P.cuts % (s.length - 1)], a = 2 * Math.PI / P.layers; this.cut(P.cut(c.map(([u, r]) => [Math.sin(u * a) * r * 270, -Math.cos(u * a) * r * 270]))); } });
    $("b1").addEventListener("click", () => this.main()); $("b2").addEventListener("click", () => this.second()); $("undo").addEventListener("click", () => this.back1()); $("tF").addEventListener("click", () => this.hold("fold")); $("tC").addEventListener("click", () => this.hold("cut")); $("swap").addEventListener("click", () => { if (P.busy) return; if (this.step > OPEN) return this.back(); this.shot = false; this.to(PICK); });
    const rc = $("win"); let d = null; rc.addEventListener("pointerdown", e => { if (!this.room) return; rc.setPointerCapture(e.pointerId); d = [e.clientX, e.clientY, this.room.az, this.room.el]; }); rc.addEventListener("pointermove", e => { if (d) this.room.setSun(d[2] - (e.clientX - d[0]) * .28, d[3] - (e.clientY - d[1]) * .16); }); for (const n of ["pointerup", "pointercancel"]) rc.addEventListener(n, () => d = null);
    rc.addEventListener("keydown", e => { const k = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (k && this.room) { e.preventDefault(); this.room.setSun(this.room.az + k[0], this.room.el + k[1]); } });
    wide.addEventListener("change", () => { if (this.on()) { this.show(); if (wide.matches || this.step === HANG) this.window(); } });
  },
  cut(r) {
    const P = this.paper;
    if (r.small) { this.msg = "圈大一點"; this.sub = "剪刀要圍住紙的一小塊。"; } else if (r.all) { this.msg = "這樣會整片剪掉"; this.sub = "換個地方，圈小一點。"; }
    else if (r.hole) { this.msg = `剪了 ${P.cuts} 刀`; this.sub = "洞在中間，剪刀剪不到。真的紙要用打洞器。"; } else { this.msg = `剪了 ${this.paper.cuts} 刀`; this.sub = this.paper.cuts < 3 ? "靠摺線剪一塊，再靠另一邊剪一塊。" : P.k ? "打開的樣子在旁邊。想多摺一次，按「摺」。" : "沒有摺，剪一刀只有一個洞。"; } this.show();
  }
};
