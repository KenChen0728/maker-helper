/* 趕年獸。三層：
   0 牠怕什麼：拿手、藍紙、紅紙靠近牠
   1 牠的腦袋：三句話、三個數字，改了再拿紙試
   2 裝進樂高：連上主機，網頁把同一顆腦袋傳進去；牠在想哪一句，那一句就亮 */
import { Stage, TOOLS, hand } from "./nian.js?v=2026.12.23.12";
import { Hub, can, code, walk } from "./spike.js?v=2026.12.23.12";

const $ = id => document.getElementById(id);
const SAY = { start: ["牠怕什麼？", "拿一樣東西，慢慢靠近牠。"], wait: ["牠沒看到你", "再靠近一點。"], go: ["看到了，衝過來！", "眼睛在量你離牠幾公分。"], bite: ["手擋不住牠", "快跑，換一樣東西試試看。"], blue: ["藍色，牠不怕", "鼻子認得顏色，再換一張。"], flee: ["紅色！牠逃了", "鼻子一碰到紅色，就往回跑。"], in: ["衝進村子，燈熄了", "再試一次，在牠進來以前擋住。"], beside: ["跑到牠旁邊了", "眼睛只看得到前面，站到牠面前。"] };
const NUMS = [["see", 10, 60, 10], ["power", 20, 100, 10], ["flee", 1, 5, 1]], REAL = { go: "看到東西，往前衝", flee: "碰到紅色，往後逃", wait: "什麼都沒有，停下來" };

