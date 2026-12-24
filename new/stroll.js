/* 有轉，為什麼不會走？
   同一台機器人，換腳、換腳尖、換屁股、換快慢，照力學算給孩子看（gait.js）。
   在滑的地方留下紅色刮痕，抓住的地方留下綠色腳印。一次只換一格，才知道是哪一格有用。
   孩子那一頁（Stroll）和大螢幕的簡報（vis.js 的 feet）用同一條跑道（Track）。 */
import { Walker, LEGS, AXLE, TAIL } from "./gait.js?v=2026.12.24.11";

const $ = id => document.getElementById(id), NS = "http://www.w3.org/2000/svg", el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; }, f = n => n.toFixed(1), still = matchMedia("(prefers-reduced-motion:reduce)");
const YEL = "#e6b63d", BONE = "#efeadc", AZU = "#5fb0cb", DIM = "#41899f", INK = "#1b2329", RED = "#e0614c", OK = "#8fbf9a";

/* ---------- 可以換的四格：名稱、[代號, 叫什麼, 怎麼組, 為什麼, 應該變遠(1)還是變近(-1)] ---------- */
export const PARTS = {
  legs: ["腳", [["bent", "長腳", "長的彎棍，第三個孔對著馬達中間。", "", 0], ["short", "短腳", "短的直棍，一頭鎖在馬達中間。", "腳短，一步比較小。", -1], ["cross", "十字腳", "兩根直棍疊成十字，中間鎖在馬達上。", "四隻腳輪流踩，滑掉的比較少。", 1], ["wheel", "歪輪子", "藍色大輪子鎖在馬達上，往旁邊歪一個孔。", "輪子外面是橡膠，又一直碰著桌子。", 1]]],
  shoe: ["腳尖", [["hard", "硬塑膠", "棍子直接碰桌子。", "塑膠很滑。", -1], ["soft", "包橡膠", "腳尖繞幾圈黃色橡皮筋。", "橡膠抓得住桌子。", 1]]],
  tail: ["屁股", [["ball", "滾球", "後面裝滾球的座子。", "球卡在座子裡，是磨著走的。", -1], ["wheels", "小輪子", "滾球拿掉，換兩個小輪子。", "輪子會滾，不用拖著走。", 1]]],
  speed: ["馬達", [["mid", "普通", "半秒多一點轉一圈。", "", 0], ["fast", "轉快", "程式裡的力氣改大。", "轉越快，腳越抓不住。", -1], ["slow", "轉慢", "程式裡的力氣改小。", "慢慢轉，腳才抓得住。", 1]]]
};
export const FIRST = { legs: "bent", shoe: "hard", tail: "ball", speed: "mid" };
const KEYS = Object.keys(PARTS), pick = (k, v) => PARTS[k][1].find(o => o[0] === v), rub = S => S.legs === "wheel", real = S => rub(S) ? { ...S, shoe: "soft" } : S; // 歪輪子本身就是橡膠
/* 換了哪幾格，連起來當名字 */
export const nameOf = S => KEYS.filter(k => S[k] !== FIRST[k] && !(k === "shoe" && rub(S))).map(k => pick(k, S[k])[1]).join("＋") || "一開始";
const TURNS = 5;

