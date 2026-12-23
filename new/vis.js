/* 簡報每一張的圖。大螢幕和老師的手機用同一套，老師在手機上點圖，大螢幕也會跟著動。
   每一種圖放進 box，回傳「點一下要做什麼」。c.alive() 變成 false 就停。
   能用真的就用真的：剪紙是老師剪的照片，休息和賀卡用孩子剛剛掃的；用畫的只畫照片拍不到的（列印頭裡面、一層一層疊、腳怎麼把身體頂起來）。 */
import { Paper, autoCut } from "./paper.js?v=2026.12.24.3";
import { SAMPLES } from "./samples.js?v=2026.12.24.3";
import { Bed } from "./bed.js?v=2026.12.24.3";
import { LAYERS } from "./part.js?v=2026.12.24.3";
import { cutPart, stage, flat } from "./art.js?v=2026.12.24.3";
import { toPath } from "./geo.js?v=2026.12.24.3";
import { side, maskPath, face, hand } from "./nian.js?v=2026.12.24.3";
import { hopper, lift, foot, FEET, BOX } from "./hopper.js?v=2026.12.24.3";
import { asset } from "./deck.js?v=2026.12.24.3";
import * as HEAD from "./head.js?v=2026.12.24.3";
import { CARDS, cardArt } from "./cards.js?v=2026.12.24.3";
import { pic } from "./store.js?v=2026.12.24.3";

