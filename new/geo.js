/* 形狀運算：格點遮罩 → 平滑外框 → 立體零件。R 這一段和創客小幫手正式版是同一份。 */
const R = (() => {
  function grid(W, H, ppmT, maxCells) {
    maxCells = maxCells || 900000;
    let ppm = Math.min(ppmT, Math.sqrt(maxCells / (W * H)));
    const nx = Math.max(16, Math.ceil(W * ppm)), ny = Math.max(16, Math.ceil(H * ppm));
    return { nx, ny, ppm, W: nx / ppm, H: ny / ppm };
  }
  const cx = (G, gx) => (gx + .5) / G.ppm - G.W / 2;
  const cy = (G, gy) => (gy + .5) / G.ppm - G.H / 2;
  const toGx = (G, x) => (x + G.W / 2) * G.ppm - .5;
  const toGy = (G, y) => (y + G.H / 2) * G.ppm - .5;
  function each(G, fn) {
    const { nx, ny } = G;
    for (let gy = 0; gy < ny; gy++) { const y = cy(G, gy); for (let gx = 0; gx < nx; gx++) fn(gy * nx + gx, cx(G, gx), y); }
  }
  function maskBy(G, fn) { const { nx, ny } = G, m = new Uint8Array(nx * ny); for (let gy = 0; gy < ny; gy++) { const y = cy(G, gy); for (let gx = 0, i = gy * nx; gx < nx; gx++, i++) if (fn(cx(G, gx), y)) m[i] = 1; } return m; }
  /* fast shapes: filled discs [{x,y,r}] and a vertical band xa ≤ x < xb (cell centres) */
  function discs(G, list) {
    const { nx, ny } = G, m = new Uint8Array(nx * ny);
    for (const d of list) { if (!(d.r > 0)) continue; const gx0 = Math.max(0, Math.floor(toGx(G, d.x - d.r))), gx1 = Math.min(nx - 1, Math.ceil(toGx(G, d.x + d.r))), gy0 = Math.max(0, Math.floor(toGy(G, d.y - d.r))), gy1 = Math.min(ny - 1, Math.ceil(toGy(G, d.y + d.r))), r2 = d.r * d.r;
      for (let gy = gy0; gy <= gy1; gy++) { const y = cy(G, gy) - d.y; for (let gx = gx0; gx <= gx1; gx++) { const x = cx(G, gx) - d.x; if (x * x + y * y <= r2) m[gy * nx + gx] = 1; } } }
    return m;
  }
  function bandX(G, xa, xb) { const { nx, ny } = G, m = new Uint8Array(nx * ny); let g0 = nx, g1 = -1; for (let gx = 0; gx < nx; gx++) { const x = cx(G, gx); if (x >= xa && x < xb) { if (gx < g0) g0 = gx; g1 = gx; } } if (g1 >= g0) for (let gy = 0; gy < ny; gy++) m.fill(1, gy * nx + g0, gy * nx + g1 + 1); return m; }
  const empty = G => new Uint8Array(G.nx * G.ny);
  const count = m => { let c = 0; for (let i = 0; i < m.length; i++) c += m[i]; return c; };
  const and = (a, b) => { const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] && b[i] ? 1 : 0; return o; };
  const or = (a, b) => { const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] || b[i] ? 1 : 0; return o; };
  const sub = (a, b) => { const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] && !b[i] ? 1 : 0; return o; };

  /* draw with canvas in mm coordinates; anything painted (alpha>=128) becomes 1 */
  let _cv = null;
  function maskDraw(G, draw) {
    if (!_cv) _cv = document.createElement("canvas");
    const c = _cv; c.width = G.nx; c.height = G.ny;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, G.nx, G.ny);
    x.setTransform(G.ppm, 0, 0, G.ppm, G.W / 2 * G.ppm, G.H / 2 * G.ppm);
    x.fillStyle = "#000"; x.strokeStyle = "#000"; x.lineCap = "round"; x.lineJoin = "round";
    draw(x, G);
    const d = x.getImageData(0, 0, G.nx, G.ny).data, m = new Uint8Array(G.nx * G.ny);
    for (let i = 0; i < m.length; i++) m[i] = d[4 * i + 3] >= 128 ? 1 : 0;
    return m;
  }
  function polyPath(ctx, loops) { ctx.beginPath(); for (const l of loops) { l.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); } }
  const polyMask = (G, loops, rule) => maskDraw(G, c => { polyPath(c, loops); c.fill(rule || "evenodd"); });

  /* exact Euclidean distance transform (Felzenszwalb) on rectangular grids */
  const INF = 1e12;
  function dt1(f, n, o, v, z) {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  }
  /* squared distance (in cells²) from each cell to nearest cell whose value === target */
  function edt(mask, nx, ny, target) {
    const n = Math.max(nx, ny), d = new Float64Array(nx * ny), f = new Float64Array(n), o = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let i = 0; i < nx * ny; i++) d[i] = (mask[i] === target) ? 0 : INF;
    for (let x = 0; x < nx; x++) { for (let y = 0; y < ny; y++) f[y] = d[y * nx + x]; dt1(f, ny, o, v, z); for (let y = 0; y < ny; y++) d[y * nx + x] = o[y]; }
    for (let y = 0; y < ny; y++) { const r = y * nx; for (let x = 0; x < nx; x++) f[x] = d[r + x]; dt1(f, nx, o, v, z); for (let x = 0; x < nx; x++) d[r + x] = o[x]; }
    return d;
  }
  function dilate(G, m, r) { if (r <= 0) return m.slice(); const d = edt(m, G.nx, G.ny, 1), RR = (r * G.ppm) ** 2, o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = d[i] <= RR ? 1 : 0; return o; }
  function erode(G, m, r) { if (r <= 0) return m.slice(); const d = edt(m, G.nx, G.ny, 0), RR = (r * G.ppm) ** 2, o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = d[i] > RR ? 1 : 0; return o; }
  /* depth inside (mm) of every 1-cell */
  function depth(G, m) { const d = edt(m, G.nx, G.ny, 0), o = new Float32Array(m.length); for (let i = 0; i < m.length; i++) o[i] = Math.sqrt(d[i]) / G.ppm; return o; }
  /* ring band between a and b mm inside the edge */
  function band(G, m, a, b) { const d = depth(G, m), o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] && d[i] >= a && d[i] <= b ? 1 : 0; return o; }
  const smoothMask = (G, m, r) => dilate(G, erode(G, m, r), r);

  function components(mask, nx, ny, cb) {
    const seen = new Uint8Array(nx * ny), stack = new Int32Array(nx * ny);
    for (let i = 0; i < nx * ny; i++) {
      if (!mask[i] || seen[i]) continue;
      let sp = 0; const list = []; stack[sp++] = i; seen[i] = 1; let border = false;
      while (sp) {
        const p = stack[--sp]; list.push(p); const x = p % nx, y = (p - x) / nx;
        if (x === 0 || y === 0 || x === nx - 1 || y === ny - 1) border = true;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue;
          const q = Y * nx + X; if (mask[q] && !seen[q]) { seen[q] = 1; stack[sp++] = q; }
        }
      }
      if (cb(list, border)) for (const p of list) mask[p] = 0;
    }
  }
  function fillHoles(m, nx, ny) {
    const out = new Uint8Array(nx * ny), st = new Int32Array(nx * ny); let sp = 0;
    const push = i => { if (!m[i] && !out[i]) { out[i] = 1; st[sp++] = i; } };
    for (let x = 0; x < nx; x++) { push(x); push((ny - 1) * nx + x); }
    for (let y = 0; y < ny; y++) { push(y * nx); push(y * nx + nx - 1); }
    while (sp) { const p = st[--sp], x = p % nx, y = (p - x) / nx; if (x > 0) push(p - 1); if (x < nx - 1) push(p + 1); if (y > 0) push(p - nx); if (y < ny - 1) push(p + nx); }
    const s = new Uint8Array(nx * ny); for (let i = 0; i < nx * ny; i++) s[i] = out[i] ? 0 : 1; return s;
  }
  function splitLargest(m, nx, ny) {
    const main = new Uint8Array(m.length), rest = m.slice(); let best = null;
    components(rest.slice(), nx, ny, list => { if (!best || list.length > best.length) best = list; return false; });
    if (best) for (const p of best) { main[p] = 1; rest[p] = 0; }
    return { main, rest };
  }
  function pieces(m, nx, ny, minCells) { const out = []; components(m.slice(), nx, ny, list => { if (list.length >= (minCells || 1)) { const k = new Uint8Array(nx * ny); for (const p of list) k[p] = 1; out.push(k); } return false; }); return out; }
  function removeSmall(m, nx, ny, minCells) { let n = 0; components(m, nx, ny, list => { if (list.length < minCells) { n++; return true; } return false; }); return n; }
  function holeCount(G, mask, minArea) {
    const f = fillHoles(mask, G.nx, G.ny), h = new Uint8Array(mask.length);
    for (let i = 0; i < mask.length; i++) h[i] = f[i] && !mask[i] ? 1 : 0;
    let n = 0; const minPx = minArea * G.ppm * G.ppm; components(h, G.nx, G.ny, l => { if (l.length >= minPx) n++; return false; }); return n;
  }
  function bbox(G, m) {
    let x0 = G.nx, y0 = G.ny, x1 = -1, y1 = -1;
    for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % G.nx, y = (i - x) / G.nx; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    return { x0: x0 / G.ppm - G.W / 2, x1: (x1 + 1) / G.ppm - G.W / 2, y0: y0 / G.ppm - G.H / 2, y1: (y1 + 1) / G.ppm - G.H / 2 };
  }
  function centroid(G, m) { let sx = 0, sy = 0, n = 0; for (let i = 0; i < m.length; i++) if (m[i]) { sx += i % G.nx; sy += (i / G.nx) | 0; n++; } return n ? [(sx / n + .5) / G.ppm - G.W / 2, (sy / n + .5) / G.ppm - G.H / 2, n / G.ppm / G.ppm] : null; }
  const areaMM = (G, m) => count(m) / G.ppm / G.ppm;
  function mirrorX(G, m) { const o = new Uint8Array(m.length), { nx, ny } = G; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) o[y * nx + x] = m[y * nx + nx - 1 - x]; return o; }

  /* ---- contour tracing → closed loops in mm ---- */
  function trace(G, mask, opt) {
    const nx = G.nx, ny = G.ny, V = nx + 1, head = new Int32Array(V * (ny + 1)).fill(-1), ex = [], ey = [], edx = [], edy = [], nxt = [];
    const at = (x, y) => x >= 0 && y >= 0 && x < nx && y < ny && mask[y * nx + x] === 1;
    function add(x0, y0, x1, y1) { const e = ex.length; ex.push(x0); ey.push(y0); edx.push(x1 - x0); edy.push(y1 - y0); const v = y0 * V + x0; nxt.push(head[v]); head[v] = e; }
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      if (mask[y * nx + x] !== 1) continue;
      if (!at(x, y - 1)) add(x, y, x + 1, y); if (!at(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!at(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!at(x - 1, y)) add(x, y + 1, x, y);
    }
    const used = new Uint8Array(ex.length), loops = [], eps = (opt && opt.eps != null) ? opt.eps : 0.3, iters = (opt && opt.iters != null) ? opt.iters : 2;
    for (let s = 0; s < ex.length; s++) {
      if (used[s]) continue; const pts = []; let e = s; const sv = ey[s] * V + ex[s];
      while (e >= 0 && !used[e]) {
        used[e] = 1; pts.push([ex[e], ey[e]]); const x1 = ex[e] + edx[e], y1 = ey[e] + edy[e], v = y1 * V + x1; if (v === sv) break;
        let best = -1, alt = -1; const rx = -edy[e], ry = edx[e];
        for (let f = head[v]; f >= 0; f = nxt[f]) { if (used[f]) continue; if (edx[f] === rx && edy[f] === ry) best = f; else alt = f; }
        e = best >= 0 ? best : alt;
      }
      if (pts.length >= 4) {
        const sm = smooth(pts, iters, eps);
        if (sm.length >= 3) loops.push(sm.map(p => [p[0] / G.ppm - G.W / 2, p[1] / G.ppm - G.H / 2]));
      }
    }
    return loops;
  }
  function smooth(p, iters, eps) {
    const n = p.length; let m = new Array(n);
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; m[i] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    for (let it = 0; it < iters; it++) { const q = new Array(n); for (let i = 0; i < n; i++) { const a = m[(i - 1 + n) % n], b = m[i], c = m[(i + 1) % n]; q[i] = [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; } m = q; }
    return eps > 0 ? rdpClosed(m, eps) : m;
  }
  function rdp(pts, eps) {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
    while (st.length) {
      const [i0, i1] = st.pop(); const a = pts[i0], b = pts[i1]; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9; let idx = -1, md = 0;
      for (let i = i0 + 1; i < i1; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L; if (d > md) { md = d; idx = i; } }
      if (md > eps) { keep[idx] = 1; st.push([i0, idx], [idx, i1]); }
    }
    const o = []; for (let i = 0; i < pts.length; i++) if (keep[i]) o.push(pts[i]); return o;
  }
  function rdpClosed(p, eps) { if (p.length < 8) return p; const h = Math.floor(p.length / 2); const a = rdp(p.slice(0, h + 1), eps), b = rdp(p.slice(h).concat([p[0]]), eps); return a.slice(0, -1).concat(b.slice(0, -1)); }

  return { grid, cx, cy, toGx, toGy, each, maskBy, discs, bandX, empty, count, and, or, sub, maskDraw, polyPath, polyMask, edt, dilate, erode, depth, band, smoothMask, components, fillHoles, splitLargest, pieces, removeSmall, holeCount, bbox, centroid, areaMM, mirrorX, trace, rdp };
})();

const area = l => { let s = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (((a[1] > p[1]) !== (b[1] > p[1])) && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; };
/* 外框和洞分組：[{outer, holes}] */
function nest(loops) {
  const L = loops.filter(l => l.length >= 3).map(l => ({ l, a: Math.abs(area(l)), d: 0, parent: null })).filter(o => o.a > 1e-4).sort((a, b) => b.a - a.a);
  for (let i = 0; i < L.length; i++) for (let j = i - 1; j >= 0; j--) if (inside(L[i].l[0], L[j].l)) { L[i].parent = L[j]; L[i].d = L[j].d + 1; break; }
  const out = []; for (const o of L) if (o.d % 2 === 0) { o.holes = []; out.push(o); }
  for (const o of L) if (o.d % 2 === 1 && o.parent && o.parent.holes) o.parent.holes.push(o.l);
  return out.map(o => ({ outer: o.l, holes: o.holes }));
}
const toPath = loops => loops.map(l => "M" + l.map(p => p[0].toFixed(2) + " " + p[1].toFixed(2)).join("L") + "Z").join("");

export { R, nest, area, toPath };
