/* 簡報每一張的圖。大螢幕和老師的手機用同一套，老師在手機上點圖，大螢幕也會跟著動。
   每一種圖放進 box，回傳「點一下要做什麼」。c.alive() 變成 false 就停。
   能用真的就用真的：剪紙是老師剪的照片，休息和關燈用孩子剛剛掃的；用畫的只畫照片拍不到的（一層一層疊、腳怎麼把身體頂起來）。 */
import { Paper, autoCut } from "./paper.js?v=2026.12.24.2";
import { SAMPLES } from "./samples.js?v=2026.12.24.2";
import { Bed } from "./bed.js?v=2026.12.24.2";
import { LAYERS } from "./part.js?v=2026.12.24.2";
import { cutPart, stage, flat } from "./art.js?v=2026.12.24.2";
import { toPath } from "./geo.js?v=2026.12.24.2";
import { side, maskPath, face, hand } from "./nian.js?v=2026.12.24.2";
import { hopper, lift, foot, FEET, BOX } from "./hopper.js?v=2026.12.24.2";
import { asset } from "./deck.js?v=2026.12.24.2";
import { pic } from "./store.js?v=2026.12.24.2";

const still = matchMedia("(prefers-reduced-motion:reduce)"), nap = t => new Promise(r => setTimeout(r, t));
const svg = (vb, s) => `<svg viewBox="${vb}" aria-hidden="true">${s}</svg>`, canvas = box => { box.innerHTML = "<canvas></canvas>"; return box.firstChild; };
const RULES = [["flee", "碰到紅色", "往後逃"], ["go", "看到東西", "往前衝"], ["wait", "都沒有", "停下來"]];
/* 吊卡：step 1 貼上、2 寫字、3 穿繩，4 下面再掛印好的 */
const RED = ["#c1392d", "#8a251c"], two = (d, [a, b] = RED) => `<path d="${d}" fill="${b}" fill-rule="evenodd" transform="translate(0 1)"/><path d="${d}" fill="${a}" fill-rule="evenodd"/>`, cord = d => `<path d="${d}" fill="none" stroke="#a8322a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`, hole = (x, y) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#6d8280"/>`;
function card(step) {
  const F = cutPart("red", 3, true), P = cutPart("red", 3), T = step > 2; let g = `<path d="M-30 -40H30V44H-30Z" fill="#7d9290" opacity=".45" transform="translate(1.4 2)"/><path d="M-30 -40H30V44H-30Z" fill="#f7f4eb"/>`; if (T) g += hole(-20, -35) + hole(20, -35) + hole(0, 40) + cord("M-20 -35L0 -58L20 -35M0 -58V-68");
  g += step === 1 ? `<path d="M-23 -4a23 23 0 1 0 46 0a23 23 0 1 0 -46 0Z" fill="none" stroke="#b9b3a2" stroke-width=".8" stroke-dasharray="2.4 2.4"/><g transform="translate(9 -13) rotate(12) scale(.82)">${two(toPath(F.loops))}</g>` : `<g transform="translate(0 -4) scale(.82)">${two(toPath(F.loops))}</g>`;
  if (step > 1) g += `<text x="0" y="34" text-anchor="middle" font-size="8.5" font-family="Iansui W, serif" fill="#4d5b60">新年快樂</text>`; if (step === 2) g += `<g transform="translate(20 33) rotate(-38)"><path d="M0 -1.9H26V1.9H0L-5 0Z" fill="#2f4249"/><path d="M0 -1.9L-5 0L0 1.9Z" fill="#e2b23f"/></g>`;
  if (step > 3) g += cord("M0 40V52.5") + `<g transform="translate(0 ${52.5 + P.hang * .42}) scale(.42)">${two(toPath(P.loops))}</g>`; return g;
}
/* 手電筒，朝右 */
const torch = `<path d="M-30 -5H-9L0 -10V10L-9 5H-30Z" fill="#1a262b" transform="translate(0 1.6)"/><path d="M-30 -5H-9L0 -10V10L-9 5H-30Z" fill="#3c515a"/><path d="M-3 -10.6H1.6V10.6H-3Z" fill="#9fb5bc"/><path d="M-24 -1.8H-16V1.8H-24Z" fill="#e2b23f"/>`;
export const VIS = {
  /* 老師自己放的照片。照片還沒傳到就先空著，到了再補 */
  own(box, c, step) { let on = ""; const paint = async () => { if (!step.ph || on === step.ph) return; const v = await pic(step.ph); if (!v || !c.alive() || on === step.ph) return; on = step.ph; box.innerHTML = `<img class="shot" src="${v}" alt="">`; }; paint(); return Object.assign(() => { }, { paint }); },
  /* 真的一片紙、真的一片印好的，一樣的形狀。點一下靠近看，字出來 */
  twin(box, c) { box.innerHTML = `<div class="two-up">${[["paper", "紙", "有摺痕"], ["print", "機器印的", "有一條一條的線"]].map(([k, a, b]) => `<figure class="${k}"><img src="${asset(`real-${k}.webp`)}" alt=""><figcaption><b>${a}</b>${b}</figcaption></figure>`).join("")}</div>`; return () => c.done(box.classList.toggle("told")); },
  /* 先摺好、剪一刀，猜了再打開 */
  guess(box, c) { const P = new Paper(canvas(box)); autoCut(P, 3, [SAMPLES[0].cuts[3]]); P.draw(); return async () => { if (P.busy) return; if (P.k) { await P.open(); if (c.alive()) c.done(true); } else { await P.foldTo(3); if (c.alive()) c.done(false); } }; },
  /* 摺、剪、打開，一直重播；點一下停住 */
  loop(box, c) {
    const P = new Paper(canvas(box)), s = SAMPLES[0]; let on = !still.matches; if (!on) { autoCut(P, 3, s.cuts, "eight", "square"); P.draw(); return null; }
    (async () => { while (c.alive()) { P.reset(true, "square"); P.draw(); await nap(900); for (let k = 0; k < 3 && c.alive(); k++) { await P.foldOnce(); await nap(500); } for (const q of s.cuts.slice(1)) { if (!c.alive()) return; P.cut(q.map(([u, r]) => [Math.sin(u * Math.PI / 4) * r * 262, -Math.cos(u * Math.PI / 4) * r * 262])); await nap(900); } await P.open(); await nap(3600); while (!on && c.alive()) await nap(300); } })();
    return () => { on = !on; };
  },
  /* 老師每拍一張，就掛上一片，幾片都可以；格子不夠了，窗子自己長大 */
  wall(box, c) {
    let room = null, shown = null; const key = p => p ? p.area + ":" + p.loops.length : "";
    const paint = () => {
      const P = c.cuts(), n = P.filter(Boolean).length; c.say(n ? `掛好 ${n} 片，下一個！` : "", n);
      if (c.small) { const free = n === P.length ? [null] : []; box.innerHTML = `<div class="ten">${[...P, ...free].map((p, i) => p ? `<button type="button" class="glass" data-take="${i}" aria-label="第 ${i + 1} 片，點一下拿掉">${flat(p)}</button>` : `<span class="glass"></span>`).join("")}</div>`; return; }
      if (!room) return; const [cols, rows] = c.grid(P.length), first = !shown; shown = shown || P.map(key);
      if (first || cols * rows > room.cols * room.rows) { room.build(cols, rows); P.forEach((p, i) => { if (p && key(p) === shown[i]) room.hang(i, p, { still: 1 }); }); }
      for (let i = 0; i < Math.max(P.length, shown.length); i++) if (key(P[i]) !== (shown[i] || "")) { P[i] ? room.hang(i, P[i]) : room.take(i); shown[i] = key(P[i]); }
    };
    if (!c.small) c.room(canvas(box), 3, 1).then(async r => { if (!c.alive()) return; if (!r) { c.small = true; return paint(); } c.grid = (await import("./room.js?v=2026.12.24.2")).grid; room = r; r.lean = c.lean; r.setSun(-24, 50); paint(); }); paint(); return Object.assign(() => { }, { paint });
  },
  /* 一層一層疊到 5 層：前兩層慢慢擠給大家看，再點一下就變快 */
  stack(box, c) { const B = new Bed(canvas(box)); B.whole = true; B.set(cutPart("red", 7)); let on = false, hurry = false; return () => { if (on) { hurry = true; return; } on = true; hurry = false; let last = performance.now(); if (B.n >= LAYERS) { B.to(0); c.done(false); } const f = n => { if (!c.alive()) return; B.tick(Math.min(.05, (n - last) / 1000), B.n < 2 && !still.matches && !hurry); last = n; c.say(`第 ${Math.min(LAYERS, Math.floor(B.n) + 1)} 層`); if (B.n < LAYERS) requestAnimationFrame(f); else { on = false; c.done(true); } }; requestAnimationFrame(f); }; },
  rest(box, c, step) { box.innerHTML = stage(step.pic); },
  /* 休息：掛孩子剛剛掃的；還沒有就掛幾片不一樣的 */
  gallery(box, c) {
    let was = null; const paint = () => {
      let L = c.cuts().filter(Boolean).slice(-12); const key = L.map(p => p.area).join(); if (key === was) return; was = key; if (!L.length) L = [3, 9, 7, 5, 0].map(i => cutPart("red", i));
      const n = L.length, W = 90 * Math.max(1.5, Math.min(3, (box.clientWidth || 16) / (box.clientHeight || 9))), rows = n > (W > 200 ? 7 : 4) ? 2 : 1, per = Math.ceil(n / rows), step = Math.min(W / per, rows > 1 ? 46 : 74), z = Math.min(1, rows > 1 ? .56 : 1.05, step / 62); box.innerHTML = svg(`0 0 ${W.toFixed(0)} 90`, L.map((p, i) => { const r = Math.floor(i / per), k = i % per, m = Math.min(per, n - r * per), x = W / 2 + (k - (m - 1) / 2) * step, y = (rows > 1 ? 24 + r * 43 : 50) + (k % 2 ? 5 : -3) * z; return `<g class="sway" style="transform-origin:${x.toFixed(1)}px -8px;animation-delay:${(-i * .7).toFixed(1)}s"><path d="M${x} -8V${(y - p.hang * z).toFixed(1)}" stroke="#97291f" stroke-width=".7"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${z.toFixed(3)}) rotate(${(p.turn * 180 / Math.PI).toFixed(1)})">${two(toPath(p.loops))}</g></g>`; }).join("")); box.firstChild.classList.add("wind");
    }; paint(); return Object.assign(() => { }, { paint });
  },
  /* 吊卡三步，字只有一個 */
  three(box) { box.innerHTML = svg("-40 -72 246 144", ["貼", "寫", "穿"].map((w, i) => `<g transform="translate(${i * 83} 0)">${card(i + 1)}<text x="0" y="66" text-anchor="middle" font-size="19" font-family="Iansui W, serif" fill="#20282b">${w}</text></g>`).join("")); },
  both(box) { box.innerHTML = svg("-62 -68 124 150", card(4)); },
  /* 關燈：第一下全黑，用手電筒照真的；再來一片一片亮出來，整面牆都是；最後亮燈 */
  dark(box, c) {
    const F = toPath(cutPart("red", 7).loops); let k = 0, L = [];
    const draw = () => { const p = L[k - 2]; if (c.small) { box.innerHTML = k > 1 ? `<div class="unlit">${svg("-34 -40 68 72", `<path d="${toPath(p.loops)}" transform="rotate(${(p.turn * 180 / Math.PI).toFixed(1)})" fill="#ffedc2" fill-rule="evenodd"/>`)}</div>` : k ? `<div class="unlit"><b>全黑</b></div>` : svg("-58 -46 170 92", `<path d="M-14 0L14 -13V13ZM14 -13L100 -44V44L14 13Z" fill="#f4dc9c" opacity=".55"/><g transform="translate(-16 0)">${torch}</g><g transform="translate(14 0) scale(.42)">${two(F)}</g><g transform="translate(92 0) scale(.55 1.1)"><path d="${F}" fill="#5d7a80" fill-rule="evenodd" opacity=".75"/></g>`); return; }
      if (!box.firstChild) box.innerHTML = svg("-52 -46 170 92", `<path d="M-14 0L14 -13V13ZM14 -13L100 -44V44L14 13Z" fill="#f4dc9c" opacity=".6"/><g transform="translate(-16 0)">${torch}</g><g transform="translate(14 0) scale(.42)">${two(F)}</g><g transform="translate(94 0) scale(.5 1.12)"><path d="${F}" fill="#5d7a80" fill-rule="evenodd" opacity=".8"/></g>`);
      let g = document.getElementById("glow"); document.body.classList.toggle("blackout", k > 0); if (k < 2) return g && g.remove(); if (!g) { g = document.createElement("div"); g.id = "glow"; document.body.append(g); } g.innerHTML = svg("-34 -40 68 72", `<path d="${toPath(p.loops)}" transform="rotate(${(p.turn * 180 / Math.PI).toFixed(1)})" fill="#ffedc2" fill-rule="evenodd"/>`); };
    draw(); return () => { if (!k) { L = c.cuts().filter(Boolean); if (!L.length) L = [7, 3, 9].map(i => cutPart("red", i)); } k = (k + 1) % (L.length + 2); draw(); c.say(k > 1 ? `第 ${k - 1} 片，共 ${L.length} 片` : k ? "全黑，拿手電筒照真的" : ""); };
  },
  /* 要還的三樣：剪刀、打洞器、手電筒 */
  tools(box) { const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; box.innerHTML = svg("-62 -44 190 96", `<g transform="translate(-24 4)"><g transform="rotate(14)"><path d="M-3 6L2.6 -36C4.4 -30 4.6 -14 3 6Z" fill="#8fa3a8"/></g><g transform="rotate(-14)"><path d="M3 6L-2.6 -36C-4.4 -30 -4.6 -14 -3 6Z" fill="#b9c8ca"/></g><path d="${o(-10, 20, 10)}${o(-10, 20, 5.6)}${o(10, 20, 10)}${o(10, 20, 5.6)}M-4 4L4 4L7 12L0 9L-7 12Z" fill="#c1392d" fill-rule="evenodd"/><circle cy="1" r="1.6" fill="#4d5b60"/></g>
    <g transform="translate(34 8)"><path d="M-22 14H22V22H-22Z" fill="#2c3f46" transform="translate(0 1.6)"/><path d="M-22 14H22V22H-22Z" fill="#4b636b"/><path d="M-20 -8L18 -16A4 4 0 0 1 21 -8L-14 6Z" fill="#2f7274" transform="translate(0 1.6)"/><path d="M-20 -8L18 -16A4 4 0 0 1 21 -8L-14 6Z" fill="#4c8c8c"/><path d="M-19 -9H-13V14H-19Z" fill="#9fb5bc"/><path d="M8 -10H12V14H8Z" fill="#9fb5bc"/></g><g transform="translate(108 6) scale(1.15)">${torch}</g>`); },
  face(box) { box.innerHTML = svg("-17 -20 34 33", ""); face(box.firstChild, false); },
  /* 三張臉，都是對摺剪的，每一張都不一樣。點一下打開 */
  faces(box) {
    const id = "h" + Math.random().toString(36).slice(2, 6), eyes = "M1.4 -3a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM0 -.5A1.4 1.4 0 0 1 0 2.3Z", hair = (() => { let d = "M0 -9"; for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + i * .243, b = a + .15, R = 15.2 + (i % 2) * 1.6; d += `L${(9.6 * Math.cos(a)).toFixed(2)} ${(9.6 * Math.sin(a)).toFixed(2)}L${(R * Math.cos(a)).toFixed(2)} ${(R * Math.sin(a)).toFixed(2)}L${(R * Math.cos(b)).toFixed(2)} ${(R * Math.sin(b)).toFixed(2)}L${(9.6 * Math.cos(b)).toFixed(2)} ${(9.6 * Math.sin(b)).toFixed(2)}`; } return d + "L0 9.6Z"; })();
    const F = [[maskPath(), "#3d7b7d", "#54999a"], ["M0 -12L3 -9.4L7 -17L9.4 -8L15 -9L11.6 -3L15.4 1L10.8 3.4L12 9.6L7 8L4.6 13L2 9.4L0 11ZM0 5.2L1.4 6.9L2.8 5.2L4.2 6.9L5.6 5.2L6.4 7.8L0 8.4Z", "#b9812b", "#dba03e"], [hair + "M0 5H4.8V7.4H0Z", "#8a4b62", "#a9647b"]];
    box.innerHTML = svg("-20 -20 124 38", `<defs><clipPath id="${id}"><path d="M0 -30H40V30H0Z"/></clipPath></defs>` + F.map(([d, a, b], i) => `<g transform="translate(${i * 42} 0)"><g clip-path="url(#${id})"><path d="${d}${eyes}" fill="${a}" fill-rule="evenodd"/></g><g class="flap"><g transform="scale(-1 1)" clip-path="url(#${id})"><path d="${d}${eyes}" fill="${b}" fill-rule="evenodd"/></g></g><path d="M0 -14V12" stroke="#0f1a20" stroke-width=".22" stroke-dasharray="1 .8"/></g>`).join("")); return () => box.classList.toggle("open");
  },
  /* 蓋好會長這樣 */
  build(box) { const say = (x, y, w, a, b) => `<path d="M${a} ${b}L${x} ${y}" stroke="#f3ecdc" stroke-width=".8" opacity=".7"/><circle cx="${a}" cy="${b}" r="1.6" fill="#f3ecdc"/><text x="${x + (x < a ? -3 : 3)}" y="${y + 3.6}" text-anchor="${x < a ? "end" : "start"}" font-size="11.5" font-family="Iansui W, serif" fill="#f3ecdc">${w}</text>`; box.innerHTML = svg("-96 -156 236 168", `<path d="M-90 1H132" stroke="#3c4e57" stroke-width=".8"/>` + hopper(0) + say(-34, -142, "主機", 6, -118) + say(98, -34, "馬達", 48, -56) + say(-46, -12, "腳", 8, -18) + say(-62, -112, "眼睛", -36, -92)); },
  /* 裝好以後一跳一跳往前走 */
  hop(box, c) { box.innerHTML = svg(BOX, `<g data-m></g><g data-h></g>`); return jump(box, c, [["bent", box.querySelector("[data-h]")]], box.querySelector("[data-m]")); },
  /* 四種腳一起跳，先猜再試 */
  feet(box, c) { const K = Object.keys(FEET); box.innerHTML = svg("-66 -140 752 176", K.map((k, i) => `<g transform="translate(${i * 190} 0)"><path d="M-62 1H112" stroke="#3c4e57" stroke-width="1.2"/><g data-h="${k}"></g><text x="26" y="25" text-anchor="middle" font-size="19" font-family="Iansui W, serif" fill="#f3ecdc">${FEET[k].name}</text></g>`).join("")); return jump(box, c, K.map(k => [k, box.querySelector(`[data-h="${k}"]`)])); },
  /* 零件放回盒子：一樣的放一格 */
  tray(box) { const bar = (x, y, n, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-3.4" y="-3.4" width="${n * 6.4 + .4}" height="6.8" rx="3.4" fill="#0f191f" opacity=".4" transform="translate(0 1)"/><rect x="-3.4" y="-3.4" width="${n * 6.4 + .4}" height="6.8" rx="3.4" fill="${c}"/>${Array.from({ length: n }, (_, i) => `<circle cx="${i * 6.4}" r="1.9" fill="#1a272f"/>`).join("")}</g>`, cog = (x, y, r, n, c) => `<g transform="translate(${x} ${y})">${Array.from({ length: n }, (_, i) => `<path d="M-1.3 ${-r - 2.4}H1.3V${-r + 1}H-1.3Z" fill="${c}" transform="rotate(${i * 360 / n})"/>`).join("")}<circle r="${r}" fill="${c}"/><circle r="2.2" fill="#1a272f"/></g>`, stud = (x, y, n, c) => `<g transform="translate(${x} ${y})"><path d="M0 0H${n * 8}V8H0Z" fill="${c}"/>${Array.from({ length: n }, (_, i) => `<path d="M${i * 8 + 1.8} -2.2h4.4v2.4h-4.4Z" fill="${c}"/>`).join("")}</g>`;
    box.innerHTML = svg("-6 -8 172 104", `<rect x="0" y="2" width="160" height="90" rx="6" fill="#a87f22"/><rect width="160" height="88" rx="6" fill="#e6b63d"/>` + [[6, 6, 70, 36], [82, 6, 72, 36], [6, 48, 46, 34], [58, 48, 44, 34], [108, 48, 46, 34]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.4" fill="#f3ecdc"/>`).join("") + bar(14, 15, 9, "#a8456b") + bar(14, 24, 9, "#a8456b") + bar(14, 33, 7, "#a8456b") + bar(90, 15, 7, "#343b40") + bar(90, 24, 5, "#343b40") + bar(126, 24, 3, "#343b40") + bar(90, 33, 9, "#343b40") + cog(18, 65, 7, 12, "#7d929b") + cog(38, 65, 10, 16, "#5e9db0") + stud(63, 57, 2, "#5e9db0") + stud(82, 57, 2, "#c1392d") + stud(63, 71, 4, "#e6b63d") + cog(121, 65, 8, 1, "#c9d4d5") + `<circle cx="121" cy="65" r="10.6" fill="none" stroke="#5e9db0" stroke-width="4.4"/><circle cx="143" cy="65" r="7.4" fill="none" stroke="#5e9db0" stroke-width="3.6"/><circle cx="143" cy="65" r="5.4" fill="#c9d4d5"/><circle cx="143" cy="65" r="1.8" fill="#1a272f"/>`); },
  /* 三句話；點一下出題，再點一下揭曉 */
  act(box, c) {
    const Q = [["hand", 15, "go", "前面 15 公分，有一隻手。"], ["blue", 1, "go", "鼻子前面，是藍紙。"], ["red", 1, "flee", "鼻子前面，是紅紙。"], [null, 0, "wait", "前面什麼都沒有。"], ["red", 40, "wait", "40 公分外，有一張紅紙。"], ["hand", 5, "go", "手已經到牠鼻子前面了。"]]; let k = -1;
    box.innerHTML = `<div class="acts"><svg viewBox="0 -31 90 33" aria-hidden="true"></svg><ol>${RULES.map(r => `<li data-r="${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></li>`).join("")}</ol></div>`; const s = box.querySelector("svg");
    const draw = (kind, cm) => { s.innerHTML = `<path d="M0 .2H90" stroke="#3c4e57" stroke-width=".5"/><g data-o></g><g data-b transform="translate(46 0)"></g>`; side(s.querySelector("[data-b]")); if (kind) { const o = s.querySelector("[data-o]"); o.setAttribute("transform", `translate(${46 - cm - 4.8} -11)`); hand(o, kind); } }, lit = r => { for (const l of box.querySelectorAll("li")) l.classList.toggle("on", l.dataset.r === r); }; draw();
    return () => { k++; const [kind, cm, r, t] = Q[(k >> 1) % Q.length]; if (k % 2) lit(r); else { lit(); draw(kind, cm); c.say(t + "你要衝、逃，還是停？"); } };
  },
  /* 三個數字各管什麼 */
  rules(box) { box.innerHTML = `<div class="acts big"><ol><li class="on"><b>看到幾公分內，就衝</b><span>20</span></li><li class="on"><b>用多少力氣跑</b><span>50</span></li><li class="on"><b>碰到紅色，逃幾秒</b><span>2</span></li></ol></div>`; },
  sixty(box, c) { box.innerHTML = `<b class="huge">60</b>`; let end = 0; return () => { if (end) { end = 0; box.firstChild.textContent = "60"; return; } end = performance.now() + 6e4; const f = n => { if (!c.alive() || !end) return; const s = Math.max(0, Math.ceil((end - n) / 1000)); box.firstChild.textContent = s || "守住了"; if (s) requestAnimationFrame(f); else end = 0; }; requestAnimationFrame(f); }; }
};
/* 讓 Hopper 的腳一直轉。地上的記號照腳推了多遠往後退 */
function jump(box, c, L, marks) {
  let on = true, t = 0, far = 0, last = performance.now(); const draw = () => { for (const [k, g] of L) g.innerHTML = hopper(t, k); if (marks) marks.innerHTML = `<path d="M-90 1H130" stroke="#3c4e57" stroke-width=".8"/>` + Array.from({ length: 7 }, (_, i) => { const x = ((i * 34 + far) % 238 + 238) % 238 - 86; return `<path d="M${x.toFixed(1)} 5h9" stroke="#3c4e57" stroke-width="1.4" stroke-linecap="round"/>`; }).join(""); }; draw(); if (still.matches) return null;
  const f = n => { if (!c.alive()) return; const dt = Math.min(.05, (n - last) / 1000); last = n; if (on) { const a = foot(t, L[0][0]); t += dt * 2.6; if (a) far += foot(t, L[0][0], a[1])[0] - a[0]; draw(); } requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = !on; };
}
/* 老師手機上，點圖會怎樣 */
export const HINT = { twin: "靠近看、揭曉", guess: "打開看答案", loop: "停住", stack: "開始疊", dark: "變黑，再點一片一片亮", faces: "打開", act: "出題、揭曉", sixty: "開始倒數", hop: "停住", feet: "停住" };
