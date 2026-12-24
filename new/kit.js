/* 照著組：把一台走路機拆成一步一步，每一步要拿什麼、插在第幾孔。全部從設計算出來，換了孔，步驟跟著換。
   座標跟 linkage.js 一樣（孔距，馬達中心是原點，x 往前、y 往上），多一個 z：往機器人的右邊是正的。
   樂高的規矩：短插銷剛好穿兩層、長插銷穿三層，所以每一根在第幾層都要算好。 */
import { BEAM, STUFF, pose, rodOf, layer, bolts, plugs } from "./linkage.js?v=2026.12.24.12";

const isX = (d, k) => (BEAM[d.leg].x || []).includes(k);
/* 所有的零件：棍子放在哪一層、插銷從第幾層穿到第幾層。s＝1 右邊、-1 左邊 */
export function solids(d) {
  const L = layer(d), rod = rodOf(d), S = [{ id: "hub", k: "hub" }]; for (const s of [1, -1]) {
    const n = s > 0 ? "R" : "L", put = (id, o) => S.push({ id: id + n, s, ...o }), pin = (id, c, x, y, a, b, on = "") => put(id, { k: "pin", c, x, y, z: [a - .5, b + .5], on });
    put("motor", { k: "motor" }); for (const [i, [x, w]] of [[1, 3], [-7, 3], [-7, 1]].entries()) put("mp" + i, { k: "pin", c: "b2", x, w, y: [.5, 2.5] });
    put("rail", { k: "beam", c: "15", z: L.rail, at: [-7, d.gy] }); bolts(d).forEach((x, i) => pin("bolt" + i, "b2", x, d.gy, 3, 4));
    if (d.r === 2) { put("arm", { k: "beam", c: "5", z: L.arm, on: "disc" }); pin("am0", "b2", 1, 0, 4, 5, "disc"); pin("am1", "b2", -1, 0, 4, 5, "disc"); }
    pin("crank", "b3", d.r, 0, d.r === 1 ? 4 : 5, L.rl, "disc"); pin("pivF", L.fr === 5 ? "b2" : "b3", d.gx, d.gy, 4, L.fr); pin("pivR", L.rr === 5 ? "b2" : "b3", -d.gx, d.gy, 4, L.rr);
    put("fl", { k: "beam", c: d.leg, z: L.fl, on: "fl" }); put("rl", { k: "beam", c: d.leg, z: L.rl, on: "rl" }); put("fr", { k: "beam", c: String(rod), z: L.fr, on: "fr" }); put("rr", { k: "beam", c: String(rod), z: L.rr, on: "rr" });
    const knee = isX(d, d.b) ? "tan" : "b2"; put("kneeF", { k: "pin", c: knee, on: "kneeF", z: [Math.min(L.fl, L.fr) - .5, Math.max(L.fl, L.fr) + .5] }); put("kneeR", { k: "pin", c: knee, on: "kneeR", z: [Math.min(L.rl, L.rr) - .5, Math.max(L.rl, L.rr) + .5] }); put("wire", { k: "wire" });
  } return S;
}
/* 線插哪裡：[左邊馬達, 右邊馬達]。挑腳掃不到的，後面的先 */
export const ports = o => [["A", "B"], ["C", "D"], ["E", "F"]][(o.T.F ? plugs(o.T).pop() : 2) ?? 2];
/* 讓它走的程式（SPIKE App 的 Python）。兩邊一直對齊：哪一邊轉多了就慢一點，不然走久了兩隻腳會變成同時踩 */
export const code = (o, turns = 5, at = ports(o)) => { const [l, r] = at, cw = !o.W || o.W.dir < 0; return `import runloop, motor
from hub import port

RIGHT = port.${r}    # 右邊的馬達
LEFT = port.${l}     # 左邊的馬達
SPEED = ${cw ? "" : "-"}250     # 每秒轉幾度，想快一點就改大
TURNS = ${turns}       # 走幾圈就停

async def main():
    # 開始前先用手轉好：右邊的曲柄在前面，左邊的在後面
    motor.reset_relative_position(RIGHT, 0)
    motor.reset_relative_position(LEFT, 0)
    while True:
        a = motor.relative_position(RIGHT)
        b = -motor.relative_position(LEFT)
        if abs(a) >= 360 * TURNS:
            break
        # 哪一邊轉多了就慢一點，兩邊才會一直差半圈
        fix = (a - b) * 2
        motor.run(RIGHT, SPEED - fix)
        motor.run(LEFT, -(SPEED + fix))
        await runloop.sleep_ms(20)
    motor.stop(RIGHT)
    motor.stop(LEFT)

runloop.run(main())
`; };
/* 說明書。add 這一步裝上去的，take 要拿的零件和數量，mark 圖上標第幾孔，see 從哪裡看 [左右轉幾度, 上下幾度, 遠近, 看哪一點] */
export function steps(o) {
  const d = o.d, z = d.leg === "Z", n = BEAM[d.leg].h.length, rod = rodOf(d), leg = BEAM[d.leg].n + (z && d.f < 0 ? "（反著裝）" : ""), short = BEAM[rod].n, top = z ? n - d.a : d.a + 1, up = z ? d.b + 1 : n - d.b, out = 8 - d.gx, both = L => L.flatMap(k => [k + "R", k + "L"]), R = L => L.map(k => k + "R"), p = pose(d, 0, false), q = pose(d, 0, true), L = layer(d), far = d.r === 2;
  const crankAt = top === 1 ? "最上面那一孔" : `從上面數第 ${top} 孔`, kneeAt = up === 1 ? "腳尖那一孔" : `從腳尖數第 ${up} 孔`, rodAt = d.l === rod - 1 ? "頭尾兩孔" : `第 1 孔和第 ${d.l + 1} 孔`, B = bolts(d), M = (a, t) => ({ at: a, t }), port = ports(o), cw = !o.W || o.W.dir < 0;
  const hold = { crank: M([p.C[0], p.C[1], L.rl + .6], `腳${top === 1 ? "最上面一孔" : `從上數第 ${top} 孔`}`), kneeF: M([p.J[0], p.J[1], Math.max(L.fl, L.fr) + .6], `腳尖數來第 ${up} 孔`), kneeR: M([q.J[0], q.J[1], Math.max(L.rl, L.rr) + .6], `腳尖數來第 ${up} 孔`), pivF: M([d.gx, d.gy, L.fr + .6], `長軌第 ${out} 孔`), pivR: M([-d.gx, d.gy, L.rr + .6], `後面數來第 ${out} 孔`) };
  const S = [
    { h: "先把零件找齊", p: "清單上的都拿出來排好。插銷長得很像，看顏色和長短。", add: [], all: true, see: [-28, 16, 1] },
    { h: "兩顆馬達鎖在主機下面", p: "主機翻過來。圓盤都朝外面，圓盤那一頭跟藍牙按鈕同一邊，那邊就是前面。一顆馬達插 3 根短插銷。", add: ["hub", ...both(["motor", "mp0", "mp1", "mp2"])], take: [["b2", 6]], see: [-34, -42, .82], lay: "motor" },
    { h: "兩邊各鎖一根長軌", p: `黑色 15 孔棍，鎖在主機側面從下面數第 ${d.gy - 1} 排孔。從前面數，第 ${8 - B[0]} 孔和第 ${8 - B[1]} 孔插短插銷。`, add: both(["rail", "bolt0", "bolt1"]), take: [["15", 2], ["b2", 4]], mark: B.map(x => M([x, d.gy, 4.6], `第 ${8 - x} 孔`)), see: [-22, 14, .82] },
    far ? { h: "曲柄，兩邊要相反", p: "5 孔棍正中間對準圓盤中心，旁邊兩孔插短插銷。藍色長插銷插在最外面那一孔：右邊插前面，左邊插後面。", add: both(["arm", "am0", "am1", "crank"]), take: [["5", 2], ["b2", 4], ["b3", 2]], mark: [M([2, 0, 7.6], "右邊：前面"), M([-2, 0, -7.6], "左邊：後面")], see: [-30, 20, .8] }
      : { h: "曲柄，兩邊要相反", p: "藍色長插銷直接插進圓盤的洞。右邊插前面那一個，左邊插後面那一個，兩邊剛好差半圈。", add: both(["crank"]), take: [["b3", 2]], mark: [M([1, 0, 6.6], "右邊：前面"), M([-1, 0, -6.6], "左邊：後面")], see: [-30, 20, .8] },
    ...(far ? [
      { h: "右邊第一層：前面的短棍", p: `短插銷插在長軌從前面數第 ${out} 孔，掛上${short}的第 1 孔。`, add: R(["pivF", "fr"]), take: [[String(rod), 1], ["b2", 1]], mark: [hold.pivF], see: [-16, 10, .95] },
      { h: "右邊第二層：前腳，和後面的短棍", p: `${leg}當前腳：${crankAt}套進藍色插銷，${kneeAt}用短插銷跟短棍接起來。後面的短棍用藍色長插銷，插在長軌從後面數第 ${out} 孔，中間會空一層，是對的。`, add: R(["fl", "kneeF", "pivR", "rr"]), take: [[d.leg, 1], [String(rod), 1], [isX(d, d.b) ? "tan" : "b2", 1], ["b3", 1]], mark: [hold.crank, hold.kneeF, hold.pivR], see: [-14, 10, 1] },
      { h: "右邊第三層：後腳", p: `後腳跟前腳一樣，只是朝後面。${crankAt}套進同一根藍色插銷，${kneeAt}接後面的短棍。`, add: R(["rl", "kneeR"]), take: [[d.leg, 1], [isX(d, d.b) ? "tan" : "b2", 1]], mark: [hold.crank, hold.kneeR], see: [-14, 10, 1] }
    ] : [
      { h: "右邊第一層：前腳，和後面的短棍", p: `${leg}當前腳，${crankAt}套進藍色插銷。後面用短插銷，插在長軌從後面數第 ${out} 孔，掛上${short}的第 1 孔。`, add: R(["fl", "pivR", "rr"]), take: [[d.leg, 1], [String(rod), 1], ["b2", 1]], mark: [hold.crank, hold.pivR], see: [-14, 10, 1] },
      { h: "右邊第二層：後腳，和前面的短棍", p: `後腳朝後面，${crankAt}套進同一根藍色插銷，${kneeAt}接短棍。前面的短棍用藍色長插銷，插在長軌從前面數第 ${out} 孔，中間會空一層，是對的。`, add: R(["rl", "kneeR", "pivF", "fr", "kneeF"]), take: [[d.leg, 1], [String(rod), 1], [isX(d, d.b) ? "tan" : "b2", 2], ["b3", 1]], mark: [hold.kneeR, hold.kneeF, hold.pivF], see: [-14, 10, 1] }
    ]),
    { h: "左邊照右邊再做一次", p: `層次、孔位都一樣。只有一個地方不同：曲柄的藍色插銷在後面，所以兩邊的腳會一前一後。`, add: ["fl", "rl", "fr", "rr", "kneeF", "kneeR", "pivF", "pivR"].map(k => k + "L"), take: [[d.leg, 2], [String(rod), 2], [isX(d, d.b) ? "tan" : "b2", 2], ["b2", 1], ["b3", 1]], mark: [M([-d.r, 0, -L.rl - .6], "這一邊在後面")], see: [196, 10, 1] },
    { h: "插線", p: `線從後面往上繞過主機頂上，不要碰到腳。右邊的馬達插 ${port[1]}，左邊的插 ${port[0]}。`, add: both(["wire"]), port, see: [-36, 34, .95] },
    { h: "先用手轉一圈", p: `每個地方都轉得過去，再開電，插銷有點緊是正常的。開始前把右邊的曲柄轉到前面、左邊轉到後面，程式讓右邊${cw ? "順" : "逆"}時針、左邊${cw ? "逆" : "順"}時針，一樣快。`, add: [], go: true, see: [-30, 14, 1.15] }
  ]; return S;
}
/* 拆開看：越外面的一層拉得越遠；鎖在主機上的跟著主機往上，跟著腳動的往下。回傳 [x, y, z] 要多移多少 */
export const apart = s => {
  if (s.k === "hub") return [0, 5.4, 0]; if (s.k === "motor") return [0, -.6, 0]; if (s.k === "wire") return [0, 0, 0]; const w = Array.isArray(s.z) ? (Math.abs(s.z[0]) + Math.abs(s.z[1])) / 2 : s.z || 0; if (s.w) return [0, 2.2, 0];
  const up = /^(rail|bolt)/.test(s.id) ? 5.4 : /^(piv)/.test(s.id) ? 4.4 : /^(fr|rr)/.test(s.id) ? 2.6 : /^knee/.test(s.id) ? .6 : -.6; return [0, up, (w - 3.1) * 1.9 * s.s];
};
/* 每一種零件標一個名字，標在右邊那一個上 */
export const tags = o => { const d = o.d, n = {}; for (const s of solids(d)) { if (s.id.endsWith("L") || s.k === "wire") continue; const k = s.k === "beam" || s.k === "pin" ? s.c : s.k, name = s.k === "hub" ? "主機" : s.k === "motor" ? "中的馬達" : BEAM[s.c] ? BEAM[s.c].n : STUFF[s.c][0].split("，")[0]; if (!Object.values(n).includes(name) && k) n[s.id] = name; } return n; };
