/* 兩隻腳走路的年獸（duo）：前面兩隻連桿腳輪流踩，後面兩顆小輪子撐著。1/26 那堂的基本款。
   老師 2026-12-28 說的：以兩隻腳為主、主機不要像用摔的、會空轉的插銷跟固定的插銷顏色不一樣。所以：
   固定的地方用黑色、藍色插銷（有摩擦）。會動的地方有兩種：米色插銷（圓的那頭在圓孔裡會自己轉），或是黑色軸插銷（插銷那頭固定，軸那頭穿過圓孔會自己轉，外面用灰色套筒擋住）。
   零件數照樂高官方的清單（robot.js 的 KIT）：黃色彎棍一箱只有 2 根，所以只拿來當腳；拉膝蓋的用黑色 9 孔直棍，兩頭是圓孔，才需要軸插銷。
   這一種組法是 duo/rock44.py 挑的，用 MuJoCo 走過（duo/duopick2.py、duo/duoplay.py）；孔位、互撞用 duo/check.mjs 檢查。
   座標跟 robot.js 一樣：孔距，馬達中心是原點，x 往前、y 往上、z 往牠的右邊。每一根在第幾層：主機側面 3、固定的棍子 4、腳和直的短棍 5、拉膝蓋的直棍 6、灰色套筒 7。 */
import { KIT, ORDER, ROD, motorFace } from "./robot.js?v=2026.12.30.12";
import { beam } from "./bench.js?v=2026.12.30.12";

const H = ROD.J.h, G = [2, 3], TOE = 8, R = 1.5, TIP = .47, UP = 0; export const AXLE = [-8, -6];
/* 換一孔走走看：膝蓋的米色插銷插在腳的第幾孔（b，從長的那一頭數，0 開始），直棍用第幾孔接膝蓋（r）。cm 是 MuJoCo 算的，轉 5 圈走幾公分（duo/duoplay.py） */
export const WAYS = [
  { id: "one", n: "一開始", b: 6, r: 8, cm: 53, real: 38, p: "膝蓋在腳的第 7 孔，直棍用最下面那一孔。" },
  { id: "pin", n: "腳往下一孔", b: 7, r: 8, cm: 4, real: 18, p: "膝蓋改插腳的第 8 孔，直棍不變。" },
  { id: "two", n: "一起往上", b: 5, r: 7, cm: 48, real: 28, p: "膝蓋插腳的第 6 孔，直棍也往上一孔。" }
];
export const way = id => WAYS.find(w => w.id === id) || WAYS[0];
export const START = { way: "one", eye: "no" };
export const far = S => way(S.way).cm;
/* 真的在桌上量的（老師 2026-12-28）：37.5、38.5，18，28.5。螢幕上的年獸跟著真的走，用這個 */
export const real = S => way(S.way).real;
export const WHY = { one: "圈扁扁長長的：踩著往後推很長一段，就走得遠。", pin: "只差一孔，圈就歪掉了，腳推不到地，在原地踏步。", two: "兩邊一起往上一孔，圈幾乎沒變，所以走得差不多遠。" };
export const HOLE = { ask: "三種插法，先猜哪一種走最遠。", now: w => `腳 ${w.b + 1}，直棍 ${w.r + 1}`, look: [], sides: "左右都要換" };

