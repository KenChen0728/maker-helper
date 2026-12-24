/* 年獸：側面站在地上，單位是公分。鼻子是顏色感測器，眼睛是距離感測器。
   上課的那一台只有鼻子（2026-12-24 他說的），所以螢幕上的牠閉著眼睛，一直往村子走；腦袋兩句話，和真的 SPIKE 程式一樣：
   鼻子碰到牠怕的顏色 → 逃幾秒；不然 → 往前走。
   加裝了距離感測器，牠才張開眼睛，多一句：看到東西 → 衝；什麼都沒有 → 站著等。 */
const NS = "http://www.w3.org/2000/svg";
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
/* 圓滑的外形；點後面加 1 的地方是剪刀轉彎的尖角 */
export const curve = pts => { const n = pts.length; let d = "M" + pts[0][0] + " " + pts[0][1]; for (let i = 0; i < n; i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n], t = .19, c1 = p1[2] ? p1 : [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t], c2 = p2[2] ? p2 : [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t]; d += `C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0]} ${p2[1]}`; } return d + "Z"; };
export const INK = { back: "#16343c", body: "#23505a", mane: "#3d7b7d", light: "#8fb3a8", bone: "#f1e8d4", eye: "#f0b64d" };

/* 側面的年獸：鼻尖在 (0,-9.6)，腳踩在 y = 0，身體往右長 */
export function side(g, see = true) {
  const cut = (d, fill, p) => { const q = el("g", {}, p || g); el("path", { d, fill: "#071318", opacity: ".32", transform: "translate(.35 .5)" }, q); el("path", { d, fill }, q); return q; };
  const S = {};
  S.tail = cut(curve([[26, -11], [31, -13], [33.6, -18.4], [31.8, -23.6, 1], [36.4, -20.8], [35.6, -25.4, 1], [39.8, -19.2], [38, -11.6], [32, -7], [26, -6.6]]), INK.mane);
  S.legB = el("g", {}, g); cut(curve([[9.4, -7], [13.6, -7], [13.4, -2.4], [14.4, -.1, 1], [7.2, -.1, 1], [9, -3]]), INK.back, S.legB);
  S.legD = el("g", {}, g); cut(curve([[23.4, -8], [28.6, -8], [28, -3], [28.8, -.1, 1], [21.6, -.1, 1], [23.6, -3.2]]), INK.back, S.legD);
  // 背上的鬃毛
  S.mane = cut(curve([[5, -19], [5.6, -25.6, 1], [9, -22.6], [10.8, -29, 1], [13.6, -24], [17, -28.4, 1], [18.4, -22.8], [22.8, -25.4, 1], [23, -20], [27.4, -20.6, 1], [27.6, -14], [24, -9], [10, -10]]), INK.mane);
  cut(curve([[8, -4.4], [6.4, -10], [8, -17.4], [14, -21.2], [22, -19], [28, -13.4], [28.6, -7.6], [25, -4], [16, -3]]), INK.body);
  cut(curve([[10.4, -4], [12.6, -8], [18, -9.6], [23.8, -7.8], [25.2, -4.4], [18, -2.9]]), INK.light);
  S.legA = el("g", {}, g); cut(curve([[12.4, -8.4], [17.4, -8.4], [17, -2.8], [17.6, 0, 1], [10, 0, 1], [12.2, -3.4]]), INK.body, S.legA); for (const x of [11, 13, 15]) el("path", { d: `M${x} 0L${x + .75} -1.5L${x + 1.5} 0Z`, fill: INK.bone }, S.legA);
  S.legC = el("g", {}, g); cut(curve([[20, -8.4], [25.4, -8.8], [24.8, -3], [25.4, 0, 1], [17.8, 0, 1], [20, -3.6]]), INK.body, S.legC); for (const x of [18.8, 20.8, 22.8]) el("path", { d: `M${x} 0L${x + .75} -1.5L${x + 1.5} 0Z`, fill: INK.bone }, S.legC);
  // 頭：下巴、嘴巴、上半部
  S.head = el("g", {}, g); S.jaw = el("g", {}, S.head);
  cut(curve([[2.2, -6.6, 1], [3.4, -3.4], [8, -2.4], [12.6, -4.6], [13.6, -9, 1], [8, -8]]), INK.body, S.jaw); for (const [x, y] of [[3.3, -5.7], [5.5, -5.1], [7.8, -5]]) el("path", { d: `M${x} ${y}l.95 -2.5l1 2.4Z`, fill: INK.bone }, S.jaw);
  el("path", { d: curve([[3, -7.4], [8, -9.8], [13, -9.6], [12, -6.8], [7, -5.8]]), fill: "#0c1c22" }, S.head); S.head.insertBefore(S.head.lastChild, S.jaw);
  S.top = el("g", {}, S.head);
  for (const [x, y] of [[1.9, -8.5], [4.4, -8.5], [7, -8.7]]) el("path", { d: `M${x} ${y}h2.1l-1.05 2.9Z`, fill: INK.bone }, S.top);
  cut(curve([[8.6, -18.2], [10, -23.4], [7, -27.6, 1], [13.4, -25], [14, -18.6]]), INK.bone, S.top);
  cut(curve([[.6, -8.2, 1], [-.2, -10.6], [1.6, -13.2], [4.6, -14], [6.4, -18], [11, -19.6], [15.4, -16.4], [15.8, -10.6], [13, -8.2, 1], [7, -9]]), INK.body, S.top);
  cut(curve([[4.2, -16.6], [6.4, -19.6, 1], [12.8, -20, 1], [13.6, -17.6], [9, -18]]), INK.mane, S.top);
  S.eyes = el("g", {}, S.top); for (const x of [6.4, 10.4]) { el("circle", { cx: x, cy: -14.9, r: 2.05, fill: "#0c1c22" }, S.eyes); el("circle", { cx: x, cy: -14.9, r: 1.6, fill: INK.eye }, S.eyes); el("ellipse", { cx: x - .5, cy: -14.9, rx: .42, ry: 1.05, fill: "#0c1c22" }, S.eyes); }
  S.lids = el("g", {}, S.top); for (const x of [6.4, 10.4]) { el("circle", { cx: x, cy: -14.9, r: 2.05, fill: "#1c434c" }, S.lids); el("path", { d: `M${x - 1.75} -14.7Q${x} -12.9 ${x + 1.75} -14.7`, fill: "none", stroke: "#0c1c22", "stroke-width": ".55", "stroke-linecap": "round" }, S.lids); }
  S.look = on => { S.eyes.setAttribute("display", on ? "inline" : "none"); S.lids.setAttribute("display", on ? "none" : "inline"); }; S.look(see); // 張開眼睛，或閉著
  S.nose = el("circle", { cx: .75, cy: -11, r: 1.15, fill: "#f7f7f2", stroke: "#0c1c22", "stroke-width": ".45" }, S.top);
  return S;
}

