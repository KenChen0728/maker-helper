/* 簡報每一張的圖。大螢幕和老師的手機用同一套，老師在手機上點圖，大螢幕也會跟著動。
   每一種圖放進 box，回傳「點一下要做什麼」。c.alive() 變成 false 就停。
   能用真的就用真的：剪紙是老師剪的照片，休息和賀卡用孩子剛剛掃的；用畫的只畫照片拍不到的（列印頭裡面、一層一層疊、腳怎麼把身體頂起來）；會不會走是照力學算的（gait.js）。 */
import { Paper, autoCut } from "./paper.js?v=2026.12.24.11";
import { SAMPLES } from "./samples.js?v=2026.12.24.11";
import { Bed } from "./bed.js?v=2026.12.24.11";
import { LAYERS } from "./part.js?v=2026.12.24.11";
import { cutPart, stage, flat } from "./art.js?v=2026.12.24.11";
import { toPath } from "./geo.js?v=2026.12.24.11";
import { side, maskPath, face, hand } from "./nian.js?v=2026.12.24.11";
import { hopper, foot, BOX } from "./hopper.js?v=2026.12.24.11";
import { Track, FIRST, nameOf } from "./stroll.js?v=2026.12.24.11";
import { asset } from "./deck.js?v=2026.12.24.11";
import * as HEAD from "./head.js?v=2026.12.24.11";
import { CARDS, BLANK, cardArt, warm } from "./cards.js?v=2026.12.24.11";
import { pic } from "./store.js?v=2026.12.24.11";
import { pedal, onehole, racks, names, five } from "./walkvis.js?v=2026.12.24.11";