/* 組裝和「站好了」的時候，兩邊的曲柄都在最前面（UP＝0）：兩隻腳都踩在前面，主機才不會往前趴。四種起始姿勢 duo/duoplay.py 都試過，走得動 */
/* 曲柄轉到 t（弧度，往前走的時候越來越小）：腳的每一孔、膝蓋、短棍在哪 */
export function pose(t, S = START) {
  const { b, r: dist } = way(S.way), m = Math.hypot(...H[b]), cx = Math.cos(t), cy = Math.sin(t), dx = G[0] - cx, dy = G[1] - cy, D = Math.hypot(dx, dy), q = (m * m - dist * dist + D * D) / (2 * D), h = Math.sqrt(Math.max(0, m * m - q * q)), jx = cx + q * dx / D + h * dy / D, jy = cy + q * dy / D - h * dx / D, leg = Math.atan2(jy - cy, jx - cx) - Math.atan2(-H[b][1], H[b][0]), rod = Math.atan2(jy - G[1], jx - G[0]);
  const put = (p, o, a, f) => { const c = Math.cos(a), s = Math.sin(a), y = p[1] * f; return [o[0] + c * p[0] - s * y, o[1] + s * p[0] + c * y]; }; return { C: [cx, cy], J: [jx, jy], leg, rod, L: H.map(p => put(p, [cx, cy], leg, -1)), K: ROD[9].h.map(p => put(p, G, rod, 1)) };
}
/* 站在桌上：兩顆輪子和比較低的那隻腳碰到桌面。算身體斜幾度、離桌面多高、踩著的腳在哪 */
const N = 72, gaits = new Map(); export const gait = (S = START) => {
  if (gaits.has(S.way)) return gaits.get(S.way); const P = Array.from({ length: N }, (_, i) => pose(UP - i * 2 * Math.PI / N, S)), at = i => { const f = [P[i % N], P[(i + N / 2) % N]].map(p => { const [x, y] = p.L[TOE], u = x - AXLE[0], v = y - AXLE[1], d = Math.hypot(u, v); return Math.atan2(v, u) - Math.asin((TIP - R) / d); }), k = f[0] <= f[1] ? 0 : 1, a = f[k], [x, y] = P[(i + k * N / 2) % N].L[TOE]; return { k, a, s: x * Math.cos(a) + y * Math.sin(a), z: -(-AXLE[0] * Math.sin(a) + AXLE[1] * Math.cos(a) - R) }; };
  const A = P.map((_, i) => at(i)), X = [0]; for (let i = 0; i < N; i++) { const a = A[i], b = A[(i + 1) % N], p = P[(i + a.k * N / 2) % N].L[TOE], q = P[(i + 1 + a.k * N / 2) % N].L[TOE]; X.push(X[i] + (p[0] * Math.cos(a.a) + p[1] * Math.sin(a.a)) - (q[0] * Math.cos(b.a) + q[1] * Math.sin(b.a))); }
  const g = { P, A, X, per: X[N] }; gaits.set(S.way, g); return g;
};