export const TOOLS = { hand: ["手", null], red: ["紅紙", "#c43a2c"], blue: ["藍紙", "#3f6f9f"] };
/* 一隻手拿著紙；沒有紙就是張開的手。原點在紙的中間 */
export function hand(g, kind) {
  const c = TOOLS[kind][1], skin = "#e7bd98", line = "#b98a65";
  if (c) { el("rect", { x: -4.6, y: -6.2, width: 9.2, height: 12.4, rx: .25, fill: "#071318", opacity: ".3", transform: "translate(.4 .5) rotate(-3)" }, g); el("rect", { x: -4.6, y: -6.2, width: 9.2, height: 12.4, rx: .25, fill: c, transform: "rotate(-3)" }, g); el("path", { d: curve([[-1.5, 13], [-2.6, 8.6], [-3.4, 5.4], [-1.2, 3.8], [1.8, 3.6], [4, 5], [3.6, 8.8], [2.8, 13]]), fill: skin, stroke: line, "stroke-width": ".25" }, g); el("path", { d: "M-1.9 3.6c-.6-1.8 1.4-2.6 2-.8l.5 2.6", fill: skin, stroke: line, "stroke-width": ".25", "stroke-linecap": "round" }, g); }
  else { el("path", { d: curve([[-2.4, 11], [-3, 5.6], [-5.6, 2], [-5, .2], [-3.2, 1.2], [-3, -4.8], [-2.2, -5.8], [-1.4, -4.8], [-1.1, -.6], [-.9, -6.6], [0, -7.6], [.8, -6.6], [.9, -.6], [1.4, -5.8], [2.3, -6.6], [3, -5.6], [2.8, .2], [3.5, -3], [4.4, -3.5], [4.9, -2.4], [4.6, 3], [3, 7], [2.8, 11]]), fill: skin, stroke: line, "stroke-width": ".25" }, g); }
}

