/* 連主機的那條線。年獸（beast.js）、換一孔（pace.js）、換腳（stroll.js）、會走的機器（walker.js）共用同一條：在一頁連上了，換到別頁不用再連一次。
   畫面各頁自己畫，這裡只管現在連到哪、找到哪些零件、傳程式。有變化就叫 Line.on（現在開著的那一頁）。 */
import { Hub, can } from "./spike.js?v=2026.12.30.11";

export const WIRE = "改用 USB 線", AIR = "改用藍牙", LINK = "連接主機";
const HEART = [".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."];
/* 主機長這樣：1 是開機的大按鈕，2 是藍牙鍵。lit＝現在講到哪一個（簡報用） */
export const brick = (air, lit = 0) => `<svg viewBox="0 0 104 152" aria-hidden="true"><rect x="5" y="6" width="96" height="144" rx="9" fill="#071318" opacity=".4"/><rect x="3" y="3" width="96" height="144" rx="9" fill="#f3ecdc"/>` + ["A", "B", "C", "D", "E", "F"].map((t, i) => `<text x="${i % 2 ? 90 : 12}" y="${47 + (i >> 1) * 30}" font-size="8" text-anchor="middle" fill="#8d8674" font-family="system-ui, sans-serif">${t}</text>`).join("") +
  HEART.map((r, y) => [...r].map((c, x) => `<rect x="${26.5 + x * 10}" y="${38 + y * 10}" width="8" height="8" rx="1.4" fill="${c === "x" ? "#f0b64d" : "#ddd4c0"}"/>`).join("")).join("") + `<rect x="24" y="115" width="54" height="17" rx="8.5" fill="#ddd4c0"/><circle cx="51" cy="123.5" r="12.5" fill="#f0b64d"/><text x="51" y="129" font-size="15" font-weight="700" text-anchor="middle" fill="#231a08" font-family="system-ui, sans-serif">1</text>` + (lit === 1 ? `<circle class="wink" cx="51" cy="123.5" r="17" fill="none" stroke="#c1392d" stroke-width="3"/>` : "") +
  (air ? `<g class="${lit && lit !== 2 ? "" : "wink"}"><circle cx="84" cy="20" r="8.5" fill="#4f86c6"/><path d="M80.8 16.8L87 22.8L84 25.6V14.4L87 17.2L80.8 23.2" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/></g><circle cx="66" cy="20" r="8.5" fill="#f0b64d"/><text x="66" y="25" font-size="13" font-weight="700" text-anchor="middle" fill="#231a08" font-family="system-ui, sans-serif">2</text>` + (lit === 2 ? `<circle class="wink" cx="84" cy="20" r="12.5" fill="none" stroke="#c1392d" stroke-width="3"/>` : "") : "") + `</svg>`;
/* 一格一段，斷行只斷在兩段中間 */
const STEPS = { air: [["按大按鈕，", "開機。"], ["按藍牙鍵，", "燈會閃。"], [`按「${LINK}」，`, "選你們盒子上的號碼。"]], wire: [["按大按鈕，", "開機。"], ["用 USB 線", "接到電腦。"], [`按「${LINK}」，`, "選清單裡的那一個。"]] };

export const Line = {
  hub: null, linked: false, busy: "", fail: "", how: "air", ok: { air: false, wire: false }, now: null, went: false, broke: false, log: [], on: () => { },
  /* 走反了，要用第幾種走法：每一台主機、每一種機器各記一個。kind 是現在開著的那一頁給的 { flip 記在哪, ways 有幾種 } */
  kind: { flip: "mh-flip-", ways: 4 },
  get turn() { const k = this.kind; try { return +localStorage.getItem(k.flip + this.hub.name) % k.ways || 0; } catch { return (this.kept || 0) % k.ways; } },
  /* 這台裝置能不能連；問過一次就記著 */
  ready() { return this.asked = this.asked || can().then(c => { this.ok = c; this.known = true; if (!c.air && c.wire) this.how = "wire"; this.on("state"); return c; }); },
  get any() { return this.ok.air || this.ok.wire; },
  get parts() { return this.hub && this.hub.parts || {}; },
  get legs() { return this.parts.legs ? this.parts.legs.length : 0; },
  guide() { return brick(this.how === "air") + `<ol>${STEPS[this.how].map(t => `<li>${t.join("<wbr>")}</li>`).join("")}</ol>`; },
  change() { this.how = this.how === "air" ? "wire" : "air"; this.fail = ""; this.on("state"); },
  link() {
    this.busy = "正在連"; this.fail = ""; this.went = this.broke = false; this.now = null; this.key = ""; const h = this.hub = new Hub((e, x) => this.hub === h && this.hear(e, x)); this.on("state");
    return h.connect(this.how).then(() => { if (this.hub !== h) return h.close(); this.busy = ""; this.linked = true; this.on("linked"); }).catch(e => {
      h.close(); if (this.hub !== h) return; this.hub = null; this.busy = "";
      this.fail = e.name === "NotFoundError" ? this.how === "air" ? "沒有選到。清單裡沒有你們的號碼，就看藍牙鍵的燈有沒有在閃。" : "沒有選到。清單是空的，就看 USB 線有沒有插好。" : e.name === "SecurityError" ? "這個網頁不能連樂高。請老師換一個網址開。" : e.message === "quiet" ? "主機沒有回答，可能要先更新。請老師看一下。" : "連不上。SPIKE App 開著要先關掉，主機關掉再開一次。"; this.on("state");
    });
  },
  hear(e, x) {
    if (e === "gone") { this.hub = null; this.linked = false; this.busy = ""; this.now = null; this.fail = "斷線了。主機可能沒電，或離太遠。"; return this.on("gone"); }
    if (e === "say") { this.log.push(x); if (this.log.length > 60) this.log.shift(); if (/^Traceback|^\w*(Error|Exception)\b/.test(x)) { this.broke = true; this.now = null; return this.on("state"); } this.now = x; return this.on("say", x); } if (e === "start") return; if (e === "stop") { this.now = null; return this.on("stop"); }
    if (e === "parts") { const key = [x.legs, x.eye, x.nose, x.color].join(); this.on("parts", key !== this.key); this.key = key; }
  },
  /* 把程式傳進去跑。make 拿到零件和走法，回傳程式。broke：主機說程式出錯停住了（多半是馬達的線鬆了） */
  async run(make) { const h = this.hub; if (!h || this.busy) return false; this.busy = "正在傳過去"; this.broke = false; this.log = []; this.on("state"); try { await h.send(make(h.parts, this.turn)); this.went = true; this.busy = ""; this.on("state"); return true; } catch { this.busy = ""; this.now = null; this.on("state"); return false; } },
  async stop() { if (this.hub) await this.hub.stop(); this.now = null; this.on("state"); },
  /* 倒著走：換下一種走法，這台主機記得，下次連上就對了 */
  flip() { const k = this.kind, t = this.kept = (this.turn + 1) % k.ways; try { localStorage.setItem(k.flip + this.hub.name, t); } catch { } },
  off() { const h = this.hub; this.hub = null; if (h) h.close(); this.linked = false; this.now = null; this.on("state"); }
};
