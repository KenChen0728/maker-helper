/* 雪花的畫面：冬天的一棵樹。剪好一片就掛一片，掛滿了樹再長高一層；左右拖，樹會晃，雪會掉下來。
   每一堂課的右半邊畫的是「作品最後會在哪裡」：窗花在窗上，雪花在樹上。 */
import { toPath } from "./geo.js?v=2026.12.24.15";

const f = v => +v.toFixed(1);
const GREEN = [["#427b76", "#2b5551"], ["#3a6f6c", "#264c4a"], ["#336361", "#214341"]];
/* 每一層掛幾片：1 或 2 片的時候掛在同一層；再多就一層比一層多一片 */
export const tiers = n => { if (n < 3) return [0, n]; const t = []; for (let i = 1, all = 0; all < n; i++) { t.push(i); all += i; } return t; };
/* cx 樹的中間，base 樹葉的底，W 半寬，H 高，e 紙的厚度。回傳樹的圖和每一片掛在哪裡 */
export function tree(cx, base, W, H, hooks, e) {
  const T = hooks.length, s = H / (T + .55), h = s * 1.55, wide = i => W * (i + 1.15) / (T + .15), d = Math.min(s * 1.06, ...hooks.map((n, i) => n ? 2 * wide(i) * .84 / n : 1e9)), spots = []; let art = "";
  for (let i = T - 1; i >= 0; i--) { // 從最下面一層往上疊
    const top = base - H + i * s, w = wide(i), m = 3 + i, y = u => top + h - h * .13 * u * u, P = j => { const u = -1 + 2 * j / m; return [cx + u * w, y(u)]; }, [a0, b0] = P(0); let p = `M${f(cx)} ${f(top)}Q${f(cx - w * .26)} ${f(top + h * .6)} ${f(a0)} ${f(b0)}`;
    for (let j = 1; j <= m; j++) { const a = P(j - 1), b = P(j); p += `Q${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2 + w / m * .6)} ${f(b[0])} ${f(b[1])}`; } p += `Q${f(cx + w * .26)} ${f(top + h * .6)} ${f(cx)} ${f(top)}Z`;
    const [c, k] = GREEN[i % 3]; art += `<path d="${p}" transform="translate(0 ${f(e * 3.4)})" fill="#12292c" opacity=".3"/><path d="${p}" transform="translate(0 ${f(e)})" fill="${k}"/><path d="${p}" fill="${c}"/>`;
  }
  hooks.forEach((n, i) => { const top = base - H + i * s, w = wide(i); for (let j = 0; j < n; j++) { const x = cx + ((j + .5) / n - .5) * 2 * w * .84 * (n > 1 ? .96 : 1), y = top + h * .69; spots.push({ x, y, d, hook: y - d * .5 - s * .13 }); } });
  const r = Math.min(W * .1, s * .16), star = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, q = i % 2 ? r * .52 : r; return `${f(cx + Math.sin(a) * q)} ${f(base - H - r * .5 - Math.cos(a) * q)}`; }).join("L"), t = W * .085;
  return { spots, art: `<path d="M${f(cx - t)} ${f(base - h * .3)}H${f(cx + t)}V${f(base + s * .42)}H${f(cx - t)}Z" fill="#54453a"/>${art}<path d="M${star}Z" fill="#8f6a1e" transform="translate(0 ${f(e)})"/><path d="M${star}Z" fill="#e2b23f"/>` };
}
/* 一片雪花：繩子、影子、暗邊、正面 */
export const flake = (p, o, e) => { const z = o.d / 64, d = toPath(p.loops), t = a => `translate(${f(o.x)} ${f(o.y + a)}) scale(${z.toFixed(3)}) rotate(${(p.turn * 180 / Math.PI).toFixed(1)})`; return `<path d="M${f(o.x)} ${f(o.hook)}V${f(o.y - p.hang * z)}" stroke="#e8eff1" stroke-width="${f(e * .7)}"/><path d="${d}" transform="${t(e * 3)}" fill="#12292c" opacity=".3" fill-rule="evenodd"/><path d="${d}" transform="${t(e)}" fill="#a3b5be" fill-rule="evenodd"/><path d="${d}" transform="${t(0)}" fill="#f5f8f9" fill-rule="evenodd"/>`; };
/* 後面的山和雪地 */
export const field = (x0, x1, y, k) => { const w = x1 - x0; return `<path d="M${x0} ${f(y - 11 * k)}Q${f(x0 + w * .22)} ${f(y - 25 * k)} ${f(x0 + w * .46)} ${f(y - 9 * k)}T${x1} ${f(y - 14 * k)}V${f(y + 200 * k)}H${x0}Z" fill="#6c8390"/><path d="M${x0} ${f(y + 1.6 * k)}Q${f(x0 + w * .5)} ${f(y - 6 * k)} ${x1} ${f(y + 3 * k)}V${f(y + 400 * k)}H${x0}Z" fill="#b4c4cc"/><path d="M${x0} ${f(y + 3 * k)}Q${f(x0 + w * .5)} ${f(y - 4.6 * k)} ${x1} ${f(y + 4.4 * k)}V${f(y + 400 * k)}H${x0}Z" fill="#dfe7ea"/>`; };