/* 正面的臉：對摺再剪，打開左右一樣。點只記右半邊。dark = 只看得到輪廓和眼睛（躲在窗外） */
const flip = h => { const r = h.filter(p => p[0] > 0), c = h.filter(p => p[0] === 0), l = r.slice().reverse().map(p => [-p[0], p[1], p[2]]); return curve([c[0], ...r, c[1], ...l]); };
const MANE = [[0, -11.6], [2.4, -10.6], [4.2, -14.8, 1], [6, -10.4], [9.8, -12.6, 1], [9.6, -7.6], [13.6, -7.4, 1], [11.4, -3], [14, 1, 1], [10.8, 2.4], [12, 7, 1], [8.4, 6.4], [7, 10.4, 1], [4.4, 8.4], [2, 9.6], [0, 10.2]];
const HEAD = [[0, -8.6], [4.4, -8.4], [8.2, -5.6], [9.2, -.4], [8.2, 4.6], [4.6, 7.8], [0, 8.6]], SNOUT = [[0, -.6], [2.8, -.4], [5.2, 1.6], [6.4, 4], [3.6, 5.2], [0, 5.4]];
export const maskPath = () => flip(MANE);
export function face(g, dark) {
  const cut = (d, fill) => { if (!dark) el("path", { d, fill: "#071318", opacity: ".32", transform: "translate(.3 .45)" }, g); return el("path", { d, fill }, g); }, c = dark ? { mane: "#1c2c36", body: "#223641", light: "#263b46", bone: "#3b4f59" } : INK;
  cut(flip(MANE), c.mane); for (const s of [1, -1]) cut(curve([[2.6 * s, -7.4], [3, -10.6], [5.6, -13.4], [6.6, -17.6, 1], [8.4, -12.4], [6.6, -7.2]].map((p, i) => i ? [p[0] * s, p[1], p[2]] : p)), c.bone);
  cut(flip(HEAD), c.body);
  if (!dark) { el("path", { d: curve([[-5.6, 3.6], [0, 4.8], [5.6, 3.6], [6.2, 5], [3.4, 7.2], [0, 7.7], [-3.4, 7.2], [-6.2, 5]]), fill: "#0c1c22" }, g); for (const x of [-4.4, -2.1, 2.1, 4.4]) el("path", { d: `M${x - .95} 4.1h1.9L${x} ${Math.abs(x) > 3 ? 6.3 : 6.9}Z`, fill: INK.bone }, g); }
  cut(flip(SNOUT), c.light); for (const s of [1, -1]) cut(curve([[1.4 * s, -5.2, 1], [4.4 * s, -7.4], [7.6 * s, -6, 1], [4.6 * s, -5.6]]), c.mane);
  for (const s of [-1, 1]) { const x = 3.9 * s, e = el("g", { class: "lid" }, g); el("circle", { cx: x, cy: -3, r: 2.5, fill: "#0b161c" }, e); el("circle", { cx: x, cy: -3, r: 1.95, fill: INK.eye }, e); el("ellipse", { "data-pupil": x, cx: x, cy: -3, rx: .55, ry: 1.3, fill: "#0b161c" }, e); }
  if (!dark) el("circle", { cx: 0, cy: .7, r: 1.35, fill: "#f7f7f2", stroke: "#0c1c22", "stroke-width": ".5" }, g);
}