const still = matchMedia("(prefers-reduced-motion:reduce)"), nap = t => new Promise(r => setTimeout(r, t));
const svg = (vb, s) => `<svg viewBox="${vb}" aria-hidden="true">${s}</svg>`, canvas = box => { box.innerHTML = "<canvas></canvas>"; return box.firstChild; };
const RULES = [["flee", "碰到紅色", "往後逃"], ["go", "看到東西", "往前衝"], ["wait", "都沒有", "停下來"]];
const RED = ["#c1392d", "#8a251c"], two = (d, [a, b] = RED) => `<path d="${d}" fill="${b}" fill-rule="evenodd" transform="translate(0 1)"/><path d="${d}" fill="${a}" fill-rule="evenodd"/>`, cord = d => `<path d="${d}" fill="none" stroke="#a8322a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`, deg = p => (p.turn * 180 / Math.PI).toFixed(1);
const word = (x, y, s, t, c = "#20282b") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-family="Iansui W, serif" fill="${c}">${t}</text>`;
/* 剪刀，刀尖朝左。a 是張開幾度；轉軸在 (0, 0) */
const snips = (a = 16) => [1, -1].map(k => `<g transform="rotate(${k * a})"><path d="M4 ${1.8 * k}L-33 ${-.4 * k}C-24 ${-3.4 * k} -10 ${-3.8 * k} 4 ${-2.4 * k}Z" fill="${k > 0 ? "#8fa3a8" : "#b9c8ca"}"/><path d="M2 ${-2 * k}L14 ${1.4 * k}L15 ${5 * k}L2 ${2 * k}Z" fill="#2f4249"/><path d="M11 ${5.4 * k}a9 6.4 0 1 0 18 0a9 6.4 0 1 0 -18 0ZM14.6 ${5.4 * k}a5.4 3.4 0 1 1 10.8 0a5.4 3.4 0 1 1 -10.8 0Z" fill="${k > 0 ? "#2f4249" : "#3b525a"}" fill-rule="evenodd"/></g>`).join("") + `<circle r="1.8" fill="#e7ecea"/>`;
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
    if (!c.small) c.room(canvas(box), 3, 1).then(async r => { if (!c.alive()) return; if (!r) { c.small = true; return paint(); } c.grid = (await import("./room.js?v=2026.12.24.3")).grid; room = r; r.lean = c.lean; r.setSun(-24, 50); paint(); }); paint(); return Object.assign(() => { }, { paint });
  },
  /* 一層一層疊到 5 層：前兩層慢慢擠給大家看，再點一下就變快 */
  stack(box, c) { const B = new Bed(canvas(box)); B.whole = true; B.set(cutPart("red", 7)); let on = false, hurry = false; return () => { if (on) { hurry = true; return; } on = true; hurry = false; let last = performance.now(); if (B.n >= LAYERS) { B.to(0); c.done(false); } const f = n => { if (!c.alive()) return; B.tick(Math.min(.05, (n - last) / 1000), B.n < 2 && !still.matches && !hurry); last = n; c.say(`第 ${Math.min(LAYERS, Math.floor(B.n) + 1)} 層`); if (B.n < LAYERS) requestAnimationFrame(f); else { on = false; c.done(true); } }; requestAnimationFrame(f); }; },
  /* 列印頭：先看外面，猜；點一下蓋子移開、零件一個一個分開；再點一下裝回去 */
  apart(box, c) {
    const H = HEAD, L = [["線從這裡進去", -196, 9], ["齒輪夾住，往下推", -152, 24], ["這裡吹風，保持涼", -98, 19], ["約 200 度，融化了", -32, 8], ["從小洞擠出來", -3, 4]], z = c.small ? 14.6 : 12.8;
    box.innerHTML = svg("-112 -222 274 244", `<g class="hd"><g data-p="tube"><path d="M0 -420V-108" stroke="#bcc6c7" stroke-width="9.4"/><path d="M-.7 -420V-108" stroke="#eef1ef" stroke-width="6.8"/></g><g data-p="ring">${H.draw(H.RINGS)}</g><g data-p="cool">${H.draw(H.COOL)}</g>
      <g data-p="cogs">${[-13.2, 13.2].map((x, i) => `<g transform="translate(${x} -60) rotate(${i * 15})"><g class="cog${i ? " r" : ""}">${H.draw(H.COG)}</g></g>`).join("")}</g>
      <path class="see" d="M0 -240V-41" stroke="#c1392d" stroke-width="3"/><path class="see run" d="M0 -240V-41" stroke="#8a251c" stroke-width="3" stroke-dasharray="1.6 10"/><path class="see" d="M0 -25V-9" stroke="#e8862e" stroke-width="3"/><path class="see" d="M0 -9V6" stroke="#e8862e" stroke-width="1.5"/>
      <g data-p="hot">${H.draw(H.HOT)}<path class="see" d="M0 -26V-9.4" stroke="#f3a24a" stroke-width="3.6"/></g>${H.draw(H.TIP)}<g data-p="cover">${H.draw(H.COVER)}<g transform="translate(0 -62)">${H.draw(H.FAN)}</g></g></g>
      <g class="see"><path d="M-17 15.4H17M-17 11.6H17" stroke="#8a251c" stroke-width="4.4" stroke-linecap="round"/><path d="M-17 14.6H17M-17 10.8H17" stroke="#c1392d" stroke-width="3.4" stroke-linecap="round"/><path d="M-17 7H0" stroke="#8a251c" stroke-width="4" stroke-linecap="round"/><path d="M-17 6.4H0" stroke="#d9523f" stroke-width="3" stroke-linecap="round"/><path d="M-4 6.2H0" stroke="#e8862e" stroke-width="2.6" stroke-linecap="round"/></g>
      <g class="see" font-family="Iansui W, serif" font-size="${z}" fill="#20282b">${L.map(([t, y, x]) => `<path d="M${x} ${y}H30" stroke="#20282b" stroke-width=".7"/><circle cx="${x}" cy="${y}" r="1.4"/><text x="33" y="${(y + z * .35).toFixed(1)}">${t}</text>`).join("")}</g>`);
    return () => c.done(box.classList.toggle("open"));
  },
  rest(box, c, step) { box.innerHTML = stage(step.pic); },
  /* 休息：掛孩子剛剛掃的；還沒有就掛幾片不一樣的 */
  gallery(box, c) {
    let was = null; const paint = () => {
      let L = c.cuts().filter(Boolean).slice(-12); const key = L.map(p => p.area).join(); if (key === was) return; was = key; if (!L.length) L = [3, 9, 7, 5, 0].map(i => cutPart("red", i));
      const n = L.length, W = 90 * Math.max(1.5, Math.min(3, (box.clientWidth || 16) / (box.clientHeight || 9))), rows = n > (W > 200 ? 7 : 4) ? 2 : 1, per = Math.ceil(n / rows), step = Math.min(W / per, rows > 1 ? 46 : 74), z = Math.min(1, rows > 1 ? .56 : 1.05, step / 62); box.innerHTML = svg(`0 0 ${W.toFixed(0)} 90`, L.map((p, i) => { const r = Math.floor(i / per), k = i % per, m = Math.min(per, n - r * per), x = W / 2 + (k - (m - 1) / 2) * step, y = (rows > 1 ? 24 + r * 43 : 50) + (k % 2 ? 5 : -3) * z; return `<g class="sway" style="transform-origin:${x.toFixed(1)}px -8px;animation-delay:${(-i * .7).toFixed(1)}s"><path d="M${x} -8V${(y - p.hang * z).toFixed(1)}" stroke="#97291f" stroke-width=".7"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${z.toFixed(3)}) rotate(${(p.turn * 180 / Math.PI).toFixed(1)})">${two(toPath(p.loops))}</g></g>`; }).join("")); box.firstChild.classList.add("wind");
    }; paint(); return Object.assign(() => { }, { paint });
  },
  /* 哪裡看過窗花：兩扇關著的窗，點一下打開一扇。左邊是過年貼的紙窗花，右邊是老房子的鐵窗花 */
  windows(box, c) {
    const W = 130, H = 112, slat = (x, w) => `<rect x="${x}" width="${w}" height="${H}" fill="#5d7a80"/>` + Array.from({ length: 11 }, (_, i) => `<rect x="${x + 5}" y="${6 + i * 9.4}" width="${w - 10}" height="7" fill="#6b878e"/><rect x="${x + 5}" y="${11.6 + i * 9.4}" width="${w - 10}" height="1.6" fill="#48636b"/>`).join("");
    const paper = `<rect width="${W}" height="${H}" fill="#dfe9ea"/><path d="M0 0H${W}V${H * .5}L0 ${H * .72}Z" fill="#eef4f3"/>` + [[3, W / 2, 56, 1.24, 0], [9, 22, 24, .5, 8], [7, 108, 24, .5, -8], [5, 22, 88, .5, -6], [0, 108, 88, .5, 6]].map(([i, x, y, z, r]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${z})"><path d="${toPath(cutPart("red", i, true).loops)}" fill="#c1392d" fill-rule="evenodd"/></g>`).join("") + `<path d="M${W / 2 - 1.6} 0V14M${W / 2 - 1.6} 98V${H}" stroke="#f7f4eb" stroke-width="0"/>`;
    const petal = (x, y, r, n, w) => Array.from({ length: n }, (_, i) => `<path d="M0 -3C${w} ${-r * .45} ${w} ${-r * .8} 0 ${-r}C${-w} ${-r * .8} ${-w} ${-r * .45} 0 -3Z" transform="translate(${x} ${y}) rotate(${i * 360 / n})"/>`).join("");
    const bars = `<path d="M0 22H${W}M0 90H${W}M26 0V${H}M104 0V${H}M${W / 2} 0V22M${W / 2} 90V${H}M13 0V22M13 90V${H}M39 0V22M39 90V${H}M52 0V22M52 90V${H}M78 0V22M78 90V${H}M91 0V22M91 90V${H}M117 0V22M117 90V${H}M26 22L104 90M104 22L26 90"/><circle cx="${W / 2}" cy="56" r="31" fill="#b4c7cb"/><circle cx="${W / 2}" cy="56" r="5"/>${petal(W / 2, 56, 29, 8, 8)}${[[13, 1], [117, -1]].map(([x, k]) => `<path d="M${x} 24C${x - 13 * k} 32 ${x - 12 * k} 52 ${x} 56C${x + 12 * k} 60 ${x + 13 * k} 80 ${x} 88M${x} 24C${x + 9 * k} 28 ${x + 8 * k} 42 ${x - 1 * k} 40M${x} 88C${x - 9 * k} 84 ${x - 8 * k} 70 ${x + 1 * k} 72"/>`).join("")}`;
    const iron = `<rect width="${W}" height="${H}" fill="#b4c7cb"/><path d="M0 0H${W}V${H * .4}L0 ${H * .7}Z" fill="#c4d3d5"/><g fill="none" stroke-width="2.6" stroke-linecap="round"><g stroke="#47665a" transform="translate(.9 1.4)">${bars}</g><g stroke="#8fb39d">${bars}</g></g>`;
    box.innerHTML = svg("-9 -14 351 160", [[paper, "過年貼的，紙做的"], [iron, "老房子的，鐵做的"]].map(([g, t], i) => `<g class="pan" transform="translate(${10 + i * 180} 0)"><rect x="-9" y="-9" width="${W + 18}" height="${H + 18}" fill="#aebdbd" transform="translate(3 4)"/><rect x="-9" y="-9" width="${W + 18}" height="${H + 18}" fill="#f7f4eb"/><rect x="-9" y="${H + 7}" width="${W + 18}" height="3" fill="#dcd8cb"/><svg width="${W}" height="${H}" overflow="hidden">${g}</svg><g class="sl" style="transform-origin:0 0">${slat(0, W / 2)}</g><g class="sr" style="transform-origin:${W}px 0">${slat(W / 2, W / 2)}</g><g class="cap">${word(W / 2, H + 27, 15, t)}</g></g>`).join("")); let k = 0; const P = box.querySelectorAll(".pan");
    return () => { k = (k + 1) % 3; P.forEach((p, i) => p.classList.toggle("on", k > i)); c.done(k === 2); };
  },
  /* 怎麼剪：三件事，一格一件 */
  how(box) {
    const wedge = (d = "") => `M0 34L-27 -31C-18 -40 18 -40 27 -31L0 34Z${d}`, red = (d, t = "") => `<g ${t}><path d="${d}" fill="#8a251c" fill-rule="evenodd" transform="translate(0 1.4)"/><path d="${d}" fill="#c1392d" fill-rule="evenodd"/></g>`, nib = "M-20.6 -15.6C-10 -21 -9 -10 -15.4 -3.1ZM20.6 -15.6C10 -21 9 -10 15.4 -3.1ZM-9.6 10.9C-3 8 -2.6 14 -6 19.6ZM9.6 10.9C3 8 2.6 14 6 19.6Z";
    const arrow = `<path d="M-36 -14A40 40 0 0 1 -12 -43" fill="none" stroke="#20282b" stroke-width="2.6" stroke-linecap="round"/><path d="M-15 -49L-4 -45.6L-12.6 -37.4Z" fill="#20282b"/>`, num = (x, y, n) => `<circle cx="${x}" cy="${y}" r="7" fill="#20282b"/>${word(x, y + 3.9, 11, n, "#f7f4eb")}`;
    const A = arrow + red(wedge(), 'transform="rotate(-14)"') + `<g transform="translate(43 -8) rotate(8)">${snips(13)}</g>`;
    const B = red(wedge(nib)) + `<path d="M-27 -31C-22 -22 -14 -22 -9.6 -34C-5 -26 5 -26 9.6 -34C14 -22 22 -22 27 -31" fill="none" stroke="#fbf3e2" stroke-width="1.6" stroke-dasharray="3 2.6"/>` + num(33, 6, 1) + `<path d="M26.4 3.6L15 -6" stroke="#20282b" stroke-width="1.2"/>` + num(33, -44, 2) + `<path d="M27 -41L17 -30" stroke="#20282b" stroke-width="1.2"/>`;
    const C = red(wedge(nib)) + [-1, 1].map(k => `<path d="M${k * 26} -28.6L${k * 21.4} -17.5M${k * 14.6} -1.2L${k * 10.4} 9M${k * 5.2} 21.6L${k * 1.4} 30.6" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/>`).join("") + `<path d="M22 4H32" stroke="#20282b" stroke-width="1.2" transform="translate(-6 0)"/>` + word(38, 9, 15, "留");
    box.innerHTML = svg("-49 -58 332 122", [[A, "轉紙，剪刀不動"], [B, "先剪小洞，再剪外面"], [C, "摺邊要留一點"]].map(([g, t], i) => `<g transform="translate(${i * 113} 0)">${g}${word(0, 58, 12.4, t)}</g>`).join(""));
  },
  /* 賀卡：同一片窗花，點一下變成別的東西；最後一次全部排在一起。用孩子剛剛掃的，還沒有就用樣品 */
  become(box, c) {
    let k = 0; const N = CARDS.filter(C => C.at), one = i => { const L = c.cuts().filter(Boolean), p = L.length ? L[i % L.length] : cutPart("red", [7, 3, 9, 5, 0][i % 5], true); return [toPath(p.loops), L.length ? deg(p) : 0]; };
    const yours = `<rect x="3" y="3" width="204" height="291" rx="4" fill="none" stroke="#20282b" stroke-width="2.4" stroke-dasharray="9 8"/>${word(105, 168, 58, "你的？")}`;
    const draw = () => { if (k > N.length) { box.innerHTML = svg("-6 -6 668 620", [...N.map((C, i) => cardArt(C, ...one(i))), yours].map((g, i) => `<g transform="translate(${i % 3 * 223} ${(i / 3 | 0) * 310})">${g}</g>`).join("")); c.say("你的變成什麼？跟大家不一樣更好。"); return; } const C = k ? N[k - 1] : { at: [105, 118, 66], back: [], front: [], to: "", say: "", blank: 1 }; box.innerHTML = svg("-5 -5 222 308", cardArt(C, ...one(Math.max(0, k - 1)))); c.say(k ? `變成${C.name}` : ""); };
    draw(); return () => { k = (k + 1) % (N.length + 2); draw(); };
  },
  /* 賀卡下面掛印好的 */
  both(box, c) { const L = c.cuts().filter(Boolean), p = L[0] || cutPart("red", 7), z = .92; box.innerHTML = svg("-20 -52 250 436", `<g>${`<path d="M62 12L105 -26L148 12M105 -26V-50" fill="none" stroke="#a8322a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`}${cardArt(CARDS[0], toPath((L[0] || cutPart("red", 7, true)).loops), L[0] ? deg(p) : 0)}<path d="M62 12L105 -26L148 12" fill="none" stroke="#a8322a" stroke-width="2.6" stroke-linecap="round"/><path d="M105 288V${(316).toFixed(0)}" stroke="#a8322a" stroke-width="2.6"/><g transform="translate(105 ${(316 + p.hang * z).toFixed(1)}) scale(${z}) rotate(${deg(p)})">${two(toPath(p.loops))}</g></g>`); },
  /* 要還的三樣：剪刀、打洞器、彩色筆 */
  tools(box) { const pen = (x, r, a, b) => `<g transform="translate(${x} 6) rotate(${r})"><path d="M-3.6 -22H3.6V24H-3.6Z" fill="${b}"/><path d="M-3.6 -22H.8V24H-3.6Z" fill="${a}"/><path d="M-3.6 -22L0 -33L3.6 -22Z" fill="#e9d9b8"/><path d="M-1.2 -29.4L0 -33L1.2 -29.4Z" fill="${b}"/></g>`; box.innerHTML = svg("-62 -44 190 96", `<g transform="translate(-24 4) rotate(90) scale(1.15)">${snips(15)}</g>
    <g transform="translate(34 8)"><path d="M-22 14H22V22H-22Z" fill="#2c3f46" transform="translate(0 1.6)"/><path d="M-22 14H22V22H-22Z" fill="#4b636b"/><path d="M-20 -8L18 -16A4 4 0 0 1 21 -8L-14 6Z" fill="#2f7274" transform="translate(0 1.6)"/><path d="M-20 -8L18 -16A4 4 0 0 1 21 -8L-14 6Z" fill="#4c8c8c"/><path d="M-19 -9H-13V14H-19Z" fill="#9fb5bc"/><path d="M8 -10H12V14H8Z" fill="#9fb5bc"/></g>${pen(86, -14, "#d9604f", "#b03a2c")}${pen(98, 0, "#e9c25a", "#c79a3e")}${pen(110, 14, "#6f9fae", "#4c7d8c")}`); },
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
export const HINT = { twin: "靠近看、揭曉", guess: "打開看答案", loop: "停住", stack: "開始疊", windows: "打開一扇窗", apart: "拆開、裝回去", become: "變成別的", faces: "打開", act: "出題、揭曉", sixty: "開始倒數", hop: "停住", feet: "停住" };
