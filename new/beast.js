/* 趕年獸。幾台年獸共用（現在是哪一台看 bots.js），同一個畫面，三個入口：
   fear 牠怕什麼（#beastfear，大螢幕第一張）：拿手、藍紙、紅紙擋住牠；看過牠逃，才能看牠的程式。這裡只看不改，改的在「改程式」
   link 連上主機（#beastlink）：照三步打開、連上，看零件找齊了沒；會走路的先把腳站好，讓電腦記住馬達現在幾度，左右才對得齊；再走走看，走反了就換過來
   code 改程式（#beastmake）：積木已經拼好，只能改數字和白色的格子。沒連主機，就用螢幕上的年獸試；連上了，按一下就傳進去，牠在想哪一塊，那一塊就亮
   主機的線在 link.js，換到「換一孔」那一頁也不用再連。 */
import { Stage, TOOLS, hand, wands } from "./nian.js?v=2026.12.30.7";
import { HUES, ACTS } from "./spike.js?v=2026.12.30.7";
import { Line, WIRE, AIR, LINK } from "./link.js?v=2026.12.30.7";
import { Bot, Kit, upright, square, slant } from "./bots.js?v=2026.12.30.7";
import { zero } from "./march.js?v=2026.12.30.7";
import { still } from "./body.js?v=2026.12.30.7";
import { treading } from "./stroll.js?v=2026.12.30.7";
import { trot } from "./pace.js?v=2026.12.30.7";

const $ = id => document.getElementById(id);
/* 只有眼睛（顏色感測器）的時候怎麼說；裝了耳朵（距離感測器），說法不一樣 */
const SAY = { start: ["牠怕什麼？", "牠一直往村子走。拿一樣東西，擋在牠的眼睛前面。"], go: ["牠往村子走了", "拿一樣東西，擋在牠的眼睛前面。"], bite: ["手擋不住牠", "換一樣東西試試看。"], in: ["走進村子，燈熄了", "再試一次，在牠進來以前擋住。"], beside: ["東西跑到牠旁邊了", "要擋在牠的眼睛前面。"] };
const EYED = { start: ["牠豎起耳朵了", "前面有東西才會衝。拿一樣東西，慢慢靠近牠。"], wait: ["牠沒發現你", "再靠近一點。"], go: ["發現了，衝過來！", "耳朵聽回音，量你離牠幾公分。"], bite: ["手擋不住牠", "快跑，換一樣東西試試看。"], in: ["衝進村子，燈熄了", "再試一次，在牠進來以前擋住。"], beside: ["跑到牠旁邊了", "耳朵只聽得到前面，站到牠面前。"] };
const DID = { back: ["牠逃了", "就往回跑"], spin: ["牠轉暈了", "就原地轉圈圈"], stop: ["牠不敢動", "就停住"] };
const NUMS = [["see", 10, 60, 10], ["speed", 10, 100, 10], ["flee", 1, 5, 1]], OPTS = { hue: [HUES, "怕的顏色"], act: [ACTS, "碰到以後"] }, INK = { red: TOOLS.red[1], blue: TOOLS.blue[1], yellow: TOOLS.yellow[1] };
const FLIP = "反了，換過來", ADD = "加裝耳朵";
/* 幾台年獸說法不一樣的地方：走走看的按鈕、在走的時候看什麼、走完問什麼、對了、接下來 */
const WALKS = { go: "讓牠走走看", watch: "看牠往哪邊走", ask: ["牠往哪邊走？", "有眼睛那一頭走在前面，就對了。"], good: "對，往前走", fine: "牠會走了。接下來換一個孔，看哪裡不一樣。", next: "換一孔試試看" };
const TALK = {
  duo: WALKS,
  beast: WALKS,
  paddle: { go: "讓牠走三秒", watch: "看牠的腳往哪邊踩", ask: ["腳往哪邊踩？", "跟下面的圖一樣，從前面踩下去，就對了。"], good: "對，往前踩", fine: "牠會走了。接下來換一換零件，走得更遠。", next: "換腳試試看" }
};
/* 顏色感測器回報的號碼（樂高的順序） */
const SEEN = { 0: ["黑色", "#20282b"], 1: ["桃紅色", "#c2478a"], 2: ["紫色", "#7a57a8"], 3: ["藍色", "#3f6f9f"], 4: ["天藍色", "#5fb0cb"], 5: ["青色", "#4ba89a"], 6: ["綠色", "#4c8a57"], 7: ["黃色", "#e6b63d"], 8: ["橘色", "#d9813a"], 9: ["紅色", "#c43a2c"], 10: ["白色", "#f7f7f2"] };

