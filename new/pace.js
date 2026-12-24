/* 換一孔走走看（四隻腳的年獸，#beastwalk）。
   四種插法：黑色插銷插在腳的第幾孔、短棍用第幾孔。只差一孔，腳尖畫的圈就不一樣，走起來也不一樣。
   從旁邊看牠走 5 圈（bench.js 畫的，走多遠是 linkage.js 算的，跟 MuJoCo 對過），一種一種比。
   挑好了按「照這樣換」，去 body.js 看怎麼換；換好了，連著的主機真的走 5 圈，跟電腦算的比。
   孩子那一頁（Pace）和簡報（vis.js 的 gait、change）用同一條跑道（Lane）。 */
import { Bench, beam, line } from "./bench.js?v=2026.12.25.1";
import { WAYS, way, whole, same, START } from "./four.js?v=2026.12.25.1";
import { ROD } from "./robot.js?v=2026.12.25.1";
import { Line } from "./link.js?v=2026.12.25.1";
import { Bot, Kit, upright } from "./bots.js?v=2026.12.25.1";

const $ = id => document.getElementById(id), still = matchMedia("(prefers-reduced-motion:reduce)"), TURNS = 5;
/* 轉 5 圈走幾公分 */
export const far = S => Math.max(0, Math.round(whole(S).per * TURNS / 10));
/* 為什麼：看腳尖畫的圈 */
const WHY = {
  one: "圈的下面平平的，踩著往後推；上面高高的，抬起來往前跨。",
  pin: "圈差不多大，走的也差不多遠。",
  lift: "圈變高、變窄：腳抬得高，跨得過東西，可是一步比較小，身體晃得兇。",
  drop: "圈被壓扁了：腳抬不起來，一直磨地，就走不出去。"
};

/* ---------- 跑道：從旁邊看牠走，左上角是每一次走多遠 ---------- */
export class Lane {
  constructor(root) { root.innerHTML = `<div class="track pacing"><div class="bn"></div><ol class="tries" hidden></ol></div>`; this.b = new Bench(root.querySelector(".bn"), { kid: true }); this.ol = root.querySelector("ol"); this.job = 0; }
  /* 站回起點。was＝上一台，腳尖的圈畫成灰色 */
  set(S, was) { this.job++; this.S = { ...S }; const b = this.b; b.stop(); b.tick = null; b.u = 0; b.speed = 1; b.set(whole(S), was && was.way !== S.way ? whole(was) : null, was && was.way !== S.way ? "b" : ""); this.ol.classList.remove("off"); }
  /* 走五圈，走完告訴 done */
  go(done, alive = () => true) {
    this.set(this.S); const b = this.b, job = this.job, end = () => { b.stop(); b.tick = null; b.u = TURNS; b.draw(); done(far(this.S)); }; if (still.matches) return end();
    this.ol.classList.add("off"); b.speed = .8; b.tick = () => { if (job !== this.job) return; if (!alive()) return b.stop(); b.speed = b.u < 1 ? .8 : 1.5; if (b.u >= TURNS) { this.ol.classList.remove("off"); end(); } }; b.play();
  }
  list(L) { const top = Math.max(30, ...L.map(t => t[1])); this.ol.innerHTML = L.map(([n, cm]) => `<li><i style="width:${Math.max(1, cm / top * 100).toFixed(1)}%"></i><span>${n}</span><b>${cm} 公分</b></li>`).join(""); this.ol.hidden = !L.length; }
  stop() { this.job++; this.b.stop(); }
}
/* 小小一台，一直走。連主機那一頁用：鼻子那一頭走在前面 */
export const trot = (el, S = START, speed = .8) => { const b = new Bench(el, { mini: true }); b.set(whole(S)); b.speed = speed; b.play(); return b; };
/* 一隻腳和拉住膝蓋的短棍，哪一孔接哪一孔 */
export const knee = w => { const H = ROD.Z.h, k = w.b, L = line(5); return `<svg viewBox="2.2 -5.2 7.4 6.2" aria-hidden="true">${beam(H, "#1b2329", [0, 9])}<g transform="translate(${k} 0) rotate(-72) translate(${-w.l} 0)">${beam(L, "#a8456b")}</g><circle cx="${k}" cy="0" r=".62" fill="none" stroke="#e8a92f" stroke-width=".34"/></svg>`; };