/* ---------- 所有的零件 ---------- link：跟著腳動的，位置由 pose 算 */
export function solids(S = START, wire = true) {
  const L = [], put = (id, o) => L.push({ id, ...o }), both = f => { for (const s of [1, -1]) f(s, s > 0 ? "R" : "L"); }, pin = (id, c, dir, at, out, o = {}) => put(id, { k: "pin", c, dir, at, out, ...o }), T = 4.6, F = 5.4, B = way(S.way).b, p = pose(UP, S), move = (id, who, s, o) => put(id, { link: who, s, at: [0, 0, 0], ...o });
  put("hub", { k: "hub", at: [0, 0, 0], out: [0, T, 0] });
  both((s, n) => { put("motor" + n, { k: "motor", s, at: [0, 0, 0], out: [0, -.6, 0] }); [[1, 1], [1, 3], [-7, 3]].forEach(([x, z], i) => pin("mp" + i + n, "b2", "y", [x, 1.5, z * s], [0, 1.6, 0])); });
  /* 固定的兩根棍子（第 4 層）和臉的框 */
  both((s, n) => { for (const [i, x, y] of [[0, 0, 2], [1, -2, 2], [2, 0, 4]]) pin("hp" + i + n, "b2", "z", [x, y, 3.5 * s], [0, T, 1.3 * s]); put("low" + n, { k: "rod", c: "5", at: [-2, 2, 4 * s], dir: "z", out: [0, T, 2.8 * s] }); put("high" + n, { k: "rod", c: "3", at: [0, 4, 4 * s], dir: "z", out: [0, T + .6, 2.8 * s] }); });
  put("frame", { k: "frame", at: [2, 4, 0], out: [4.6, F, 0], from: [7, 0, 0] });
  both((s, n) => { pin("fa" + n, "b3", "z", [2, 2, 4 * s], [2.4, T, 4.6 * s]); pin("fb" + n, "b3", "z", [2, 4, 4 * s], [2.4, T, 4.6 * s]); put("post" + n, { k: "rod", c: "3", at: [2, 2, 5 * s], dir: "z", up: true, out: [2.4, T, 6.6 * s] }); });
  both((s, n) => pin("np" + n, "b2", "x", [2.5, -1, s], [6.4, F - 1, 0])); put("nose", { k: "nose", at: [2.5, -1, 0], out: [8.4, F - 1, 0] });
  /* 後面：直的 11 孔棍和小輪子 */
  both((s, n) => { for (const [i, y] of [[0, 4], [1, 2]]) pin("wp" + i + n, "b2", "z", [-8, y, 3.5 * s], [-1.6, T, 1.3 * s]); put("wrod" + n, { k: "rod", c: "11", at: [-8, -6, 4 * s], dir: "z", up: true, out: [-1.6, T - 1.4, 2.8 * s] }); pin("ax" + n, "tan", "z", [-8, -6, 4.5 * s], [-1.6, T - 1.4, 4.4 * s], { flip: s < 0 }); put("small" + n, { k: "small", at: [-8, -6, 5 * s], out: [-1.6, T - 1.4, 6 * s] }); });
  /* 腳：曲柄、腳、膝蓋、支點、拉膝蓋的直棍、擋住它的套筒 */
  both((s, n) => { const flip = s < 0; move("crank" + n, "crank", s, { k: "pin", c: "tan", dir: "z", z: 4.5, flip, out: [0, -.6, 1.8 * s] }); move("leg" + n, "leg", s, { k: "rod", c: "J", dir: "z", z: 5, f: -1, out: [0, -1.6, 4 * s] }); move("knee" + n, "knee", s, { k: "pin", c: "ap", dir: "z", z: 5.5, flip, out: [0, -1.6, 6 * s] }); move("pivot" + n, "pivot", s, { k: "pin", c: "ap", dir: "z", z: 5.5, flip, out: [2.4, T, 8.4 * s] }); move("rod" + n, "rod", s, { k: "rod", c: "9", dir: "z", z: 6, out: [2.4, 1, 9.6 * s] }); move("bk" + n, "knee", s, { k: "bush", dir: "z", z: 7, out: [0, -1.6, 11 * s] }); move("bp" + n, "pivot", s, { k: "bush", dir: "z", z: 7, out: [2.4, T, 12.4 * s] }); });
  both((s, n) => { pin("ha" + n, "b2", "x", [2.5, 7, 3 * s], [6.4, F + 1.6, 0]); pin("hb" + n, "b2", "x", [2.5, 9, 3 * s], [6.4, F + 1.6, 0]); put("horn" + n, { k: "rod", c: "L", at: [3, 6, 3 * s], dir: "x", horn: s, out: [8, F + 2.2, 1.2 * s] }); });
  if (S.eye === "yes") { both((s, n) => pin("es" + n, "b2", "x", [2.5, 3, 3 * s], [6.4, F, 0])); put("eye", { k: "eye", at: [3, 3, 0], out: [9, F, 0] }); }
  if (wire) { for (const [n, s] of [["R", 1], ["L", -1]]) put("wire" + n, { k: "wire", from: "motor", port: -6, s, at: [0, 0, 0], out: [0, 0, 0] }); const face = (id, y, s) => put(id, { k: "wire", port: [-2, s], path: [[2.5, y + .6, 0], [2.1, y + 1.6, 0], [2, 4.4, .2 * s], [2.1, 5.8, .7 * s], [1.4, 6.8, 2.2 * s], [-.6, 7, 4.4 * s], [-1.8, 6.5, 5.3 * s], [-2, 5.600, 5.2 * s], [-2, 4.900, 4.400 * s]], at: [0, 0, 0], out: [0, 0, 0] }); face("wireN", -1, 1); if (S.eye === "yes") put("wireE", { k: "wire", port: [-2, -1], path: [[2.6, 3.700, 0], [2.1, 4.600, -.2], [2, 5.800, -.9], [1.4, 6.900, -2.600], [-.6, 7, -4.600], [-1.800, 6.500, -5.300], [-2, 5.600, -5.200], [-2, 4.900, -4.400]], at: [0, 0, 0], out: [0, 0, 0] }); }
  return L;
}
/* 跟著腳動的那幾個，曲柄在 t 的時候放在哪、轉幾度 */
export const place = (o, p) => { const z = o.z * o.s; return { crank: [[...p.C, z], 0], leg: [[...p.C, z], p.leg], knee: [[...p.J, z], p.leg], pivot: [[...G, z], 0], rod: [[...G, z], p.rod] }[o.link]; };

