/* 簡報每一張的圖。大螢幕和老師的手機用同一套，老師在手機上點圖，大螢幕也會跟著動。
   每一種圖放進 box，回傳「點一下要做什麼」。c.alive() 變成 false 就停。
   能用真的就用真的：剪紙是老師剪的照片，休息和賀卡用孩子剛剛掃的；用畫的只畫照片拍不到的（列印頭裡面、一層一層疊、腳怎麼把身體頂起來）；會不會走是照力學算的（gait.js）。 */
import { Paper, autoCut } from "./paper.js?v=2026.12.30.10";
import { SAMPLES } from "./samples.js?v=2026.12.30.10";
import { Bed } from "./bed.js?v=2026.12.30.10";
import { LAYERS } from "./part.js?v=2026.12.30.10";
import { cutPart, stage, flat } from "./art.js?v=2026.12.30.10";
import { toPath } from "./geo.js?v=2026.12.30.10";
import { side, maskPath, face, scared, hand, wands } from "./nian.js?v=2026.12.30.10";
import { crackers } from "./crackers.js?v=2026.12.30.10";
import { Track, FIRST, nameOf, robot, treading } from "./stroll.js?v=2026.12.30.10";
import { Lane, trot } from "./pace.js?v=2026.12.30.10";
import { drawn } from "./roll.js?v=2026.12.30.10";
import { ROD } from "./robot.js?v=2026.12.30.10";
import { BOTS } from "./bots.js?v=2026.12.30.10";
import { bag, still as frame } from "./body.js?v=2026.12.30.10";
import { brick } from "./link.js?v=2026.12.30.10";
import { beam, portrait } from "./bench.js?v=2026.12.30.10";
import { asset } from "./deck.js?v=2026.12.30.10";
import * as HEAD from "./head.js?v=2026.12.30.10";
import { CARDS, BLANK, cardArt, warm } from "./cards.js?v=2026.12.30.10";
import { pic } from "./store.js?v=2026.12.30.10";
import { Street } from "./street.js?v=2026.12.30.10";
import { pedal, onehole, racks, names, five } from "./walkvis.js?v=2026.12.30.10";