/* ---------- 機器人：從旁邊看，照老師組的那一台畫。單位公釐，往上是負的 ---------- */
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`, box = (x, z, w, h, c, r = 0) => `<rect x="${x}" y="${-z - h}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`, line = p => p.map(([x, z], i) => (i ? "L" : "M") + f(x) + " " + f(-z)).join("");
const beam = p => { const d = line(p); let s = `<path d="${d}" fill="none" stroke="#75868f" stroke-width="9.200" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="7.400" stroke-linecap="round" stroke-linejoin="round"/>`; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], n = Math.max(1, Math.round(Math.hypot(c - a, e - b) / 8)); for (let j = i > 1 ? 1 : 0; j <= n; j++) s += dot(f(a + (c - a) * j / n), f(-(b + (e - b) * j / n)), 1.900, "#5d6c75"); } return s; };
const band = ([x, z]) => dot(x, -z, 5.400, YEL) + dot(x, -z, 2.200, INK);
/* 藍色大輪子：十字排的孔，中間是十字孔 */
const wheel = ([r, e]) => `<g transform="translate(${e} 0)">` + dot(0, 0, r, AZU) + dot(0, 0, r - 5, "#2c363c") + `<path d="M0 -21V21M-21 0H21" stroke="#46555d" stroke-width="7.600" stroke-linecap="round"/>` + [-16, -8, 8, 16].map(d => dot(d, 0, 2.300, INK) + dot(0, d, 2.300, INK)).join("") + `<path d="M0 -2.400V2.400M-2.400 0H2.400" stroke="${INK}" stroke-width="1.700"/></g>`;
const legSVG = ({ legs, shoe }) => { const L = LEGS[legs]; return (L.wheel ? wheel(L.wheel) : L.arms.map(beam).join("") + (shoe === "soft" ? L.tips.map(band).join("") : "")) + (L.wheel ? dot(0, 0, 2.600, BONE) + dot(-8, 0, 2.600, BONE) : legs === "bent" ? dot(-8, 0, 2.600, BONE) + dot(8, 0, 2.600, BONE) : dot(0, 0, 2.600, BONE)); };
const tailSVG = k => { const [x, r, z] = TAIL[k], y = -z - r; return box(-9, 22, 10, 22, DIM, 2) + (k === "ball" ? dot(x, y, r, "#fbf8ef") + `<path d="M${x - 11} ${y + 3}V${y - 6}A11 11 0 0 1 ${x + 11} ${y - 6}V${y + 3}Z" fill="${AZU}"/>` : box(-11, 6, 6, 20, DIM, 2) + dot(x, y, r, "#2c363c") + dot(x, y, r - 4, BONE) + dot(x, y, 2, INK)); };
const bodySVG = ({ tail }) => `<path d="M16 -54C-34 -112 36 -118 34 -55" fill="none" stroke="#e9e0c4" stroke-width="4.500"/>` + tailSVG(tail) + box(19, 0, 45, 24, AZU, 2) + box(62, 0, 23, 24, BONE, 3) + box(0, 24, 88, 22, YEL, 2) + box(0, 45, 88, 11, BONE, 3) + [[8, 40], [8, 32], [80, 40], [80, 32], [18, 28], [70, 28]].map(([x, z]) => dot(x, -z, 2.500, "#a87f22")).join("") + [22, 36, 58].map(x => box(x, 42, 10, 6, "#cfc9b8", 1)).join("")
  + box(88, 38, 7, 14, "#a8456b", 1.500) + box(93.400, 29.400, 14, 25.200, "#75868f", 3.400) + box(94, 30, 13, 24, INK, 3) + box(106, 30, 13, 24, "#fbf8ef", 3) + dot(AXLE[0], -AXLE[1], 11.500, "#7fc3d6") + [[-8, 0], [8, 0], [0, -8], [0, 8]].map(([a, b]) => dot(AXLE[0] + a, -AXLE[1] + b, 2, DIM)).join("");

