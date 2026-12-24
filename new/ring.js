/* 選掛環的位置：剪紙的角和邊有圓點，點哪裡，掛環就長在哪裡，整片轉到掛環朝上。 */
import { spots, toPart } from "./part.js?v=2026.12.24.11";
import { toPath } from "./geo.js?v=2026.12.24.11";

const INK = { red: ["#c1392d", "#8a251c"], snow: ["#eef2f4", "#8fa1a9"] }, still = matchMedia("(prefers-reduced-motion:reduce)");
export class Ring {
  /* box 裡面放一張圖；pick(part) 每次換位置都會叫 */
  constructor(box, pick) {
    this.box = box; box.innerHTML = `<svg viewBox="-42 -42 84 84"><g class="spin"><path class="under" fill-rule="evenodd"/><path class="face" fill-rule="evenodd"/><g class="dots"></g></g></svg>`; this.g = box.querySelector(".spin"); this.pick = pick;
    const on = e => { const d = e.target.closest("[data-a]"); if (d) { this.to(+d.dataset.a); pick(this.part); } }; box.addEventListener("click", on); box.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); on(e); } });
  }
  set(F, six, ink = "red", at) { this.F = F; this.S = spots(F, six); this.deg = 0; const [a, b] = INK[ink]; this.box.querySelector(".face").setAttribute("fill", a); this.box.querySelector(".under").setAttribute("fill", b); this.g.style.transition = "none"; const p = at === undefined ? toPart(F) : null; let k = at; if (p) k = this.S.length ? this.S.reduce((x, y) => Math.abs(Math.sin((y.a - p.at) / 2)) < Math.abs(Math.sin((x.a - p.at) / 2)) ? y : x).a : p.at; this.to(k); this.g.getBoundingClientRect(); this.g.style.transition = ""; return this.part; }
  to(a) {
    const p = this.part = toPart(this.F, a), d = a * 180 / Math.PI, want = -d; this.deg += ((want - this.deg) % 360 + 540) % 360 - 180; // 走近的那一邊
    for (const c of ["under", "face"]) { const e = this.box.querySelector("." + c); e.setAttribute("d", toPath(p.loops)); e.setAttribute("transform", (c === "under" ? `rotate(${-this.deg}) translate(0 1.1) rotate(${this.deg}) ` : "") + `rotate(${d})`); }
    this.g.style.transform = `rotate(${this.deg}deg)`;
    this.box.querySelector(".dots").innerHTML = this.S.filter(s => Math.abs(Math.sin((s.a - a) / 2)) > .01).map(s => `<g data-a="${s.a}" tabindex="0" role="button" aria-label="掛環改放這裡" transform="translate(${(Math.sin(s.a) * (s.t + 2.6)).toFixed(2)} ${(-Math.cos(s.a) * (s.t + 2.6)).toFixed(2)})"><circle r="6.6" fill="transparent"/><circle class="dot" r="2"/></g>`).join("");
  }
}
