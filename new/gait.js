/* 走路的模擬：主機下面裝兩個馬達，馬達帶著腳轉。從旁邊看，單位是公釐、公克、秒。
   身體是一整塊，腳照馬達的速度轉；碰到地面的每一點，都有往上撐的力和擋住滑動的摩擦力。
   尺寸照老師 2026-12-24 組的那一台：每個零件插在哪一孔，用照片反推過（robot.js），再用官方零件的孔位算出來。
   馬達中心離主機後面 9 格半，滾球的底比馬達的底低一格，所以屁股一直是球在撐。摩擦力用他的影片對過：每圈往前約 5、最翹約 34 度。
   每一種組法都用另一套物理引擎（MuJoCo）再算過一次，見 walk/check.py。只能比哪一種比較會走，真的走多遠要看桌面。 */
const G = 9810;
export const SPIN = { slow: 200, mid: 400, fast: 600 }; // 馬達每秒轉幾度。影片裡大約 400
export const LEGS = {
  bent: { arms: [[[-16, 0], [32, 0], [48, -16], [48, -32]]], tips: [[48, -32]] },
  short: { arms: [[[-16, 0], [32, 0]]], tips: [[32, 0]] },
  cross: { arms: [[[-32, 0], [32, 0]], [[0, -32], [0, 32]]], tips: [[-32, 0], [32, 0], [0, -32], [0, 32]] },
  wheel: { arms: [], tips: [], wheel: [28, 8] } // 藍色大輪子，半徑 28，故意歪 8（一個孔）
};
/* 塑膠腳、塑膠身體、橡膠、滾球（卡在座子裡，其實是磨著走）、小輪子 */
export const MU = { hard: .15, body: .2, soft: .75, ball: .2, wheels: .04 };
/* 屁股：[前後, 半徑, 底有多高, 摩擦] */
export const TAIL = { ball: [-4, 9.5, -8, MU.ball], wheels: [-4, 12, -8, MU.wheels] };
const SOLE = 4, PAD = 5; // 桿子的半徑、包了橡膠的半徑
/* 身體的零件：[左, 右, 下, 上, 幾克]。原點在主機後面、馬達的底 */
const PARTS = [[0, 88, 24, 56, 200], [16, 88, 0, 24, 120], [104, 128, 32, 56, 30], [-8, 0, 8, 32, 12]];
export const AXLE = [76, 12];

