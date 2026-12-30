/* 年獸：側面站在地上，單位是公分。眼睛是顏色感測器，耳朵是距離感測器（發出聲音、聽回音，跟蝙蝠一樣）。
   2026-12-28 以前叫鼻子和眼睛，他說「為什麼是鼻子認得顏色」，改成這樣；程式裡的 nose 還是顏色感測器、eye 還是距離感測器。
   上課的那一台只有眼睛，一直往村子走；腦袋兩句話，和真的 SPIKE 程式一樣：
   眼睛看到牠怕的顏色 → 逃幾秒；不然 → 往前走。
   加裝了距離感測器，牠才豎起耳朵，多一句：前面有東西 → 衝；什麼都沒有 → 站著等。 */
const NS = "http://www.w3.org/2000/svg";
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
/* 圓滑的外形；點後面加 1 的地方是剪刀轉彎的尖角 */
export const curve = pts => { const n = pts.length; let d = "M" + pts[0][0] + " " + pts[0][1]; for (let i = 0; i < n; i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n], t = .19, c1 = p1[2] ? p1 : [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t], c2 = p2[2] ? p2 : [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t]; d += `C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0]} ${p2[1]}`; } return d + "Z"; };
export const INK = { back: "#16343c", body: "#23505a", mane: "#3d7b7d", light: "#8fb3a8", bone: "#f1e8d4", eye: "#f0b64d" };

/* 側面的年獸：臉的最前面在 (0,-9.6)，腳踩在 y = 0，身體往右長 */
export function side(g, see = false) {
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
  S.iris = []; S.eyes = el("g", {}, S.top); for (const x of [6.4, 10.4]) { el("circle", { cx: x, cy: -14.9, r: 2.05, fill: "#0c1c22" }, S.eyes); S.iris.push(el("circle", { cx: x, cy: -14.9, r: 1.6, fill: INK.eye }, S.eyes)); el("ellipse", { cx: x - .5, cy: -14.9, rx: .42, ry: 1.05, fill: "#0c1c22" }, S.eyes); }
  el("path", { d: "M.700 -11.300Q1.300 -12.100 2 -11.500Q1.500 -10.900 .700 -11.300Z", fill: "#0c1c22" }, S.top); // 鼻孔
  /* 耳朵：平常垂著，裝了距離感測器才豎起來 */
  S.ear = el("g", {}, S.top); cut(curve([[14.200, -15.600], [12.900, -18.600], [13.900, -22], [17.300, -25.400, 1], [17.800, -20.800], [16.600, -16.400]]), INK.mane, S.ear); el("path", { d: curve([[14.600, -17], [14.200, -19.200], [14.900, -21.400], [16.500, -23.200, 1], [16.600, -20.200], [15.900, -17.400]]), fill: INK.light }, S.ear);
  S.look = on => S.ear.setAttribute("transform", on ? "" : "translate(.800 .200) rotate(82 15 -16.600) scale(1 .920)"); S.look(see);
  return S;
}

export const TOOLS = { hand: ["手", null], red: ["紅紙", "#c43a2c"], blue: ["藍紙", "#3f6f9f"], yellow: ["黃紙", "#e6b63d"] };
/* 一隻手拿著紙：四根手指繞到紙後面、從左邊露出指尖，大拇指壓在紙的前面；沒有紙就是張開的手掌。原點在紙的中間。
   跟年獸一樣是剪紙的畫法：每一塊底下一層影子，不描邊；袖口把手腕收掉，才不會像斷掉（2026-12-28 他說拿紙的手怪怪的） */
