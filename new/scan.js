/* 掃描剪紙：像 iPhone 掃描文件那樣。對著剪紙，夠像剪紙才描出邊（photo.js 的 paperish；桌上的縫、鍵盤不會亂拍）；拿穩一下才拍；
   拍下來先定格，再把剪紙從照片裡拉出來、拉平，變成預覽。
   相機打不開（沒答應、沒有相機、在 Claude 裡）就改用一般的拍照。 */
import { readCanvas, spot } from "./photo.js?v=2026.12.24.10";
import { flatten } from "./flat.js?v=2026.12.24.10";
import { N, PPM } from "./paper.js?v=2026.12.24.10";
import { Ring } from "./ring.js?v=2026.12.24.10";

const $ = id => document.getElementById(id), HOLD = 900, nap = ms => new Promise(r => setTimeout(r, ms)), still = matchMedia("(prefers-reduced-motion:reduce)");
const small = document.createElement("canvas"), sx = small.getContext("2d", { willReadFrequently: true });
const HINT = { none: "把剪紙放在畫面中間", edge: "拿遠一點，四邊都要看到", far: "靠近一點", mid: "放到畫面中間", hold: "找到了，拿穩", work: "正在拉平", next: "換下一片", lost: "找不到紙。墊一張顏色不一樣的紙，或按「直接拍」。" };