/* ---------- 孩子的這一頁 ---------- */
const TRY = "走走看", REAL = "真的走 5 圈", SWAP = "照這樣換", LINKUP = "連上主機";
export const Pace = {
  enter() {
    if (!this.t) this.init(); this.on = true; Line.kind = Bot.now; Line.on = (e, x) => this.hear(e, x); Line.ready(); this.real = false; this.t.b.fit();
    if (Kit.s.swapped) { Kit.put({ swapped: false }); this.S = { ...Kit.s.now }; this.t.set(this.S); this.say("換好了", Line.linked ? "先讓電腦走一次，再讓真的走 5 圈，比比看。" : "先讓電腦走一次，再連上主機，讓真的走。"); $("pcG").textContent = TRY; } this.show();
  },
  leave() { this.on = false; Line.on = () => { }; if (this.busy) this.stop(); this.t.stop(); if (Line.hub && Line.hub.running) Line.stop(); },
  init() {
    this.S = { ...Kit.s.now }; this.tries = []; this.t = new Lane($("pcS")); this.t.set(this.S); this.ask();
    $("pcM").innerHTML = WAYS.map(w => `<button type="button" class="mod way" data-w="${w.id}"><small></small><b>${w.n}</b>${knee(w)}</button>`).join("");
    $("pcM").addEventListener("click", e => { const b = e.target.closest("[data-w]"); if (b) this.pick(b.dataset.w); }); $("pcG").addEventListener("click", () => this.busy ? (this.stop(), this.ask()) : this.go()); $("pcR").addEventListener("click", () => this.other());
  },
  say(h, p) { $("pcH").textContent = h; $("pcP").textContent = p; },
  ask() { this.say("換一孔，走走看", "四種插法，先猜哪一種走最遠。"); },
  stop() { this.busy = false; this.t.set(this.S); $("pcG").textContent = TRY; },
  /* 四張卡：挑的那一張框起來，手上那一台寫「手上這台」 */
  show() { const now = Kit.s.now.way; for (const b of $("pcM").children) { const w = way(b.dataset.w), on = w.id === this.S.way; b.setAttribute("aria-pressed", on); b.querySelector("small").textContent = w.id === now ? "手上這台" : `短棍 ${w.l + 1}，腳 ${w.b + 1}`; } this.foot(); },
  get want() { return { ...Kit.s.now, way: this.S.way }; },
  /* 旁邊那一顆：跟手上那台不一樣，就去看怎麼換；一樣的話，連著主機就讓真的走 */
  foot() { const b = $("pcR"), mine = same(this.want, Kit.s.now), run = Line.hub && Line.hub.running, only = this.S.way === "drop"; b.hidden = only && !mine; b.textContent = Line.busy ? "正在傳" : !mine ? SWAP : run ? "停住" : Line.linked ? REAL : LINKUP; b.disabled = !!Line.busy; b.classList.toggle("ready", !mine || Line.linked); },
  pick(id) { if (this.busy) this.busy = false; const was = this.S; this.S = { ...this.S, way: id }; this.t.set(this.S, was); this.show(); $("pcG").textContent = TRY; const w = way(id); this.say(`${w.n}，會走多遠？`, id === "drop" ? `${w.p}這一種看看就好，不用真的換。` : w.p); },
  go() {
    this.busy = true; $("pcG").textContent = "停"; this.say("看腳尖畫的圈", "綠色是踩著往後推，紅色是抬起來往前跨。"); if (matchMedia("(max-height:479px)").matches) $("pcS").scrollIntoView({ block: "nearest" });
    this.t.go(cm => {
      this.busy = false; $("pcG").textContent = "再走一次"; const S = this.S, L = this.tries, i = L.findIndex(t => t[0] === way(S.way).n); if (i < 0) L.push([way(S.way).n, cm]); this.t.list(L); this.say(cm < 2 ? "轉了 5 圈，還在原地" : `轉 5 圈，走了 ${cm} 公分`, WHY[S.way]); this.foot();
    }, () => this.on);
  },
  other() {
    const t = $("pcR").textContent; if (t === SWAP) { Kit.put({ to: this.want, j: 0, from: "" }); return Bot.to("swap"); }
    if (t === "停住") { this.real = false; this.say("停住了", "放回起跑線，再走一次。"); return Line.stop(); } if (!Line.linked) return Bot.to("link"); if (this.busy) this.stop(); if (Line.legs < 2) return this.say("找不到馬達", "兩條馬達線都要插到底。");
    const top = upright(Line.hub.name, Line.parts.legs); if (!top) return Bot.to("link"); // 還沒對過：連主機那一頁會先請他把腳站直
    this.real = true; this.say("看真的那一台", "從起跑線開始，走完 5 圈會自己停。"); Line.run((p, turn) => Bot.now.laps({ speed: 40, turn }, { ...p, top })).then(ok => { if (!ok && Line.linked) this.say("沒有傳成功", "再按一次。"); });
  },
  hear(e) { if (!this.on || e === "parts") return; if (e === "gone") { this.real = false; this.say("斷線了", Line.fail); } if (Line.broke && (e === "stop" || e === "state")) { this.real = false; this.say("牠停住了", "看馬達的線有沒有插緊，再按一次。"); } else if (e === "stop" && this.real) { this.real = false; this.say("走完了，量量看", `電腦算的是 ${far(this.S)} 公分，你們量到幾公分？`); } this.foot(); }
};