export class Tree {
  constructor(svg) { this.s = svg; this.parts = []; this.items = []; this.cap = 0; this.az = this.el = this.amp = 0; this.drops = []; this.quick = matchMedia("(prefers-reduced-motion:reduce)").matches; new ResizeObserver(() => this.draw()).observe(svg); }
  build(cap) { this.cap = cap; this.parts = []; this.draw(); }
  hang(i, part, o) { this.parts[i] = part; this.draw(); if (!(o && o.still)) this.shake(.7); }
  take(i) { this.parts[i] = null; this.draw(); }
  rise() { this.shake(1); }
  /* 和窗子同一個名字：窗子是推太陽，樹是搖一搖 */
  setSun(az, el) { const v = Math.abs(az - this.az); this.az = az; this.el = el; if (v > .3) this.shake(Math.min(1, v / 9)); }
  draw() {
    const w = this.s.clientWidth, h = this.s.clientHeight; if (!w || !h || !this.cap) return; const base = h * .84, H = Math.min(base - h * .1, w * .86), W = Math.min(H * .56, w * .45), e = Math.max(2, H / 150), t = tree(w / 2, base, W, H, tiers(this.cap), e), k = H / 80; let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
    this.w = w; this.h = h; this.top = base - H; this.W = W; this.ground = base + H * .1; this.s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    this.s.innerHTML = `<rect width="${w}" height="${h}" fill="#7e95a1"/>${Array.from({ length: Math.round(w / 22) }, () => `<circle cx="${f(r() * w)}" cy="${f(r() * base * .9)}" r="${f(e * (.5 + r() * .55))}" fill="#dfe8eb"/>`).join("")}${field(0, w, this.ground, k)}<ellipse cx="${w / 2}" cy="${f(this.ground + 3 * k)}" rx="${f(W * .8)}" ry="${f(4 * k)}" fill="#a9bac3"/><g data-t>${t.art}${t.spots.slice(0, this.cap).map((o, i) => this.parts[i] ? `<g data-i="${i}">${flake(this.parts[i], o, e * .8)}</g>` : "").join("")}</g><g data-d fill="#f5f8f9"></g>`;
    this.g = this.s.querySelector("[data-t]"); this.items = []; for (const g of this.s.querySelectorAll("[data-i]")) this.items[+g.dataset.i] = { g, o: t.spots[+g.dataset.i] };
  }
  shake(v) {
    if (this.quick || !this.g) return; this.amp = Math.min(1, this.amp + v * .5); if (this.drops.length < 70) for (let i = 0; i < 2 + v * 12; i++) { const y = Math.random(); this.drops.push({ x: this.w / 2 + (Math.random() - .5) * 2 * this.W * (.2 + y * .8), y: this.top + y * (this.ground - this.top) * .8, v: 0, r: 2 + Math.random() * 3, s: (Math.random() - .5) * 40 }); }
    if (!this.on) { this.on = true; this.last = performance.now(); requestAnimationFrame(n => this.tick(n)); }
  }
  tick(n) {
    const dt = Math.min(.05, (n - this.last) / 1000), t = n / 1000; this.last = n; this.amp *= Math.exp(-dt * 1.25); const a = this.amp < .012 ? this.amp = 0 : this.amp;
    this.g.setAttribute("transform", `rotate(${f(a * 2.2 * Math.sin(t * 7))} ${this.w / 2} ${f(this.ground)})`); this.items.forEach((o, i) => o && o.g.setAttribute("transform", a ? `rotate(${(a * 15 * Math.sin(t * 5.2 + i * 1.7)).toFixed(2)} ${f(o.o.x)} ${f(o.o.hook)})` : ""));
    this.drops = this.drops.filter(d => { d.v = Math.min(210, d.v + dt * 190); d.y += d.v * dt; d.x += d.s * dt; return d.y < this.ground + 8; }); const D = this.s.querySelector("[data-d]"); D.innerHTML = this.drops.map(d => `<circle cx="${f(d.x)}" cy="${f(d.y)}" r="${f(d.r)}"/>`).join("");
    if (a || this.drops.length) requestAnimationFrame(m => this.tick(m)); else this.on = false;
  }
}
