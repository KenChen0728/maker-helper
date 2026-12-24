/* 窗邊的房間：真的立體零件＋真的太陽影子。單位是公分。 */
import * as THREE from "./three.module.min.js?v=2026.12.24.15";
import { nest } from "./geo.js?v=2026.12.24.15";
import { THICK, SIZE } from "./part.js?v=2026.12.24.15";

function geometry(part) {
  const shapes = nest(part.loops).map(g => { const s = new THREE.Shape(g.outer.map(p => new THREE.Vector2(p[0], -p[1]))); s.holes = g.holes.map(l => new THREE.Path(l.map(p => new THREE.Vector2(p[0], -p[1])))); return s; });
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: THICK, bevelEnabled: false, curveSegments: 1 }); geo.rotateZ(part.turn); geo.translate(0, 0, -THICK / 2); geo.scale(.1, .1, .1); geo.computeVertexNormals(); return geo;
}
/* 一片或好幾片放進同一個檔；at 是每一片放在板子上的哪裡（公釐） */
export function toSTL(parts, at = [[0, 0]]) {
  const G = [].concat(parts).map(p => geometry(p).attributes.position), n = G.reduce((t, p) => t + p.count / 3, 0), buf = new ArrayBuffer(84 + n * 50), v = new DataView(buf); v.setUint32(80, n, true); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3(); let o = 84;
  G.forEach((p, g) => { const off = { x: at[g][0], y: at[g][1], z: THICK / 2 }; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); q.subVectors(b, a).cross(c.clone().sub(a)).normalize(); for (const w of [q, a, b, c]) for (const k of ["x", "y", "z"]) { v.setFloat32(o, w === q ? w[k] : w[k] * 10 * (k === "z" ? 1 : SIZE) + off[k], true); o += 4; } o += 2; } });
  return buf;
}
/* 一盤幾片都可以：一列一列排在中間，每片留 57 × 62 公釐，16 片剛好放得進 300 公釐的板子 */
export const plate = parts => { const n = parts.length, c = n < 4 ? n : Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / c); return toSTL(parts, parts.map((_, i) => { const r = Math.floor(i / c), k = Math.min(c, n - r * c); return [(i - r * c - (k - 1) / 2) * 57, ((rows - 1) / 2 - r) * 62]; })); };
/* 窗子跟著片數長：放滿了才長一排或一欄 */
export const grid = n => n <= 3 ? [3, 1] : n <= 6 ? [3, 2] : n <= 10 ? [5, 2] : n <= 15 ? [5, 3] : n <= 21 ? [7, 3] : n <= 28 ? [7, 4] : [9, 4];

