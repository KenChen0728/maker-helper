/* 趕年獸。三層：
   0 牠怕什麼：拿手、藍紙、紅紙靠近牠
   1 牠的腦袋：三塊拼好的積木，只能改裡面的數字和兩個選項，改了再拿紙試
   2 裝進樂高：照三步打開主機、連上，網頁把同一顆腦袋傳進去；牠在想哪一塊，那一塊就亮 */
import { Stage, TOOLS, hand } from "./nian.js?v=2026.12.24.11";
import { Hub, can, code, walk, HUES, ACTS } from "./spike.js?v=2026.12.24.11";

const $ = id => document.getElementById(id);
const SAY = { start: ["牠怕什麼？", "拿一樣東西，慢慢靠近牠。"], wait: ["牠沒看到你", "再靠近一點。"], go: ["看到了，衝過來！", "眼睛在量你離牠幾公分。"], bite: ["手擋不住牠", "快跑，換一樣東西試試看。"], in: ["衝進村子，燈熄了", "再試一次，在牠進來以前擋住。"], beside: ["跑到牠旁邊了", "眼睛只看得到前面，站到牠面前。"] };
const DID = { back: ["牠逃了", "就往回跑"], spin: ["牠轉暈了", "就原地轉圈圈"], stop: ["牠不敢動", "就停住"] };
const NUMS = [["see", 10, 60, 10], ["power", 20, 100, 10], ["flee", 1, 5, 1]], OPTS = { hue: [HUES, "怕的顏色"], act: [ACTS, "碰到以後"] }, INK = { red: TOOLS.red[1], blue: TOOLS.blue[1] };
const GAIT = "換一種走法", WIRE = "改用 USB 線", AIR = "改用藍牙", LINK = "連接主機";

/* ---------- 積木：已經拼好，只能改數字和白色的格子 ---------- */
const swap = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6.4A5.4 5.4 0 0 1 12.8 5M13 9.6A5.4 5.4 0 0 1 3.2 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M13.6 1.9V5.7H9.8ZM2.4 14.1V10.3H6.2Z" fill="currentColor"/></svg>`;
const num = (k, name) => `<span class="num"><button type="button" data-k="${k}" data-d="-1" aria-label="${name}少一點">−</button><b data-v="${k}"></b><button type="button" data-k="${k}" data-d="1" aria-label="${name}多一點">＋</button></span>`;
const opt = k => `<button class="opt" type="button" data-o="${k}"></button>`;
const block = (r, ...parts) => `<div class="rule" data-r="${r}">${parts.map(p => `<span>${p}</span>`).join("")}</div>`;
const blocks = `<div class="cbox"><p>一直重複，從上面開始問</p>` + block("flee", `鼻子碰到${opt("hue")}`, `就${opt("act")}${num("flee", "秒數")}秒`) + block("go", `不然，看到${num("see", "距離")}公分內`, `就衝，力氣${num("power", "力氣")}`) + block("wait", "都沒有，就停下來") + `</div>`;

/* ---------- 主機長這樣：1 是開機的大按鈕，2 是藍牙鍵 ---------- */
const HEART = [".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."];
const brick = air => `<svg viewBox="0 0 104 152" aria-hidden="true"><rect x="5" y="6" width="96" height="144" rx="9" fill="#071318" opacity=".4"/><rect x="3" y="3" width="96" height="144" rx="9" fill="#f3ecdc"/>` + ["A", "B", "C", "D", "E", "F"].map((t, i) => `<text x="${i % 2 ? 90 : 12}" y="${47 + (i >> 1) * 30}" font-size="8" text-anchor="middle" fill="#8d8674" font-family="system-ui, sans-serif">${t}</text>`).join("") +
  HEART.map((r, y) => [...r].map((c, x) => `<rect x="${26.5 + x * 10}" y="${38 + y * 10}" width="8" height="8" rx="1.4" fill="${c === "x" ? "#f0b64d" : "#ddd4c0"}"/>`).join("")).join("") + `<rect x="24" y="115" width="54" height="17" rx="8.5" fill="#ddd4c0"/><circle cx="51" cy="123.500" r="12.500" fill="#f0b64d"/><text x="51" y="129" font-size="15" font-weight="700" text-anchor="middle" fill="#231a08" font-family="system-ui, sans-serif">1</text>` +
  (air ? `<g class="wink"><circle cx="84" cy="20" r="8.500" fill="#4f86c6"/><path d="M80.8 16.800L87 22.800L84 25.600V14.400L87 17.200L80.800 23.200" fill="none" stroke="#fff" stroke-width="1.300" stroke-linejoin="round" stroke-linecap="round"/></g><circle cx="66" cy="20" r="8.500" fill="#f0b64d"/><text x="66" y="25" font-size="13" font-weight="700" text-anchor="middle" fill="#231a08" font-family="system-ui, sans-serif">2</text>` : "") + `</svg>`;