const SKIN = "#e9c09b", FOLD = "#c8936c", NAIL = "#f6dcc6", CUFF = "#efe6d2", SLEEVE = "#6f7f58";
export function hand(g, kind) {
  const c = TOOLS[kind][1], shade = d => el("path", { d, fill: "#071318", opacity: ".28", transform: "translate(.3 .4)" }, g), cut = (d, fill) => { shade(d); el("path", { d, fill }, g); }, line = (d, w, stroke, p = g) => el("path", { d, fill: "none", stroke, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, p);
  /* 手指：先整隻手的影子，再一根一根 */
  const digits = D => { const q = el("g", { opacity: ".28", transform: "translate(.3 .4)" }, g); for (const [d, w] of D) line(d, w, "#071318", q); for (const [d, w] of D) line(d, w, SKIN); };
  const arm = (x, y) => { cut(curve([[x - 3.3, y + 1.5, 1], [x + 3.3, y + 1.5, 1], [x + 3.7, 14.4, 1], [x - 3.7, 14.4, 1]]), SLEEVE); cut(curve([[x - 3.1, y, 1], [x + 3.1, y, 1], [x + 3.4, y + 1.9, 1], [x - 3.4, y + 1.9, 1]]), CUFF); };
  if (c) {
    digits([["M1 4L-4.9 -.6", 2], ["M1 5L-5.2 1.6", 2.050], ["M1 6L-5 3.7", 1.950], ["M1 7L-4.400 5.500", 1.700]]);
    cut(curve([[-1.800, 11.400, 1], [-2.900, 8.200], [-2.600, 4.600], [1, 3], [4.400, 4.800], [4.200, 8.400], [3, 11.400, 1]]), SKIN);
    cut("M-4.600 -6.200H4.600V6.200H-4.600Z", c); const P = g.lastChild; P.setAttribute("transform", "rotate(-3)"); P.previousSibling.setAttribute("transform", "translate(.3 .4) rotate(-3)");
    cut(curve([[2.900, 11, 1], [4.500, 8.200], [4.300, 5.200], [2.700, 2.200], [1.100, -.500], [-.500, -.900], [-1, .600], [.100, 3], [.900, 5.400], [.300, 7.600], [-.200, 11, 1]]), SKIN);
    line("M.950 5.600Q.900 7.300 -.300 8.900", .280, FOLD); line("M1.500 3.100Q2.100 2.600 2.700 2.700", .220, FOLD);
    el("path", { d: curve([[-.450, -.350], [.350, -.250], [1.050, .900], [.500, 1.400], [-.350, .800]]), fill: NAIL }, g); arm(.6, 10.200);
  } else {
    digits([["M-1.900 3L-2.900 -3.900", 1.950], ["M-.400 2.400L-.700 -5.700", 2.050], ["M1.200 2.600L1.600 -5", 1.950], ["M2.500 3.600L3.700 -2.700", 1.700], ["M-1.800 7L-5.600 2.400", 2.150]]);
    const d = curve([[-2.100, 11.400, 1], [-3.300, 7.600], [-2.900, 2.600], [0, 1.500], [3.300, 2.700], [3.500, 7.400], [2.300, 11.400, 1]]); el("path", { d, fill: SKIN }, g);
    line("M-1.900 4.300Q.400 3.300 2.800 4.500", .260, FOLD); line("M-1.900 5.100Q.900 5.700 1.700 7.500", .260, FOLD); line("M-2 5.200Q-.700 7 -1.100 9.300", .260, FOLD); arm(.1, 10.200);
  }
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
  if (!dark) for (const s of [1, -1]) el("path", { d: `M${.55 * s} 1.500Q${1.100 * s} .300 ${2.200 * s} .900Q${1.700 * s} 2 ${.55 * s} 1.500Z`, fill: "#16343c" }, g); // 鼻孔
}

export class Stage {
  constructor(svg, say) {
    this.svg = svg; this.say = say; this.see = 20; this.speed = 40; this.eye = false; this.rest = 1.2; this.flee = 2; this.hue = "red"; this.act = "back"; this.turn = 0; this.obj = null; this.st = "wait"; this.pos = 0; this.v = 0; this.walk = 0; this.quick = matchMedia("(prefers-reduced-motion:reduce)").matches;
    this.bg = el("g", {}, svg); this.beam = el("path", { fill: "none", stroke: INK.light, "stroke-width": ".550", "stroke-linecap": "round", opacity: ".4" }, svg); this.house = el("g", {}, svg); this.b = el("g", {}, svg); this.S = side(this.b, false); this.o = el("g", {}, svg); this.fit(); new ResizeObserver(() => this.fit()).observe(svg);
  }
  /* 舞台多寬、多高（公分）跟著螢幕走：手機看到 76 公分，電腦看到 130 公分 */
  fit() {
    const r = this.svg.getBoundingClientRect(); if (!r.width || !r.height) return; const A = r.width / r.height, W = Math.max(76, Math.min(140, 46 * A)), H = W / A, first = !this.W; this.W = W; this.H = H; this.svg.setAttribute("viewBox", `0 ${(-H + 7).toFixed(2)} ${W.toFixed(2)} ${H.toFixed(2)}`); this.home = Math.min(W - 40, 78); if (first || this.st === "wait" && !this.real) this.pos = this.home; this.scene(); this.draw();
  }
  scene() {
    const g = this.bg, W = this.W; g.replaceChildren(); // 除夕看不到月亮，只有星星
    let s = 71; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 22; i++) { const x = rnd() * W, y = -38 - rnd() * 92, r = .16 + rnd() * .3; if (y > -this.H + 9) el("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(2), fill: "#8fa3ab" }, g); } el("rect", { x: 0, y: 0, width: W, height: 8, fill: "#2b3a42" }, g); el("path", { d: `M0 0H${W}`, stroke: "#3c4e57", "stroke-width": ".3" }, g);
    for (let x = 0; x <= W; x += 5) el("path", { d: `M${x} 0v${x % 10 ? 1 : 1.8}`, stroke: "#7f929a", "stroke-width": ".22" }, g); for (let x = 10; x < W - 2; x += 10) { const t = el("text", { x, y: 4.4, "font-size": 2.3, fill: "#a9b8bd", "text-anchor": "middle", "font-family": "system-ui, sans-serif" }, g); t.textContent = x; }
    const h = this.house; h.replaceChildren(); el("path", { d: "M-2 0V-13.4H11V0Z", fill: "#0f1b22" }, h); el("path", { d: "M-4 -12.6L4.6 -20L14 -12.6Z", fill: "#0b151b" }, h); this.lamp = el("path", { d: "M2.6 -4.4V-10.2H8V-4.4Z", fill: "#f2c878" }, h); el("path", { d: "M5.3 -4.4V-10.2M2.6 -7.3H8", stroke: "#0f1b22", "stroke-width": ".55" }, h);
  }
  /* 手上的東西：x、y 是公分；null 是放下 */
  hold(kind, x, y) { if (!kind) { this.obj = null; this.o.replaceChildren(); this.kind = null; } else { if (this.kind !== kind) { this.o.replaceChildren(); hand(this.o, kind); this.kind = kind; } this.obj = { kind, x, y }; } this.run(); }
  /* 接上真的樂高：螢幕上的年獸照著牠做。cm 是牠前面多遠有東西，color 是眼睛看到的顏色；沒裝的零件畫淡一點 */
  mirror(r) {
    const S = this.S, dim = (g, v) => g.setAttribute("opacity", v ? 1 : .22), old = this.real; this.real = r; if (r && (!old || r.run && !old.run)) { this.from = r.far; this.late = 0; } // 每次開始都從起跑的地方走 S.look(r ? r.eye : this.eye); dim(S.eyes, !r || r.nose); for (const g of [S.legA, S.legB]) dim(g, !r || r.legs > 0); for (const g of [S.legC, S.legD]) dim(g, !r || r.legs > 1);
    if (!r) return this.hold(null); const kind = r.color === 9 ? "red" : r.color === 3 || r.color === 4 ? "blue" : r.color === 7 ? "yellow" : r.cm !== null ? "hand" : null, d = [9, 3, 4, 7].includes(r.color) ? Math.min(1.5, r.cm ?? 1.5) : r.cm; if (kind && d !== null && this.pos - d > 6) this.hold(kind, this.pos - d - (kind === "hand" ? 4 : 4.8), -11.5); else this.hold(null);
  }
  run() { if (!this.on) { this.on = true; this.last = performance.now(); requestAnimationFrame(n => this.tick(n)); } }
  tell(s) { if (this.told !== s) { this.told = s; this.say(s); } }
  tick(n) {
    const dt = Math.min(.05, (n - this.last) / 1000); this.last = n; this.step(dt, n / 1000); this.draw(n / 1000);
    const still = !this.real && this.st === "wait" && !this.obj && Math.abs(this.pos - this.home) < .1 && (this.eye || this.quick || this.calm); if (still || this.svg.closest("[hidden]")) { this.on = false; return; } requestAnimationFrame(m => this.tick(m));
  }
  step(dt, t) {
    if (this.real) { // 真的馬達轉多少，螢幕上的牠就走多遠（老師 2026-12-28 要的）；走進村子，燈熄掉，再從右邊走出來
      const r = this.real, k = this.quick ? 1 : Math.min(1, dt * 9), go = () => this.home - (r.far - this.from); this.walk += (r.laps * 2 * Math.PI - this.walk) * k;
      if (this.late > 0) { this.late -= dt; if (this.late <= 0) { this.lamp.setAttribute("fill", "#f2c878"); this.from = r.far + this.W - 20 - this.home; this.pos = this.W - 4; } return; }
      if (go() > this.W - 20) this.from = r.far + this.W - 20 - this.home; this.pos += (go() - this.pos) * k; if (this.pos < 13) { this.late = 1.6; this.lamp.setAttribute("fill", "#25343c"); }
      this.st = r.now === "flee" ? "flee" : r.v > .3 ? "go" : r.v < -.3 ? "home" : r.now === "wait" ? "wait" : r.run && (r.now === "go" || r.now === "rush") ? "go" : "wait"; this.turn = this.st === "flee" && this.act === "spin" ? this.turn + dt * 7 : 0; return; }
    const o = this.obj, edge = o ? o.x + (o.kind === "hand" ? 4 : 4.8) : 0, d = o ? this.pos - edge : 1e9, level = o && o.y > -21 && o.y < 2, near = level && d < 1.9 && d > -7, speed = this.eye ? 8 + this.speed * .52 : 3 + this.speed * .22; this.d = d;
    if (this.st === "in") { this.t -= dt; if (this.t <= 0) { this.st = this.eye ? "wait" : "home"; this.rest = 1.4; this.lamp.setAttribute("fill", "#f2c878"); } else return; }
    if (this.st === "flee") { this.t -= dt; if (this.act === "back") this.pos = Math.min(this.W - 20, this.pos + (10 + this.speed * .45) * dt); if (this.act === "spin") this.turn += dt * (3 + this.speed * .08); if (this.act !== "stop") this.walk += dt * 13; if (this.t <= 0) { this.st = "wait"; this.turn = 0; this.rest = .3; this.tell("wait"); } return; }
    if (near && o.kind === this.hue) { this.st = "flee"; this.t = this.flee; this.tell("flee"); return; }
    if (this.eye) { // 有耳朵：前面有東西才衝，沒有就站著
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
    for (const c of S.iris) c.setAttribute("fill", fl ? { red: "#e0503d", blue: "#6fa3d6", yellow: "#fff0a8" }[this.hue] || "#e0503d" : INK.eye); S.eyes.setAttribute("transform", fl ? "translate(0 -.6)" : ""); // 看到怕的顏色，眼睛裡就是那個顏色
    const x = this.pos + 5, L = Math.min(this.see + 5, x), n = Math.max(2, Math.round((L - 5) / 7)); let d = ""; for (let i = 1; i <= n; i++) { const R = 5 + (L - 5) * i / n, u = R * Math.cos(.200), v = R * Math.sin(.200); d += `M${(x - u).toFixed(2)} ${(-14 - v).toFixed(2)}A${R.toFixed(2)} ${R.toFixed(2)} 0 0 0 ${(x - u).toFixed(2)} ${(-14 + v).toFixed(2)}`; } // 聲音一圈一圈出去，最遠那一圈就是聽得到的地方
    this.beam.setAttribute("d", d); this.beam.setAttribute("opacity", !(this.real ? this.real.eye : this.eye) || fl ? "0" : go ? ".75" : ".4");
    if (this.obj) this.o.setAttribute("transform", `translate(${this.obj.x.toFixed(2)} ${this.obj.y.toFixed(2)})`);
  }
  cm(ev) { const r = this.svg.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * this.W, (ev.clientY - r.top) / r.height * this.H - this.H + 7]; }
}
/* 擋年獸的棒子：兩塊同色的 2×4 積木，灰色十字軸從上面插到底。照零件的尺寸畫（公釐）。
   外面那一層的 data-w：0 分開、1 裝起來、2 三支都在（index.html 的 .wand）。簡報和孩子的「改程式」共用 */
export const wands = () => { const C = { red: ["#c43a2c", "#a12d22", "#d95a4b"], blue: ["#3f6f9f", "#31597f", "#5a89b8"], yellow: ["#e6b63d", "#c4972a", "#f0ca66"] }, brick = ([a, b, h]) => [-12, -4, 4, 12].map(x => `<path d="M${x - 2.4} -11.4h4.8v2h-4.8Z" fill="${h}"/>`).join("") + `<path d="M-16 -9.6H16V0H-16Z" fill="${a}"/><path d="M-16 -9.6H16V-8.6H-16Z" fill="${h}"/><path d="M-16 -1H16V0H-16Z" fill="${b}"/>`, rod = `<path d="M-2.4 -72H2.4V0H-2.4Z" fill="#aeb7ba"/><path d="M-.8 -72H.8V0H-.8Z" fill="#8d979b"/>`;
  return `<svg viewBox="-86 -84 172 100" role="img" aria-label="兩塊同色積木疊起來，灰色軸從上面插進去">${Object.entries(C).map(([k, v], i) => `<g class="wand${i ? " more" : ""}" transform="translate(${[0, -52, 52][i]} 0)"><g class="ax">${rod}</g><g class="lo">${brick(v)}</g><g class="up">${brick(v)}</g></g>`).join("")}</svg>`;
};
