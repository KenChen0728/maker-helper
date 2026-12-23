/* 上課模式每一段的圖。大螢幕和老師的手機用同一套，老師在手機上點圖，大螢幕也會跟著動。
   每一種圖放進 box，回傳「點一下要做什麼」。c.alive() 變成 false 就停。 */
import { Paper, autoCut } from "./paper.js?v=2026.12.23.2";
import { SAMPLES } from "./samples.js?v=2026.12.23.2";
import { Bed } from "./bed.js?v=2026.12.23.2";
import { LAYERS } from "./part.js?v=2026.12.23.2";
import { cutPart, pane, flat } from "./art.js?v=2026.12.23.2";
import { toPath } from "./geo.js?v=2026.12.23.2";
import { side, maskPath, face, hand } from "./nian.js?v=2026.12.23.2";

const still = matchMedia("(prefers-reduced-motion:reduce)"), nap = t => new Promise(r => setTimeout(r, t));
const svg = (vb, s) => `<svg viewBox="${vb}" aria-hidden="true">${s}</svg>`, canvas = box => { box.innerHTML = "<canvas></canvas>"; return box.firstChild; };
const beam = (x, y, n, c, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-4" y="-3" width="${n * 8}" height="8" rx="4" fill="#071318" opacity=".35"/><rect x="-4" y="-4" width="${n * 8}" height="8" rx="4" fill="${c}"/>${Array.from({ length: n }, (_, i) => `<circle cx="${i * 8}" r="2.5" fill="#1a272f"/>`).join("")}</g>`;
const RULES = [["flee", "碰到紅色", "往後逃"], ["go", "看到東西", "往前衝"], ["wait", "都沒有", "停下來"]];
export const VIS = {
  /* 紙窗花從中間撕開 */
  tear(box) {
    const p = cutPart("red", 7), d = toPath(p.loops), z = "M0 -40L4 -30L-3 -22L5 -12L-4 -4L4 6L-3 16L4 26L0 40", id = "t" + Math.random().toString(36).slice(2, 6);
    box.innerHTML = svg("-50 -44 100 88", `<defs><clipPath id="${id}l"><path d="${z}H-60V-40Z"/></clipPath><clipPath id="${id}r"><path d="${z}H60V-40Z"/></clipPath></defs>` + ["l", "r"].map(s => `<g class="tear ${s}"><g clip-path="url(#${id}${s})"><path d="${d}" transform="translate(0 1)" fill="#8a251c" fill-rule="evenodd"/><path d="${d}" fill="#c1392d" fill-rule="evenodd"/></g></g>`).join(""));
    return () => box.classList.toggle("torn");
  },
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
    if (!c.small) c.room(canvas(box), 3, 1).then(async r => { if (!c.alive()) return; if (!r) { c.small = true; return paint(); } c.grid = (await import("./room.js?v=2026.12.23.2")).grid; room = r; r.lean = c.lean; r.setSun(-24, 50); paint(); }); paint(); return Object.assign(() => { }, { paint });
  },
  /* 一層一層疊到 12 層 */
  stack(box, c) { const B = new Bed(canvas(box)); B.set(cutPart("red", 7)); let on = false; return () => { if (on) return; on = true; let last = performance.now(); if (B.n >= LAYERS) { B.to(0); c.done(false); } const f = n => { if (!c.alive()) return; B.to(B.n + Math.min(.05, (n - last) / 1000) * 1.6); last = n; c.say(`第 ${Math.min(LAYERS, Math.floor(B.n) + 1)} 層`); if (B.n < LAYERS) requestAnimationFrame(f); else { on = false; c.done(true); } }; requestAnimationFrame(f); }; },
  rest(box) { box.innerHTML = `<b class="huge" data-clock></b>`; },
  card(box) { const d = toPath(cutPart("red", 3).loops); box.innerHTML = svg("-52 -44 104 88", `<g transform="rotate(-4)"><path d="M-40 -36H40V36H-40Z" fill="#7d9290" opacity=".5" transform="translate(1.4 2.4)"/><path d="M-40 -36H40V36H-40Z" fill="#f7f4eb"/><path d="M0 -36V36" stroke="#dcd8cb" stroke-width=".6"/><g transform="translate(-19.5 -2) scale(.5)"><path d="${d}" fill="#8a251c" fill-rule="evenodd" transform="translate(0 1)"/><path d="${d}" fill="#c1392d" fill-rule="evenodd"/></g><text x="20.5" y="-12" text-anchor="middle" font-size="8" font-family="Iansui W, serif" fill="#4d5b60">新年快樂</text><path d="M8 -2H33M8 7H30M8 16H24" stroke="#9aa6a9" stroke-width="1" stroke-linecap="round"/></g>`); },
  hang(box) { box.innerHTML = pane("bare", 100, "swing"); },
  /* 整個螢幕變黑，再點一下亮回來 */
  dark(box, c) { box.innerHTML = c.small ? `<b class="huge">亮著</b>` : pane("bare", 100); let off = false; return () => { off = !off; if (c.small) box.firstChild.textContent = off ? "全黑" : "亮著"; else document.body.classList.toggle("blackout", off); }; },
  face(box) { box.innerHTML = svg("-17 -20 34 33", ""); face(box.firstChild, false); },
  /* 對摺剪好的臉，打開左右一樣 */
  half(box) { const d = maskPath(), id = "h" + Math.random().toString(36).slice(2, 6), holes = "M-6.4 -3a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM1.4 -3a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM-1.4 .9a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0Z"; box.innerHTML = svg("-17 -18 34 33", `<defs><clipPath id="${id}"><path d="M0 -30H30V30H0Z"/></clipPath></defs><g clip-path="url(#${id})"><path d="${d}${holes}" fill="#3d7b7d" fill-rule="evenodd"/></g><g class="flap"><g transform="scale(-1 1)" clip-path="url(#${id})"><path d="${d}${holes}" fill="#4c8c8c" fill-rule="evenodd"/></g></g><path d="M0 -11.6V10.2" stroke="#1f4a50" stroke-width=".25" stroke-dasharray="1 .8"/>`); return () => box.classList.toggle("open"); },
  parts(box) { box.innerHTML = svg("-8 -12 96 68", beam(4, 2, 7, "#e2b23f", 8) + beam(8, 22, 5, "#c1392d", -12) + beam(48, 26, 4, "#4c8c8c", 34) + beam(6, 44, 9, "#d9dedd", -4) + `<g transform="translate(68 8)">${Array.from({ length: 12 }, (_, i) => `<path d="M-1.5 -10.4H1.5V-7.6H-1.5Z" fill="#7d929b" transform="rotate(${i * 30})"/>`).join("")}<circle r="8.4" fill="#7d929b"/><circle r="3" fill="#1a272f"/></g>`); },
  walk(box, c) { box.innerHTML = svg("-3 -33 46 36", `<path d="M-30 .2H80" stroke="#3c4e57" stroke-width=".5"/><g></g>`); const S = side(box.querySelector("g")); if (still.matches) return null; const rot = (g, a, x, y) => g.setAttribute("transform", `rotate(${a.toFixed(1)} ${x} ${y})`), t0 = performance.now(); let on = true; const f = n => { if (!c.alive()) return; if (on) { const w = (n - t0) / 1000 * 8, s = p => Math.sin(w + p); rot(S.legA, s(0) * 15, 15, -8); rot(S.legB, s(3.14) * 15, 11.5, -7); rot(S.legC, s(3.14) * 15, 22.6, -8); rot(S.legD, s(0) * 15, 26, -8); rot(S.tail, s(1) * 7, 27, -9); rot(S.jaw, s(2) * 4 - 4, 13, -7); } requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = !on; }; },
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
/* 老師手機上，點圖會怎樣 */
export const HINT = { tear: "撕開", guess: "打開看答案", loop: "停住", stack: "開始疊", dark: "變黑", half: "打開", act: "出題、揭曉", sixty: "開始倒數", walk: "停住" };
