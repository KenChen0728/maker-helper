/* 一串真的在炸的鞭炮：紅色的炮一節一節掛著，下面那幾節一直炸，有火花、紅紙屑和煙，紙屑會落在地上。
   原點是繩子最上面，往下長；newyear（過年會做什麼）和 story（年獸的故事）用同一串，大小用 scale 調。
   亮的地方只留小小一圈，忽明忽暗也不大，坐前面的孩子才不會被閃到。 */
const NS = "http://www.w3.org/2000/svg", el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
const still = matchMedia("(prefers-reduced-motion:reduce)"), R = "#c1392d", RD = "#8f2a20", RH = "#dc5a48", Y = "#e8b94a", rnd = (a, b) => a + Math.random() * (b - a);
let ids = 0;
export const string = (n = 7) => `<path d="M0 0V${n * 10 + 6}" stroke="${Y}" stroke-width="1.200"/>${Array.from({ length: n }, (_, i) => [-1, 1].map(s => `<g transform="translate(0 ${8 + i * 10}) rotate(${s * 58})"><rect x="-3.400" y="1" width="6.800" height="14" rx="1.200" fill="${R}"/><path d="M${s > 0 ? -3.4 : 1.4} 3.400h2v9.200h-2Z" fill="${RH}"/><path d="M${s > 0 ? 1.4 : -3.4} 3.400h2v9.200h-2Z" fill="${RD}"/><path d="M-3.400 3.400h6.800M-3.400 12.600h6.800" stroke="${Y}" stroke-width="1.500"/></g>`).join("")).join("")}`;
/* g：放在哪裡；n：幾節；floor：地面離繩子上面多遠；alive：這張圖還在不在。回傳 on(true/false) */
export function crackers(g, { n = 7, floor = 110, alive = () => true } = {}) {
  const id = "glow" + ++ids, end = n * 10 + 2, P = []; let run = false, last = 0, next = 0, puff = 0, jolt = 0, glow = 0;
  const defs = el("defs", {}, g), gr = el("radialGradient", { id }, defs); for (const [o, c, a] of [[0, "#fff3c9", .95], [.25, "#ffce6a", .6], [.6, "#f08a35", .18], [1, "#f08a35", 0]]) el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, gr);
  const smoke = el("g", {}, g), sway = el("g", {}, g), low = el("g", {}, g), halo = el("circle", { cx: 0, cy: end, r: 30, fill: `url(#${id})`, opacity: 0 }, g), top = el("g", { "stroke-linecap": "round" }, g); sway.innerHTML = string(n);
  const add = (k, o, node) => { P.push({ k, t: 0, ...o, node }); };
  const pop = () => {
    const x = rnd(-9, 9), y = end + rnd(-15, 7), m = 5 + Math.floor(Math.random() * 4); jolt = rnd(-1, 1); glow = 1;
    add("flash", { x, y, life: .11, r: rnd(6, 10) }, el("circle", { fill: `url(#${id})` }, top));
    for (let i = 0; i < m; i++) { const a = rnd(0, Math.PI * 2), v = rnd(70, 190); add("spark", { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, life: rnd(.16, .42), w: rnd(.7, 1.5) }, el("path", { fill: "none" }, top)); }
    for (let i = 0; i < 2; i++) add("scrap", { x, y, vx: rnd(-55, 55), vy: rnd(-75, 5), a: rnd(0, 360), va: rnd(-500, 500), life: rnd(5, 8), end: floor + rnd(.5, 9) }, el("path", { d: Math.random() < .5 ? "M-1.700 -1.100L1.500 -1.400L1.800 1L-1.400 1.200Z" : "M-1.500 -.800L1.800 -.500L.500 1.300Z", fill: Math.random() < .7 ? R : RH }, low));
  };
  const step = dt => {
    next -= dt; if (run && next <= 0) { pop(); next = Math.random() < .12 ? rnd(.22, .4) : rnd(.045, .13); }
    puff -= dt; if (run && puff <= 0) { puff = .26; add("smoke", { x: rnd(-7, 7), y: end + rnd(-12, 2), vx: rnd(2, 11), vy: rnd(-24, -14), life: rnd(1.6, 2.6), r: rnd(3, 6) }, el("circle", { fill: "#a9b8be" }, smoke)); }
    jolt *= Math.exp(-dt * 9); glow += ((run ? .45 : 0) - glow) * Math.min(1, dt * 9);
    for (let i = P.length; i--;) {
      const p = P[i]; p.t += dt; if (p.t >= p.life) { p.node.remove(); P.splice(i, 1); continue; }
      if (p.k === "spark") { p.vy += 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.k === "smoke") { p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - .3 * dt; }
      if (p.k === "scrap" && p.y < p.end) { p.vy = Math.min(60, p.vy + 150 * dt); p.vx *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y = Math.min(p.end, p.y + p.vy * dt); p.a += p.va * dt; }
    }
  };
  const f = v => v.toFixed(2);
  const draw = () => {
    sway.setAttribute("transform", `rotate(${f(jolt * 2.2)})`); halo.setAttribute("opacity", f(Math.min(.62, glow * .62)));
    for (const p of P) { const u = p.t / p.life, e = p.node;
      if (p.k === "flash") { e.setAttribute("cx", f(p.x)); e.setAttribute("cy", f(p.y)); e.setAttribute("r", f(p.r * (.6 + u * .6))); e.setAttribute("opacity", f(1 - u)); }
      else if (p.k === "spark") { e.setAttribute("d", `M${f(p.x)} ${f(p.y)}L${f(p.x - p.vx * .045)} ${f(p.y - p.vy * .045)}`); e.setAttribute("stroke", u < .3 ? "#fff6d8" : u < .65 ? "#ffcf62" : "#ee8a3a"); e.setAttribute("stroke-width", f(p.w * (1 - u * .6))); e.setAttribute("opacity", f(1 - u * u)); }
      else if (p.k === "smoke") { e.setAttribute("cx", f(p.x)); e.setAttribute("cy", f(p.y)); e.setAttribute("r", f(p.r * (1 + u * 2.4))); e.setAttribute("opacity", f(.15 * Math.sin(Math.min(1, u * 1.6 + .1) * Math.PI) + .01)); }
      else { e.setAttribute("transform", `translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.a)})`); e.setAttribute("opacity", f(Math.min(1, (p.life - p.t) * 1.2))); }
    }
  };
  let going = false; const tick = now => { if (!alive() || !g.isConnected) { going = false; return; } step(Math.min(.04, (now - last) / 1000)); last = now; draw(); if (run || P.length) requestAnimationFrame(tick); else going = false; };
  draw();
  return on => {
    if (on === run) return; run = on;
    if (still.matches) { for (const p of P.splice(0)) p.node.remove(); if (on) for (let i = 0; i < 90; i++) step(.03); else glow = 0; draw(); return; } // 關掉動態效果的人：停在炸開的那一下
    if (!going) { going = true; last = performance.now(); requestAnimationFrame(tick); }
  };
}
