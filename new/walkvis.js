/* 「會走的機器」簡報用的圖。機器人都是 bench.js 畫的，走多遠是 linkage.js 算的，跟學生自己玩的那一頁一樣。 */
import { START, test, shift } from "./linkage.js?v=2026.12.24.15";
import { Bench } from "./bench.js?v=2026.12.24.15";

const cm = v => (Math.round(v) / 10).toFixed(1), far = START[2], alive = (b, c) => { b.tick = () => { if (!c.alive()) b.stop(); }; return b; };
/* 馬達只會轉圈：先只有圓盤和曲柄，再裝前腳、後腳、另一邊。點一下多裝一樣 */
export function pedal(box, c) {
  const b = alive(new Bench(box), c), o = test(far.d), A = ["馬達只會轉圈，怎麼變成走路？", "中間拉住，腳尖就畫出扁扁的圈", "後腳照鏡子，用同一根插銷", "兩邊差半圈，輪流踩"], P = ["藍色插銷跟著轉一大圈。", "上面被帶著轉，中間被短棍拉著盪鞦韆。", "一根曲柄帶兩隻腳。", "綠色是踩著往後推，紅點是抬起來往前放。"]; let j = c.n || 0;
  const set = () => { const s = j % 4; b.stand = s && s < 3; b.set(o); b.walks = s === 3; b.bad = ""; b.svg.classList.toggle("air", s < 3); b.svg.dataset.only = s; b.tag = s ? "" : "r"; if (s < 3 && b.G.over) { const L = b.G.over; if (!s) L.innerHTML = `<circle r="${o.d.r}" fill="none" stroke="#c1392d" stroke-width=".200" stroke-dasharray=".300 .340" stroke-linecap="round"/>`; else if (s === 1) L.innerHTML = b.loop(o, false, true); b.B = document.createElementNS("http://www.w3.org/2000/svg", "g"); L.append(b.B); } b.fit(); b.play(); c.done(s ? A[s] : false); c.say(c.small && !s ? "問大家：腳要怎麼往前踩？" : s ? P[s] : ""); };
  set(); return n => { j = n ?? j + 1; set(); };
}
/* 換一個孔會怎樣：點一下出題，再點一下看答案。灰色是換之前的 */
export function onehole(box, c) {
  const b = alive(new Bench(box), c), base = test(far.d), Q = [["r", -1, "曲柄縮短，直接插馬達呢？", "走一半，但是比較穩"], ["gx", -1, "支點往裡移一孔呢？", "走更遠，可是晃得多"], ["l", 1, "短棍加長一孔呢？", "走得遠，又比較穩"]].map(([k, by, q, a]) => ({ k, q, a, o: test(shift(far.d, k, by)) })); let j = c.n || 0;
  const set = hot => { const s = j % 6, x = Q[s >> 1], on = s % 2 === 1; b.set(on ? x.o : base, on ? base : null, hot ? x.k : ""); b.mark(x.k); b.play(); c.done(on ? x.a : x.q); c.say(on ? `一圈從 ${cm(base.per)} 公分變成 ${cm(x.o.per)} 公分，晃 ${base.sway.toFixed(0)} 度變成 ${x.o.sway.toFixed(0)} 度。` : "先猜：走更遠，還是更近？"); };
  set(); return n => { const was = j; j = n ?? j + 1; set(j === was + 1 && j % 2 === 1); };
}
/* 四台可以挑的，一起走 */
export function racks(box, c) { box.innerHTML = `<ul class="walkers">${START.map(s => `<li><span></span><b>${s.n}</b></li>`).join("")}</ul>`; const M = [...box.querySelectorAll("span")].map((e, i) => { const m = alive(new Bench(e, { mini: true }), c); m.set(test(START[i].d)); m.u = i * .17; m.speed = .8; m.play(); return m; }); let on = true; return () => { on = !on; for (const m of M) on ? m.play() : m.stop(); }; }
/* 認識零件：點一下，換下一個地方圈起來 */
export function names(box, c) { const b = alive(new Bench(box), c), K = [["a", "曲柄：馬達帶著轉的地方"], ["b", "膝蓋：短棍和腳接起來的地方"], ["gx", "支點：短棍掛在這裡，不會動"], ["gy", "長軌：鎖在主機旁邊"], ["leg", "腳：最長的那一根"]]; let j = c.n || 0; b.set(test(far.d)); b.speed = .45; const set = () => { const [k, t] = K[j % 5]; b.mark(k); b.play(); c.say(t + "。"); }; set(); return n => { j = n ?? j + 1; set(); }; }
/* 轉 5 圈走多遠。點一下開始走，走完停住 */
export function five(box, c) {
  const b = alive(new Bench(box), c), o = test(far.d), all = o.per * 5 / 10; let j = c.n || 0; b.set(o); b.mark("");
  const show = () => c.say(c.small ? `電腦算的，5 圈走 ${all.toFixed(0)} 公分` : `電腦算的，轉 5 圈走 ${all.toFixed(0)} 公分。你們的呢？`), rest = () => { b.u = 0; b.stop(); b.draw(); c.say(""); };
  const go = () => { b.u = 0; b.play(); b.tick = () => { if (!c.alive()) return b.stop(); if (b.u >= 5) { b.u = 5; b.stop(); b.draw(); show(); } }; }; if (j % 2) { b.u = 5; b.draw(); show(); } else rest(); return n => { const was = j; j = n ?? j + 1; if (j % 2 && j === was + 1) go(); else if (j % 2) { b.stop(); b.u = 5; b.draw(); show(); } else rest(); };
}