export class Stage {
  constructor(svg, say) {
    this.svg = svg; this.say = say; this.see = 20; this.speed = 40; this.eye = false; this.rest = 1.2; this.flee = 2; this.hue = "red"; this.act = "back"; this.turn = 0; this.obj = null; this.st = "wait"; this.pos = 0; this.v = 0; this.walk = 0; this.quick = matchMedia("(prefers-reduced-motion:reduce)").matches;
    this.bg = el("g", {}, svg); this.beam = el("path", { fill: INK.eye, opacity: ".16" }, svg); this.house = el("g", {}, svg); this.b = el("g", {}, svg); this.S = side(this.b, false); this.o = el("g", {}, svg); this.fit(); new ResizeObserver(() => this.fit()).observe(svg);
  }
  /* 舞台多寬、多高（公分）跟著螢幕走：手機看到 76 公分，電腦看到 130 公分 */
  fit() {
    const r = this.svg.getBoundingClientRect(); if (!r.width || !r.height) return; const A = r.width / r.height, W = Math.max(76, Math.min(140, 46 * A)), H = W / A, first = !this.W; this.W = W; this.H = H; this.svg.setAttribute("viewBox", `0 ${(-H + 7).toFixed(2)} ${W.toFixed(2)} ${H.toFixed(2)}`); this.home = Math.min(W - 40, 78); if (first || this.st === "wait") this.pos = this.home; this.scene(); this.draw();
  }
  scene() {
    const g = this.bg, W = this.W; g.replaceChildren(); // 除夕看不到月亮，只有星星
    let s = 71; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 22; i++) { const x = rnd() * W, y = -38 - rnd() * 92, r = .16 + rnd() * .3; if (y > -this.H + 9) el("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(2), fill: "#8fa3ab" }, g); } el("rect", { x: 0, y: 0, width: W, height: 8, fill: "#2b3a42" }, g); el("path", { d: `M0 0H${W}`, stroke: "#3c4e57", "stroke-width": ".3" }, g);
    for (let x = 0; x <= W; x += 5) el("path", { d: `M${x} 0v${x % 10 ? 1 : 1.8}`, stroke: "#7f929a", "stroke-width": ".22" }, g); for (let x = 10; x < W - 2; x += 10) { const t = el("text", { x, y: 4.4, "font-size": 2.3, fill: "#a9b8bd", "text-anchor": "middle", "font-family": "system-ui, sans-serif" }, g); t.textContent = x; }
    const h = this.house; h.replaceChildren(); el("path", { d: "M-2 0V-13.4H11V0Z", fill: "#0f1b22" }, h); el("path", { d: "M-4 -12.6L4.6 -20L14 -12.6Z", fill: "#0b151b" }, h); this.lamp = el("path", { d: "M2.6 -4.4V-10.2H8V-4.4Z", fill: "#f2c878" }, h); el("path", { d: "M5.3 -4.4V-10.2M2.6 -7.3H8", stroke: "#0f1b22", "stroke-width": ".55" }, h);
  }
  /* 手上的東西：x、y 是公分；null 是放下 */
  hold(kind, x, y) { if (!kind) { this.obj = null; this.o.replaceChildren(); this.kind = null; } else { if (this.kind !== kind) { this.o.replaceChildren(); hand(this.o, kind); this.kind = kind; } this.obj = { kind, x, y }; } this.run(); }
  /* 接上真的樂高：螢幕上的年獸照著牠做。cm 是牠前面多遠有東西，color 是鼻子看到的顏色；沒裝的零件畫淡一點 */
  mirror(r) {
    const S = this.S, dim = (g, v) => g.setAttribute("opacity", v ? 1 : .22); this.real = r; S.look(r ? r.eye : this.eye); dim(S.nose, !r || r.nose); for (const g of [S.legA, S.legB]) dim(g, !r || r.legs > 0); for (const g of [S.legC, S.legD]) dim(g, !r || r.legs > 1);
    if (!r) return this.hold(null); const kind = r.color === 9 ? "red" : r.color === 3 || r.color === 4 ? "blue" : r.cm !== null ? "hand" : null, d = r.color === 9 || r.color === 3 ? Math.min(1.5, r.cm ?? 1.5) : r.cm; if (kind && d !== null && this.home - d > 6) this.hold(kind, this.home - d - (kind === "hand" ? 4 : 4.8), -11.5); else this.hold(null);
  }
  run() { if (!this.on) { this.on = true; this.last = performance.now(); requestAnimationFrame(n => this.tick(n)); } }
  tell(s) { if (this.told !== s) { this.told = s; this.say(s); } }
  tick(n) {
    const dt = Math.min(.05, (n - this.last) / 1000); this.last = n; this.step(dt, n / 1000); this.draw(n / 1000);
    const still = !this.real && this.st === "wait" && !this.obj && Math.abs(this.pos - this.home) < .1 && (this.eye || this.quick || this.calm); if (still || this.svg.closest("[hidden]")) { this.on = false; return; } requestAnimationFrame(m => this.tick(m));
  }
  step(dt, t) {
    if (this.real) { this.st = this.real.now || "wait"; this.pos = this.home; const still = this.st === "wait" || this.st === "flee" && this.act === "stop"; if (!still) this.walk += dt * 11; this.turn = this.st === "flee" && this.act === "spin" ? this.turn + dt * 7 : 0; return; }
    const o = this.obj, edge = o ? o.x + (o.kind === "hand" ? 4 : 4.8) : 0, d = o ? this.pos - edge : 1e9, level = o && o.y > -21 && o.y < 2, near = level && d < 1.9 && d > -7, speed = this.eye ? 8 + this.speed * .52 : 3 + this.speed * .22; this.d = d;
    if (this.st === "in") { this.t -= dt; if (this.t <= 0) { this.st = this.eye ? "wait" : "home"; this.rest = 1.4; this.lamp.setAttribute("fill", "#f2c878"); } else return; }
    if (this.st === "flee") { this.t -= dt; if (this.act === "back") this.pos = Math.min(this.W - 20, this.pos + (10 + this.speed * .45) * dt); if (this.act === "spin") this.turn += dt * (3 + this.speed * .08); if (this.act !== "stop") this.walk += dt * 13; if (this.t <= 0) { this.st = "wait"; this.turn = 0; this.rest = .3; this.tell("wait"); } return; }
    if (near && o.kind === this.hue) { this.st = "flee"; this.t = this.flee; this.tell("flee"); return; }
    if (this.eye) { // 有眼睛：看到東西才衝，沒看到就站著
      if (level && d > -7 && d <= this.see) { this.st = "go"; this.tell(near ? o.kind === "hand" ? "bite" : "other" : "go"); this.go(speed * dt * (near ? .55 : 1), dt); return; }
      this.st = "wait"; this.tell(level && d <= -7 && d > -34 ? "beside" : "wait"); if (!o) this.back(dt); return;
    }
    if (this.st === "home") { if (this.back(dt)) this.st = "wait"; return; }
    if ((this.quick || this.calm) && !o) { this.st = "wait"; this.back(dt); return; } // 不要一直動的人：手上拿東西靠近，牠才走
    if (this.rest > 0 && !near) { this.rest -= dt; this.st = "wait"; return; }
    this.st = "go"; this.tell(near ? o.kind === "hand" ? "bite" : "other" : level && d <= -7 && d > -34 ? "beside" : "go"); this.go(speed * dt * (near ? .5 : 1), dt);
  }
  /* 往村子走；走進去燈就熄了 */
  go(far, dt) { this.pos -= far; this.walk += dt * 11; if (this.pos < 13) { this.st = "in"; this.t = 1.8; this.lamp.setAttribute("fill", "#25343c"); this.tell("in"); } }
  /* 走回原來的地方；到了回傳 true */
  back(dt) { const k = this.home - this.pos; if (Math.abs(k) < .1) return true; this.pos += Math.sign(k) * Math.min(Math.abs(k), 30 * dt); this.walk += dt * 9; }
  draw(t) {
    const S = this.S, go = this.st === "go" || this.st === "home", fl = this.st === "flee", w = this.quick ? 0 : this.walk; const sw = p => (go || fl && this.act !== "stop" || (this.st === "wait" && !this.obj && Math.abs(this.pos - this.home) > .1)) ? Math.sin(w + p) : 0, rot = (g, a, x, y) => g.setAttribute("transform", `rotate(${a.toFixed(1)} ${x} ${y})`);
    const face = this.turn ? this.quick ? Math.sign(Math.cos(this.turn)) || 1 : Math.cos(this.turn) : 1; this.b.setAttribute("transform", `translate(${this.pos.toFixed(2)} ${(-Math.abs(sw(0)) * .7).toFixed(2)})` + (face === 1 ? "" : ` translate(18 0) scale(${face.toFixed(3)} 1) translate(-18 0)`)); // 轉圈圈：像紙片一樣轉過去再轉回來
    rot(S.legA, sw(0) * 16, 15, -8); rot(S.legB, sw(Math.PI) * 16, 11.5, -7); rot(S.legC, sw(Math.PI) * 16, 22.6, -8); rot(S.legD, sw(0) * 16, 26, -8); rot(S.tail, sw(1) * 7, 27, -9); rot(S.jaw, go ? -11 : fl ? -4 : 2, 13, -7); rot(S.head, fl ? 7 : go ? -3 : 0, 14, -12);
    S.nose.setAttribute("fill", fl ? "#e0503d" : "#f7f7f2"); S.eyes.setAttribute("transform", fl ? "translate(0 -.6)" : "");
    const x = this.pos + 5, L = Math.min(this.see + 5, x); this.beam.setAttribute("d", `M${x.toFixed(2)} -15.4L${(x - L).toFixed(2)} ${(-15 - L * .17).toFixed(2)}V${(-15 + L * .17).toFixed(2)}L${x.toFixed(2)} -14.4Z`); this.beam.setAttribute("opacity", !(this.real ? this.real.eye : this.eye) || fl ? "0" : go ? ".34" : ".17");
    if (this.obj) this.o.setAttribute("transform", `translate(${this.obj.x.toFixed(2)} ${this.obj.y.toFixed(2)})`);
  }
  cm(ev) { const r = this.svg.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * this.W, (ev.clientY - r.top) / r.height * this.H - this.H + 7]; }
}
