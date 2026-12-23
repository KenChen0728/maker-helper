/* 樣品窗花的剪法。每一刀是一圈點 [角度 0–1, 半徑 0–1]：角度 0 和 1 是兩條摺線。 */
const S = Math.sin, PI = Math.PI;
/* 靠著摺線剪一片葉子，打開變成完整的葉形；side 0 或 1 是哪一條摺線 */
const leaf = (side, r1, r2, fat, tip = 1) => { const p = []; for (let i = 0; i <= 24; i++) { const t = i / 24; p.push([Math.abs(side - fat * Math.pow(S(PI * t), tip)), r1 + (r2 - r1) * t]); } p.push([side ? 1.02 : -.02, r2], [side ? 1.02 : -.02, r1]); return p; };
/* 修外緣：f(u) 是留到多遠 */
const rim = f => { const p = []; for (let i = 0; i <= 40; i++) p.push([-.02 + i / 40 * 1.04, f(Math.max(0, Math.min(1, i / 40)))]); for (let i = 8; i >= 0; i--) p.push([-.02 + i / 8 * 1.04, 1.25]); return p; };
const dot = (u, r, d, k = 3) => { const a = k === 6 ? PI / 6 : PI / Math.pow(2, k - 1), p = []; for (let i = 0; i < 20; i++) { const t = i / 20 * 2 * PI, x = S(u * a) * r + Math.cos(t) * d, y = Math.cos(u * a) * r + S(t) * d; p.push([Math.atan2(x, y) / a, Math.hypot(x, y)]); } return p; };
const moon = (u, r, w, h, k = 3) => { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([u - w + 2 * w * t, r + h * S(PI * t)]); } for (let i = 14; i >= 0; i--) { const t = i / 14; p.push([u - w + 2 * w * t, r + h * .28 * S(PI * t)]); } return p; };

export const SAMPLES = [
  { k: 3, cuts: [rim(u => .8 + .2 * S(PI * u)), leaf(0, .3, .72, .36), leaf(1, .42, .7, .3), dot(.5, .86, .045), leaf(1, .12, .34, .46)] },
  { k: 3, cuts: [rim(u => .98 - .2 * Math.pow(u, 1.4)), leaf(0, .2, .56, .42), leaf(0, .66, .88, .3), leaf(1, .36, .68, .38), moon(.52, .7, .2, .1)] },
  { k: 2, cuts: [rim(u => .8 + .2 * Math.pow(S(PI * u), 2)), leaf(0, .22, .68, .3), leaf(1, .22, .68, .3), dot(.5, .82, .08, 2), dot(.5, .57, .1, 2), dot(.5, .32, .05, 2)] },
  { k: 3, cuts: [rim(u => .86 + .14 * Math.pow(S(PI * u), 2)), moon(.5, .72, .34, .13), leaf(0, .34, .66, .3), leaf(1, .34, .66, .3), leaf(0, .1, .28, .5), dot(.5, .46, .05)] },
  { k: 3, cuts: [rim(u => 1 - .3 * u), leaf(0, .56, .86, .34), leaf(0, .18, .48, .4), leaf(1, .3, .6, .42), dot(.62, .68, .04)] },
  { k: 2, cuts: [rim(u => .9 + .1 * Math.cos(4 * PI * u)), moon(.5, .66, .3, .12), leaf(0, .2, .72, .24), leaf(1, .2, .72, .24), dot(.5, .48, .08, 2), dot(.25, .84, .035, 2), dot(.75, .84, .035, 2)] },
  { k: 3, cuts: [rim(u => .78 + .22 * Math.pow(1 - Math.abs(2 * u - 1), .6)), leaf(1, .5, .74, .4), leaf(0, .4, .72, .28), dot(.5, .84, .06), leaf(1, .16, .42, .4)] },
  { k: 3, cuts: [rim(u => .9 + .1 * Math.cos(2 * PI * u)), leaf(0, .62, .86, .42), leaf(1, .62, .82, .34), leaf(0, .24, .54, .34), leaf(1, .24, .54, .34)] },
  { k: 2, cuts: [rim(u => .84 + .16 * Math.pow(Math.abs(Math.cos(2 * PI * u)), 1.4)), leaf(0, .56, .86, .2), leaf(1, .56, .86, .2), leaf(0, .16, .48, .36), leaf(1, .16, .48, .36), dot(.5, .78, .07, 2), dot(.5, .56, .05, 2), dot(.5, .36, .07, 2)] },
  { k: 3, cuts: [rim(u => .84 + .16 * S(PI * u)), dot(.5, .84, .07), leaf(0, .3, .74, .22, .7), leaf(1, .3, .74, .22, .7), moon(.5, .54, .24, .08), leaf(0, .08, .24, .6)] }
];
/* 六角雪花：摺成 12 層，一刀剪出 12 個 */
const arm = (r, d, w) => [[-.05, r + d], [.35 * w, r + d * .55], [.62 * w, r + d * .1], [.5 * w, r - d * .45], [-.05, r - d]];
export const SNOW = [
  { k: 4, way: "six", cuts: [[[.34, 1.1], [.3, .93], [.44, .86], [.42, .74], [.66, .64], [.62, .52], [1.05, .42], [1.05, 1.3], [.34, 1.3]], [[-.06, .84], [.14, .8], [.14, .7], [-.06, .66]], [[-.06, .56], [.34, .46], [.22, .34], [-.06, .3]], [[1.06, .3], [.66, .27], [.6, .16], [1.06, .13]]] },
  { k: 4, way: "six", cuts: [rim(u => .99 - .3 * Math.pow(u, .8)), leaf(0, .62, .9, .42), leaf(0, .2, .52, .5), leaf(1, .3, .6, .5), dot(.6, .7, .035, 6)] }
];