/* 這一張畫的是哪一台年獸 */
const which = step => BOTS[step && step.bot] || BOTS.duo;
let hills = 0; // 每一張故事的漸層要有自己的名字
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
const RULES = [["flee", "眼睛看到紅色", "往後逃"], ["go", "不然", "一直往前走"]];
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
  /* 大螢幕：除夕老街，老師每拍一片就亮一扇窗（street.js）；再按一下，看整條街。手機：一格一片，點一片可以拿掉重拍。改簡報那一頁（look）看到的是老街 */
  street(box, c) {
    if (c.small && !c.look) { const paint = () => { const P = c.cuts(), free = P.every(Boolean) && P.length < 36 ? [null] : []; box.innerHTML = `<div class="ten">${[...P, ...free].map((p, i) => p ? `<button type="button" class="glass" data-take="${i}" aria-label="第 ${i + 1} 片，點一下拿掉">${flat(p)}</button>` : `<span class="glass"></span>`).join("")}</div>`; }; paint(); return Object.assign(() => { }, { paint }); }
    const S = new Street(box); let k = c.n || 0, n = 0; const tell = m => { if (!c.alive()) return; n = m; const all = k % 2 === 1; c.done(all && n ? "找找看，哪一扇是你的？" : false); c.say(n ? all ? `亮了 ${n} 扇窗。` : n < 36 ? `亮了 ${n} 扇，下一個！` : "36 扇全亮了！" : ""); }, paint = () => S.set(c.cuts(), tell);
    paint(); S.grand(k % 2 === 1, true); tell(n); return Object.assign(m => { k = m ?? k + 1; S.grand(k % 2 === 1); tell(n); }, { paint });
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
  /* 過年會做什麼：先只看得到影子，按一下出來一樣。都是紅色的 */
  newyear(box, c) {
    const R = "#c1392d", D = "#8a251c", Y = "#e8b94a", T = (x, y, s, t, f = "#20282b") => word(x, y, s, t, f), strip = x => `<path d="M${x} 20h11v52h-11Z" fill="${R}"/>`;
    const door = `<path d="M8 12H62V88H8Z" fill="#6b4a35"/><path d="M12 16H58V88H12Z" fill="#8a6247"/><path d="M35 16V88" stroke="#5a3d2b" stroke-width="1.4"/><circle cx="31.500" cy="54" r="1.700" fill="${Y}"/><circle cx="38.500" cy="54" r="1.700" fill="${Y}"/>${strip(-4)}${strip(63)}<path d="M12 1H58V11H12Z" fill="${R}"/>${[..."新年快樂"].map((t, i) => T(20 + i * 10, 9, 8, t)).join("")}${[..."平安"].map((t, i) => T(1.500, 38 + i * 20, 10, t)).join("")}${[..."健康"].map((t, i) => T(68.500, 38 + i * 20, 10, t)).join("")}<path d="M35 22L47 34L35 46L23 34Z" fill="${R}"/>${T(35, 39, 14, "福")}`;
    const bang = `<g data-c transform="translate(110 0)"></g>`;
    const gift = `<g transform="rotate(7 180 48)"><path d="M156 10H204V86H156Z" fill="${D}" transform="translate(1.500 2)"/><path d="M156 10H204V86H156Z" fill="${R}"/><path d="M156 10H204V24Q180 38 156 24Z" fill="${D}"/><circle cx="180" cy="31" r="5" fill="${Y}"/>${T(180, 68, 26, "福", Y)}</g>`;
    box.innerHTML = svg("-10 -4 234 116", [[door, 35, "貼春聯"], [bang, 110, "放鞭炮"], [gift, 180, "拿紅包"]].map(([g, x, t], i) => `<g class="ny" data-i="${i}">${g}</g><g class="nyt" data-i="${i}">${T(x, 109, 11, t, "#f3ecdc")}</g>`).join(""));
    const pop = crackers(box.querySelector("[data-c]"), { floor: 94, alive: c.alive }); let k = c.n || 0; const set = n => { k = n % 4; pop(k > 1); for (const g of box.querySelectorAll("[data-i]")) g.classList.toggle("on", +g.dataset.i < k); c.say(k === 3 ? "這三樣，有什麼一樣的地方？" : ""); }; set(k); return n => set(n ?? k + 1);
  },
  /* 年獸的故事，四幕：山洞裡、進村、碰到紅色、轉身逃回山洞。同一隻年獸走來走去，離山洞越近越小 */
  story(box, c) {
    const house = (x, s, n) => `<g transform="translate(${x} 0) scale(${s})"><path d="M0 0V-13H16V0Z" fill="#33464f"/><path d="M-2.500 -12.400L8 -20L18.500 -12.400Z" fill="#22323a"/><path class="lampw" d="M10.600 -9.600h3.600v3.600h-3.600Z"/><path d="M3 0V-9.400H8.400V0Z" fill="#6b4a35"/><g class="chun c${n}"><path d="M.800 -9.600h1.700v7.400h-1.700ZM8.900 -9.600h1.200v7.400h-1.200ZM3 -11.600h5.400v1.500h-5.400Z" fill="#d2402f"/><path d="M16.800 -11.500v1.400" stroke="#e8b94a" stroke-width=".300"/><ellipse cx="16.800" cy="-8.400" rx="1.700" ry="1.500" fill="#d2402f"/></g></g>`;
    const id = "hill" + ++hills, hill = (d, a, b, y) => `<linearGradient id="${id}${a}" gradientUnits="userSpaceOnUse" x1="0" y1="-40" x2="0" y2="${y}"><stop offset="0" style="stop-color:var(--night)"/><stop offset="1" stop-color="${b}"/></linearGradient><path d="${d}" fill="url(#${id}${a})"/>`;
    /* 山大到看不到頂，上面融進夜裡；左右都畫到畫面外，螢幕多寬都不會露出邊 */
    box.innerHTML = svg("0 -40 116 46", `${[[8, -35], [22, -30], [37, -36], [49, -31], [-14, -33], [-34, -36], [-52, -31], [58, -37]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".350" fill="#8fa3ab"/>`).join("")}${hill("M36 0C44 -5 49 -14 55 -19C60 -23 62 -33 69 -42L240 -42L240 0Z", "a", "#1f323d", -4)}${hill("M50 0C57 -3 62 -9 66 -17C70 -25 77 -30 81 -42L240 -42L240 0Z", "b", "#2b424e", 0)}
      <path d="M69 -13L73 -19L74.500 -13.500ZM120 -19L126 -27L128 -19.500ZM136 -8L143 -16L146 -8ZM57 -4L61 -8.500L63 -4Z" fill="#35505d" opacity=".55"/>
      <path d="M77 .500C75 -8 77 -18 83 -22.500C89 -27 100 -27.500 106 -23C113 -18 115 -8 113 .500Z" fill="#3d5966"/><path d="M80 .500C78.500 -7 80.500 -16 85.500 -20C91 -24 99 -24 104 -20.500C109.500 -16 111.500 -7 110 .500Z" fill="#0b141a"/><path d="M76 .500L78.500 -5L83 -6.500L86 -2.500L87 .500ZM105 .500L107 -4L111.500 -6L116 -2L117 .500Z" fill="#46636f"/><path d="M83 -6.500L86 -2.500L87 .500H82ZM111.500 -6L116 -2L117 .500H112Z" fill="#34505c"/>
      <g class="peep calm" transform="translate(95 -9.500) scale(.62)"></g><g class="peep scared" transform="translate(95 -7.200) scale(.58)"><g class="shiver"></g></g><path d="M-140 0H260V200H-140Z" fill="#2b3a42"/><path d="M-140 0H260V.500H-140Z" fill="#3a4c55"/><path d="M80 .500H110C104 2.500 84 2.500 60 6H20C44 3.500 70 2.500 80 .500Z" fill="#374a53"/>${house(1, .680, 1)}${house(16, .600, 2)}${house(29.500, .760, 0)}<g class="bang"><path d="M45.800 0L49.300 -18.400" stroke="#7d8a55" stroke-width=".700" stroke-linecap="round"/><path d="M46.900 -5.800l.600 .100M47.900 -11.100l.600 .100" stroke="#59643b" stroke-width=".350"/><g data-c transform="translate(49.300 -18.200) scale(.165)"></g></g><g class="nian"><g class="turn"><g class="step"></g></g></g>`);
    const B = side(box.querySelector(".step"), false), pop = crackers(box.querySelector("[data-c]"), { floor: 110, alive: c.alive }); face(box.querySelector(".calm"), true); scared(box.querySelector(".shiver")); for (const [k, g] of [["hd", B.head], ["jw", B.jaw], ["l0", B.legA], ["l1", B.legB], ["l2", B.legC], ["l3", B.legD], ["tl", B.tail]]) g.classList.add(k); const S = ["很久以前，山裡住著一隻年獸。", "過年前一晚，牠跑進村子，大家都躲起來。", "有一家貼了紅春聯，還放鞭炮。牠嚇一大跳！", "牠哭著逃回山洞！從此過年，家家都貼春聯、放鞭炮。"];
    let k = c.n || 0; const set = n => { k = n % 4; box.dataset.w = k; B.mood(["", "", "shock", "cry"][k]); B.look(k === 2); pop(k > 1); c.say(S[k]); }; set(k); return n => set(n ?? k + 1);
  },
  /* 今天要做的：組好的樣子，和牠會做的兩件事 */
  today(box, c, step) { const B = which(step); box.innerHTML = `<div class="tdy"><div>${frame(B.FILM.n - 1, B)}</div><ol>${RULES.map(r => `<li data-r="${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></li>`).join("")}</ol></div>`; },
  face(box) { box.innerHTML = svg("-17 -20 34 33", ""); face(box.firstChild, false); },
  /* 擋年獸的棒子：兩塊同色的 2×4 積木，灰色十字軸從上面插到底。先看怎麼裝，再裝起來，最後三支。照零件的尺寸畫（公釐） */
  wand(box, c) {
    box.innerHTML = wands();
    let k = c.n || 0; const set = n => { k = n; box.dataset.w = k % 3; }; set(k); return n => set(n ?? k + 1);
  },
  /* 三張臉，都是對摺剪的，每一張都不一樣。點一下打開 */
  faces(box, c) {
    const id = "h" + Math.random().toString(36).slice(2, 6), eyes = "M1.4 -3a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM0 -.5A1.4 1.4 0 0 1 0 2.3Z", hair = (() => { let d = "M0 -9"; for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + i * .243, b = a + .15, R = 15.2 + (i % 2) * 1.6; d += `L${(9.6 * Math.cos(a)).toFixed(2)} ${(9.6 * Math.sin(a)).toFixed(2)}L${(R * Math.cos(a)).toFixed(2)} ${(R * Math.sin(a)).toFixed(2)}L${(R * Math.cos(b)).toFixed(2)} ${(R * Math.sin(b)).toFixed(2)}L${(9.6 * Math.cos(b)).toFixed(2)} ${(9.6 * Math.sin(b)).toFixed(2)}`; } return d + "L0 9.6Z"; })();
    const F = [[maskPath(), "#3d7b7d", "#54999a"], ["M0 -12L3 -9.4L7 -17L9.4 -8L15 -9L11.6 -3L15.4 1L10.8 3.4L12 9.6L7 8L4.6 13L2 9.4L0 11ZM0 5.2L1.4 6.9L2.8 5.2L4.2 6.9L5.6 5.2L6.4 7.8L0 8.4Z", "#b9812b", "#dba03e"], [hair + "M0 5H4.8V7.4H0Z", "#8a4b62", "#a9647b"]];
    box.innerHTML = svg("-20 -20 124 38", `<defs><clipPath id="${id}"><path d="M0 -30H40V30H0Z"/></clipPath></defs>` + F.map(([d, a, b], i) => `<g transform="translate(${i * 42} 0)"><g clip-path="url(#${id})"><path d="${d}${eyes}" fill="${a}" fill-rule="evenodd"/></g><g class="flap"><g transform="scale(-1 1)" clip-path="url(#${id})"><path d="${d}${eyes}" fill="${b}" fill-rule="evenodd"/></g></g><path d="M0 -14V12" stroke="#0f1a20" stroke-width=".22" stroke-dasharray="1 .8"/></g>`).join("")); let k = c.n || 0; const set = n => { k = n; box.classList.toggle("open", k % 2 === 1); }; set(k); return n => set(n ?? k + 1);
  },
  /* 怎麼走路：腳印輪流往前。四隻腳的是斜對角兩隻一起動，兩隻腳的跟人一樣左右輪流；再看樂高的年獸走，最後看腳尖畫的圈 */
  gait(box, c, step) {
    const B = which(step), two = B.id === "duo", paw = `<path d="M0 -1.6C2.600 -1.6 4.600 .600 4.600 3C4.600 5.200 2.800 5.400 1.500 5C.500 4.700 -.500 4.700 -1.500 5C-2.800 5.400 -4.600 5.200 -4.600 3C-4.600 .600 -2.600 -1.6 0 -1.6Z"/><ellipse cx="-5" cy="-2.300" rx="1.350" ry="1.900" transform="rotate(-24 -5 -2.300)"/><ellipse cx="-1.900" cy="-5" rx="1.450" ry="2.100" transform="rotate(-8 -1.900 -5)"/><ellipse cx="1.900" cy="-5" rx="1.450" ry="2.100" transform="rotate(8 1.900 -5)"/><ellipse cx="5" cy="-2.300" rx="1.350" ry="1.900" transform="rotate(24 5 -2.300)"/>`, foot = `<path d="M-.4 -7.4C2.6 -7.800 4.100 -5.200 3.700 -2.200C3.400 .200 2.700 1.700 2.900 4.200C3.100 6.800 1.600 8.400 -.300 8.300C-2.300 8.200 -3.200 6.500 -2.900 4.200C-2.500 1.500 -3.700 -.500 -3.800 -3C-3.900 -5.700 -2.700 -7.100 -.400 -7.400Z"/>`, P = two ? [["a", -.5, -1, "左腳"], ["b", -.5, 1, "右腳"]] : [["a", 0, -1, "左前"], ["b", 0, 1, "右前"], ["b", -1, -1, "左後"], ["a", -1, 1, "右後"]];
    const prints = `<div class="paws">${svg("-62 -34 124 68", `<path d="M-58 0H52" stroke="#4a5d67" stroke-width=".7" stroke-dasharray="3 3"/><path d="M50 -3.500L58 0L50 3.500Z" fill="#4a5d67"/>` + P.map(([k, x, y, t]) => `<g class="paw ${k}" transform="translate(${18 + x * 44} ${y * 15})"><g><g transform="rotate(90) scale(${two ? y * 1.900 : 1.450} ${two ? 1.900 : 1.450})">${two ? foot : paw}</g></g><text x="0" y="${y * 15 + (y > 0 ? 1 : 3)}" text-anchor="middle" font-size="6.600" font-family="Iansui W, serif">${t}</text></g>`).join("")) }</div>`;
    let j = c.n || 0, lane = null; const T = [false, two ? "左右輪流，一次一隻" : "斜對角的兩隻，一起動", "年獸也是這樣走", "腳尖畫出扁扁的圈"], S = two ? ["站起來走走看，兩隻腳怎麼輪流？", "一隻踩著，另一隻才往前跨。", "一隻腳踩著，後面兩顆輪子撐著，才不會倒。", "綠色踩著往後推，紅色抬起來往前跨。"] : ["趴下來爬爬看，哪兩隻一起動？", "左前和右後一起，右前和左後一起。", "兩隻腳踩著，兩隻腳抬起來，才不會倒。", "綠色踩著往後推，紅色抬起來往前跨。"];
    const set = () => { const k = j % 4; if (k < 2) { if (lane) { lane.stop(); lane = null; } if (!box.querySelector(".paws")) box.innerHTML = prints; box.firstChild.classList.toggle("go", k === 1); } else { if (!lane) { box.innerHTML = `<div class="full"></div>`; lane = new Lane(box.firstChild, B); lane.b.tick = () => { if (!c.alive()) lane.b.stop(); }; lane.b.set(B.whole(B.START)); } lane.b.svg.classList.toggle("bare", k === 2); lane.b.speed = k === 2 ? .8 : .45; lane.b.play(); } c.done(T[k]); c.say(S[k]); };
    set(); return n => { j = n ?? j + 1; set(); };
  },
  /* 認識零件：這一台用到的每一種。先找齊，再學怎麼數孔，再學插銷怎麼插才算好 */
  parts(box, c, step) {
    const B = which(step), four = B.id === "beast", duo = B.id === "duo", L = B.count(B.START), T = duo ? [[false, "一個人唸，一個人找。找齊了舉手。"], ["長的那一頭是第 1 孔", "第 1 孔、第 2 孔……第 7 孔在彎角，是膝蓋。"], ["圓插圓，十字插十字", "左邊兩根固定用，右邊兩根會自己轉。"]] : [[false, "一個人唸，一個人找。找齊了舉手。"], four ? ["從腳尖開始數孔", "第 1 孔、第 2 孔、第 3 孔……第 6 孔是膝蓋。"] : ["孔要從頭開始數", "第 1 孔、第 2 孔、第 3 孔……大家一起數。"], ["插銷要插到底", four ? "黑色露出一半，藍色露出兩格，就對了。" : "剛好露出一半，就對了。"]], txt = (x, y, t, z = 1, c = "#20282b") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${z}" font-family="Iansui W, serif" fill="${c}">${t}</text>`, ring = (x, y) => `<circle cx="${x}" cy="${y}" r=".62" fill="none" stroke="#e8a92f" stroke-width=".2"/>`;
    const holes = () => duo ? svg("-3.200 -2.900 14.200 7.200", beam(ROD.J.h, ROD.J.c, ROD.J.x) + ROD.J.h.map(([x, y], i) => txt(x + (i > 6 ? 1.100 : 0), i > 6 ? -y + .300 : -1, i + 1, i === 6 ? 1.250 : .95)).join("") + ring(0, 0) + ring(6, 0) + txt(.700, 2.100, "套在圓盤上", 1) + txt(6, 2.100, "膝蓋", 1.2) + txt(9.300, .700, "腳尖", 1.2)) : four ? svg("-1.8 -2.7 12.800 8.6", beam(ROD.Z.h, "#1b2329", [0, 9]) + ROD.Z.h.map(([x, y], i) => i < 7 ? txt(x, -1, i + 1, i === 5 ? 1.25 : .95) : "").join("") + ring(5, 0) + ring(8, 3) + txt(0, 2.100, "腳尖", 1.2) + txt(4.900, 2.100, "膝蓋", 1.2) + txt(4.100, 4.300, "插藍色插銷", 1.1) + `<path d="M8.100 3.600L7.300 3.300" stroke="#e8a92f" stroke-width=".14"/>`) : svg("-1.6 -2.4 12.4 9.6", beam(ROD.Z.h, "#1b2329", [0, 9]) + ROD.Z.h.map(([x, y], i) => txt(i < 7 ? x : x + 1.15, i < 7 ? -1 : -y + .36, i + 1, i === 1 || i === 3 ? 1.25 : .95)).join("") + ring(1, 0) + ring(3, 0) + txt(4.6, 6.4, "第 2 孔和第 4 孔", 1.15));
    const pin = (x, y, ok, blue) => { const c = blue ? "#3f86c9" : "#20292f", h = blue ? 3 : 2; return `<g transform="translate(${x} 0)"><rect x="-1.700" y="0" width="3.400" height="3" rx=".200" fill="#e6b63d"/><rect x="-.340" y="0" width=".680" height="1.080" fill="#8a6717"/><rect x="-.290" y="${y}" width=".580" height="${h}" rx=".120" fill="${c}"/>${Array.from({ length: h - 1 }, (_, i) => `<rect x="-.420" y="${y + i + .940}" width=".840" height=".120" rx=".040" fill="${blue ? "#9cc3e6" : "#5d6c75"}"/>`).join("")}${txt(0, 4.300, ok ? blue ? "藍色露出兩格" : "黑色露出一半" : "還沒插到底", .78)}<path d="${ok ? "M-.550 -3.250L-.150 -2.800L.650 -3.850" : "M-.480 -3.900L.480 -2.940M.480 -3.900L-.480 -2.940"}" fill="none" stroke="${ok ? "#2f8059" : "#c1392d"}" stroke-width=".240" stroke-linecap="round" stroke-linejoin="round"/></g>`; };
    const tan = x => `<g transform="translate(${x} 0)"><rect x="-1.700" y="0" width="3.400" height="3" rx=".200" fill="#e6b63d"/><rect x="-.340" y="0" width=".680" height="1.080" fill="#8a6717"/><rect x="-.290" y="0" width=".580" height="1" fill="#d3bd8c"/><rect x="-.420" y="-.120" width=".840" height=".240" rx=".060" fill="#bba671"/><path d="M-.230 -1.100H.230V0H-.230Z" fill="#d3bd8c"/><path d="M-.080 -1.100V0M.080 -1.100V0" stroke="#a08c58" stroke-width=".060"/><path d="M-1.150 -1.300A1.250 .500 0 1 1 .900 -1.150" fill="none" stroke="#2f8059" stroke-width=".200" stroke-linecap="round"/><path d="M.500 -1.350L.950 -1.080L1.120 -1.560" fill="none" stroke="#2f8059" stroke-width=".200" stroke-linecap="round" stroke-linejoin="round"/>${txt(0, 4.300, "米色會自己轉", .780)}${txt(0, -2.700, "十字那一頭朝外", .620)}</g>`;
    /* 軸插銷：下面是固定的棍子，軸穿過上面那根的圓孔，最外面塞套筒 */
    const axle = x => `<g transform="translate(${x} 0)"><rect x="-1.700" y="0" width="3.400" height="3" rx=".200" fill="#e6b63d"/><rect x="-1.700" y="-1.080" width="3.400" height="1" rx=".150" fill="#1b2329"/><rect x="-.340" y="0" width=".680" height="1.080" fill="#8a6717"/><rect x="-.290" y="0" width=".580" height="1" fill="#20292f"/><rect x="-.340" y="-1.080" width=".680" height="1" fill="#5d6c75"/><path d="M-.200 -2.100H.200V0H-.200Z" fill="#0f1519"/><rect x="-.480" y="-2.060" width=".960" height=".900" rx=".120" fill="#aab3b6"/><path d="M-1.350 -2.200A1.500 .600 0 1 1 1.150 -2.050" fill="none" stroke="#2f8059" stroke-width=".200" stroke-linecap="round"/><path d="M.750 -2.280L1.200 -1.980L1.380 -2.460" fill="none" stroke="#2f8059" stroke-width=".200" stroke-linecap="round" stroke-linejoin="round"/>${txt(0, 4.300, "軸穿圓孔會轉", .780)}${txt(0, -3.300, "外面塞套筒", .620)}</g>`;
    let k; const set = n => { k = n % 3; box.dataset.k = k; box.classList.toggle("many", L.length > 8); box.classList.toggle("lots", L.length > 15 && !k); box.innerHTML = k ? k > 1 ? duo ? svg("-2.700 -5.200 20.400 10.200", pin(0, -1, true) + pin(5, -2, true, true) + tan(10) + axle(15)) : svg(four ? "-2.700 -4.500 15.400 9.300" : "-2.600 -4.500 10 9.300", pin(0, -1.420, false) + pin(5, -1, true) + (four ? pin(10, -2, true, true) : "")) : holes() : bag(L.map(q => [q.k, q.c]), 11); c.done(T[k][0]); c.say(T[k][1]); }; set(c.n || 0); return n => set(n ?? k + 1);
  },
  /* 蓋身體：跟孩子電腦上是同一份步驟。大螢幕用立體的，零件一個一個飛進來；手機、還沒載到、畫不出來，就用拍好的 */
  onebyone(box, c, step) {
    const B = which(step), L = B.steps(), N = L.length; let k = (c.n || 0) % N, b = null; const pic = () => { box.innerHTML = frame(k, B); }, tell = () => { const x = L[k]; c.done(k ? `${k}. ${x.h}` : x.h); c.say(c.small ? k ? `第 ${k} 步：${x.h}` : x.h : x.b || x.p); if (c.bag) c.bag(k && x.take ? bag(x.take, 13) : ""); };
    pic(); tell(); if (!c.small) import("./brick.js?v=2026.12.30.10").then(({ Brick }) => { if (!c.alive()) return; box.innerHTML = `<div class="solid"></div>`; b = new Brick(box.firstChild); box.bye = () => { b.dispose(); b = null; }; B.mount(b, B.view(B.START)); b.step(L, k, true); }).catch(() => { });
    return n => { const was = k; k = (n ?? k + 1) % N; tell(); b ? b.step(L, k, k !== was + 1) : pic(); };
  },
  /* 連主機：一步一步按。會走路的多一步：先把腳站好。最後一張看牠往哪邊走 */
  hubon(box, c, step) {
    const B = which(step), S = [["大按鈕按一下", "開機，燈會亮"], ["藍牙鍵按一下", "在右上角，燈會閃"], ["電腦按「連接主機」", "選你們盒子上的號碼，再按配對"], ...(B.aim ? [B.hub, ["放在地上，走走看", "有眼睛那一頭走在前面，就對了"]] : [["放在地上，走三秒", "腳從前面踩下去，就對了"]])], N = S.length, row = (y, t, on) => `<rect x="8" y="${y}" width="98" height="21" rx="4" fill="${on ? "#d5e2f2" : "#fbf9f2"}"/>${word(57, y + 15, 13, t)}`, pick = `<svg viewBox="0 0 114 152" aria-hidden="true"><rect x="2" y="6" width="110" height="140" rx="8" fill="#fbf9f2"/>${word(57, 28, 13, "選主機")}<path d="M8 36H106" stroke="#cfc9b8"/>${row(42, "1 號")}${row(66, "2 號")}${row(90, "3 號", true)}<rect x="60" y="118" width="46" height="21" rx="5" fill="#3a72b5"/>${word(83, 133, 12.5, "配對", "#fff")}</svg>`;
    let k, m = null; const set = n => { k = n % N; if (m) { m.stop(); m = null; } const last = k === N - 1; box.innerHTML = `<div class="plugs${B.aim ? " five" : ""}"><div class="pp${B.aim && k > 2 ? " big" : ""}">${last ? B.aim ? `<div class="full"></div>` : treading() : k === 3 ? frame(0, B) : k > 1 ? pick : brick(true, k + 1)}</div><ol>${S.map(([a, b], i) => `<li class="${i === k ? "on" : i < k ? "did" : ""}"><i>${i + 1}</i><b>${a}</b><span>${b}</span></li>`).join("")}</ol></div>`; if (last && B.aim) { m = trot(box.querySelector(".full"), B); m.tick = () => { if (!c.alive()) m.stop(); }; } c.say(c.small ? `${S[k][0]}，${S[k][1]}` : ""); }; set(c.n || 0); return n => set(n ?? k + 1);
  },
  /* 換一個地方再走一次：挑、換、量，一格一格亮 */
  change(box, c, step) {
    const B = which(step), four = B.aim, duo = B.id === "duo", ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#e8a92f" stroke-width="4"/>`, ruler = Array.from({ length: 13 }, (_, i) => `M${-20 + i * 15} 12V${i % 5 ? 18 : 23}`).join("");
    const P = four ? [["挑一種插法", duo ? "換膝蓋接的那一孔" : "只換膝蓋的插銷", `<div class="knees">${B.WAYS.slice(0, 3).map(w => `<span>${B.joint(w)}<small>${w.n}</small></span>`).join("")}</div>`], ["照著換", `電腦會教，${B.HOLE.sides}`, frame(duo ? 11 : 9, B)], ["走 5 圈，量量看", "真的走了幾公分？", svg("-15 -14.6 30 17.600", (duo ? `<g transform="translate(1.800 0)">${drawn(B.START, .18, false).s}</g>` : portrait(B.whole(B.START), .18)) + `<path d="M-15 0H15V3H-15Z" fill="#e8c878"/><path d="${Array.from({ length: 25 }, (_, i) => `M${-15 + i * 1.25} 0V${i % 5 ? .9 : 1.6}`).join("")}" stroke="#20282b" stroke-width=".16"/>`)]] : [["挑一個地方", "腳、腳尖、屁股，只換一個", svg("-34 -112 196 150", robot({ ...FIRST, shoe: "soft" }) + ring(100, -20, 25) + ring(131, 10, 15) + ring(-4, 0, 20))], ["照著換", "電腦會教怎麼拆、怎麼裝", frame(8, B)], ["走 5 圈，量量看", "真的走了幾公分？", svg("-34 -112 196 150", robot({ ...FIRST, shoe: "soft" }) + `<path d="M-34 12H162V38H-34Z" fill="#e8c878"/><path d="${ruler}" stroke="#20282b" stroke-width="2"/>`)]];
    box.innerHTML = `<ol class="trio">${P.map(([a, b, p], i) => `<li><div>${p}</div><b>${i + 1}. ${a}</b><span>${b}</span></li>`).join("")}</ol>`; const L = [...box.querySelectorAll("li")]; let k; const set = n => { k = n % 3; L.forEach((e, i) => e.className = i === k ? "on" : i < k ? "did" : ""); c.say(c.small ? P[k][1] : ""); }; set(c.n || 0); return n => set(n ?? k + 1);
  },
  /* 只換一孔，會怎樣：點一下出題，再點一下讓牠走，左上角記下每一種走多遠（跟孩子那一頁同一條跑道） */
  onepin(box, c, step) {
    const B = which(step), { WAYS, far } = B, A = B.id === "duo" ? ["圈扁扁長長的，走得遠", "圈歪掉，原地踏步", "兩邊一起換，又會走了"] : ["腳尖的圈，扁扁長長的", "差不多遠", "抬得高，走得近", "腳抬不起來，原地踏步"], Q = WAYS.map((w, i) => ({ S: { way: w.id, eye: "no" }, q: i ? w.n + "呢？" : "", a: A[i], n: w.n })), lane = new Lane(box, B), many = Q.length * 2; let j = c.n || 0; const list = n => lane.list(Q.slice(0, n).map(q => [q.n, far(q.S)]));
    const set = play => { const s = j % many, e = s >> 1, x = Q[e], told = () => { list(e + 1); c.done(x.a); c.say(`${c.small ? x.a + "，" : ""}${far(x.S) < 0 ? `轉 5 圈，倒退 ${-far(x.S)} 公分。` : far(x.S) > 1 ? `轉 5 圈，走了 ${far(x.S)} 公分。` : "轉了 5 圈，還在原地。"}`); }; if (s % 2 === 0) { lane.set(x.S, e ? Q[0].S : null); list(e); c.done(x.q || false); c.say(e ? c.small ? `${x.q}先讓大家猜` : "先猜，會走多遠？" : c.small ? "先讓大家猜，走幾公分" : ""); } else if (play) { lane.set(x.S, e ? Q[0].S : null); list(e); c.done(x.q || false); c.say("綠色是踩著往後推，紅色是抬起來往前跨。"); lane.go(told, c.alive); } else { lane.set(x.S, e ? Q[0].S : null); lane.b.draw(); told(); } };
    set(); return n => { const was = j; j = n ?? j + 1; set(j === was + 1); };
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
  /* 兩句話；點一下出題，再點一下揭曉。牠只靠眼睛（顏色感測器） */
  act(box, c) {
    const Q = [["hand", 1, "go", "眼睛前面，是一隻手。"], ["blue", 1, "go", "眼睛前面，是藍紙。"], ["red", 1, "flee", "眼睛前面，是紅紙。"], [null, 0, "go", "前面什麼都沒有。"], ["red", 34, "go", "紅紙還在很遠的地方。"]]; let k = c.n || 0;
    box.innerHTML = `<div class="acts"><svg viewBox="0 -31 90 33" aria-hidden="true"></svg><ol>${RULES.map(r => `<li data-r="${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></li>`).join("")}</ol></div>`; const s = box.querySelector("svg");
    const draw = (kind, cm) => { s.innerHTML = `<path d="M0 .2H90" stroke="#3c4e57" stroke-width=".5"/><g data-o></g><g data-b transform="translate(46 0)"></g>`; side(s.querySelector("[data-b]"), false); if (kind) { const o = s.querySelector("[data-o]"); o.setAttribute("transform", `translate(${46 - cm - 4.8} -11)`); hand(o, kind); } }, lit = r => { for (const l of box.querySelectorAll("li")) l.classList.toggle("on", l.dataset.r === r); };
    const set = n => { k = n; const s = k % (Q.length * 2 + 1); if (!s) { lit(); draw(); return c.say(""); } const [kind, cm, r, t] = Q[(s - 1) >> 1]; draw(kind, cm); lit(s % 2 ? "" : r); c.say(t + (s % 2 ? "你要走，還是逃？" : "")); }; set(k); return n => set(n ?? k + 1);
  },
  /* 拼好的程式，跟孩子那一頁一樣：白色的格子都可以改 */
  rules(box) { box.innerHTML = `<div class="prog"><div class="cbox"><p>一直重複，從上面開始問</p><div class="rule" data-r="flee"><span>眼睛看到<b><i></i>紅色</b></span><span>就<b>往後逃</b><b>2</b>秒</span></div><div class="rule" data-r="go"><span>不然，就往前走</span><span>速度<b>40</b></span></div></div></div>`; },
  sixty(box, c) { box.innerHTML = `<b class="huge">60</b>`; let end = 0, k = c.n || 0; return n => { k = n ?? k + 1; if (k % 2 === 0) { end = 0; box.firstChild.textContent = "60"; return; } if (end) return; end = performance.now() + 6e4; const f = n => { if (!c.alive() || !end) return; const s = Math.max(0, Math.ceil((end - n) / 1000)); box.firstChild.textContent = s || "時間到"; if (s) requestAnimationFrame(f); else end = 0; }; requestAnimationFrame(f); }; }
};
/* 上課只按一顆：圖還有東西就先放圖，放完才換下一張。這裡寫每張圖按一下會發生什麼，按鈕就寫這幾個字（講桌、大螢幕共用）。
   放完再點圖，會從頭來一次，所以圖自己數的時候是「幾下＋1」一輪。
   沒寫在這裡的：一直在動的（LOOPS），和不會動的。幾台年獸步數不一樣的，另外寫「duo.圖名」「paddle.圖名」 */
const turns = (n, a, b) => Array.from({ length: n }, (_, i) => i % 2 ? b : a);
export const BEATS = {
  street: ["看整條街"], windows: ["打開第一扇窗", "打開第二扇窗"], twin: ["看答案"], guess: ["打開看", "換摺兩次", "打開看", "換摺三次", "打開看"], apart: ["拆開看", "裝回去"], stack: ["開始疊", "看答案"],
  become: [...CARDS.map(C => `變成${C.name}`), "全部一起看"], faces: ["打開"], newyear: ["貼春聯", "放鞭炮", "拿紅包"], story: ["牠跑進村子", "碰到紅春聯", "牠逃走了"], wand: ["裝起來", "看三支"], act: turns(10, "出一題", "看答案"), sixty: ["開始倒數"], feet: turns(9, "讓牠走", "下一題"),
  gait: ["看答案", "看年獸走", "看腳尖"], onepin: turns(7, "讓牠走", "下一題"), parts: ["怎麼數孔", "插銷怎麼插"], change: ["照著換", "走 5 圈"],
  onebyone: BOTS.beast.steps().slice(1).map((_, i) => `第 ${i + 1} 步`), hubon: ["按藍牙鍵", "連接主機", "腳站直", "走走看"], "duo.onebyone": BOTS.duo.steps().slice(1).map((_, i) => `第 ${i + 1} 步`), "duo.hubon": ["按藍牙鍵", "連接主機", "兩隻腳站好", "走走看"], "duo.onepin": turns(5, "讓牠走", "下一題"), "paddle.onebyone": BOTS.paddle.steps().slice(1).map((_, i) => `第 ${i + 1} 步`), "paddle.hubon": ["按藍牙鍵", "連接主機", "走三秒"],
  pedal: ["裝前腳", "裝後腳", "裝另一邊"], onehole: turns(5, "看答案", "下一題"), names: ["看膝蓋", "看支點", "看長軌", "看腳"], five: ["走 5 圈"]
};
export const beatsOf = s => BEATS[(s.bot || "") + "." + s.show[2]] || BEATS[s.show[2]] || [];
export const LOOPS = /^(loop|racks)$/;