/* ---------- 積木：已經拼好，只能改數字和白色的格子 ---------- */
const turnIcon = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6.4A5.4 5.4 0 0 1 12.8 5M13 9.6A5.4 5.4 0 0 1 3.2 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M13.6 1.9V5.7H9.8ZM2.4 14.1V10.3H6.2Z" fill="currentColor"/></svg>`;
const num = (k, name) => `<span class="num"><button type="button" data-k="${k}" data-d="-1" aria-label="${name}少一點">−</button><b data-v="${k}"></b><button type="button" data-k="${k}" data-d="1" aria-label="${name}多一點">＋</button></span>`;
const opt = k => `<button class="opt" type="button" data-o="${k}"></button>`;
const block = (r, ...parts) => `<div class="rule" data-r="${r}">${parts.map(p => `<span>${p}</span>`).join("")}</div>`;
const blocks = (eye, real) => `<div class="cbox"><p>一直重複，從上面開始問</p>` + block("flee", `眼睛看到${opt("hue")}`, `就${opt("act")}${num("flee", "秒數")}秒`)
  + (eye ? block("go", `不然，${num("see", "距離")}公分內有東西`, `就衝，速度${num("speed", "速度")}`) + block("wait", "都沒有，就停下來", real ? "" : `<button type="button" class="eyeb" data-eye="how">怎麼裝</button><button type="button" class="eyeb" data-eye="off">拿掉</button>`)
    : block("go", "不然，就往前走", `速度${num("speed", "速度")}`) + `<button type="button" class="rule more" data-eye="${real ? "how" : "on"}"><span>${ADD}，就能多問一句</span></button>`) + `</div>`;

/* ---------- 真的積木：同一支程式，照樂高 App 的文字積木排出來。只給看，不能拉；白色的就是上面那幾格，改哪一格，那一塊就亮 ---------- */
const fld = (k, t) => `<b class="fld" data-f="${k}">${t}</b>`, pick = t => `<i class="rpick">${t}</i>`, blk = (c, html, r) => `<div class="blk ${c}"${r ? ` data-b="${r}"` : ""}>${html}</div>`;
const FLED = {
  back: s => blk("mv", `${pick("↓ 後退")}移動${fld("flee", s.flee)}${pick("秒")}`),
  spin: s => blk("mv", `向${pick("右：100")}移動${fld("flee", s.flee)}${pick("秒")}`),
  stop: s => blk("mv", "停止移動") + blk("ct", `等待${fld("flee", s.flee)}秒`)
};
const real = (s, p) => {
  const at = i => i == null ? "？" : "ABCDEF"[i], port = i => `<i class="port">${at(i)}</i>`, go = blk("mv", `開始向${pick("↑ 前進")}移動`, "go");
  const rest = s.eye ? `<div class="cb"><div class="blk ct">如果<span class="cond op"><span class="rep se">${port(p.eye)}距離（公分）</span>&lt;${fld("see", s.see)}</span>那麼</div><div class="rin">${go}</div><div class="blk ct mid">否則</div><div class="rin">${blk("mv", "停止移動", "wait")}</div><div class="foot"></div></div>` : go;
  return blk("ev hat", "當程式啟動時") + blk("mv", `將移動馬達設為${pick(at(p.legs[0]) + "+" + at(p.legs[1]))}`) + blk("mv", `將移動速度設為${fld("speed", s.speed)}%`)
    + `<div class="cb"><div class="blk ct">重複執行</div><div class="rin"><div class="cb"><div class="blk ct">如果<span class="cond se">${port(p.nose)}顏色是否為<b class="fld" data-f="hue"><i style="background:${INK[s.hue]}"></i>${HUES[s.hue][0]}</b>？</span>那麼</div><div class="rin" data-b="flee" data-f="act">${FLED[s.act](s)}</div><div class="blk ct mid">否則</div><div class="rin">${rest}</div><div class="foot"></div></div></div><div class="foot"></div></div>`;
};