/* ---------- 跑道：桌面、尺、刮痕、機器人，左上角是每一次走多遠 ---------- */
const X0 = 60, NOSE = X0 + 119; // 主機後面一開始在哪、感測器的最前面在哪（尺從這裡開始）
let many = 0;
export class Track {
  constructor(root) {
    root.innerHTML = `<div class="track"><svg></svg><ol class="tries" hidden></ol></div>`; this.svg = root.querySelector("svg"); this.ol = root.querySelector("ol"); this.world = el("g", {}, this.svg); const id = "tk" + ++many, G = n => el("g", { id: id + n }, this.world); this.ground = G("g"); this.marks = G("m"); this.bot = G("b"); this.cam = 0; this.job = 0;
    this.lens = el("g", { class: "lens" }, this.svg); this.lens.innerHTML = `<clipPath id="${id}c"><circle r="1"/></clipPath><circle class="bg"/><g clip-path="url(#${id}c)"><g>${["g", "m", "b"].map(n => `<use href="#${id}${n}"/>`).join("")}</g></g><circle class="rim"/><text text-anchor="middle" font-family="Iansui W, serif"></text>`; this.set(FIRST);
    this.eye = new ResizeObserver(() => { if (this.svg.isConnected) this.fit(); else this.eye.disconnect(); }); this.eye.observe(this.svg);
  }
  fit() {
    const r = this.svg.getBoundingClientRect(); if (!r.width || !r.height) return; const A = r.width / r.height, W = Math.max(280, Math.min(760, 205 * A)), H = W / A, k = r.width / W, t = Math.max(15, Math.min(26, r.height * .045)) / k, low = t * 1.700 + 9 / k; this.W = W; this.svg.setAttribute("viewBox", `0 ${f(low - H)} ${f(W)} ${f(H)}`);
    const g = this.ground; g.replaceChildren(); el("path", { d: `M-500 0H2600V${f(low + 2)}H-500Z`, fill: "#2b3a42" }, g); let d = ""; for (let c = 0; c <= 230; c++) d += `M${NOSE + c * 10} 0V${c % 10 ? c % 5 ? 3 : 5 : 8}`; el("path", { d, stroke: "#8b9da5", "stroke-width": .800 }, g);
    for (let c = 0; c <= 230; c += 10) el("text", { x: NOSE + c * 10, y: f(9 + t * .950), "font-size": f(t), fill: "#c3cfd3", "text-anchor": "middle", "font-family": "system-ui, sans-serif" }, g).textContent = c;
    const R = Math.max(58, Math.min(150, r.height * .300, r.width * .200)) / k, top = low - H, L = this.lens; this.R = R; L.setAttribute("transform", `translate(${f(W - R - 14 / k)} ${f(top + R + 6 / k)})`); for (const c of L.querySelectorAll("circle")) c.setAttribute("r", f(R)); L.lastChild.setAttribute("y", f(R * .800)); L.lastChild.setAttribute("font-size", f(R * .270)); this.pan(true); this.look(true);
  }
  /* 放大鏡：跟著踩在地上的那一點。腳不動、桌子在動，就是在滑 */
  look(now) { const t = this.w && this.w.touch, x = t && t[0] + X0 - this.x0; if (x) this.at = now || this.at === undefined ? x : this.at + (x - this.at) * .350; if (!this.R) return; const g = this.lens.children[2].firstChild; g.setAttribute("transform", `translate(0 ${f(this.R * .300)}) scale(2.600) translate(${f(-(this.at || NOSE))} 0)`); const m = !t ? "" : Math.abs(t[1]) > 45 ? "slip" : "grip"; if (m !== this.lens.dataset.s) { this.lens.dataset.s = m; this.lens.lastChild.textContent = m ? m === "slip" ? "在滑" : "抓住了" : "腳在空中"; } }
  /* 鏡頭跟著牠 */
  pan(now) { const to = Math.max(0, this.gone + X0 + 60 - (this.W || 300) * .5); this.cam = now ? to : this.cam + (to - this.cam) * .12; this.world.setAttribute("transform", `translate(${f(-this.cam)} 0)`); }
  /* 換一種組法，站回起點 */
  set(S, hot) {
    this.job++; this.lens.classList.remove("on"); this.ol.classList.remove("off"); this.S = { ...S }; const o = real(S); this.w = new Walker(o); this.w.run(.3, false); this.x0 = this.w.gone; this.q0 = this.w.turns; this.bot.innerHTML = `<g>${bodySVG(o)}</g><g>${legSVG(o)}</g>`; this.marks.replaceChildren(); this.last = {}; this.print = -99; this.place(); this.pan(true);
    if (hot) { const w = this.w, c = Math.cos(w.th), n = Math.sin(w.th), on = (x, z) => [w.p[0] + c * x - n * z, w.p[1] + n * x + c * z], ax = on(...w.a), al = w.th - w.q, tip = (LEGS[S.legs].tips[0] || [8, 0]), [x, z, r] = hot === "tail" ? [...on(...w.body[w.body.length - 1]), 17] : hot === "shoe" ? [ax[0] + Math.cos(al) * tip[0] - Math.sin(al) * tip[1], ax[1] + Math.sin(al) * tip[0] + Math.cos(al) * tip[1], 13] : [ax[0], ax[1], hot === "legs" ? 34 : 17], e = el("circle", { class: "hot", cx: f(x + X0 - this.x0), cy: f(-z), r }, this.bot); e.addEventListener("animationend", () => e.remove()); }
  }
  get turns() { return this.w.turns - this.q0; }
  get gone() { return this.w.gone - this.x0; }
  get cm() { return Math.max(0, Math.round(this.gone / 10)); }
  run(s, on = true) {
    const w = this.w, shift = X0 - this.x0; for (let left = s; left > 1e-4 && !w.fell; left -= .004) {
      w.run(Math.min(.004, left), on); const t = w.touch;
      if (t && Math.abs(t[1]) > 45) this.scratch("foot", t[0] + shift, 2); else { this.last.foot = null; const x = t && t[0] + shift; if (t && Math.abs(x - this.print) > 5) { this.print = x; el("ellipse", { cx: f(x), cy: 2.200, rx: 3.200, ry: 1.300, fill: OK }, this.marks); } }
      if (this.S.tail === "ball") { const [bx, bz, r] = w.body[w.body.length - 1], c = Math.cos(w.th), n = Math.sin(w.th); if (w.p[1] + n * bx + c * bz < r + .100) this.scratch("tail", w.p[0] + c * bx - n * bz + shift, 5); else this.last.tail = null; }
    } while (this.marks.childElementCount > 320) this.marks.firstChild.remove(); this.place();
  }
  /* 滑過去的地方，接著上一段畫成一條 */
  scratch(who, x, y) { const L = this.last[who]; if (!L) { this.last[who] = { a: x, b: x, e: null }; return; } if (Math.abs(x - L.b) < .600) return; if (L.e && (x - L.b) * (L.b - L.a) < 0 || Math.abs(x - L.b) > 14) { this.last[who] = { a: L.b, b: x, e: null }; return this.scratch(who, x, y); } L.b = x; if (!L.e) L.e = el("path", { stroke: RED, "stroke-width": 1.600, "stroke-linecap": "round", fill: "none", opacity: who === "tail" ? .55 : 1 }, this.marks); L.e.setAttribute("d", `M${f(L.a)} ${y}H${f(L.b)}`); }
  /* 把身體和腳擺到算出來的位置 */
  place() { const w = this.w, [cx, cz] = w.c, x = w.p[0] + X0 - this.x0, g = `translate(${f(x)} ${f(-w.p[1])}) rotate(${(-w.th * 57.2958).toFixed(2)}) translate(${f(-cx)} ${f(cz)})`; this.bot.children[0].setAttribute("transform", g); this.bot.children[1].setAttribute("transform", `${g} translate(${AXLE[0]} ${-AXLE[1]}) rotate(${(w.q * 57.2958).toFixed(2)})`); }
  /* 走五圈；第一圈慢慢播，開著放大鏡看腳。走完告訴 done */
  go(done, alive = () => true) {
    this.set(this.S); const job = this.job, L = this.lens, ok = () => job === this.job && alive(), end = () => { L.classList.remove("on"); if (!this.w.fell) this.run(.3, false); this.pan(still.matches); done(this.cm); }; if (still.matches) { while (this.turns < TURNS && !this.w.fell) this.run(.05); return end(); }
    const calm = 2 * Math.PI / this.w.want / 2.600; let last = performance.now(); this.look(true); L.classList.add("on"); this.ol.classList.add("off");
    const tick = n => { if (!ok()) return; const dt = Math.min(.034, (n - last) / 1000), first = this.turns < 1.050; last = n; this.run(first ? dt * calm : dt); this.pan(); if (first) this.look(); else L.classList.remove("on"); if (this.turns < TURNS && !this.w.fell) return void requestAnimationFrame(tick); end(); this.ol.classList.remove("off"); let k = 0; const slow = () => { if (!ok() || k++ > 50) return; this.pan(); requestAnimationFrame(slow); }; slow(); }; requestAnimationFrame(tick);
  }
  /* 不播動畫，直接算會走多遠 */
  static far(S) { const w = new Walker(real(S)); w.run(.3, false); const x = w.gone, q = w.turns; while (w.turns - q < TURNS && !w.fell) w.run(.004); if (!w.fell) w.run(.3, false); return Math.max(0, Math.round((w.gone - x) / 10)); }
  list(L) { const top = Math.max(40, ...L.map(t => t[1])); this.ol.innerHTML = L.map(([n, cm]) => `<li><i style="width:${Math.max(1, cm / top * 100).toFixed(1)}%"></i><span>${n}</span><b>${cm} 公分</b></li>`).join(""); this.ol.hidden = !L.length; }
}