const still = matchMedia("(prefers-reduced-motion:reduce)"), nap = t => new Promise(r => setTimeout(r, t));
const svg = (vb, s) => `<svg viewBox="${vb}" aria-hidden="true">${s}</svg>`, canvas = box => { box.innerHTML = "<canvas></canvas>"; return box.firstChild; };
/* 打開以後的小圖：摺 k 次打一個洞 */
const dots = k => svg("-50 -50 100 100", `<rect class="q" x="-45" y="-45" width="90" height="90"/><text class="q" y="17" text-anchor="middle" font-size="50">？</text><path class="a" fill-rule="evenodd" d="M-46-46h92v92h-92z${[[11, -34], [-11, -34], [11, 34], [-11, 34], [34, -11], [-34, -11], [34, 11], [-34, 11]].slice(0, 2 ** k).map(([x, y]) => `M${x - 4.5} ${y}a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z`).join("")}"/>`);
/* 從旁邊看疊好的 5 層、10 張紙，旁邊站一把尺。尺上一小格畫成 20，5 層和 10 張紙都剛好 20 高 */
const edge = () => {
  const Y = 214, bar = (x, w, h, n, f, d) => Array.from({ length: n }, (_, i) => `<rect x="${(x + (i * 7 % 5 - 2) * d).toFixed(1)}" y="${Y - (i + 1) * h}" width="${w}" height="${h - .5}" rx="${(h * .4).toFixed(1)}" fill="${f}"/>`).join("");
  return svg("0 0 320 256", `<path d="M0 ${Y}H320V${Y + 9}H0Z" fill="#b8a791"/><path d="M0 ${Y}H320V${Y + 3}H0Z" fill="#cbb9a2"/><rect x="20" y="${Y - 20}" width="92" height="20" rx="1.6" fill="#8a251c"/>${bar(20, 92, 4, 5, "#c1392d", 0)}<rect x="132" y="${Y - 20}" width="92" height="20" fill="#bdb7a6"/>${bar(132, 92, 2, 10, "#fbf9f2", .5)}
    <path d="M250 8H300V${Y}H250Z" fill="#c9a24e"/><path d="M250 8H297V${Y}H250Z" fill="#e8c878"/><path d="M250 ${Y - 20}H297V${Y}H250Z" fill="#c1392d"/><path d="${Array.from({ length: 11 }, (_, i) => `M250 ${Y - i * 20}h${i % 10 ? i % 5 ? 13 : 19 : 26}`).join("")}" stroke="#20282b" stroke-width="1.5" fill="none"/>${word(287, Y - 6, 17, "0", "#fbf9f2")}${word(287, 28, 17, "1")}<text x="242" y="15" text-anchor="end" font-size="17" font-family="Iansui W, serif" fill="#20282b">1 公分</text>
    <path d="M14 ${Y - 20}H250" stroke="#20282b" stroke-width="1.2" stroke-dasharray="4 4" fill="none"/>${word(66, 243, 19, "5 層")}${word(178, 243, 19, "10 張紙")}${word(275, 243, 19, "尺")}`);
};
const RULES = [["flee", "碰到紅色", "往後逃"], ["go", "看到東西", "往前衝"], ["wait", "都沒有", "停下來"]];
const RED = ["#c1392d", "#8a251c"], two = (d, [a, b] = RED) => `<path d="${d}" fill="${b}" fill-rule="evenodd" transform="translate(0 1)"/><path d="${d}" fill="${a}" fill-rule="evenodd"/>`, cord = d => `<path d="${d}" fill="none" stroke="#a8322a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`, deg = p => (p.turn * 180 / Math.PI).toFixed(1);
const word = (x, y, s, t, c = "#20282b") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-family="Iansui W, serif" fill="${c}">${t}</text>`;
export const VIS = {
  pedal, onehole, racks, names, five,
  /* 老師自己放的照片。照片還沒傳到就先空著，到了再補 */
  own(box, c, step) { let on = ""; const paint = async () => { if (!step.ph || on === step.ph) return; const v = await pic(step.ph); if (!v || !c.alive() || on === step.ph) return; on = step.ph; box.innerHTML = `<img class="shot" src="${v}" alt="">`; }; paint(); return Object.assign(() => { }, { paint }); },
  /* 真的一片紙、真的一片印好的，一樣的形狀。點一下靠近看，字出來 */
  twin(box, c) { box.innerHTML = `<div class="two-up">${[["paper", "紙", "有摺痕"], ["print", "機器印的", "有一條一條的線"]].map(([k, a, b]) => `<figure class="${k}"><img src="${asset(`real-${k}.webp`)}" alt=""><figcaption><b>${a}</b>${b}</figcaption></figure>`).join("")}</div>`; let k = c.n || 0; const set = n => { k = n; c.done(box.classList.toggle("told", k % 2 === 1)); }; set(k); return n => set(n ?? k + 1); },
  /* 循序漸進：摺一次打一個洞，猜了再打開；換一張摺兩次，再換一張摺三次。前面的答案留在下面，看得出每多摺一次就變兩倍。
     色紙 15 公分是方的；洞離邊約 2 公分，真的打洞器打得到 */
  guess(box, c) {
    box.innerHTML = `<canvas></canvas><ol class="tally">${[1, 2, 3].map(k => `<li>${dots(k)}<span>摺 ${k} 次<b>&nbsp;</b></span></li>`).join("")}</ol>`;
    const P = new Paper(box.firstChild), L = [...box.querySelectorAll(".tally li")], hole = Array.from({ length: 20 }, (_, i) => [48 + Math.cos(i * Math.PI / 10) * 15, Math.sin(i * Math.PI / 10) * 15 - 146]);
    let j = c.n || 0, want = j, run = false; const at = () => { const s = j % 6; return [(s >> 1) + 1, s % 2]; }; // 第幾種摺法、打開了沒
    const tell = () => {
      const [k, open] = at(); L.forEach((e, i) => { const on = i < k - 1 || i === k - 1 && open; e.classList.toggle("told", !!on); e.classList.toggle("now", i === k - 1); e.querySelector("b").textContent = on ? `${2 ** (i + 1)} 個` : "\u00a0"; });
      c.done(open ? ["2 個", "4 個", "8 個！"][k - 1] : k > 1 ? `摺${k > 2 ? "三" : "兩"}次呢？` : false);
      if (!c.small) c.say(open ? ["那摺兩次呢？", "那摺三次呢？", "多摺一次，洞就變兩倍。"][k - 1] : k > 2 ? "2 個、4 個，接下來是幾個？" : ""); else c.say(open ? ["2 個。問大家：那摺兩次呢？", "4 個。問大家：那摺三次呢？", "8 個。多摺一次，洞就變兩倍"][k - 1] : k > 2 ? "換大家摺、打洞、猜，猜好了再打開" : "先讓大家猜");
    };
    const set = () => { const [k, open] = at(), q = P.quick; P.quick = true; P.reset(true, "square"); P.k = P.top = k; P.refresh(); P.cut(hole); if (open) { P.k = 0; P.refresh(); } P.quick = q; P.draw(); tell(); }; set();
    return async n => {
      want = n ?? want + 1; if (run) return; run = true;
      while (j !== want && c.alive()) {
        if (want < j || want > j + 1) { j = want; set(); continue; } j++; const [k, open] = at(); if (open) { await P.open(); if (c.alive()) tell(); continue; }
        tell(); P.reset(true, "square"); P.draw(); await nap(still.matches ? 0 : 350); for (let i = 0; i < k && c.alive(); i++) await P.foldOnce(); if (c.alive()) P.cut(hole);
      } run = false;
    };
  },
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
    if (!c.small) c.room(canvas(box), 3, 1).then(async r => { if (!c.alive()) return; if (!r) { c.small = true; return paint(); } c.grid = (await import("./room.js?v=2026.12.24.11")).grid; room = r; r.lean = c.lean; r.setSun(-24, 50); paint(); }); paint(); return Object.assign(() => { }, { paint });
  },
  /* 一層一層疊。點一下開始疊，疊好先猜；再點一下，從旁邊看：5 層、10 張紙、尺上最小的一格，一樣高；再點從頭來。
     孩子對毫米沒有感覺（2026-12-24 他說的），所以不寫單位，用紙和尺比 */
  stack(box, c) {
    box.innerHTML = `<canvas></canvas>${edge()}`; const B = new Bed(box.firstChild); B.whole = true; B.set(cutPart("red", 7)); let j = (c.n || 0) % 3, run = 0;
    const tell = () => { box.classList.toggle("told", j === 2); c.done(j === 2); c.say(j === 2 ? c.small ? "跟尺上最小的一格一樣厚" : "跟尺上最小的一格一樣。" : !j ? "" : B.n < LAYERS ? `第 ${Math.floor(B.n) + 1} 層` : c.small ? "疊好了，先讓他們猜" : "疊好了，先猜猜看。"); };
    const go = () => { const me = ++run; let last = performance.now(); B.to(0); const f = n => { if (!c.alive() || me !== run) return; const k = Math.floor(B.n); B.tick(Math.min(.05, (n - last) / 1000) * (k ? 3 : 1), k < 2 && !still.matches); last = n; tell(); if (B.n < LAYERS) requestAnimationFrame(f); }; requestAnimationFrame(f); }; // 第一層慢慢擠，看得到線怎麼走；第二層快一點，後面很快
    if (j) B.to(LAYERS); tell(); return n => { j = (n == null ? j + 1 : n) % 3; run++; if (j === 1) go(); else { B.to(j ? LAYERS : 0); tell(); } };
  },
  /* 列印頭：先看外面，猜；點一下蓋子移開、零件一個一個分開；再點一下裝回去 */
  apart(box, c) {
    const H = HEAD, L = [["線從這裡進去", -196, 9], ["齒輪夾住，往下推", -152, 24], ["這裡吹風，保持涼", -98, 19], ["約 200 度，融化了", -32, 8], ["從小洞擠出來", -3, 4]], z = c.small ? 14.6 : 12.8;
    box.innerHTML = svg("-112 -222 274 244", `<g class="hd"><g data-p="tube"><path d="M0 -420V-108" stroke="#bcc6c7" stroke-width="9.4"/><path d="M-.7 -420V-108" stroke="#eef1ef" stroke-width="6.8"/></g><g data-p="ring">${H.draw(H.RINGS)}</g><g data-p="cool">${H.draw(H.COOL)}</g>
      <g data-p="cogs">${[-13.2, 13.2].map((x, i) => `<g transform="translate(${x} -60) rotate(${i * 15})"><g class="cog${i ? " r" : ""}">${H.draw(H.COG)}</g></g>`).join("")}</g>
      <path class="see" d="M0 -240V-41" stroke="#c1392d" stroke-width="3"/><path class="see run" d="M0 -240V-41" stroke="#8a251c" stroke-width="3" stroke-dasharray="1.6 10"/><path class="see" d="M0 -25V-9" stroke="#e8862e" stroke-width="3"/><path class="see" d="M0 -9V6" stroke="#e8862e" stroke-width="1.5"/>
      <g data-p="hot">${H.draw(H.HOT)}<path class="see" d="M0 -26V-9.4" stroke="#f3a24a" stroke-width="3.6"/></g>${H.draw(H.TIP)}<g data-p="cover">${H.draw(H.COVER)}<g transform="translate(0 -62)">${H.draw(H.FAN)}</g></g></g>
      <g class="see"><path d="M-17 15.4H17M-17 11.6H17" stroke="#8a251c" stroke-width="4.4" stroke-linecap="round"/><path d="M-17 14.6H17M-17 10.8H17" stroke="#c1392d" stroke-width="3.4" stroke-linecap="round"/><path d="M-17 7H0" stroke="#8a251c" stroke-width="4" stroke-linecap="round"/><path d="M-17 6.4H0" stroke="#d9523f" stroke-width="3" stroke-linecap="round"/><path d="M-4 6.2H0" stroke="#e8862e" stroke-width="2.6" stroke-linecap="round"/></g>
      <g class="see" font-family="Iansui W, serif" font-size="${z}" fill="#20282b">${L.map(([t, y, x]) => `<path d="M${x} ${y}H30" stroke="#20282b" stroke-width=".7"/><circle cx="${x}" cy="${y}" r="1.4"/><text x="33" y="${(y + z * .35).toFixed(1)}">${t}</text>`).join("")}</g>`);
    let k = c.n || 0; const set = n => { k = n; c.done(box.classList.toggle("open", k % 3 === 1)); }; set(k); return n => set(n ?? k + 1);
  },
  rest(box, c, step) { box.innerHTML = stage(step.pic); },
  /* 休息：掛孩子剛剛掃的；還沒有就掛幾片不一樣的 */
  gallery(box, c) {
    let was = null; const paint = () => {
      let L = c.cuts().filter(Boolean).slice(-12); const key = L.map(p => p.area).join(); if (key === was) return; was = key; if (!L.length) L = [3, 9, 7, 5, 0].map(i => cutPart("red", i));
      const n = L.length, W = 90 * Math.max(1.5, Math.min(3, (box.clientWidth || 16) / (box.clientHeight || 9))), rows = n > (W > 200 ? 7 : 4) ? 2 : 1, per = Math.ceil(n / rows), step = Math.min(W / per, rows > 1 ? 46 : 74), z = Math.min(1, rows > 1 ? .56 : 1.05, step / 62); box.innerHTML = svg(`0 0 ${W.toFixed(0)} 90`, L.map((p, i) => { const r = Math.floor(i / per), k = i % per, m = Math.min(per, n - r * per), x = W / 2 + (k - (m - 1) / 2) * step, y = (rows > 1 ? 24 + r * 43 : 50) + (k % 2 ? 5 : -3) * z; return `<g class="sway" style="transform-origin:${x.toFixed(1)}px -8px;animation-delay:${(-i * .7).toFixed(1)}s"><path d="M${x} -8V${(y - p.hang * z).toFixed(1)}" stroke="#97291f" stroke-width=".7"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${z.toFixed(3)}) rotate(${(p.turn * 180 / Math.PI).toFixed(1)})">${two(toPath(p.loops))}</g></g>`; }).join("")); box.firstChild.classList.add("wind");
    }; paint(); return Object.assign(() => { }, { paint });
  },
  /* 哪裡看過窗花：兩扇關著的窗，點一下打開一扇。左邊是過年貼的紙窗花，右邊是老房子的鐵窗花（圖是 art/more.py 畫的） */
  windows(box, c) {
    const pic = (f, x, y, w, h) => `<image href="${asset(f + ".webp")}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`, leaf = pic("win-shut", 0, 0, 65, 112);
    box.innerHTML = svg("-9 -14 351 160", [["win-paper", "過年貼的，紙做的"], ["win-iron", "老房子的，鐵做的"]].map(([f, t], i) => `<g class="pan" transform="translate(${10 + i * 180} 0)">${pic(f, -13, -11, 156, 138)}<g class="sl" style="transform-origin:0 0">${leaf}</g><g class="sr" style="transform-origin:130px 0"><g transform="translate(130 0) scale(-1 1)">${leaf}</g></g><g class="cap">${word(65, 139, 15, t)}</g></g>`).join("")); let k = c.n || 0; const P = box.querySelectorAll(".pan"), set = n => { k = n; P.forEach((p, i) => p.classList.toggle("on", k % 3 > i)); c.done(k % 3 === 2); };
    set(k); return n => set(n ?? k + 1);
  },
  /* 怎麼剪：三件事，一格一件 */
  how(box) { box.innerHTML = svg("-54 -58 328 126", `<image href="${asset("how.webp")}" x="-52" y="-56" width="324" height="108" preserveAspectRatio="none"/>` + ["轉紙，剪刀不動", "先剪小洞，再剪外面", "摺邊要留一點"].map((t, i) => word(i * 108, 62, 12.4, t)).join("")); },
  /* 賀卡：同一片窗花，點一下變成別的東西；最後一次全部排在一起。用孩子剛剛掃的，還沒有就用樣品 */
  become(box, c) {
    warm(); const N = CARDS; let j = c.n || 0, k = j % (N.length + 2); const one = i => { const L = c.cuts().filter(Boolean), p = L.length ? L[i % L.length] : cutPart("red", [7, 3, 9, 5, 0][i % 5], true); return [toPath(p.loops), L.length ? deg(p) : 0]; };
    const yours = `<rect x="3" y="3" width="204" height="291" rx="4" fill="none" stroke="#20282b" stroke-width="2.4" stroke-dasharray="9 8"/>${word(105, 168, 58, "你的？")}`;
    const draw = () => { if (k > N.length) { box.innerHTML = svg("-6 -6 668 620", [...N.map((C, i) => cardArt(C, ...one(i))), yours].map((g, i) => `<g transform="translate(${i % 3 * 223} ${(i / 3 | 0) * 310})">${g}</g>`).join("")); c.say("你的變成什麼？跟大家不一樣更好。"); return; } const C = k ? N[k - 1] : BLANK; box.innerHTML = svg("-5 -5 222 308", cardArt(C, ...one(Math.max(0, k - 1)))); c.say(k ? `變成${C.name}` : ""); };
    draw(); return n => { j = n ?? j + 1; k = j % (N.length + 2); draw(); };
  },
  /* 賀卡下面掛印好的 */
  both(box, c) { const L = c.cuts().filter(Boolean), p = L[0] || cutPart("red", 7), z = .84; box.innerHTML = svg("-20 -52 250 436", `<g>${`<path d="M62 12L105 -26L148 12M105 -26V-50" fill="none" stroke="#a8322a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`}${cardArt(CARDS[0], toPath((L[0] || cutPart("red", 7, true)).loops), L[0] ? deg(p) : 0)}<path d="M62 12L105 -26L148 12" fill="none" stroke="#a8322a" stroke-width="2.6" stroke-linecap="round"/><path d="M105 288V${(316).toFixed(0)}" stroke="#a8322a" stroke-width="2.6"/><g transform="translate(105 ${(316 + p.hang * z).toFixed(1)}) scale(${z}) rotate(${deg(p)})">${two(toPath(p.loops))}</g></g>`); },
  /* 要還的三樣：剪刀、打洞器、蠟筆 */
  tools(box) { box.innerHTML = svg("0 0 196 108", `<image href="${asset("tools.webp")}" width="196" height="108" preserveAspectRatio="none"/>`); },
  face(box) { box.innerHTML = svg("-17 -20 34 33", ""); face(box.firstChild, false); },
  /* 三張臉，都是對摺剪的，每一張都不一樣。點一下打開 */
  faces(box, c) {
    const id = "h" + Math.random().toString(36).slice(2, 6), eyes = "M1.4 -3a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM0 -.5A1.4 1.4 0 0 1 0 2.3Z", hair = (() => { let d = "M0 -9"; for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + i * .243, b = a + .15, R = 15.2 + (i % 2) * 1.6; d += `L${(9.6 * Math.cos(a)).toFixed(2)} ${(9.6 * Math.sin(a)).toFixed(2)}L${(R * Math.cos(a)).toFixed(2)} ${(R * Math.sin(a)).toFixed(2)}L${(R * Math.cos(b)).toFixed(2)} ${(R * Math.sin(b)).toFixed(2)}L${(9.6 * Math.cos(b)).toFixed(2)} ${(9.6 * Math.sin(b)).toFixed(2)}`; } return d + "L0 9.6Z"; })();
    const F = [[maskPath(), "#3d7b7d", "#54999a"], ["M0 -12L3 -9.4L7 -17L9.4 -8L15 -9L11.6 -3L15.4 1L10.8 3.4L12 9.6L7 8L4.6 13L2 9.4L0 11ZM0 5.2L1.4 6.9L2.8 5.2L4.2 6.9L5.6 5.2L6.4 7.8L0 8.4Z", "#b9812b", "#dba03e"], [hair + "M0 5H4.8V7.4H0Z", "#8a4b62", "#a9647b"]];
    box.innerHTML = svg("-20 -20 124 38", `<defs><clipPath id="${id}"><path d="M0 -30H40V30H0Z"/></clipPath></defs>` + F.map(([d, a, b], i) => `<g transform="translate(${i * 42} 0)"><g clip-path="url(#${id})"><path d="${d}${eyes}" fill="${a}" fill-rule="evenodd"/></g><g class="flap"><g transform="scale(-1 1)" clip-path="url(#${id})"><path d="${d}${eyes}" fill="${b}" fill-rule="evenodd"/></g></g><path d="M0 -14V12" stroke="#0f1a20" stroke-width=".22" stroke-dasharray="1 .8"/></g>`).join("")); let k = c.n || 0; const set = n => { k = n; box.classList.toggle("open", k % 2 === 1); }; set(k); return n => set(n ?? k + 1);
  },
  /* 蓋好會長這樣 */
  build(box) { const say = (x, y, w, a, b) => `<path d="M${a} ${b}L${x} ${y}" stroke="#f3ecdc" stroke-width=".8" opacity=".7"/><circle cx="${a}" cy="${b}" r="1.6" fill="#f3ecdc"/><text x="${x + (x < a ? -3 : 3)}" y="${y + 3.6}" text-anchor="${x < a ? "end" : "start"}" font-size="11.5" font-family="Iansui W, serif" fill="#f3ecdc">${w}</text>`; box.innerHTML = svg("-96 -156 236 168", `<path d="M-90 1H132" stroke="#3c4e57" stroke-width=".8"/>` + hopper(0) + say(-34, -142, "主機", 6, -118) + say(98, -34, "馬達", 48, -56) + say(-46, -12, "腳", 8, -18) + say(-62, -112, "眼睛", -36, -92)); },
  /* 裝好以後一跳一跳往前走。地上的記號照腳推了多遠往後退 */
  hop(box, c) {
    box.innerHTML = svg(BOX, `<g></g><g></g>`); const [marks, body] = box.firstChild.children; let on = true, t = 0, far = 0, last = performance.now();
    const draw = () => { body.innerHTML = hopper(t); marks.innerHTML = `<path d="M-90 1H130" stroke="#3c4e57" stroke-width=".8"/>` + Array.from({ length: 7 }, (_, i) => { const x = ((i * 34 + far) % 238 + 238) % 238 - 86; return `<path d="M${x.toFixed(1)} 5h9" stroke="#3c4e57" stroke-width="1.4" stroke-linecap="round"/>`; }).join(""); }; draw(); if (still.matches) return null;
    const f = n => { if (!c.alive()) return; const dt = Math.min(.05, (n - last) / 1000); last = n; if (on) { const a = foot(t); t += dt * 2.6; if (a) far += foot(t, a[1])[0] - a[0]; draw(); } requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = !on; };
  },
  /* 有轉，為什麼不會走：一次換一個地方。點一下出題，再點一下讓牠走，左上角記下每一次走多遠 */
  feet(box, c) {
    const T = new Track(box), Q = [[{}, "", "腳一直在滑"], [{ speed: "fast" }, "轉快一點呢？", "滑得更厲害"], [{ tail: "wheels" }, "屁股換小輪子呢？", "會走了"], [{ shoe: "soft" }, "腳尖包橡膠呢？", "腳抓得住"], [{ tail: "wheels", shoe: "soft" }, "兩個都換呢？", "抓得住，又滑得動"]].map(([o, q, a]) => ({ S: { ...FIRST, ...o }, q, a })); let j = c.n || 0;
    const far = q => q.cm ?? (q.cm = Track.far(q.S)), list = n => T.list(Q.slice(0, n).map(q => [nameOf(q.S), far(q)]));
    const set = (play, hot) => {
      const s = j % (Q.length * 2), e = s >> 1, ran = s % 2 === 1, x = Q[e], told = () => { list(e + 1); c.done(x.a); c.say(`${c.small ? x.a + "，" : ""}轉 5 圈，走了 ${far(x)} 公分。`); };
      if (!ran) { T.set(x.S, hot); list(e); c.done(x.q || false); c.say(c.small ? e ? `${x.q}先讓大家猜` : "先讓大家猜，會不會往前走" : x.q ? "先猜，會不會走？" : ""); } else if (play) { T.S = x.S; list(e); c.done(x.q || false); c.say("看牠的腳。紅色是在滑，綠色是抓住了。"); T.go(told, c.alive); } else { T.set(x.S); told(); }
    }; set(); return n => { const was = j; j = n ?? j + 1; const one = j === was + 1; set(one, one && j % 2 === 0 && [, "speed", "tail", "shoe", "tail"][(j % (Q.length * 2)) >> 1]); };
  },
  /* 零件放回盒子：一樣的放一格 */
  tray(box) { const bar = (x, y, n, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-3.4" y="-3.4" width="${n * 6.4 + .4}" height="6.8" rx="3.4" fill="#0f191f" opacity=".4" transform="translate(0 1)"/><rect x="-3.4" y="-3.4" width="${n * 6.4 + .4}" height="6.8" rx="3.4" fill="${c}"/>${Array.from({ length: n }, (_, i) => `<circle cx="${i * 6.4}" r="1.9" fill="#1a272f"/>`).join("")}</g>`, cog = (x, y, r, n, c) => `<g transform="translate(${x} ${y})">${Array.from({ length: n }, (_, i) => `<path d="M-1.3 ${-r - 2.4}H1.3V${-r + 1}H-1.3Z" fill="${c}" transform="rotate(${i * 360 / n})"/>`).join("")}<circle r="${r}" fill="${c}"/><circle r="2.2" fill="#1a272f"/></g>`, stud = (x, y, n, c) => `<g transform="translate(${x} ${y})"><path d="M0 0H${n * 8}V8H0Z" fill="${c}"/>${Array.from({ length: n }, (_, i) => `<path d="M${i * 8 + 1.8} -2.2h4.4v2.4h-4.4Z" fill="${c}"/>`).join("")}</g>`;
    box.innerHTML = svg("-6 -8 172 104", `<rect x="0" y="2" width="160" height="90" rx="6" fill="#a87f22"/><rect width="160" height="88" rx="6" fill="#e6b63d"/>` + [[6, 6, 70, 36], [82, 6, 72, 36], [6, 48, 46, 34], [58, 48, 44, 34], [108, 48, 46, 34]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.4" fill="#f3ecdc"/>`).join("") + bar(14, 15, 9, "#a8456b") + bar(14, 24, 9, "#a8456b") + bar(14, 33, 7, "#a8456b") + bar(90, 15, 7, "#343b40") + bar(90, 24, 5, "#343b40") + bar(126, 24, 3, "#343b40") + bar(90, 33, 9, "#343b40") + cog(18, 65, 7, 12, "#7d929b") + cog(38, 65, 10, 16, "#5e9db0") + stud(63, 57, 2, "#5e9db0") + stud(82, 57, 2, "#c1392d") + stud(63, 71, 4, "#e6b63d") + cog(121, 65, 8, 1, "#c9d4d5") + `<circle cx="121" cy="65" r="10.6" fill="none" stroke="#5e9db0" stroke-width="4.4"/><circle cx="143" cy="65" r="7.4" fill="none" stroke="#5e9db0" stroke-width="3.6"/><circle cx="143" cy="65" r="5.4" fill="#c9d4d5"/><circle cx="143" cy="65" r="1.8" fill="#1a272f"/>`); },
  /* 三句話；點一下出題，再點一下揭曉 */
  act(box, c) {
    const Q = [["hand", 15, "go", "前面 15 公分，有一隻手。"], ["blue", 1, "go", "鼻子前面，是藍紙。"], ["red", 1, "flee", "鼻子前面，是紅紙。"], [null, 0, "wait", "前面什麼都沒有。"], ["red", 40, "wait", "40 公分外，有一張紅紙。"], ["hand", 5, "go", "手已經到牠鼻子前面了。"]]; let k = c.n || 0;
    box.innerHTML = `<div class="acts"><svg viewBox="0 -31 90 33" aria-hidden="true"></svg><ol>${RULES.map(r => `<li data-r="${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></li>`).join("")}</ol></div>`; const s = box.querySelector("svg");
    const draw = (kind, cm) => { s.innerHTML = `<path d="M0 .2H90" stroke="#3c4e57" stroke-width=".5"/><g data-o></g><g data-b transform="translate(46 0)"></g>`; side(s.querySelector("[data-b]")); if (kind) { const o = s.querySelector("[data-o]"); o.setAttribute("transform", `translate(${46 - cm - 4.8} -11)`); hand(o, kind); } }, lit = r => { for (const l of box.querySelectorAll("li")) l.classList.toggle("on", l.dataset.r === r); };
    const set = n => { k = n; const s = k % (Q.length * 2 + 1); if (!s) { lit(); draw(); return c.say(""); } const [kind, cm, r, t] = Q[(s - 1) >> 1]; draw(kind, cm); lit(s % 2 ? "" : r); c.say(t + "你要衝、逃，還是停？"); }; set(k); return n => set(n ?? k + 1);
  },
  /* 拼好的程式，跟孩子那一頁一樣：白色的格子都可以改 */
  rules(box) { box.innerHTML = `<div class="prog"><div class="cbox"><p>一直重複，從上面開始問</p><div class="rule" data-r="flee"><span>鼻子碰到<b><i></i>紅色</b></span><span>就<b>往後逃</b><b>2</b>秒</span></div><div class="rule" data-r="go"><span>不然，看到<b>20</b>公分內</span><span>就衝，力氣<b>50</b></span></div><div class="rule" data-r="wait"><span>都沒有，就停下來</span></div></div></div>`; },
  sixty(box, c) { box.innerHTML = `<b class="huge">60</b>`; let end = 0, k = c.n || 0; return n => { k = n ?? k + 1; if (k % 2 === 0) { end = 0; box.firstChild.textContent = "60"; return; } if (end) return; end = performance.now() + 6e4; const f = n => { if (!c.alive() || !end) return; const s = Math.max(0, Math.ceil((end - n) / 1000)); box.firstChild.textContent = s || "守住了"; if (s) requestAnimationFrame(f); else end = 0; }; requestAnimationFrame(f); }; }
};
/* 上課只按一顆：圖還有東西就先放圖，放完才換下一張。這裡寫每張圖按一下會發生什麼，按鈕就寫這幾個字（講桌、大螢幕共用）。
   放完再點圖，會從頭來一次，所以圖自己數的時候是「幾下＋1」一輪。
   沒寫在這裡的：一直在動的（LOOPS），和不會動的 */
const turns = (n, a, b) => Array.from({ length: n }, (_, i) => i % 2 ? b : a);
export const BEATS = {
  windows: ["打開第一扇窗", "打開第二扇窗"], twin: ["看答案"], guess: ["打開看", "換摺兩次", "打開看", "換摺三次", "打開看"], apart: ["拆開看", "裝回去"], stack: ["開始疊", "看答案"],
  become: [...CARDS.map(C => `變成${C.name}`), "全部一起看"], faces: ["打開"], act: turns(12, "出一題", "看答案"), sixty: ["開始倒數"], feet: turns(9, "讓牠走", "下一題"),
  pedal: ["裝前腳", "裝後腳", "裝另一邊"], onehole: turns(5, "看答案", "下一題"), names: ["看膝蓋", "看支點", "看長軌", "看腳"], five: ["走 5 圈"]
};
export const LOOPS = /^(loop|hop|racks)$/;