/* ---------- 一步一步 ---------- 欄位跟 four.js 一樣 */
const RL = L => L.flatMap(k => [k + "R", k + "L"]), M = (at, t) => ({ at, t }), P0 = pose(UP), knee = (S = START, z = 6.7) => { const p = pose(UP, S); return [p.J[0], p.J[1], z]; };
export function steps() {
  return [
    { h: "先把零件找齊", b: "照清單拿出來，放在盒蓋裡。", p: "照清單拿出來，放在盒蓋裡。黑色短插銷、藍色插銷緊緊的，用在固定的地方；米色插銷和十字的軸會自己轉，用在會動的地方。", add: [], all: true, see: [-34, 12, 1.2], say: "今天要蓋一隻會自己走的年獸。拿一根黑色、一根米色，各插進棍子的洞轉轉看，哪一根比較好轉？", care: "米色插銷一頭圓、一頭十字；黑色軸插銷一頭短短圓圓的、一頭是長長的十字。先讓大家都摸到。" },
    { h: "主機翻過來，插 6 根黑色短插銷", b: "最前面一排插 4 根，從後面數第 2 排兩邊各 1 根。", p: "有大圓按鈕的那一頭是前面，先在那一頭貼一小段紙膠帶，再翻過來。最前面一排 4 個洞都插；從後面數來第 2 排只有左右兩個洞，也都插。", add: ["hub", ...RL(["mp0", "mp1", "mp2"])], take: [["hub", 1], ["b2", 6]], mark: [M([1, 1.5, -3], "最前面一排，4 根"), M([-7, 1.5, 3], "從後面數第 2 排，左右各 1 根"), M([1.5, 3.5, 0], "這一頭是前面")], see: [-38, -48, .8], lay: "hub", say: "先看主機正面，大圓按鈕那一頭是前面，貼一小段紙膠帶做記號。再翻過來，肚子朝上。", care: "插銷沒壓到底，馬達就裝不平。" },
    { h: "壓上兩顆馬達", b: "圓盤朝外面、在前面，用力壓到底。", p: "馬達平的那一面有 6 個洞，用 3 個對準插銷：圓盤那一頭 2 個，尾巴那一頭靠外面的 1 個。圓盤朝外面、在前面，用力壓到底。", add: RL(["motor"]), take: [["motor", 2]], pic: motorFace([[1, 1], [1, 3], [-7, 3]]), mark: [M([0, -2.6, 4.6], "圓盤朝外"), M([1, 1.5, 2], "圓盤這一頭的 2 個洞"), M([-7, 1.5, 3], "尾巴這一頭，靠外面的 1 個洞")], see: [-42, -34, .84], lay: "motor", say: "先不要壓，擺好給隔壁看：兩個圓盤都朝外面、都在前面。對了才壓。", care: "最常裝反的一步：圓盤朝裡面，或一顆在前、一顆在後。" },
    { h: "兩邊各裝兩根棍子", b: "翻回正面。桃紅棍子在下面，黃色棍子在上面，都往前伸。", p: "翻回正面。主機側面最前面一排直的洞，最上面、最下面各插 1 根短插銷；最下面一排往後第 2 個洞再插 1 根。桃紅 5 孔棍從後面數第 1、第 3 孔，壓在下面兩根；黃色 3 孔棍用最後面那一孔，壓在上面。左右一樣。", add: RL(["hp0", "hp1", "hp2", "low", "high"]), take: [["5", 2], ["3", 2], ["b2", 6]], mark: [M([-2, 2, 4.6], "桃紅第 1 孔"), M([0, 2, 4.6], "桃紅第 3 孔"), M([0, 4, 4.6], "黃色最後面那一孔")], see: [-26, 12, .84], say: "左邊跟右邊一模一樣，像照鏡子，一個人做一邊。兩根棍子都要往前面伸出來。", care: "黃色那一根現在會晃，等一下就固定了。" },
    { h: "裝上臉的框", b: "藍色長插銷穿過棍子，插進框裡，兩邊夾住。", p: "黃色 3 孔棍的頭尾兩孔，各插 1 根藍色長插銷，露出兩格。桃紅色方框直的放在兩邊棍子中間；藍色插銷穿過剛剛那兩根棍子最前面的孔，插進框的側面，從下面數第 2、第 3 個洞。左右都要。", add: ["frame", ...RL(["fa", "fb", "post"])], take: [["frame", 1], ["3", 2], ["b3", 4]], mark: [M([2, 2, 5.6], "框的第 2 個洞"), M([2, 4, 5.6], "框的第 3 個洞"), M([2, 3, 5.6], "中間這一孔先空著")], see: [-40, 12, .94], say: "一個人扶著框，另一個人從旁邊插。藍色插銷長長的，一次穿過三層。", care: "黃色棍子中間那一孔要空著，等一下腳要用。" },
    { h: "裝上眼睛", b: "插在框最下面那一條，白色朝前面。", p: "框最下面那一條，中間兩個洞插黑色短插銷。顏色感測器背後有兩個洞，壓上去。白色那一面朝前面。", add: [...RL(["np"]), "nose"], take: [["nose", 1], ["b2", 2]], mark: [M([3, -1, 1], "中間兩個洞"), M([5.6, -1, 0], "白色朝前")], see: [-52, 6, .86], say: "這是牠的眼睛，會認顏色。等一下牠看到紅色就會逃。", care: "線從後面往上，穿過框的中間。" },
    { h: "後面裝兩根長棍", b: "主機最後面那一排，最上面和最下面。長的朝下。", p: "主機側面最後面那一排直的洞，最上面、最下面各插 1 根短插銷，中間空著。桃紅 11 孔棍直直的，用最上面的第 1、第 3 孔壓上去，長的那一頭朝下。左右一樣。", add: RL(["wp0", "wp1", "wrod"]), take: [["11", 2], ["b2", 4]], mark: [M([-8, 4, 4.6], "第 1 孔"), M([-8, 2, 4.6], "第 3 孔")], see: [24, 8, .96], say: "後面沒有腳，等一下用輪子撐著。兩根長棍要一樣長、一樣直。", care: "棍子最上面那一孔要用到，不要往下移，不然屁股會太高。" },
    { h: "裝上小輪子", b: "先套好輪胎。米色插銷：圓的插棍子，十字的插輪子。", p: "米色插銷圓的那一頭，插進長棍最下面的洞；十字那一頭露在外面，套上小輪子。白色輪框要先套上黑色輪胎。撥一下，要很好轉。", add: RL(["ax", "small"]), take: [["small", 2], ["tan", 2]], mark: [M([-8, -6, 5.6], "最下面的洞")], see: [24, 8, .86], say: "米色插銷第一次出場：圓的那一頭會轉，十字那一頭咬住輪子。撥一下，誰的轉最久？", care: "找不到輪胎，就換成黑色有六個大洞的皮帶輪，一樣大。左右要用同一種。" },
    { h: "圓盤插米色插銷", b: "插黑線穿過的那個洞，十字那一頭朝外。", p: "圓盤上有一條黑線，穿過其中一個洞。米色插銷圓的那一頭，就插那個洞，十字那一頭露在外面。再用手轉到最前面，圓盤側邊的黑點會對齊馬達的小圓圈。左右都一樣。", add: RL(["crank"]), keep: RL(["motor"]), take: [["tan", 2]], mark: [M([1, 0, 5.4], "黑線這個洞，十字朝外"), M([1.47, -.5, 3.55], "黑點對齊小圓圈")], see: [-44, 9, .36], at3: [.8, .2, 3.8], say: "圓盤有四個洞，只有一個洞旁邊有黑線，找到了嗎？米色插銷就插那一個。插好轉到靠近臉的那一邊，黑點會對著小圓圈。", care: "插到沒有黑線的洞，等一下腳會停在別的地方。十字那一頭插不進圓盤。" },
    { h: "掛上兩隻腳", b: "長的那一頭套進十字，彎的那一頭是腳尖，朝後面。", p: "黃色彎棍，長的那一頭最旁邊是十字孔，套進圓盤上的米色插銷。彎的那一頭是腳尖，朝下、往後面彎。左右各一隻。", add: RL(["leg"]), take: [["J", 2]], mark: [M([1, 0, 5.6], "十字孔，第 1 孔"), M([P0.L[8][0], P0.L[8][1], 5.6], "腳尖，往後面彎")], see: [-22, 8, .96], say: "棍子兩頭的洞是十字的，跟插銷的十字對起來。一個人做右邊，一個人做左邊，像照鏡子。", care: "腳尖往後面彎，不是往前面。兩邊要一樣。" },
    { h: "插 4 根黑色軸插銷", b: "圓的那一頭插進去，長長的十字朝外。", p: "圓的那一頭插進去，長長的十字露在外面，兩個地方：腳的第 7 孔（從上面數，就是彎角那一孔），和框旁邊那根直的黃色棍子正中間那一孔。左右一樣。", add: RL(["knee", "pivot"]), take: [["ap", 4]], mark: [M([G[0], G[1], 7.4], "直的黃色棍子，正中間"), M(knee(START, 7.4), "腳的第 7 孔，彎角那裡")], see: [-22, 8, .9], say: "從上面往下數：一、二、三、四、五、六、七，剛好是彎角。十字那一頭朝外面。", care: "不要拿成米色的：這個十字比較長，要穿過一根棍子，外面還要套東西。" },
    { h: "套上直棍，用套筒擋住", b: "黑色 9 孔棍，頭尾兩個洞套進軸，外面塞灰色套筒。", p: "黑色 9 孔棍，最上面那一孔套上面的軸，最下面那一孔套膝蓋的軸。外面再各塞 1 個灰色套筒，不要塞到很緊，直棍要能晃動。左右一樣。", add: RL(["rod", "bp", "bk"]), take: [["9", 2], ["bush", 4]], mark: [M([G[0], G[1], 7.6], "第 1 孔，外面塞套筒"), M(knee(START, 7.6), "最下面那一孔，也塞套筒")], see: [-22, 8, .9], say: "十字的軸穿過圓圓的洞，會自己轉。直棍拉住膝蓋，馬達轉圈圈，腳就會往前跨。", care: "套筒塞太緊，腳會卡卡的；沒有套筒，走一走直棍就掉下來。" },
    { h: "裝上兩支角", b: "短的那一邊朝外面，在最上面。", p: "框的左右兩邊，正面最上面的洞和往下數第 2 個洞，各插 1 根黑色短插銷。藍色 L 形棍直的壓上去，短的那一邊在上面、朝外面。", add: RL(["ha", "hb", "horn"]), take: [["L", 2], ["b2", 4]], mark: [M([3.5, 9, 3], "最上面的洞"), M([3.5, 7, 3], "往下第 2 個洞")], see: [-56, 6, 1.24], say: "年獸頭上有角。兩支要往外面，不是往中間。", care: "這一步是裝飾，來不及可以先跳過，牠一樣會走。" },
    { h: "插線", b: "右邊的線插右邊，左邊的插左邊，不要碰到腳。", p: "右邊馬達的線插主機右邊的洞，左邊的插左邊，一邊有三個洞，哪一個都可以。線從後面繞到主機上面，不要碰到腳和輪子。眼睛的線穿過框，插在剩下空的洞。", add: ["wireR", "wireL", "wireN"], mark: [M([-10.2, 5, 5], "右邊馬達的線，插右邊"), M([2.1, 5.8, .7], "眼睛的線，從框中間穿過來")], see: [-38, 26, 1.2], say: "右邊的線插右邊，左邊的插左邊，插第幾個都可以，電腦會自己找。", care: "線垂下來會被腳捲進去。太長就用橡皮筋綁一下。" },
    { h: "站起來看看", b: "兩隻腳、兩顆輪子都碰到桌子，就對了。", p: "兩隻腳和後面兩顆輪子都碰到桌子，就對了。抓著一隻腳慢慢轉一圈，兩邊都試，會很好轉。卡卡的，就把灰色套筒往外拉一點點。", add: [], go: true, see: [-30, 8, 1.2], say: "放在桌上，看牠站得穩不穩。用手慢慢轉，不會卡到就舉手。好了的先去幫隔壁。", care: "轉起來很緊，多半是套筒塞太緊，或圓盤那裡用到黑色短插銷。" }
  ];
}
/* ---------- 換 ---------- */
const KEY = ["way", "eye"];
/* 旁邊看的那一台，跑道要用的 */
export const whole = (S = START) => ({ S });
export const same = (a, b) => KEY.every(k => a[k] === b[k]);
export function plan(from, to) {
  const L = []; let at = { ...START, ...from };
  if (at.way !== to.way) { const now = { ...at, way: to.way }, a = way(at.way), b = way(to.way), k = RL(["bk", "rod", "bp", ...(a.b === b.b ? [] : ["knee"])]), up = b.r === 8 ? "最下面那一孔" : `第 ${b.r + 1} 孔`;
    L.push({ k: "way", from: at, now, S: at, steps: [{ h: "先把直棍拿下來", p: `灰色套筒拔掉，黑色直棍往外拿。${a.b === b.b ? "" : "膝蓋那根軸插銷也拔出來，"}上面那根軸插銷不用拆。兩邊都一樣。`, off: k, see: [-22, 8, .92], say: "套筒先放在盒蓋裡，等一下還要用。" }] });
    L.push({ k: "way", from: at, now, S: now, steps: [{ h: "換一孔再裝回去", p: `${a.b === b.b ? "" : `膝蓋的軸插銷改插腳的第 ${b.b + 1} 孔，從上面數下來。`}黑色直棍最上面那一孔套上面的軸，${up}套膝蓋的軸，外面塞回灰色套筒。左右都要換。`, add: k, take: [["9", 2], ["bush", 4], ...(a.b === b.b ? [] : [["ap", 2]])], mark: [M(knee(now, 7.6), `腳的第 ${b.b + 1} 孔、直棍的第 ${b.r + 1} 孔`)], see: [-22, 8, .92], say: "左右都要換，漏一邊就會走歪。" }] }); at = now; }
  if (at.eye !== to.eye) { const now = { ...at, eye: to.eye }, yes = to.eye === "yes"; L.push({ k: "eye", from: at, now, S: yes ? now : at, steps: [yes ? { h: "耳朵壓在框上", p: "框的左右兩邊，從下面數第 3 個洞，正面各插 1 根黑色短插銷。距離感測器背後有兩個洞，圓圓的兩顆朝前面，壓上去。線穿過框，插在左邊空的洞。", add: [...RL(["es"]), "eye", "wireE"], take: [["eye", 1], ["b2", 2]], mark: [M([3, 3, 3], "從下面數第 3 個洞")], see: [-54, 9, .95], say: "這是牠的耳朵，跟蝙蝠一樣聽回音，量前面多遠有東西。裝在眼睛上面，腳碰不到。" } : { h: "拿掉耳朵", p: "往前拔就下來了，兩根短插銷也拔掉。", off: ["eye", ...RL(["es"]), "wireE"], see: [-54, 9, .95] }] }); at = now; }
  for (const p of L) { const S = p.steps, plus = new Set(S.flatMap(x => x.add || [])); p.duo = view(p.S); S.had = new Set(solids(p.S).map(o => o.id).filter(i => !plus.has(i))); }
  return L;
}
/* ---------- 清單 ---------- */
const kind = o => o.k === "pin" || o.k === "rod" ? o.c : o.k;
export function count(S = START) { const n = {}; for (const o of solids(S, false)) n[kind(o)] = (n[kind(o)] || 0) + 1; return ORDER.filter(k => n[k]).map(k => ({ k, c: n[k], n: KIT[k][0], q: KIT[k][1] })); }
export const lack = S => count(S).filter(p => p.c > p.q);
export const tags = S => { const n = {}; for (const o of solids(S, false)) { const t = KIT[kind(o)][0]; if (o.id.endsWith("L") || Object.values(n).includes(t)) continue; n[o.id] = t; } return n; };
/* 立體圖要畫哪一台 */
export const view = (S = START) => ({ L: solids(S), S });
export const mount = (b, v) => b.load(v.L, { angle: UP, low: Math.min(...[P0, pose(Math.PI)].map(p => p.L[TOE][1])) - TIP, pose: t => pose(t, v.S), place, gait: gait(v.S), mid: [-2.6, 1.4] });
export const FILM = { file: "kit2.webp", n: 15 };
/* 一隻腳和拉住膝蓋的直棍，哪一孔接哪一孔（小圖） */
const BOX = WAYS.map(w => pose(UP, { way: w.id })).flatMap(p => [...p.L, ...p.K]).reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], -y), Math.max(b[2], x), Math.max(b[3], -y)], [9, 9, -9, -9]);
export const joint = w => { const p = pose(UP, { way: w.id }); return `<svg viewBox="${(BOX[0] - .6).toFixed(2)} ${(BOX[1] - .6).toFixed(2)} ${(BOX[2] - BOX[0] + 1.2).toFixed(2)} ${(BOX[3] - BOX[1] + 1.2).toFixed(2)}" aria-hidden="true">${beam(p.K, "#1b2329")}${beam(p.L, "#e6b63d", [0, 8])}<circle cx="${p.J[0]}" cy="${-p.J[1]}" r=".62" fill="none" stroke="#c1392d" stroke-width=".34"/></svg>`; };