export const Chase = {
  enter(mode) {
    if (!this.s) this.init(); if (this.mode !== mode || this.B !== Bot.now) this.asked = false; this.mode = mode; this.B = Bot.now; if (this.B.acts && !this.B.acts.includes(this.s.act)) this.s.act = this.B.acts[0]; Line.kind = Bot.now; Line.on = (e, x) => this.hear(e, x); Line.ready(); this.phase = mode === "fear" ? 0 : mode === "link" || Line.linked ? 2 : 1; this.met = this.met && mode === "fear";
    this.s.eye = mode === "fear" ? false : Kit.s.now.eye === "yes"; this.key = ""; this.fit(); this.view(); if (this.phase === 2) this.live(); this.s.fit(); this.s.run();
  },
  leave() { $("wandV").hidden = true; this.overed(); this.rung = false; Line.on = () => { }; this.wish = false; this.shelf(); this.pony(false); $("plugS").was = ""; cancelAnimationFrame(this.auto); this.s.hold(null); if (Line.hub && Line.hub.running) Line.stop(); },
  init() {
    this.s = new Stage($("stage"), k => this.say(k)); this.met = false; this.phase = 0;
    for (const k in TOOLS) { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.innerHTML = `<svg viewBox="-8 -9 16 23" aria-hidden="true"></svg>`; hand(b.firstChild, k); b.append(TOOLS[k][0]); $("hands").append(b); this.drag(b, k); }
    $("brain").addEventListener("click", e => {
      const b = e.target.closest("[data-d]"), o = e.target.closest("[data-o]"), x = e.target.closest("[data-eye]"), n = e.target.closest(".num"); if (x) return this.lens(x.dataset.eye); if (n && !b) return this.glow(n.querySelector("[data-v]").dataset.v); if (b) { const [k, lo, hi, st] = NUMS.find(n => n[0] === b.dataset.k); this.s[k] = Math.max(lo, Math.min(hi, this.s[k] + st * b.dataset.d)); }
      else if (o) { const k = o.dataset.o, all = k === "act" && this.B.acts || Object.keys(OPTS[k][0]); this.s[k] = all[(all.indexOf(this.s[k]) + 1) % all.length]; } else return; this.nums(); this.s.draw(); if (this.phase === 2) { this.changed = true; this.live(); } this.glow(b ? b.dataset.k : o.dataset.o);
    });
    /* 做棒子：三張圖照著做，做完就在這一頁試顏色、守村子 */
    $("wandS").innerHTML = ["每一種顏色拿兩塊積木，再拿一根灰色的長軸。", "兩塊疊起來，軸從上面插到底。搖一搖，不會掉就好了。", "紅、藍、黃各做一支。手抓上面，寬的那一面朝著牠的眼睛。"].map((t, i) => `<li><div data-w="${i}">${wands()}</div><p>${i + 1}. ${t}</p></li>`).join("");
    const done = () => { $("wandV").hidden = true; $("wandT").focus(); }; $("wandT").addEventListener("click", () => { $("wandV").hidden = false; $("wandV").scrollTop = 0; $("wandX").focus(); }); for (const k of ["wandX", "wandG"]) $(k).addEventListener("click", done); $("wandV").addEventListener("keydown", e => { if (e.key === "Escape") done(); });
    $("realT").addEventListener("click", () => { this.wish = !this.wish; this.shelf(); if (this.phase === 0 && $("realT").hidden) { this.idle(); $("nB").focus({ preventScroll: true }); } });
    $("nB").addEventListener("click", () => { if (this.phase === 0) { this.wish = true; this.shelf(); this.idle(); $("realT").focus({ preventScroll: true }); } else { this.phase = 2; this.view(); this.live(); $("nH").focus({ preventScroll: true }); } });
    $("liB").addEventListener("click", () => this.press()); $("liS").addEventListener("click", () => this.side()); $("liG").addEventListener("click", () => { this.rung = false; this.guard(); }); $("plugS").addEventListener("click", e => { if (e.target.closest("[data-zero]")) this.home0(); if (e.target.closest("[data-probe]")) this.weigh(); if (e.target.closest("[data-hand]")) this.stood(); const f = e.target.closest("[data-face]"); if (f) this.face(+f.dataset.face); }); $("liC").addEventListener("click", () => { const p = Line.parts; $("codeT").textContent = this.B.code(this.want(Line.turn), p.legs && p.legs.length > 1 && p.nose !== null ? { ...p, top: this.top } : { legs: [4, 5], eye: this.s.eye ? 2 : null, nose: 3 }, true); $("codeV").hidden = false; $("codeX").focus(); });
    $("codeC").addEventListener("click", async e => { try { await navigator.clipboard.writeText($("codeT").textContent); e.target.textContent = "複製好了"; } catch { const r = document.createRange(); r.selectNodeContents($("codeT")); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = "已選好，按 Ctrl+C"; } });
    const shut = () => { $("codeV").hidden = true; ($("realB").hidden ? $("nH") : $("liC")).focus(); }; $("codeX").addEventListener("click", shut); $("codeV").addEventListener("keydown", e => { if (e.key === "Escape") shut(); });
  },
  /* 積木照有沒有耳朵畫：連上主機就看真的有沒有插 */
  paint() { const real = this.phase === 2, key = `${this.s.eye}${real}`; if (key !== this.key) { this.key = key; $("brain").innerHTML = blocks(this.s.eye, real); } this.nums(); },
  nums() {
    for (const b of $("brain").querySelectorAll("[data-v]")) b.textContent = this.s[b.dataset.v];
    for (const b of $("brain").querySelectorAll("[data-o]")) { const k = b.dataset.o, v = this.s[k], t = OPTS[k][0][v][0]; if (b.dataset.at === v) continue; b.dataset.at = v; b.innerHTML = (INK[v] ? `<i style="background:${INK[v]}"></i>` : "") + t + turnIcon; b.setAttribute("aria-label", `${OPTS[k][1]}：${t}，按一下換一個`); } this.draw();
  },
  /* 真的積木：想看才打開（wish），白色格子那一塊看得到的時候才有 */
  shelf() { const fear = this.mode === "fear", can = fear ? this.met : !$("brain").hidden, on = !!this.wish && can, T = $("realT"); this.shown = on; T.hidden = fear ? !on : !can; $("beastmake").dataset.peek = fear && on; requestAnimationFrame(() => this.s.fit()); if (fear) $("nB").hidden = !can || on; $("liC").hidden = fear; $("realH").innerHTML = fear ? "這就是牠的程式。<br>牠在想哪一段，那一段就亮。" : "用樂高的積木寫，大概長這樣。白色的就是下面那幾格。"; $("realP").hidden = fear; T.setAttribute("aria-pressed", on); T.lastChild.textContent = on ? "收起積木" : "看真的積木"; $("realB").hidden = !on; this.draw(); },
  draw() { if (!this.shown) return; const P = Line.parts, p = Line.linked && P.legs && P.legs.length > 1 && P.nose != null ? P : { legs: [4, 5], eye: 2, nose: 3 }, S = $("realS"), html = real(this.s, p); if (S.was !== html) { S.was = html; S.innerHTML = html; $("realB").style.setProperty("--rows", (this.s.eye ? 28.2 : 20.8) + (this.s.act === "stop" ? 2.34 : 0)); } this.mark(); },
  /* 牠在想哪一句，積木的那一段也亮 */
  mark() { for (const r of $("realS").querySelectorAll("[data-b]")) r.classList.toggle("on", r.dataset.b === this.at); },
  /* 改了哪一格：那一格在積木的哪裡，亮兩下，被捲到外面就捲回來 */
  glow(k) {
    if (!this.shown) return; const S = $("realS"), off = () => { for (const e of S.querySelectorAll(".hit")) e.classList.remove("hit"); }; off(); const all = [...S.querySelectorAll(`[data-f="${k}"]`)]; if (!all.length) return;
    for (const e of all) { e.classList.add("hit"); const B = e.closest(".blk"); if (B) B.classList.add("hit"); } const r = (all[0].closest(".blk") || all[0]).getBoundingClientRect(), box = S.getBoundingClientRect(); if (r.top < box.top + 4) S.scrollTop -= box.top - r.top + 10; else if (r.bottom > box.bottom - 4) S.scrollTop += r.bottom - box.bottom + 10;
    clearTimeout(this.gt); this.gt = setTimeout(off, 2600);
  },
  /* 耳朵：在螢幕上先試試看；要裝真的，去看怎麼裝 */
  lens(what) {
    if (what === "how") { Kit.put({ to: { ...Kit.s.now, eye: "yes" }, j: 0, from: Bot.id + "make" }); return Bot.to("swap"); }
    this.s.eye = what === "on"; this.s.S.look(this.s.eye); this.s.st = "wait"; this.s.told = ""; this.paint(); this.idle(); this.s.run(); this.s.draw(); const b = $("brain").querySelector("[data-eye]"); if (b) b.focus({ preventScroll: true });
  },
  want(turn) { return { see: this.s.see, speed: this.s.speed, flee: this.s.flee, hue: this.s.hue, act: this.s.act, turn }; },
  view() {
    const p = this.phase, link = this.mode === "link", on = Line.linked; this.s.calm = p === 2; if (p !== 2) this.s.mirror(null); $("beastmake").dataset.phase = p; $("beastmake").dataset.mode = this.mode; $("brain").hidden = !p || link || p === 2 && !on; $("plugS").hidden = p !== 2 || on && !link; $("hands").hidden = p === 2; $("wandT").hidden = this.mode !== "code" || !p; $("live").hidden = p !== 2;
    $("nB").hidden = p === 0 ? !this.met : p === 2 || !Line.any; $("nB").textContent = p ? "裝進樂高" : "看牠的腦袋"; $("nN").hidden = p !== 1 || Line.any || !Line.known; if (p < 2) this.idle(); this.shelf(); requestAnimationFrame(() => this.s.fit());
  },
  idle() { const t = this.phase ? this.s.eye ? EYED.start : ["牠的腦袋只有兩句話", "改一個白色的格子，再拿紙擋擋看。"] : this.met ? this.wish ? ["牠只會照著做", "再拿紙擋擋看，看哪一段會亮。"] : ["想看牠的腦袋嗎？", "牠會走、會逃，都是程式決定的。"] : SAY.start; $("nH").textContent = t[0]; $("nP").textContent = t[1]; },
  lit(k) { this.at = /go|bite|other|beside/.test(k) ? "go" : k; for (const r of $("brain").querySelectorAll(".rule")) r.classList.toggle("on", r.dataset.r === this.at); if (this.shown) this.mark(); },
  /* 螢幕上的年獸在做什麼，用一句話說 */
  tell(k) { const H = HUES[this.s.hue][0], o = this.s.obj, not = (HUES[o && o.kind] || HUES[this.s.hue === "red" ? "blue" : "red"])[0], D = DID[this.s.act]; return k === "other" ? [`${not}，牠不怕`, "眼睛認得顏色，再換一張。"] : k === "flee" ? [`${H}！${D[0]}`, `眼睛一看到${H}，${D[1]}。`] : (this.s.eye ? EYED : SAY)[k]; },
  say(k) {
    if (this.phase === 2) return; const s = this.tell(k); this.lit(k); if (k === "flee" && !this.met && !this.phase) { this.met = true; setTimeout(() => this.phase || this.shelf(), 900); }
    if (!s || k === "wait" && !this.s.obj || k === "go" && !this.s.eye && !this.s.obj && !this.tried) return k === "wait" || k === "go" ? this.idle() : 0; this.tried = true; $("nH").textContent = s[0]; $("nP").textContent = s[1];
  },
  drag(b, k) {
    const S = this.s; let id = null, moved = 0, p0; const put = e => { const [x, y] = S.cm(e); S.hold(k, Math.max(2, Math.min(S.W - 4, x)), Math.max(-S.H + 14, Math.min(-6, y))); };
    b.addEventListener("pointerdown", e => { e.preventDefault(); id = e.pointerId; moved = 0; p0 = [e.clientX, e.clientY]; b.setPointerCapture(id); cancelAnimationFrame(this.auto); });
    b.addEventListener("pointermove", e => { if (e.pointerId !== id) return; moved = Math.max(moved, Math.hypot(e.clientX - p0[0], e.clientY - p0[1])); if (moved > 8) { b.classList.add("held"); put(e); } });
    const end = e => { if (e.pointerId !== id) return; id = null; b.classList.remove("held"); if (moved > 8) S.hold(null); else if (e.type === "pointerup") this.walkIn(k); }; b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.walkIn(k); } });
  },
  /* 只點一下：東西自己走到牠面前。擋不住的會被推著走 */
  walkIn(k) {
    const S = this.s, half = k === "hand" ? 4 : 4.8; cancelAnimationFrame(this.auto); let x = Math.max(9, Math.min(S.pos - 18, S.W * .36)), t = 0, last = performance.now();
    const f = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; t += dt; if (S.eye ? S.st === "wait" : S.st !== "in") x += (S.eye ? 17 : 6) * dt; x = Math.min(x, S.pos - half - 1.2); S.hold(k, x, -11.5); if (S.st === "flee" || S.st === "in" || t > 12 || x > S.W - 26 || x < 3) return setTimeout(() => S.hold(null), 700); this.auto = requestAnimationFrame(f); }; this.auto = requestAnimationFrame(f);
  },

  /* ---------- 主機 ---------- */
  hear(e, x) {
    if (this.phase !== 2) { if (e === "state") this.view(); return; }
    if (e === "gone" || e === "linked") { this.faced = null; this.miss = false; this.asked = this.changed = this.ran = false; if (e === "gone") this.s.mirror(null); this.fit(); this.view(); this.live(); if (e === "linked") $("nH").focus({ preventScroll: true }); return; }
    if (e === "say" && /^fear \d/.test(x)) { Line.now = null; return this.scare(+x.slice(5)); } if (e === "say" && x === "over") { Line.now = null; this.finish = true; return; } if (this.game && (e === "stop" || e === "gone")) { this.overed(this.finish); this.finish = false; }
    if (e === "say" && /^foot /.test(x)) { Line.now = null; this.crook = x.split(" ").slice(1).map(Number); this.s.from = this.far; /* 量完走回起跑的地方，才不會擋到字 */ return this.live(); }
    if (e === "say") { if (!/^(go|flee|wait|rush)$/.test(x)) return; return this.live(); } if (e === "stop") { this.zeroing = false; if (this.mode === "link" && this.ran && !Line.broke) this.asked = true; return this.live(); }
    if (e === "parts") { const p = Line.parts; this.pace(p); this.s.mirror({ far: this.far, laps: this.laps, v: this.v, run: !!Line.hub.running, now: Line.now, cm: p.eye === null || p.mm < 0 ? null : p.mm / 10, color: p.nose === null ? null : p.color, legs: p.legs.length, eye: p.eye !== null, nose: p.nose !== null }); if (x) { this.fit(); this.live(); } else if (this.B.aim && !this.top) this.live(); return; }
    this.live();
  },
  /* 兩顆馬達各轉了多少，換成往前走幾公分（一圈走多遠，用電腦算的那個數字）。只有一邊在轉是在對齊，不算走路 */
  pace(p) {
    const L = p.legs || [], way = this.B.ahead(L, Line.turn), old = this.degs || {}, D = L.map((i, j) => i in old ? ((p.deg[i] - old[i] + 540) % 360 - 180) * way[j] : 0); this.degs = p.deg; this.far = this.far || 0; this.laps = this.laps || 0; this.v = 0;
    if (D.length < 2) return; const both = Math.abs(D[0]) > 1 && Math.abs(D[1]) > 1 && D[0] * D[1] > 0, d = (D[0] + D[1]) / 2; this.laps += d / 360; if (both) { this.v = d / 360 * this.B.lap(Kit.s.now); this.far += this.v; }
  },
  /* 會走路的：腳站好的時候，馬達各是幾度（對過才有） */
  get top() { return Line.hub ? upright(Line.hub.name, Line.parts.legs || []) : null; },
  /* 腳要先站好：左右兩邊各自好了沒 */
  stand() { const p = Line.parts, L = p.legs || [], F = this.B.face, row = (i, t) => { const ok = slant(p.deg[i]) < 9; return `<li${ok ? ' class="on"' : ""}><b>${t}</b><span>${ok ? this.B.stand[2] : "再轉一點點"}</span></li>`; }; const btn = F && !Line.hub.running; return this.faced && F ? `<div class="stood">${still(0)}<div class="turns">${btn ? F.more.map((t, i) => `<button class="sub" type="button" data-face="${i}">${t}</button>`).join("") : ""}</div></div>` : `<div class="stood">${still(0)}<ul class="found">${row(L[0], "左邊的腳")}${row(L[1], "右邊的腳")}</ul></div>${btn ? `<button class="sub homing" type="button" data-hand>${F.hand}</button>` : ""}`; },
  /* 走完問往哪邊走：旁邊放一台一直往前走的，照著比 */
  pony(on) { const e = $("plugS").querySelector(".tread"); if (on && e && !e.firstChild) this.m = trot(e, this.B, Kit.s.now); if (!on && this.m) { this.m.stop(); this.m = null; } },
  /* 真的有沒有插耳朵，積木就跟著多一句或少一句 */
  fit() { if (Line.linked && Line.parts.legs) { const eye = Line.parts.eye !== null; if (eye !== this.s.eye) this.s.eye = eye; } this.paint(); },
  /* 零件找到了沒 */
  found() { const p = Line.parts, L = p.legs || [], at = i => "ABCDEF"[i], C = p.nose == null ? null : SEEN[p.color], row = (on, t, s) => `<li${on ? ' class="on"' : ""}><b>${t}</b><span>${s}</span></li>`; return `<ul class="found">${row(L.length > 0, "左邊的馬達", L.length > 0 ? `插在 ${at(L[0])}` : "還沒找到")}${row(L.length > 1, "右邊的馬達", L.length > 1 ? `插在 ${at(L[1])}` : "還沒找到")}${row(p.nose != null, "眼睛", p.nose == null ? "還沒找到" : C ? `看到<i style="background:${C[1]}"></i>${C[0]}` : "拿紅紙給牠看")}${p.eye != null ? row(true, "耳朵", p.mm < 0 ? "前面沒東西" : `前面 ${Math.round(p.mm / 10)} 公分`) : ""}</ul>${this.mode === "link" && this.B.aim && this.top && !Line.hub.running ? `<button class="sub homing" type="button" data-zero>${this.B.zero[0]}</button>${this.B.probe ? `<button class="sub homing" type="button" data-probe>走歪了？量一量</button>` : ""}` : ""}`; },
  /* 現在該說什麼、按鈕寫什麼 */
  live() {
    $("liG").hidden = true; if (this.phase !== 2) return; const h = Line.hub, link = this.mode === "link", B = this.B, T = TALK[B.id], aim = B.aim && Line.linked && Line.legs > 1 && !this.top, set = (t, d, b, s) => { $("nH").textContent = t; $("nP").textContent = d; $("liB").textContent = b || ""; $("liB").hidden = !b; $("liS").textContent = s || ""; $("liS").hidden = !s; }, now = Line.now; this.lit(now === "rush" ? "go" : now || ""); $("brain").classList.toggle("off", !!Line.busy);
    const box = $("plugS"), none = Line.known && !Line.any, asks = this.asked && !aim, html = !Line.linked ? none ? "" : Line.guide() : aim ? this.stand() : asks ? `<div class="tread">${B.aim ? "" : treading()}</div>` : this.found(); box.hidden = !(!Line.linked || link || aim); if (!link && Line.linked) $("brain").hidden = !!aim; this.shelf(); if (!box.hidden && box.was !== html) { this.pony(false); box.was = html; box.innerHTML = html; } this.pony(asks && B.aim && link); box.classList.toggle("off", !!Line.busy && Line.linked);
    if (Line.busy) return set(Line.busy, Line.linked ? "很快，不用一秒。" : Line.how === "air" ? "跳出來的視窗，選你們盒子上的號碼。" : "跳出來的視窗，選清單裡的那一個。", "", "");
    if (!Line.linked) { if (none) return set("這台不能連主機", "請用電腦或 Chromebook 的 Chrome 開這一頁。", "", link ? "" : "用螢幕上的年獸試"); return set(Line.fail ? "還沒連上" : "先把主機打開", Line.fail || "照下面三步做。", LINK, Line.ok.air && Line.ok.wire ? Line.how === "air" ? WIRE : AIR : link ? "" : "用螢幕上的年獸試"); }
    const p = Line.parts, n = Line.legs, low = h.battery < 25 ? `電只剩 ${h.battery}%，先插線充電。` : "";
    if (n < 2) return set(n ? "只找到一顆馬達" : "還沒找到馬達", "線要插到底，會聽到喀一聲。", "", "離線");
    if (Line.broke && !h.running) return set("牠停住了", "看馬達和眼睛的線有沒有插緊，再按一次。", link ? T.go : "送給年獸", "離線");
    if (aim && B.face && h.running) return set("正在轉", "手拿開，牠自己會停。", "停", "");
    if (aim && B.face) return this.faced ? set("米色插銷都在最前面嗎？", this.miss ? "沒有傳成功，再按一次。" : `對了按「${B.stand[3]}」，不對就按那隻腳。`, B.stand[3], "離線") : set("先讓兩隻腳自己轉", this.miss ? "沒有傳成功，再按一次。" : low || "把牠拿起來，腳不要碰到東西，再按一下。", B.face.go, "離線");
    if (aim) return set(B.stand[0], B.stand[1], B.stand[3], "離線");
    if (h.running && this.zeroing === true) return set(B.zero[1], B.zero[2], "停", "");
    if (link) {
      if (h.running) return this.zeroing === "probe" ? set("正在量", "走 4 圈，自己會停。先不要碰牠。", "停", "") : set(T.watch, "有眼睛那一頭是前面。", "停", ""); if (this.asked) return set(...T.ask, T.good, FLIP); if (this.crook) return set(...this.crooked(), T.next, "再走一次"); if (Kit.s.went) return set("連好了", low || T.fine, T.next, "再走一次");
      return set(p.nose == null ? "馬達找到了，眼睛還沒" : "都找到了", low || (B.aim ? "放在地上，讓牠走 3 圈，自己會停。" : "把牠放在地上，讓牠走三秒。"), T.go, B.aim ? B.stand[4] : "離線");
    }
    const g = this.game; $("liG").hidden = !(this.B.match && this.top && !h.running && p.nose != null && !g); if (g && h.running) { const s = g.end ? Math.max(0, Math.ceil((g.end - performance.now()) / 1000)) : 60, H = HUES[this.s.hue][0]; return g.k < 0 ? set("準備", "牠先歸零，叫一聲就開始。", "停", "") : set(`現在怕${H}`, now === "flee" ? "趕走了！嗶一聲就會換顏色，先把棒子拿開。" : now === "rush" ? `拿錯了，牠衝過來了！快換${H}。` : `快拿${H}，擋在牠的眼睛前面。還有 ${s} 秒。`, "停", ""); }
    if (this.rung && !h.running) return set("時間到", "看牠停在哪裡。離村子最近的那一隻贏。", "送給年獸", "離線");
    if (p.nose == null) return set("還沒找到眼睛", "顏色感測器的線插緊一點，要插到底。", "", "離線");
    if (h.running && now) return set(now === "go" ? this.s.eye ? "看到東西，往前衝" : "一直往前走" : now === "wait" ? "什麼都沒有，停下來" : `碰到${HUES[this.s.hue][0]}，${ACTS[this.s.act][0]}`, this.changed ? "改過了，要再送一次牠才知道。" : now === "go" ? `拿${HUES[this.s.hue][0]}，擋在牠的眼睛前面。` : `連著「${h.name}」。`, this.changed ? "再送一次" : "停", this.changed ? "停" : Kit.s.went ? "" : FLIP);
    if (h.running) return set("送過去了", "看牠怎麼走。", "停", ""); set("積木拼好了", low || "白色的格子都可以改，改好再送過去。", "送給年獸", "離線");
  },
  async press() {
    const t = $("liB").textContent; if (Line.busy) return; if (!Line.linked) { this.asked = this.changed = this.ran = false; return Line.link(); } if (t === "停") return Line.stop();
    if (this.B.face && t === this.B.face.go) return this.face(); if (this.B.aim && t === this.B.stand[3]) return this.stood();
    if (this.mode === "link") { const T = TALK[this.B.id]; if (t === T.good) { Kit.put({ went: true }); this.asked = false; return this.live(); } if (t === T.next) return Bot.to("walk"); return this.stroll(); }
    this.rung = false; this.changed = false; const top = this.top; if (!await Line.run((p, turn) => this.B.code(this.want(turn), { ...p, top })) && Line.linked) $("nP").textContent = "沒有傳成功，再按一次。";
  },
  /* 守村子：60 秒。趕走一次就換一種怕的顏色，拿錯牠會衝 2 秒。順序每次重抽，連著的不一樣；主機自己叫、換燈，這裡跟著改 */
  async guard() {
    if (Line.busy || !this.top) return; const L = Object.keys(HUES), order = []; while (order.length < 30) { const k = Math.random() * L.length | 0; if (k !== order[order.length - 1]) order.push(k); }
    const top = this.top; this.mine = this.mine || this.s.hue; this.game = { L, k: -1, end: 0 }; this.changed = false; if (!await Line.run((p, turn) => this.B.match({ ...this.want(turn), hues: L, order }, { ...p, top }))) { this.overed(); if (Line.linked) $("nP").textContent = "沒有傳成功，再按一次。"; }
  },
  /* 主機說現在怕第幾種 */
  scare(k) { const g = this.game; if (!g) return; if (!g.end) { g.end = performance.now() + 6e4; g.t = setInterval(() => this.live(), 500); } g.k = k; this.s.hue = g.L[k]; this.paint(); this.live(); },
  /* 比完、按停、斷線：怕的顏色改回他們自己選的 */
  overed(done) { const g = this.game; if (!g) return; clearInterval(g.t); this.game = null; this.rung = !!done; this.s.hue = this.mine; this.mine = null; this.paint(); this.live(); },
  /* 站好了：記下現在馬達各是幾度。兩隻腳的接著先把左腳轉到後面，才能走 */
  async stood() { if (Line.busy || Line.legs < 2 || Line.hub.running) return; const p = Line.parts, at = {}; for (const i of p.legs) at[i] = square(p.deg[i]); this.faced = null; this.miss = false; Kit.put({ top: { name: Line.hub.name, at } }); this.fit(); this.view(); this.live(); if (this.B.id === "duo") await this.home0(); },
  /* 不用手轉（老師 2026-12-30 想的）：馬達圓盤和外殼各有一個記號，對齊就是 0 度。插銷照記號插，兩邊走最近的路轉到 0 度就在最前面。
     沒照記號插的，一隻一隻再轉 90 度（圓盤四個洞，最多按三次）。i：0 左腳、1 右腳，不給就是兩隻都轉到 0 */
  async face(i) {
    const L = Line.parts.legs || []; if (Line.busy || L.length < 2 || Line.hub.running) return; const was = this.faced, at = { ...(was || { [L[0]]: 0, [L[1]]: 0 }) }; if (i >= 0) at[L[i]] = (at[L[i]] + 90) % 360;
    this.asked = this.ran = false; this.faced = at; this.miss = false; if (!await Line.run((p, turn) => zero({ turn }, { ...p, top: at })) && Line.linked) { this.faced = was; this.miss = true; this.live(); } // 零件每 0.1 秒回報一次，會重寫這句話，所以記著
  },
  /* 歸零：兩邊轉回站好的位置就停。不是走路，所以停了不問往哪邊走 */
  async home0() { if (Line.busy || !this.top) return; const top = this.top; this.asked = this.ran = false; this.crook = null; this.zeroing = true; if (!await Line.run((p, turn) => this.B.reset({ turn }, { ...p, top })) && Line.linked) { this.zeroing = false; this.live(); $("nP").textContent = "沒有傳成功，再按一次。"; } },
  /* 走歪了：走 4 圈，主機的陀螺儀分開算右腳踩、左腳踩各把車頭轉幾度（march.js 的 probe） */
  async weigh() { if (Line.busy || !this.top) return; const top = this.top; this.asked = this.ran = false; this.zeroing = "probe"; this.crook = null; if (!await Line.run((p, turn) => this.B.probe({ turn }, { ...p, top })) && Line.linked) { this.zeroing = false; this.live(); $("nP").textContent = "沒有傳成功，再按一次。"; } },
  crooked() { const [r, l] = this.crook, d = v => Math.abs(v) < 5 ? "幾乎沒轉" : `往${v > 0 ? "左" : "右"} ${(Math.abs(v) / 10).toFixed(1)} 度`, all = r + l, big = Math.abs(all) >= 20, near = Math.sign(r) === Math.sign(l) && Math.min(Math.abs(r), Math.abs(l)) > Math.max(Math.abs(r), Math.abs(l)) * .5; return [big ? `每走一圈，${d(all)}` : "走得很直", `右腳踩${d(r)}，左腳踩${d(l)}。${!big ? "" : near ? "看後輪正不正。" : "重新站好，再量一次。"}`]; },
  async stroll() { this.asked = this.zeroing = false; this.crook = null; this.ran = true; const top = this.top; if (!await Line.run((p, turn) => this.B.first({ speed: 40, turn }, { ...p, top })) && Line.linked) $("nP").textContent = "沒有傳成功，再按一次。"; },
  async side() {
    const t = $("liS").textContent; if (t === WIRE || t === AIR) return Line.change(); if (t === "停") return Line.stop(); if (t === "再走一次") return this.stroll(); if (this.B.aim && t === this.B.stand[4]) { this.faced = null; Kit.put({ top: null }); return this.live(); }
    if (t === FLIP) { Line.flip(); if (this.mode === "link") return this.stroll(); await Line.stop(); return this.press(); }
    if (t === "離線") { this.asked = false; this.s.mirror(null); Line.off(); return this.mode === "link" ? this.view() : this.home(); } this.home();
  },
  /* 不連主機，回到螢幕上的年獸 */
  home() { this.phase = 1; this.s.eye = Kit.s.now.eye === "yes"; this.paint(); this.view(); this.lit(""); this.s.run(); }
};