export const Chase = {
  enter() { if (!this.s) this.init(); this.s.fit(); this.s.run(); },
  init() {
    this.s = new Stage($("stage"), k => this.say(k)); this.met = false; this.phase = 0; this.can = { air: false, wire: false }; can().then(c => { this.can = c; this.view(); });
    for (const k in TOOLS) { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.innerHTML = `<svg viewBox="-8 -9 16 23" aria-hidden="true"></svg>`; hand(b.firstChild, k); b.append(TOOLS[k][0]); $("hands").append(b); this.drag(b, k); }
    const line = (n, a, k, c, name) => `<p class="rule" data-r="${n}">${a}<span class="num"><button type="button" data-k="${k}" data-d="-1" aria-label="${name}少一點">−</button><b data-v="${k}"></b><button type="button" data-k="${k}" data-d="1" aria-label="${name}多一點">＋</button></span>${c}</p>`;
    $("brain").innerHTML = line("go", "看到", "see", "公分內，就衝", "距離") + line("go", "用", "power", "的力氣跑", "力氣") + line("flee", "碰到紅色，逃", "flee", "秒", "秒數");
    $("brain").addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (!b) return; const [k, lo, hi, st] = NUMS.find(n => n[0] === b.dataset.k); this.s[k] = Math.max(lo, Math.min(hi, this.s[k] + st * b.dataset.d)); this.nums(); this.s.draw(); if (this.phase === 2) { this.changed = true; this.live(); } }); this.nums();
    $("nB").addEventListener("click", () => { if (this.phase === 0) { this.phase = 1; this.view(); $("nH").focus({ preventScroll: true }); } else this.plug(); });
    $("liB").addEventListener("click", () => this.press()); $("liS").addEventListener("click", () => this.side()); $("liC").addEventListener("click", () => { const p = this.hub && this.hub.parts; $("codeT").textContent = code(this.want(), p && p.legs.length > 1 && p.eye !== null && p.nose !== null ? p : { legs: [0, 1], eye: 2, nose: 3 }, true); $("codeV").hidden = false; $("codeX").focus(); });
    $("codeC").addEventListener("click", async e => { try { await navigator.clipboard.writeText($("codeT").textContent); e.target.textContent = "複製好了"; } catch { const r = document.createRange(); r.selectNodeContents($("codeT")); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = "已選好，按 Ctrl+C"; } });
    const shut = () => { $("codeV").hidden = true; $("liC").focus(); }; $("codeX").addEventListener("click", shut); $("codeV").addEventListener("keydown", e => { if (e.key === "Escape") shut(); }); this.view();
  },
  nums() { for (const b of $("brain").querySelectorAll("[data-v]")) b.textContent = this.s[b.dataset.v]; },
  want() { return { see: this.s.see, power: this.s.power, flee: this.s.flee, flip: this.flip }; },
  view() {
    const p = this.phase, any = this.can.air || this.can.wire; $("beastmake").dataset.phase = p; $("brain").hidden = !p; $("hands").hidden = p === 2; $("live").hidden = p !== 2; $("nB").hidden = p === 0 ? !this.met : p === 2 || !any; $("nB").textContent = p ? "裝進樂高" : "看牠的腦袋"; $("nN").hidden = p !== 1 || any;
    if (p < 2) this.idle(); requestAnimationFrame(() => this.s.fit());
  },
  idle() { const t = this.phase ? ["牠的腦袋有三個數字", "改一個，再拿紙試。"] : this.met ? ["想改牠的腦袋嗎？", "牠會衝、會逃，都是三個數字決定的。"] : SAY.start; $("nH").textContent = t[0]; $("nP").textContent = t[1]; },
  lit(k) { for (const r of $("brain").children) r.classList.toggle("on", (r.dataset.r === "go" && /go|bite|blue/.test(k)) || (r.dataset.r === "flee" && k === "flee")); },
  say(k) { if (this.phase === 2) return; const s = SAY[k]; if (!s) return; if (k === "wait" && !this.s.obj) this.idle(); else { $("nH").textContent = s[0]; $("nP").textContent = s[1]; } if (k === "flee" && !this.met) { this.met = true; setTimeout(() => this.phase || ($("nB").hidden = false), 900); } this.lit(k); },
  drag(b, k) {
    const S = this.s; let id = null, moved = 0, p0; const put = e => { const [x, y] = S.cm(e); S.hold(k, Math.max(2, Math.min(S.W - 4, x)), Math.max(-S.H + 14, Math.min(-6, y))); };
    b.addEventListener("pointerdown", e => { e.preventDefault(); id = e.pointerId; moved = 0; p0 = [e.clientX, e.clientY]; b.setPointerCapture(id); cancelAnimationFrame(this.auto); });
    b.addEventListener("pointermove", e => { if (e.pointerId !== id) return; moved = Math.max(moved, Math.hypot(e.clientX - p0[0], e.clientY - p0[1])); if (moved > 8) { b.classList.add("held"); put(e); } });
    const end = e => { if (e.pointerId !== id) return; id = null; b.classList.remove("held"); if (moved > 8) S.hold(null); else if (e.type === "pointerup") this.walkIn(k); }; b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.walkIn(k); } });
  },
  /* 只點一下：自己走到牠面前，停一下再收回來 */
  walkIn(k) { const S = this.s; cancelAnimationFrame(this.auto); let x = 15, t = 0, last = performance.now(); const f = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; t += dt; if (S.st === "wait") x += 17 * dt; S.hold(k, x, -11.5); if (S.st === "flee" || S.st === "in" || t > 9 || x > S.W - 26) return setTimeout(() => S.hold(null), 700); this.auto = requestAnimationFrame(f); }; this.auto = requestAnimationFrame(f); },

  /* ---------- 裝進樂高 ---------- */
  plug(how) {
    this.phase = 2; this.view(); this.busy = "正在連"; const h = this.hub = new Hub((e, x) => this.hear(e, x)); this.changed = false; this.now = null; this.went = false; this.fail = ""; this.live(); how = how || (this.can.air ? "air" : "wire");
    h.connect(how).then(() => { this.busy = ""; try { this.flip = localStorage.getItem("mh-flip-" + h.name) === "1"; } catch { } this.live(); $("nH").focus({ preventScroll: true }); }).catch(e => { h.close(); this.hub = null; this.busy = ""; this.fail = e.name === "NotFoundError" ? "沒有選到。再按一次，選你們盒子上的號碼。" : e.name === "SecurityError" ? "這個網頁不能連樂高。請老師換一個網址開。" : e.message === "quiet" ? "主機沒有回答，可能是舊版的。請老師看一下。" : "連不上。主機關掉再開一次，靠近電腦，再按一次。"; this.live(); });
  },
  hear(e, x) {
    if (this.hub === null) return; if (e === "gone") { this.hub = null; this.now = null; this.fail = "斷線了。主機可能沒電，或離太遠。"; this.s.mirror(null); return this.live(); }
    if (e === "say" && REAL[x]) { this.now = x; return this.live(); } if (e === "stop") { this.now = null; return this.live(); }
    if (e === "parts") { const p = x, key = p.legs.length + ":" + p.eye + ":" + p.nose + ":" + (p.legs + ""); this.s.mirror({ now: this.now, cm: p.eye === null || p.mm < 0 ? null : p.mm / 10, color: p.nose === null ? null : p.color, legs: p.legs.length, eye: p.eye !== null, nose: p.nose !== null }); if (key !== this.partKey) { this.partKey = key; this.live(); } }
  },
  /* 現在該說什麼、按鈕寫什麼 */
  live() {
    if (this.phase !== 2) return; const h = this.hub, p = h && h.parts, set = (t, d, b, s) => { $("nH").textContent = t; $("nP").textContent = d; $("liB").textContent = b || ""; $("liB").hidden = !b; $("liS").textContent = s || ""; $("liS").hidden = !s; }; this.lit(this.now || "");
    $("brain").classList.toggle("off", !h || !!this.busy); $("liC").hidden = !h || !!this.busy;
    if (this.busy) return set(this.busy, this.busy === "正在連" ? "跳出來的視窗，選你們盒子上的號碼。" : "很快，不用一秒。", "", "");
    if (!h) return set(this.fail ? "還沒連上" : "裝進樂高", this.fail || "主機先開機。", "再連一次", this.can.air && this.can.wire ? "改用 USB 線" : "回到螢幕上的年獸");
    const n = p.legs ? p.legs.length : 0, miss = [p.eye == null && "眼睛（距離感測器）", p.nose == null && "鼻子（顏色感測器）"].filter(Boolean);
    if (n < 2) return set(n ? "只找到一條腿" : "還沒找到腿", "兩個馬達都插進主機，哪一孔都可以。", "", "離線");
    if (h.running && this.now) return set(REAL[this.now], this.changed ? "數字改過了，要再送一次牠才知道。" : `連著「${h.name}」。`, this.changed ? "再送一次" : "停", this.changed ? "停" : "走反了");
    if (h.running) return set("牠在走了", "看牠是往前，還是往後。", "停", "走反了");
    if (miss.length) return set("兩條腿找到了", `還沒裝${miss.join("和")}也可以先走走看。`, "讓牠走三秒", this.went ? "走反了" : "離線");
    set("眼睛、鼻子、腿都找到了", `連著「${h.name}」。按下去，三個數字就裝進牠的腦袋。`, "送給年獸", this.went ? "走反了" : "離線");
  },
  async press() {
    const h = this.hub, t = $("liB").textContent; if (this.busy) return; if (!h) return this.plug(); if (t === "停") { await h.stop(); this.now = null; return this.live(); }
    const p = h.parts, full = p.eye != null && p.nose != null; this.busy = "正在傳過去"; this.live(); this.changed = false; try { await h.send(full ? code(this.want(), p) : walk(this.want(), p)); this.went = true; this.busy = ""; } catch { this.busy = ""; this.now = null; this.live(); $("nP").textContent = "沒有傳成功，再按一次。"; return; } this.live();
  },
  async side() {
    const t = $("liS").textContent, h = this.hub; if (t === "改用 USB 線") return this.plug("wire"); if (t === "停") { await h.stop(); this.now = null; return this.live(); }
    if (t === "走反了") { this.flip = !this.flip; try { localStorage.setItem("mh-flip-" + h.name, this.flip ? "1" : "0"); } catch { } if (h.running) await h.stop(); this.now = null; $("liB").textContent = ""; return this.press(); }
    if (h) h.close(); this.hub = null; this.now = null; this.s.mirror(null); this.phase = 1; this.view(); this.lit("");
  }
};