export const Scan = {
  /* o：{ file 一般拍照用的格子, use(r) 讀到了要做什麼, keep 預覽時按鈕寫什麼（沒寫就直接交出去）} */
  async open(o) {
    this.o = o; this.run = (this.run || 0) + 1; const run = this.run, el = $("scan"); if (!this.ok) this.bind(); this.from = document.activeElement; el.hidden = false; el.className = "live"; document.body.classList.add("scanning"); $("scG").textContent = "直接拍"; $("scP").replaceChildren(); this.more = false; this.say("正在開相機"); $("scX").focus({ preventScroll: true });
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (run !== this.run || el.hidden) return s.getTracks().forEach(t => t.stop()); this.stream = s; const v = $("scV"); v.srcObject = s; await v.play(); }
    catch (e) { if (run !== this.run) return; el.className = "nocam"; $("scG").textContent = "一般拍照"; return this.say(e && e.name === "NotAllowedError" ? "相機沒有打開。到瀏覽器的設定允許相機，或改用一般拍照。" : "這台裝置打不開相機，改用一般拍照。"); }
    this.gone = true; this.look(run);
  },
  close() { this.run++; const el = $("scan"); if (el.hidden) return; el.hidden = true; document.body.classList.remove("scanning"); if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = null; $("scV").srcObject = null; if (this.from && this.from.isConnected) this.from.focus({ preventScroll: true }); },
  say(t) { const p = $("scT"), now = performance.now(); if (p.textContent === t) return; if ($("scan").className === "live" && now - this.told < 450) return; p.textContent = t; this.told = now; }, // 一直換字會看不清楚
  told: 0,
  /* 相機的畫面鋪滿整個螢幕，兩邊會被切掉一點：照片上的點 → 螢幕上的點 */
  fit() { const v = $("scV"), c = $("scC"), W = c.clientWidth, H = c.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(W * D) || c.height !== Math.round(H * D)) { c.width = Math.round(W * D); c.height = Math.round(H * D); } const k = Math.max(W / v.videoWidth, H / v.videoHeight), x = c.getContext("2d"); x.setTransform(D, 0, 0, D, 0, 0); return { x, W, H, k, ox: (W - v.videoWidth * k) / 2, oy: (H - v.videoHeight * k) / 2 }; },
  /* 螢幕上看得到的那一塊，畫成一張長邊 size 的圖 */
  grab(c, size) { const v = $("scV"), f = this.fit(), w = f.W / f.k, h = f.H / f.k, z = Math.min(1, size / Math.max(w, h)); c.width = Math.round(w * z); c.height = Math.round(h * z); c.getContext("2d").drawImage(v, -f.ox / f.k, -f.oy / f.k, w, h, 0, 0, c.width, c.height); return c; },
  /* 從相機裡切出那一塊，四邊多留三成的桌面。back 把切出來的位置換回整張照片的位置 */
  crop([l, t, r, b], shot) {
    const v = $("scV"), f = this.fit(), w = f.W / f.k, h = f.H / f.k, X = -f.ox / f.k, Y = -f.oy / f.k, m = .3 * Math.max((r - l) * w, (b - t) * h), x0 = Math.max(0, X + l * w - m), y0 = Math.max(0, Y + t * h - m), x1 = Math.min(v.videoWidth, X + r * w + m), y1 = Math.min(v.videoHeight, Y + b * h + m), z = Math.min(1, 1100 / Math.max(x1 - x0, y1 - y0)), k = shot.width / w, c = document.createElement("canvas");
    c.width = Math.round((x1 - x0) * z); c.height = Math.round((y1 - y0) * z); c.getContext("2d").drawImage(v, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height); const px = q => (x0 + q / z - X) * k, py = q => (y0 + q / z - Y) * k; return { c, back: o => ({ l: px(o.l), r: px(o.r), t: py(o.t), b: py(o.b) }) };
  },
  /* 自己按「直接拍」的：拍到的那一塊像不像剪紙 */
  like(shot) { const z = 300 / Math.max(shot.width, shot.height), c = document.createElement("canvas"); c.width = Math.round(shot.width * z); c.height = Math.round(shot.height * z); const x = c.getContext("2d"); x.drawImage(shot, 0, 0, c.width, c.height); return !!spot(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height).sure; },
  async look(run) {
    let last = null, since = 0, lost = performance.now(), rim = lost, sure = -1e9;
    while (run === this.run && $("scan").className === "live") {
      const v = $("scV"); if (!v.videoWidth || document.hidden) { await nap(200); continue; }
      const t0 = performance.now(); this.grab(small, 300); const w = small.width, h = small.height, s = spot(sx.getImageData(0, 0, w, h).data, w, h), now = performance.now(), f = this.fit(); f.x.clearRect(0, 0, f.W, f.H);
      if (s.sure) sure = now; if (!s.mask || now - sure > 450) { last = null; this.gone = true; if (s.why !== "edge") rim = now; const cut = now - rim > 800; if (cut) lost = now; this.say(cut ? HINT.edge : now - lost > 6000 ? HINT.lost : this.more ? HINT.next : HINT.none); } // 連續碰到邊才說拿遠一點，字才不會一直跳
      else {
        lost = now; const S = Math.max(s.r - s.l, s.b - s.t), p = [(s.l + s.r) / 2, (s.t + s.b) / 2, S, s.count ** .5], move = last ? Math.max(...p.map((q, i) => Math.abs(q - last[i]))) / S : 1; if (move > .035) since = now; last = last && move <= .035 ? last.map((q, i) => q * .8 + p[i] * .2) : p;
        if (this.gone === "same" && this.old && Math.max(...p.map((q, i) => Math.abs(q - this.old[i]))) > S * .4) this.gone = true; const near = S > Math.min(w, h) * .36, mid = Math.abs(p[0] / w - .5) < .34 && Math.abs(p[1] / h - .5) < .34, go = near && mid && this.gone !== "same" ? Math.min(1, (now - since) / HOLD) : 0; this.trace(f, s, w, h, go); this.say(this.gone === "same" ? HINT.next : !near ? HINT.far : mid ? HINT.hold : HINT.mid); if (go >= 1) { this.old = p; return this.snap(run, [s.l / w, s.t / h, s.r / w, s.b / h]); }
      }
      await nap(Math.max(30, 130 - (performance.now() - t0)));
    }
  },
  /* 描邊：越穩，填得越滿 */
  trace(f, s, w, h, go) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), I = x.createImageData(w, h), m = s.mask; for (let i = 0; i < m.length; i++) if (m[i]) { const e = !m[i - 1] || !m[i + 1] || !m[i - w] || !m[i + w] || !m[i - w - 1] || !m[i + w + 1]; I.data[4 * i] = 240; I.data[4 * i + 1] = 182; I.data[4 * i + 2] = 77; I.data[4 * i + 3] = e ? 255 : 30 + go * 150; } x.putImageData(I, 0, 0); f.x.drawImage(c, 0, 0, f.W, f.H);
  },
  /* at：剛剛描出來的那一塊（佔畫面幾成）。只讀那一塊和旁邊一點點，描到什麼就拍到什麼，也比整個畫面清楚。自己按「直接拍」的沒有 at，看整個畫面 */
  async snap(run, at) {
    const el = $("scan"), shot = $("scF"); this.grab(shot, 1100); const cut = at && this.crop(at, shot); $("scV").pause(); el.className = "freeze"; this.say(HINT.work); await nap(still.matches ? 30 : 180); if (run !== this.run) return;
    let r = {}; if (cut) try { r = readCanvas(cut.c); if (r.F) r.box = cut.back(r.box); } catch { r = {}; } if (!r.F) try { r = readCanvas(shot); } catch { r = { why: "none" }; } if (!r.F) return this.again(r.why === "edge" ? HINT.edge : HINT.lost);
    const box = r.box, raw = r.F, odd = !at && !this.like(shot); const z = flatten(raw); r = { ...z, how: r.how }; if (run !== this.run) return; await this.fly(shot, box, raw, r.F); if (run !== this.run) return; this.r = r;
    if (!this.o.keep) { const o = this.o; this.close(); return o.use(r); }
    const bad = r.bad = r.n === 1 || odd && !r.n; el.className = "done"; this.ring(r); this.say(bad ? odd ? "這個不像剪紙。放到畫面中間，再掃一次。" : "看起來歪歪的。壓平一點，從正上方再掃一次。" : "點圓點，可以換掛環的位置。"); $("scA").textContent = bad ? "還是用這一片" : "再掃一次"; $("scB").textContent = bad ? "再掃一次" : this.o.keep; $("scB").focus({ preventScroll: true });
  },
  /* 剪紙從照片裡拉出來：先蓋在原本的位置，再移到中間，一邊變平 */
  async fly(shot, box, raw, flat) {
    const pic = F => { const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), I = x.createImageData(N, N); let l = N, t = N, r = 0, b = 0; for (let i = 0; i < F.length; i++) if (F[i]) { const X = i % N, Y = i / N | 0; I.data[4 * i] = 193; I.data[4 * i + 1] = 57; I.data[4 * i + 2] = 45; I.data[4 * i + 3] = 255; if (X < l) l = X; if (X > r) r = X; if (Y < t) t = Y; if (Y > b) b = Y; } x.putImageData(I, 0, 0); return { c, s: Math.max(r - l, b - t), x: (l + r) / 2, y: (t + b) / 2 }; };
    const A = pic(raw), B = pic(flat), P = $("scP"), W = P.clientWidth, H = P.clientHeight, big = Math.min(W * .77, (H - 260) * .95), k = W / shot.width, a = Math.max(box.r - box.l, box.b - box.t) * k / A.s, z = this.size = big / B.s, at = (o, s, x, y) => `translate(${x - o.x * s}px,${y - o.y * s}px) scale(${s})`, mx = W / 2, my = (H - 60) / 2;
    P.replaceChildren(A.c, B.c); $("scan").classList.add("out"); if (still.matches) { A.c.remove(); B.c.style.transform = at(B, z, mx, my); return nap(100); }
    const x0 = (box.l + box.r) / 2 * k, y0 = (box.t + box.b) / 2 * k, t = { duration: 620, delay: 260, easing: "cubic-bezier(.3,.7,.2,1)", fill: "both" }; A.c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, fill: "backwards" });
    A.c.animate([{ transform: at(A, a, x0, y0), opacity: 1 }, { opacity: 1, offset: .35 }, { transform: at(A, big / A.s, mx, my), opacity: 0 }], t); await B.c.animate([{ transform: at(B, a * A.s / B.s, x0, y0), opacity: 0 }, { opacity: 1, offset: .5 }, { transform: at(B, z, mx, my), opacity: 1 }], t).finished.catch(() => { });
  },
  /* 預覽：可以換掛環的位置 */
  ring(r) { const P = $("scP"), d = document.createElement("div"), w = 84 * PPM * this.size; d.className = "ring"; Object.assign(d.style, { width: w + "px", height: w + "px", left: P.clientWidth / 2 - w / 2 + "px", top: (P.clientHeight - 60) / 2 - w / 2 + "px" }); P.replaceChildren(d); r.part = new Ring(d, p => { r.part = p; }).set(r.F, r.n === 6 || r.n === 3); },
  again(why) { const run = ++this.run; $("scP").replaceChildren(); $("scan").className = "live"; $("scV").play().catch(() => { }); if (why) this.say(why); setTimeout(() => { if (run === this.run) this.look(run); }, why ? 1600 : 0); },
  bind() {
    this.ok = 1; $("scX").addEventListener("click", () => this.close()); $("scG").addEventListener("click", () => { if ($("scan").className === "nocam") { const f = this.o.file; this.close(); return f.click(); } if ($("scan").className === "live" && $("scV").videoWidth) { this.run++; this.snap(this.run); } });
    const keep = () => { const r = this.r; this.o.use(r); this.more = true; this.gone = "same"; this.again(); }, redo = () => { this.gone = true; this.again(); };
    $("scB").addEventListener("click", () => this.r.bad ? redo() : keep()); $("scA").addEventListener("click", () => this.r.bad ? keep() : redo());
    addEventListener("hashchange", () => this.close()); $("scan").addEventListener("keydown", e => { if (e.key === "Escape") this.close(); }); addEventListener("pagehide", () => this.close());
    document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("scan").hidden && $("scan").className === "live") $("scV").play().catch(() => { }); });
  }
};