export class Walker {
  /* legs：哪一種腳；shoe：hard 塑膠、soft 腳尖包橡膠；tail：ball 滾球、wheels 小輪子；speed：slow、mid、fast */
  constructor({ legs = "bent", shoe = "hard", tail = "ball", speed = "mid" } = {}) {
    const L = LEGS[legs], [tx, tr, tz, tm] = TAIL[tail]; this.want = SPIN[speed] * Math.PI / 180;
    let M = 0, X = 0, Z = 0; const P = [...PARTS, [tx - tr, tx + tr, tz, tz + 2 * tr, 8]]; for (const [a, b, c, d, m] of P) { M += m; X += m * (a + b) / 2; Z += m * (c + d) / 2; } X /= M; Z /= M;
    let I = 0; for (const [a, b, c, d, m] of P) I += m * (((b - a) ** 2 + (d - c) ** 2) / 12 + ((a + b) / 2 - X) ** 2 + ((c + d) / 2 - Z) ** 2);
    this.M = M; this.I = I; this.c = [X, Z];
    // 會碰到地的點：[x, z, 半徑, 摩擦]。身體的從重心算，腳的從馬達中心算
    this.body = []; for (const [a, b, c, d] of PARTS) for (const p of [[a, c], [b, c], [a, d], [b, d]]) this.body.push([p[0] - X, p[1] - Z, 0, MU.body]); this.body.push([tx - X, tz + tr - Z, tr, tm]);
    const on = shoe === "soft", tip = (x, z) => on && L.tips.some(t => t[0] === x && t[1] === z); this.foot = L.wheel ? [[L.wheel[1], 0, L.wheel[0], MU.soft]] : L.arms.flat().map(([x, z]) => tip(x, z) ? [x, z, PAD, MU.soft] : [x, z, SOLE, MU.hard]); this.a = [AXLE[0] - X, AXLE[1] - Z];
    // 先擺在桌上：最低的那一點剛好碰到
    this.q = 0; this.w = 0; this.v = [0, 0]; this.t = 0; this.th = 0; this.om = 0; this.p = [X, 0]; let low = 1e9; for (const [, z, r] of this.body) low = Math.min(low, z - r); for (const [, z, r] of this.foot) low = Math.min(low, this.a[1] + z - r); this.p[1] = -low;
    this.x0 = X; this.touch = null; this.fell = false; this.J = 5.400e4; // 腳加馬達的慣性（兩支）
  }
  /* 馬達轉了幾圈、身體往前幾公釐 */
  get turns() { return this.q / (2 * Math.PI); }
  get gone() { return this.p[0] - this.x0; }
  step(dt, on = true) {
    const { M, I } = this, cs = Math.cos(this.th), sn = Math.sin(this.th), [px, pz] = this.p, [vx, vz] = this.v; let Fx = 0, Fz = -M * G, T = 0, Tq = 0, best = null, bn = 0;
    const K = 4e7, C = 1.100e5, V = 3; // 地面有多硬、彈不彈、多慢算沒在滑
    const hit = (X, Z, r, mu, ux, uz) => { // 世界座標的圓心、半徑，和那一點自己的速度
      const N = Math.max(0, K * (r - Z) - C * uz); return N ? [-mu * N * Math.max(-1, Math.min(1, ux / V)), N, ux] : null; };
    for (const [bx, bz, r, mu] of this.body) { const X = px + cs * bx - sn * bz, Z = pz + sn * bx + cs * bz; if (Z - r > 0) continue; const rx = X - px, rz = Z - r - pz, h = hit(X, Z, r, mu, vx - this.om * rz, vz + this.om * rx); if (!h) continue; Fx += h[0]; Fz += h[1]; T += rx * h[1] - rz * h[0]; }
    const ax = px + cs * this.a[0] - sn * this.a[1], az = pz + sn * this.a[0] + cs * this.a[1], al = this.th - this.q, ca = Math.cos(al), sa = Math.sin(al), wl = this.om - this.w; // 往前滾是順時針
    for (const [lx, lz, r, mu] of this.foot) { const X = ax + ca * lx - sa * lz, Z = az + sa * lx + ca * lz; if (Z - r > 0) continue; const ex = X - ax, ez = Z - r - az, rx = X - px, rz = Z - r - pz, ux = vx - this.om * (az - pz) - wl * ez, uz = vz + this.om * (ax - px) + wl * ex, h = hit(X, Z, r, mu, ux, uz); if (!h) continue;
      Fx += h[0]; Fz += h[1]; const m = ex * h[1] - ez * h[0]; Tq += m; T += rx * h[1] - rz * h[0] - m; if (h[1] > bn) { bn = h[1]; best = [X, h[2]]; } }
    // 馬達：用力把腳帶到想要的速度，力氣有上限；腳受多少力，身體就反過來受多少
    const top = 3.600e8, kv = 1.200e8, J = this.J, want = on ? this.want : 0; let tau = kv * (want - (this.w - dt * Tq / J) / (1 + dt * kv / J)); tau = Math.max(-top, Math.min(top, tau)); this.w += dt * (tau - Tq) / J; T += tau;
    this.v = [vx + dt * Fx / M, vz + dt * Fz / M]; this.om += dt * T / I; this.p = [px + dt * this.v[0], pz + dt * this.v[1]]; this.th += dt * this.om; this.q += dt * this.w; this.t += dt;
    this.touch = best; if (Math.cos(this.th) < .15) this.fell = true;
  }
  /* 走過 ms 毫秒 */
  run(s, on = true) { const dt = 5e-5; for (let n = Math.round(s / dt); n-- > 0 && !this.fell;) this.step(dt, on); }
}
