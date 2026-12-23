/* 樂高的 Hopper：照官方說明書最後一頁的樣子畫（白主機、黃外框、兩顆藍馬達、黑色彎腳、兩顆圓眼睛）。
   x 從前到後、y 從近的這邊到遠的那邊、z 往上，單位公釐，再斜斜投影到畫面上。
   腳繞著馬達轉，身體多高是算出來的：腳碰到地就把身體頂起來，所以是一跳一跳的，腳換長一點，跳得就高一點。 */
const P = (x, y, z) => [x * .94 - y * .535, -x * .35 - y * .47 - z], f = n => n.toFixed(1), poly = A => "M" + A.map(p => f(p[0]) + " " + f(p[1])).join("L") + "Z", fill = (A, c) => `<path d="${poly(A)}" fill="${c}"/>`;
/* 一塊積木，看得到三面：上面、近的側面、前面 */
const cube = (a, b, c, d, e, g, [top, side, front]) => fill([P(a, c, e), P(a, d, e), P(a, d, g), P(a, c, g)], front) + fill([P(a, c, e), P(b, c, e), P(b, c, g), P(a, c, g)], side) + fill([P(a, c, g), P(b, c, g), P(b, d, g), P(a, d, g)], top);
/* 側面上的圓、前面上的圓 */
const ring = (x, y, z, r, n = 26) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
const coin = (x, y, z, r, n = 24) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
/* 腳：一串點，像有孔的樑。每一種腳都從馬達的中心往外接 */
export const FEET = { bent: { name: "彎的", p: [[24, 5], [0, -3], [-17, -32], [-11, -40]] }, long: { name: "長的", p: [[12, 0], [0, -4], [0, -58]] }, short: { name: "短的", p: [[14, 0], [0, -2], [0, -26]] }, cross: { name: "四隻的", p: [[0, -34], [0, 34]], q: [[-34, 0], [34, 0]] } };
const turn = (p, t) => { const c = Math.cos(t), s = Math.sin(t); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }, R = 4.6, AX = 15, AZ = 27, LOW = 13;
const parts = k => [FEET[k].p, FEET[k].q].filter(Boolean);
/* 腳轉到 t 的時候，馬達中心離地多高 */
export const lift = (t, k = "bent") => Math.max(LOW, ...parts(k).flat().map(p => R - turn(p, t)[1]));
/* 哪一隻腳正踩著地、踩在哪（n 指定看哪一點）；身體趴著就沒有 */
export const foot = (t, k = "bent", n) => { const A = parts(k).flat().map(p => turn(p, t)); if (n !== undefined) return [A[n][0], n]; let i = 0; A.forEach((p, j) => { if (p[1] < A[i][1]) i = j; }); return R - A[i][1] > LOW ? [A[i][0], i] : null; };
const Y = "#e6b63d", bone = ["#efeadc", "#cfcabb", "#dcd7c8"], yel = [Y, "#cf9f2d", "#dcac34"], blue = ["#7fb7c6", "#5e9db0", "#6ba9bb"];
function leg(y, t, k) {
  const A = parts(k).map(L => L.map(p => { const q = turn(p, t); return [AX + q[0], AZ + q[1]]; })), line = (L, yy) => L.map((p, i) => (i ? "L" : "M") + P(p[0], yy, p[1]).map(f).join(" ")).join(""), st = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${R * 1.9}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let s = ""; for (const L of A) s += [0, 2, 4, 6].map(i => st(line(L, y - i), "#14181b")).join("") + st(line(L, y - 8), "#343b40"); for (const L of A) for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); for (let j = i ? 1 : 0; j <= n; j++) { const q = P(a[0] + (b[0] - a[0]) * j / n, y - 8, a[1] + (b[1] - a[1]) * j / n); s += `<ellipse cx="${f(q[0])}" cy="${f(q[1])}" rx="2" ry="2.2" fill="#11161a"/>`; } } return s;
}
const eye = y => cube(-9, 0, y, y + 17, 37, 70, yel) + fill(coin(-10, y + 8.5, 54, 8.6), "#bdb8a8") + fill(coin(-12, y + 8.5, 54, 8.2), "#f6f2e7") + fill(coin(-12.4, y + 8.5, 54, 3.8), "#1b2329") + fill(coin(-12.8, y + 7, 55.8, 1.2, 10), "#f6f2e7");
const cord = (d, w = 5) => `<path d="${d}" fill="none" stroke="#c2bdad" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f3efe3" stroke-width="${w - 1.4}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#d5d0c1" stroke-width=".7"/>`;
/* t 是腳轉到哪；畫好的身體已經抬到該有的高度，地面在 y = 0 那條線 */
export function hopper(t = 0, k = "bent") {
  const up = lift(t, k) - AZ, at = (x, y, z) => P(x, y, z).map(f).join(" "), motor = y => cube(34, 66, y, y + 19, 14, 40, blue) + cube(0, 34, y, y + 19, 14, 40, bone);
  const holes = [[10, 62], [10, 54], [10, 46], [78, 62], [78, 54], [22, 46], [66, 46]].map(([x, z]) => fill(ring(x, -.2, z, 2.9, 14), "#8a6717")).join("");
  return `<g transform="translate(0 ${f(-up)})">` + leg(68, t, k) + cord(`M${at(66, 57, 66)}C${at(74, 84, 96)} ${at(118, 60, 92)} ${at(100, 34, 58)}`)
    + motor(37) + motor(0) + cube(0, 88, 0, 56, 40, 64, yel) + holes + cube(0, 88, 0, 56, 64, 72, bone)
    + [[7, 7], [81, 7], [7, 49], [81, 49]].map(([x, y]) => { const q = P(x, y, 72); return `<ellipse cx="${f(q[0])}" cy="${f(q[1])}" rx="3.4" ry="2.2" fill="#c9c4b4"/>`; }).join("") + (() => { const q = P(66, 28, 72); return `<ellipse cx="${f(q[0])}" cy="${f(q[1])}" rx="8.6" ry="5.4" fill="#cfcabb"/><ellipse cx="${f(q[0])}" cy="${f(q[1] - .6)}" rx="6.6" ry="4.1" fill="#fbf8ef"/>`; })() + [26, 42, 58].map(x => fill([P(x, -.3, 58), P(x + 9, -.3, 58), P(x + 9, -.3, 63), P(x, -.3, 63)], "#454b4f")).join("")
    + cord(`M${at(62, -1, 60)}C${at(60, -26, 34)} ${at(106, -34, 30)} ${at(88, -1, 50)}`) + eye(35) + eye(4) + fill(ring(AX, -1, AZ, 12), "#4a8496") + fill(ring(AX, -3, AZ, 11.4), blue[0]) + fill(ring(AX, -3.2, AZ, 5), "#4a8496") + leg(-4, t, k) + "</g>";
}
export const BOX = "-66 -148 186 162"; // 站著時整隻都在這個框裡