/* ---------- 孩子的這一頁 ---------- */
const swap = `<svg class="sw" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6.4A5.4 5.4 0 0 1 12.8 5M13 9.6A5.4 5.4 0 0 1 3.2 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M13.6 1.9V5.7H9.8ZM2.4 14.1V10.3H6.2Z" fill="currentColor"/></svg>`;
export const Stroll = {
  enter() { if (!this.t) this.init(); this.on = true; this.t.fit(); },
  leave() { this.on = false; this.stop(); },
  init() {
    this.S = { ...FIRST }; this.tries = []; this.t = new Track($("wkS")); $("wkM").innerHTML = KEYS.map(k => `<button type="button" class="mod" data-k="${k}"></button>`).join(""); this.ask(); this.show();
    $("wkM").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) this.turn(b.dataset.k); }); $("wkG").addEventListener("click", () => this.busy ? (this.stop(), this.ask()) : this.go());
  },
  say(h, p) { $("wkH").textContent = h; $("wkP").textContent = p; },
  ask() { this.say("有轉，為什麼不會走？", "先讓牠走一次，看牠的腳。"); },
  stop() { if (this.busy) { this.busy = false; this.t.set(this.S); $("wkG").textContent = "走走看"; } },
  /* 四格：現在是什麼，下面幾個點是總共有幾種 */
  show() { for (const b of $("wkM").children) { const k = b.dataset.k, [name, L] = PARTS[k], fix = k === "shoe" && rub(this.S), v = fix ? "soft" : this.S[k], o = pick(k, v); b.innerHTML = `<small>${name}</small><b>${fix ? "橡膠" : o[1]}</b>${fix ? "" : swap}<span>${fix ? "" : L.map(x => `<i${x[0] === v ? ' class="on"' : ""}></i>`).join("")}</span>`; b.setAttribute("aria-label", `${name}：${fix ? "橡膠" : o[1]}${fix ? "" : "，按一下換下一種"}`); b.setAttribute("aria-disabled", fix); } },
  turn(k) {
    if (k === "shoe" && rub(this.S)) return this.say("這一格不用換", "歪輪子的外面本來就是橡膠。"); const L = PARTS[k][1], i = L.findIndex(o => o[0] === this.S[k]), o = L[(i + 1) % L.length]; this.busy = false; this.S = { ...this.S, [k]: o[0] }; this.t.set(this.S, k); this.show(); $("wkG").textContent = "走走看"; this.say(`${o[1]}，會走比較遠嗎？`, o[2]);
  },
  go() {
    this.busy = true; $("wkG").textContent = "停"; this.say("看牠的腳", "紅色是在滑，綠色是抓住了。"); if (matchMedia("(max-height:479px)").matches) $("wkS").scrollIntoView({ block: "nearest" });
    this.t.go(cm => {
      this.busy = false; $("wkG").textContent = "再走一次"; const S = this.S, was = this.tries[this.tries.length - 1], diff = was ? KEYS.filter(k => real(S)[k] !== real(was.S)[k] && !(k === "shoe" && rub(S) !== rub(was.S))) : []; if (!was || diff.length) this.tries.push({ S: { ...S }, cm });
      this.t.list([this.tries[0], ...this.tries.slice(1).slice(-3)].map(t => [nameOf(t.S), t.cm])); this.say(cm < 1 ? "轉了 5 圈，還在原地" : `轉 5 圈，走了 ${cm} 公分`, this.why(S, cm, was, diff));
    }, () => this.on);
  },
  why(S, cm, was, diff) {
    if (!was) return cm < 5 ? "腳一直在滑，推不動身體。換一格，再走走看。" : "換一格，再走走看。"; if (!diff.length) return "組法一樣，走的也一樣遠。換一格試試。"; if (diff.length > 1) return "一次換了好幾格，不知道是誰的功勞。下次只換一格。";
    const k = diff[0], d = cm - was.cm, o = pick(k, real(S)[k]), so = d * o[4] > 0 ? o[3] : ""; return Math.abs(d) < 3 ? `只換了${PARTS[k][0]}，差不多遠。` : `只換了${PARTS[k][0]}，${d > 0 ? "多" : "少"}走 ${Math.abs(d)} 公分。${so}`;
  }
};