const PW = 8.8, PH = 11, BAR = 1, EDGE = 1.5, DEEP = 1.5;
const col = h => new THREE.Color(h);
function planks(night) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const x = c.getContext("2d"); x.fillStyle = night ? "#3b434a" : "#cbc1b2"; x.fillRect(0, 0, 1024, 1024); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(${night ? "10,16,22" : "92,74,52"},${.01 + r() * .035})`; x.fillRect(i * 128, 0, 128, 1024); for (let k = 0; k < 46; k++) { x.strokeStyle = `rgba(${night ? "8,14,20" : "88,68,46"},${.02 + r() * .05})`; x.lineWidth = .6 + r() * 1.6; const u = i * 128 + r() * 128; x.beginPath(); x.moveTo(u, 0); x.bezierCurveTo(u + r() * 8 - 4, 340, u + r() * 8 - 4, 680, u + r() * 6 - 3, 1024); x.stroke(); } x.fillStyle = night ? "rgba(6,10,14,.55)" : "rgba(74,56,38,.24)"; x.fillRect(i * 128, 0, 2, 1024); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const K = { wall: "#cdd7d9", sky: ["#c9dadf", "#e6eeee", "#f1f2ec", "#9db4bb", "#7f9aa3"], face: "#c43a2c", glow: "#d0402f", give: .17, side: "#8f2419", cord: "#9a2b21" };
function sky(k) { // 窗外：天空和海
  const c = document.createElement("canvas"); c.width = 8; c.height = 512; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 512); k.forEach((v, i) => g.addColorStop([0, .5, .565, .57, 1][i], v)); x.fillStyle = g; x.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Room {
  constructor(canvas, cols, rows) {
    this.cv = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.scene.background = col(K.wall); this.cam = new THREE.PerspectiveCamera(30, 1, 1, 400); this.items = []; this.az = -24; this.el = 49; this.quick = matchMedia("(prefers-reduced-motion:reduce)").matches;
    this.hemi = new THREE.HemisphereLight("#f1f5f6", "#d8cfc0", 2.72); this.scene.add(this.hemi); this.fill = new THREE.DirectionalLight("#fff6ea", .42); this.fill.position.set(10, 22, 40); this.scene.add(this.fill);
    this.sun = new THREE.DirectionalLight("#ffebc6", 2.35); this.sun.castShadow = true; this.scene.add(this.sun, this.sun.target);
    this.build(cols, rows); this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(canvas); this.fit();
  }
  build(cols, rows) {
    this.cols = cols; this.rows = rows; this.az = cols === 2 ? -15 : -24; if (this.g) this.scene.remove(this.g); const g = this.g = new THREE.Group(); this.scene.add(g); this.items = [];
    const W = this.W = cols * PW + (cols - 1) * BAR + 2 * EDGE, H = this.H = rows * PH + (rows - 1) * BAR + 2 * EDGE, box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const wood = new THREE.MeshLambertMaterial({ color: col("#fffdf6"), emissive: col("#f7f4eb"), emissiveIntensity: .16 }), wall = new THREE.MeshBasicMaterial({ color: col(K.wall) }), BIG = 160, wd = 2.4, zc = .5;
    // y = 0 是桌面
    box(BIG, BIG, wd, 0, H + BIG / 2, zc, wall); box(BIG, H + 1, wd, -W / 2 - BIG / 2, H / 2, zc, wall); box(BIG, H + 1, wd, W / 2 + BIG / 2, H / 2, zc, wall);
    box(W, EDGE, DEEP + .6, 0, EDGE / 2, 0, wood); box(W, EDGE, DEEP + .6, 0, H - EDGE / 2, 0, wood); box(EDGE, H, DEEP + .6, -W / 2 + EDGE / 2, H / 2, 0, wood); box(EDGE, H, DEEP + .6, W / 2 - EDGE / 2, H / 2, 0, wood);
    for (let i = 1; i < cols; i++) box(BAR, H - 2 * EDGE, DEEP, -W / 2 + EDGE + i * PW + (i - .5) * BAR, H / 2, 0, wood);
    for (let i = 1; i < rows; i++) box(W - 2 * EDGE, BAR, DEEP, 0, EDGE + i * PH + (i - .5) * BAR, 0, wood);
    const tex = planks(); tex.repeat.set(5, 5); const table = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshLambertMaterial({ map: tex })); table.rotation.x = -Math.PI / 2; table.position.set(0, 0, 118); table.receiveShadow = true; g.add(table);
    const out = new THREE.Mesh(new THREE.PlaneGeometry(420, 210), new THREE.MeshBasicMaterial({ map: sky(K.sky) })); g.add(out); this.out = out;
    const S = this.sun.shadow, R0 = Math.max(W * .62, H * .8) + (this.lean ? 40 : 11); S.camera.left = S.camera.bottom = -R0; S.camera.right = S.camera.top = R0; S.camera.near = 1; S.camera.far = 220; S.mapSize.set(cols * rows > 2 ? 4096 : 2048, cols * rows > 2 ? 4096 : 2048); S.bias = -.0006; S.normalBias = .02; S.radius = 2.2; S.camera.updateProjectionMatrix(); if (S.map) { S.map.dispose(); S.map = null; }
    this.aim(); this.fit && this.cam && this.fit();
  }
  spot(i) { const c = i % this.cols, r = Math.floor(i / this.cols); return [-this.W / 2 + EDGE + c * (PW + BAR) + PW / 2, this.H - EDGE - r * (PH + BAR)]; }
  /* 把一片窗花掛到第 i 格；layers 可以只印到第幾層 */
  hang(i, part, o) {
    o = o || {}; this.take(i); const [x, top] = this.spot(i), g = new THREE.Group(), rope = 2.2; g.position.set(x, top, 0);
    const m = new THREE.Mesh(geometry(part), [new THREE.MeshLambertMaterial({ color: col(K.face), emissive: col(K.glow), emissiveIntensity: K.give }), new THREE.MeshLambertMaterial({ color: col(K.side) })]); m.castShadow = m.receiveShadow = true; m.position.y = -rope - part.hang / 10; g.add(m);
    const cord = new THREE.MeshLambertMaterial({ color: col(K.cord) }), l = rope - .1, a = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, l, 8), cord); a.position.y = -l / 2; a.castShadow = true; const k = new THREE.Mesh(new THREE.TorusGeometry(.27, .075, 8, 20), cord); k.position.y = -rope + .02; k.rotation.y = Math.PI / 2; k.castShadow = true; g.add(a, k);
    this.g.add(g); this.items[i] = { g, m, t: performance.now(), amp: this.quick || o.still ? 0 : .34, ph: 0 }; this.wake(); return this.items[i];
  }
  take(i) { const o = this.items[i]; if (o) { this.g.remove(o.g); o.m.geometry.dispose(); this.items[i] = null; this.wake(); } }
  aim() { const a = this.az * Math.PI / 180, e = this.el * Math.PI / 180, d = 90, c = this.H * .5; this.sun.target.position.set(0, c, 0); this.sun.position.set(-Math.sin(a) * Math.cos(e) * d, c + Math.sin(e) * d, -Math.cos(a) * Math.cos(e) * d); this.wake(); }
  setSun(az, el) { this.az = Math.max(-46, Math.min(46, az)); this.el = Math.max(34, Math.min(64, el)); this.aim(); }
  async rise() { if (this.quick) return; const az = this.az, el = this.el, t0 = performance.now(); return new Promise(ok => { const f = n => { const t = Math.min(1, (n - t0) / 1500), e = 1 - Math.pow(1 - t, 3); this.setSun(az - 26 * (1 - e), el - 21 * (1 - e)); t < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }); }
  /* lean：窗子靠右，左邊的牆留給字。
     鏡頭水平看出去、畫面往下移（像拍建築用的移軸鏡頭），窗框才會是直的 */
  fit() {
    const b = this.cv.getBoundingClientRect(), w = b.width, h = b.height; if (!w || !h) return; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.setSize(w, h, false);
    const A = w / h, D = this.W * .9 + 46, eye = this.H * .62 + 17, z1 = this.H * (this.rows > 1 ? .68 : .96), low = -(eye * D / (D - z1) - eye), top = this.H + 1.1; // low = 桌上那片光最近的地方，換算到窗子那個平面
    let hh = top - low, ww = Math.max(this.W * (this.cols > 2 ? 1.05 : 1.1), hh * A); if (ww / A > hh) hh = ww / A; if (this.lean && ww < this.W * 1.62) { ww = this.W * 1.62; hh = ww / A; } const right = this.lean ? this.W / 2 + ww * .035 : ww / 2, y1 = top + (hh - (top - low)) * .55, y0 = y1 - hh, n = 1, c = this.cam;
    c.position.set(0, eye, D); c.rotation.set(0, 0, 0); c.updateMatrixWorld(); c.projectionMatrix.makePerspective((right - ww) / D, right / D, (y1 - eye) / D, (y0 - eye) / D, n, 500); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.out.position.set(0, eye + (EDGE + this.H * .16 - eye) * (D + 110) / D + 14.7, -110); this.wake(); // 海平線放在窗子下面約六分之一的地方
  }
  off() { this.ro.disconnect(); this.dead = true; this.r.dispose(); }
  wake() { if (this.dead) return; if (!this.on) { this.on = true; requestAnimationFrame(n => this.tick(n)); } }
  tick(n) { if (this.dead) return; let move = false; for (const o of this.items) if (o && o.amp) { const t = (n - o.t) / 1000, k = Math.exp(-t * .85); if (k < .01) { o.amp = 0; o.g.rotation.z = 0; o.m.rotation.y = 0; } else { move = true; o.g.rotation.z = o.amp * k * Math.cos(t * 4.1); o.m.rotation.y = o.amp * .9 * k * Math.sin(t * 2.3); } } this.r.render(this.scene, this.cam); if (move) requestAnimationFrame(m => this.tick(m)); else this.on = false; }
}