/* 一格一段，斷行只斷在兩段中間 */
const STEPS = { air: [["按大按鈕，", "開機。"], ["按藍牙鍵，", "燈會閃。"], [`按「${LINK}」，`, "選你們盒子上的號碼。"]], wire: [["按大按鈕，", "開機。"], ["用 USB 線", "接到電腦。"], [`按「${LINK}」，`, "選清單裡的那一個。"]] };

export const Chase = {
  enter() { if (!this.s) this.init(); this.s.fit(); this.s.run(); },
  init() {
    this.s = new Stage($("stage"), k => this.say(k)); this.met = false; this.phase = 0; this.turn = 0; this.how = "air"; this.can = { air: false, wire: false }; can().then(c => { this.can = c; this.view(); });
    for (const k in TOOLS) { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.innerHTML = `<svg viewBox="-8 -9 16 23" aria-hidden="true"></svg>`; hand(b.firstChild, k); b.append(TOOLS[k][0]); $("hands").append(b); this.drag(b, k); }
    $("brain").innerHTML = blocks;
    $("brain").addEventListener("click", e => {
      const b = e.target.closest("[data-d]"), o = e.target.closest("[data-o]"); if (b) { const [k, lo, hi, st] = NUMS.find(n => n[0] === b.dataset.k); this.s[k] = Math.max(lo, Math.min(hi, this.s[k] + st * b.dataset.d)); }
      else if (o) { const k = o.dataset.o, all = Object.keys(OPTS[k][0]); this.s[k] = all[(all.indexOf(this.s[k]) + 1) % all.length]; } else return; this.nums(); this.s.draw(); if (this.phase === 2) { this.changed = true; this.live(); }
    }); this.nums();
    $("nB").addEventListener("click", () => { if (this.phase === 0) { this.phase = 1; this.view(); $("nH").focus({ preventScroll: true }); } else this.plug(); });
    $("liB").addEventListener("click", () => this.press()); $("liS").addEventListener("click", () => this.side()); $("liC").addEventListener("click", () => { const p = this.hub && this.hub.parts; $("codeT").textContent = code(this.want(), p && p.legs.length > 1 && p.eye !== null && p.nose !== null ? p : { legs: [0, 1], eye: 2, nose: 3 }, true); $("codeV").hidden = false; $("codeX").focus(); });
    $("codeC").addEventListener("click", async e => { try { await navigator.clipboard.writeText($("codeT").textContent); e.target.textContent = "複製好了"; } catch { const r = document.createRange(); r.selectNodeContents($("codeT")); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = "已選好，按 Ctrl+C"; } });
    const shut = () => { $("codeV").hidden = true; $("liC").focus(); }; $("codeX").addEventListener("click", shut); $("codeV").addEventListener("keydown", e => { if (e.key === "Escape") shut(); }); this.view();
  },
  nums() {
    for (const b of $("brain").querySelectorAll("[data-v]")) b.textContent = this.s[b.dataset.v];
    for (const b of $("brain").querySelectorAll("[data-o]")) { const k = b.dataset.o, v = this.s[k], t = OPTS[k][0][v][0]; if (b.dataset.at === v) continue; b.dataset.at = v; b.innerHTML = (INK[v] ? `<i style="background:${INK[v]}"></i>` : "") + t + swap; b.setAttribute("aria-label", `${OPTS[k][1]}：${t}，按一下換一個`); }
  },
  want() { return { see: this.s.see, power: this.s.power, flee: this.s.flee, hue: this.s.hue, act: this.s.act, turn: this.turn }; },
  view() {
    const p = this.phase, any = this.can.air || this.can.wire; $("beastmake").dataset.phase = p; $("brain").hidden = !p || p === 2 && !this.linked; $("plugS").hidden = p !== 2 || this.linked; $("hands").hidden = p === 2; $("live").hidden = p !== 2; $("nB").hidden = p === 0 ? !this.met : p === 2 || !any; $("nB").textContent = p ? "裝進樂高" : "看牠的腦袋"; $("nN").hidden = p !== 1 || any;
    if (p < 2) this.idle(); requestAnimationFrame(() => this.s.fit());
  },
  idle() { const t = this.phase ? ["這是牠的腦袋", "改一個地方，再拿紙試。"] : this.met ? ["想改牠的腦袋嗎？", "牠會衝、會逃，都是程式決定的。"] : SAY.start; $("nH").textContent = t[0]; $("nP").textContent = t[1]; },
  lit(k) { for (const r of $("brain").querySelectorAll(".rule")) r.classList.toggle("on", r.dataset.r === (/go|bite|other/.test(k) ? "go" : k)); },
  /* 螢幕上的年獸在做什麼，用一句話說 */
  tell(k) { const H = HUES[this.s.hue][0], not = HUES[this.s.hue === "red" ? "blue" : "red"][0], D = DID[this.s.act]; return k === "other" ? [`${not}，牠不怕`, "鼻子認得顏色，再換一張。"] : k === "flee" ? [`${H}！${D[0]}`, `鼻子一碰到${H}，${D[1]}。`] : SAY[k]; },
  say(k) { if (this.phase === 2) return; const s = this.tell(k); if (!s) return; if (k === "wait" && !this.s.obj) this.idle(); else { $("nH").textContent = s[0]; $("nP").textContent = s[1]; } if (k === "flee" && !this.met) { this.met = true; setTimeout(() => this.phase || ($("nB").hidden = false), 900); } this.lit(k); },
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
  /* 先看三步：開機、按藍牙鍵、連接 */
  plug(how) { this.phase = 2; this.linked = false; this.how = how || (this.can.air ? "air" : "wire"); this.fail = ""; this.busy = ""; this.steps(); this.view(); this.live(); $("nH").focus({ preventScroll: true }); },
  steps() { $("plugS").innerHTML = brick(this.how === "air") + `<ol>${STEPS[this.how].map(t => `<li>${t.join("<wbr>")}</li>`).join("")}</ol>`; },
  link() {
    this.busy = "正在連"; this.fail = ""; this.changed = this.went = this.tried = false; this.now = null; this.partKey = ""; const h = this.hub = new Hub((e, x) => this.hub === h && this.hear(e, x)); this.live();
    h.connect(this.how).then(() => { if (this.hub !== h) return h.close(); this.busy = ""; this.linked = true; try { this.turn = +localStorage.getItem("mh-flip-" + h.name) % 4 || 0; } catch { } this.view(); this.live(); $("nH").focus({ preventScroll: true }); }).catch(e => {
      h.close(); if (this.hub !== h) return; this.hub = null; this.busy = "";
      this.fail = e.name === "NotFoundError" ? this.how === "air" ? "沒有選到。清單裡沒有你們的號碼，就看藍牙鍵的燈有沒有在閃。" : "沒有選到。清單是空的，就看 USB 線有沒有插好。" : e.name === "SecurityError" ? "這個網頁不能連樂高。請老師換一個網址開。" : e.message === "quiet" ? "主機沒有回答，可能要先更新。請老師看一下。" : "連不上。SPIKE App 開著要先關掉，主機關掉再開一次。"; this.live();
    });
  },
  hear(e, x) {
    if (e === "gone") { this.hub = null; this.linked = false; this.busy = ""; this.now = null; this.fail = "斷線了。主機可能沒電，或離太遠。"; this.s.mirror(null); this.view(); return this.live(); }
    if (e === "say" && /^(go|flee|wait)$/.test(x)) { this.now = x; return this.live(); } if (e === "stop") { this.now = null; return this.live(); }
    if (e === "parts") { const p = x, key = p.legs.length + ":" + p.eye + ":" + p.nose + ":" + (p.legs + ""); this.s.mirror({ now: this.now, cm: p.eye === null || p.mm < 0 ? null : p.mm / 10, color: p.nose === null ? null : p.color, legs: p.legs.length, eye: p.eye !== null, nose: p.nose !== null }); if (key !== this.partKey) { this.partKey = key; this.live(); } }
  },
  /* 現在該說什麼、按鈕寫什麼 */
  live() {
    if (this.phase !== 2) return; const h = this.hub, set = (t, d, b, s) => { $("nH").textContent = t; $("nP").textContent = d; $("liB").textContent = b || ""; $("liB").hidden = !b; $("liS").textContent = s || ""; $("liS").hidden = !s; }; this.lit(this.now || ""); $("brain").classList.toggle("off", !!this.busy); $("liC").hidden = !this.linked || !!this.busy;
    if (this.busy) return set(this.busy, this.linked ? "很快，不用一秒。" : this.how === "air" ? "跳出來的視窗，選你們盒子上的號碼。" : "跳出來的視窗，選清單裡的那一個。", "", "");
    if (!this.linked) return set(this.fail ? "還沒連上" : "先把主機打開", this.fail || "照下面三步做。", LINK, this.can.air && this.can.wire ? this.how === "air" ? WIRE : AIR : "回到螢幕上的年獸");
    const p = h.parts, n = p.legs ? p.legs.length : 0, miss = [p.eye == null && "眼睛（距離感測器）", p.nose == null && "鼻子（顏色感測器）"].filter(Boolean), low = h.battery < 25 ? `電只剩 ${h.battery}%，先插線充電。` : "", way = this.tried ? `這是第 ${this.turn + 1} 種走法，一共 4 種。` : "";
    if (n < 2) return set(n ? "只找到一條腿" : "還沒找到腿", "兩個馬達都插進主機，哪一孔都可以。", "", "離線");
    if (h.running && this.now) return set(this.now === "go" ? "看到東西，往前衝" : this.now === "wait" ? "什麼都沒有，停下來" : `碰到${HUES[this.s.hue][0]}，${ACTS[this.s.act][0]}`, this.changed ? "改過了，要再送一次牠才知道。" : way || `連著「${h.name}」。`, this.changed ? "再送一次" : "停", this.changed ? "停" : GAIT);
    if (h.running) return set("牠在走了", way || "看牠是不是往前走。", "停", GAIT);
    if (miss.length) return set("兩條腿找到了", low || (miss.length > 1 ? "還沒裝眼睛和鼻子，先走走看。" : `還沒裝${miss[0]}。`), "讓牠走三秒", this.went ? GAIT : "離線");
    set("眼睛、鼻子、腿都找到了", low || "按下去，就裝進牠的腦袋。", "送給年獸", this.went ? GAIT : "離線");
  },
  async press() {
    const h = this.hub, t = $("liB").textContent; if (this.busy) return; if (!this.linked) return this.link(); if (t === "停") { await h.stop(); this.now = null; return this.live(); }
    const p = h.parts, full = p.eye != null && p.nose != null; this.busy = "正在傳過去"; this.live(); this.changed = false; try { await h.send(full ? code(this.want(), p) : walk(this.want(), p)); this.went = true; this.busy = ""; } catch { this.busy = ""; this.now = null; this.live(); if (this.linked) $("nP").textContent = "沒有傳成功，再按一次。"; return; } this.live();
  },
  async side() {
    const t = $("liS").textContent, h = this.hub; if (t === WIRE || t === AIR) { this.how = t === WIRE ? "wire" : "air"; this.fail = ""; this.steps(); return this.live(); } if (t === "停") { await h.stop(); this.now = null; return this.live(); }
    if (t === GAIT) { this.turn = (this.turn + 1) % 4; this.tried = true; try { localStorage.setItem("mh-flip-" + h.name, this.turn); } catch { } if (h.running) await h.stop(); this.now = null; $("liB").textContent = ""; return this.press(); }
    this.hub = null; if (h) h.close(); this.linked = false; this.now = null; this.s.mirror(null); this.phase = 1; this.view(); this.lit("");
  }
};
