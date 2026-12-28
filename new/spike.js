/* 連樂高 SPIKE 主機，把寫好的程式傳進去跑。
   照樂高公開的協定寫（SPIKE 3 版的主機）：https://lego.github.io/spike-prime-docs/
   藍牙和 USB 線走同一套，沒有藍牙的電腦就插線。
   老師的 SPIKE AI 積木編輯器（repo spike-ai-editor）用真的主機測過同一套，韌體 1.8.149。
   跟文件不一樣的地方照實測寫，下面有註明。 */

/* ---------- 編碼：一段資料 → 一個以 0x02 結尾的訊框 ---------- */
export function pack(data) {
  const out = []; let at = 0, n = 0; const begin = () => { at = out.length; out.push(255); n = 1; }; begin();
  for (const b of data) { if (b > 2) { out.push(b); n++; } if (b <= 2 || n > 84) { if (b <= 2) out[at] = b * 84 + n + 2; begin(); } }
  out[at] = n + 2; return Uint8Array.from([...out.map(v => v ^ 3), 2]);
}
export function unpack(frame) {
  const d = [...frame.slice(frame[0] === 1 ? 1 : 0, -1)].map(v => v ^ 3), out = [], un = c => { if (c === 255) return [null, 85]; let v = Math.floor((c - 2) / 84), n = (c - 2) % 84; if (!n) { n = 84; v--; } return [v, n]; }; let [v, n] = un(d[0]);
  for (let i = 1; i < d.length; i++) { if (--n > 0) { out.push(d[i]); continue; } if (v !== null) out.push(v); [v, n] = un(d[i]); } return Uint8Array.from(out);
}
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc = (data, seed = 0) => { let c = ~seed >>> 0; const f = b => c = (T[(c ^ b) & 255] ^ (c >>> 8)) >>> 0; for (const b of data) f(b); for (let i = data.length; i % 4; i++) f(0); return ~c >>> 0; }; // 補 0 到 4 的倍數再算
const u16 = v => [v & 255, v >> 8 & 255], u32 = v => [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255];
const SIZE = { 0: 2, 1: 21, 2: 26, 10: 12, 11: 4, 13: 4, 14: 11 }; // 主機回報的每一種零件，各佔幾個位元組。馬達（10）：種類、插座、型號、現在幾度（2）、力氣（2）、速度、一共轉幾度（4）
/* 把一包回報切成一樣一樣的零件。hue 是顏色感測器（12）佔幾個：文件寫 9，真的主機是 10。
   切錯的話，排在它後面的零件會全部不見，所以兩種都切切看，剛好切完、認出比較多零件的才對 */
const slice = (m, hue) => { const out = [], used = new Set(), end = Math.min(m.length, 3 + m[1] + m[2] * 256); let i = 3, n; for (; i < end; i += n) { const k = m[i], id = k > 9 ? "p" + m[i + 1] : k; n = k === 12 ? hue : SIZE[k]; if (!n || i + n > end || k > 9 && m[i + 1] > 5 || used.has(id)) return [out, -1]; used.add(id); out.push([k, i]); } return [out, out.filter(x => x[0] > 9).length]; };
const cut = m => { const a = slice(m, 10), b = slice(m, 9); return (b[1] > a[1] ? b : a)[0]; };

/* ---------- 兩種連法 ---------- */
const SVC = "0000fd02-0000-1000-8000-00805f9b34fb", RX = "0000fd02-0001-1000-8000-00805f9b34fb", TX = "0000fd02-0002-1000-8000-00805f9b34fb", nap = ms => new Promise(r => setTimeout(r, ms));
async function overAir(feed, gone) {
  const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [SVC] }] }); dev.addEventListener("gattserverdisconnected", gone); let sv;
  for (let k = 0; ; k++) try { sv = await (await dev.gatt.connect()).getPrimaryService(SVC); break; } catch (e) { if (k > 1) throw e; await nap(600); } // 第一次常常連不上，多試兩次
  const rx = await sv.getCharacteristic(RX), tx = await sv.getCharacteristic(TX); tx.addEventListener("characteristicvaluechanged", e => feed(new Uint8Array(e.target.value.buffer))); await tx.startNotifications();
  return { name: dev.name || "樂高", write: d => rx.writeValueWithoutResponse(d), close: () => dev.gatt.disconnect() };
}
async function overWire(feed, gone) {
  const port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x0694 }] }); await port.open({ baudRate: 115200 }); const w = port.writable.getWriter(), r = port.readable.getReader(); let end = false;
  (async () => { try { for (; ;) { const { value, done } = await r.read(); if (done) break; feed(value); } } catch { } if (!end) gone(); })(); await nap(250); // 等主機準備好
  return { name: "插線的那一台", write: d => w.write(d), close: async () => { end = true; try { await r.cancel(); r.releaseLock(); await w.close(); await port.close(); } catch { } } };
}
/* 這台裝置能不能連：air 藍牙、wire 插線 */
export const can = async () => { let air = false; try { air = !!navigator.bluetooth && await navigator.bluetooth.getAvailability(); } catch { } let wire = false; try { wire = !!navigator.serial && (!document.featurePolicy || document.featurePolicy.allowsFeature("serial")); } catch { } return { air, wire }; };

/* ---------- 主機 ---------- */
const SLOT = 19; // 存在最後一格，不蓋掉主機裡原本的程式
export class Hub {
  constructor(on) { this.on = on; this.wait = {}; this.buf = []; this.parts = {}; this.seen = {}; this.half = ""; this.dec = new TextDecoder(); } // dec：一個中文字可能被切成兩包送來，要接起來再讀
  async connect(how) {
    const gone = () => { if (this.dead) return; this.dead = true; for (const k in this.wait) this.wait[k][1](new Error("gone")); this.on("gone"); }; this.line = await (how === "wire" ? overWire : overAir)(d => this.feed(d), gone); this.name = this.line.name;
    const v = new DataView((await this.ask([0], 1, 5000)).buffer); this.packet = v.getUint16(9, true); this.chunk = v.getUint16(13, true); this.version = [v.getUint8(5), v.getUint8(6), v.getUint16(7, true)].join(".");
    await this.ask([0x28, ...u16(100)], 0x29); return this; // 每 0.1 秒回報一次零件
  }
  /* 收到的位元組接成訊框：0x02 是結尾；0x01 是插隊的急件，先收完它，再接回原本那一段 */
  feed(d) { for (const b of d) { if (b === 1) { this.held = this.buf; this.buf = []; continue; } this.buf.push(b); if (b === 2) { const f = this.buf; this.buf = this.held || []; this.held = null; try { this.hear(unpack(f)); } catch { } } } }
  hear(m) {
    const id = m[0]; if (this.wait[id]) { const [ok] = this.wait[id]; delete this.wait[id]; return ok(m); }
    if (id === 0x21) { let e = 1; while (e < m.length && m[e]) e++; const all = (this.half + this.dec.decode(new Uint8Array(m.slice(1, e)), { stream: true })).split("\n"); this.half = all.pop(); for (const t of all) if (t.trim()) this.on("say", t.trim()); } // 一行字可能分兩次來，等到換行才算一句
    if (id === 0x20) { this.running = !m[1]; this.half = ""; this.dec = new TextDecoder(); this.on(m[1] ? "stop" : "start"); }
    if (id === 0x3c) { // 一包裡面有好幾樣零件；哪一樣一秒半沒再出現，才算拔掉
      const v = new DataView(m.buffer, m.byteOffset), now = Date.now(); for (const [k, i] of cut(m)) { if (k === 0) this.battery = m[i + 1]; if (k === 10 || k === 12 || k === 13) this.seen[m[i + 1]] = { k, t: now, v: k === 12 ? v.getInt8(i + 2) : k === 13 ? v.getInt16(i + 2, true) : v.getInt16(i + 3, true) }; }
      const p = { legs: [], deg: {}, eye: null, nose: null }; for (const at in this.seen) { const { k, t, v } = this.seen[at]; if (now - t > 1500) { delete this.seen[at]; continue; } if (k === 10) { p.legs.push(+at); p.deg[at] = v; } if (k === 12) { p.nose = +at; p.color = v; } if (k === 13) { p.eye = +at; p.mm = v; } } p.legs = sides(p.legs); this.parts = p; this.on("parts", p);
    }
  }
  async write(msg) { const f = pack(msg), n = this.packet || f.length; for (let i = 0; i < f.length; i += n) await this.line.write(f.slice(i, i + n)); }
  /* 送一句、等那一種回答 */
  async ask(msg, answer, ms = 4000) { let t; const back = new Promise((ok, no) => { this.wait[answer] = [ok, no]; t = setTimeout(() => { delete this.wait[answer]; no(new Error("quiet")); }, ms); }); back.catch(() => { }); try { await this.write(msg); return await back; } finally { clearTimeout(t); } }
  async must(msg, answer) { const m = await this.ask(msg, answer); if (m[1]) throw new Error("refused"); }
  async stop() { await this.ask([0x1e, 1, SLOT], 0x1f).catch(() => { }); this.running = false; }
  /* 傳程式：清掉那一格 → 說要傳了 → 一塊一塊傳 → 開始 */
  async send(text) {
    const d = new TextEncoder().encode(text); if (this.running) await this.stop(); await this.ask([0x46, SLOT], 0x47); // 本來就是空的會回「沒有」，不用管
    await this.must([0x0c, ...new TextEncoder().encode("program.py"), 0, SLOT, ...u32(crc(d))], 0x0d); let sum = 0; for (let i = 0; i < d.length; i += this.chunk) { const c = d.slice(i, i + this.chunk); sum = crc(c, sum); await this.must([0x10, ...u32(sum), ...u16(c.length), ...c], 0x11); }
    await this.must([0x1e, 0, SLOT], 0x1f); this.running = true;
  }
  close() { this.dead = true; if (this.line) this.line.close(); }
}

/* ---------- 年獸的程式。parts 是網頁自己認出來的，插哪一孔都可以 ---------- */
const P = i => "port." + "ABCDEF"[i];
/* 主機左邊是 A、C、E，右邊是 B、D、F。照說明書，左邊的馬達插左邊、右邊的插右邊，第一次就會往前走 */
const sides = L => L.length === 2 && (L[0] + L[1]) % 2 ? [...L].sort((a, b) => a % 2 - b % 2) : L;
/* 四種走法：馬達怎麼裝，往前走的轉法就不一樣。每按一次「倒著走」就換下一種。
   樂高的配對以為兩個馬達一左一右、軸朝外：0 是這樣，1 是左右插反。兩個馬達朝同一邊就是 2 和 3。
   ahead 是轉向的數字：0 兩邊一起往前，100 或 -100 是一邊往前一邊往後 */
const gait = (turn, legs) => ({ a: legs[turn === 1 ? 1 : 0], b: legs[turn === 1 ? 0 : 1], ahead: [0, 0, 100, -100][turn] });
/* 先解除上一次的配對再配，不然換了孔、換了走法，主機還是照舊的 */
const pair = (a, b, note = "") => `def legs(left, right):${note}
    try:
        motor_pair.unpair(motor_pair.PAIR_1)
    except Exception:
        pass
    motor_pair.pair(motor_pair.PAIR_1, left, right)

legs(${P(a)}, ${P(b)})`;
export const HUES = { red: ["紅色", "== color.RED"], blue: ["藍色", "in (color.BLUE, color.AZURE)"], yellow: ["黃色", "== color.YELLOW"] }, ACTS = { back: ["往後逃", "go(-1)", "往後逃"], spin: ["轉圈圈", "spin()", "原地轉"], stop: ["停住", "stay()", "停住不動"] };
/* 沒裝耳朵：一直往前走，眼睛看到怕的顏色就逃。裝了耳朵（距離感測器）才多問一句：看到幾公分內有東西。
   tell：要不要寫中文說明（給人看的才寫，傳進主機的不寫） */
export function code({ see, speed, flee, hue, act, turn }, parts, tell) {
  const g = gait(turn, parts.legs), c = t => tell ? "  # " + t : "", h = t => tell ? "\n# " + t : "", H = HUES[hue], A = ACTS[act], eye = parts.eye !== null && parts.eye !== undefined;
  return `import runloop, motor_pair, ${eye ? "distance_sensor, " : ""}color_sensor, color
from hub import port
${h("可以改的數字，就是牠的腦袋")}
${eye ? `SEE = ${see}${c("看到幾公分內的東西")}
` : ""}SPEED = ${speed}${c("走多快，最多 100")}
FLEE = ${flee}${c("碰到" + H[0] + "，" + A[0] + "幾秒")}
${h("兩條腿")}
${pair(g.a, g.b, c("左邊的馬達、右邊的馬達"))}

def go(way):${c("1 是往前，-1 是往後")}
    motor_pair.move(motor_pair.PAIR_1, ${g.ahead}, velocity=way * SPEED * 10)

def stay():${c("停下來")}
    motor_pair.stop(motor_pair.PAIR_1)
${act === "spin" ? `
def spin():${c("原地轉圈圈")}
    motor_pair.move(motor_pair.PAIR_1, ${g.ahead ? 0 : 100}, velocity=SPEED * 10)
` : ""}
async def main():
    now = ""
    while True:${c("一直重複，從上面開始問")}
        if color_sensor.color(${P(parts.nose)}) ${H[1]}:${c("眼睛看到" + H[0])}
            want = "flee"
${eye ? `        elif 0 < distance_sensor.distance(${P(parts.eye)}) < SEE * 10:${c("不然，耳朵聽到前面有東西（公分乘 10 是公釐）")}
            want = "go"
        else:${c("都沒有")}
            want = "wait"` : `        else:${c("不然")}
            want = "go"`}
        if want != now:
            now = want
            print(now)${c("告訴螢幕，哪一塊要亮")}
            if now == "flee":
                ${A[1]}${c(A[2])}
                await runloop.sleep_ms(FLEE * 1000)
                now = ""
            ${eye ? `elif now == "go":
                go(1)${c("往前衝")}
            else:
                stay()` : `else:
                go(1)${c("往前走")}`}
        await runloop.sleep_ms(50)

runloop.run(main())
`; }
/* 剛組好：往前走三秒，看牠往哪邊走 */
export const walk = ({ speed, turn }, parts) => { const g = gait(turn, parts.legs); return `import runloop, motor_pair
from hub import port

${pair(g.a, g.b)}

async def main():
    motor_pair.move(motor_pair.PAIR_1, ${g.ahead}, velocity=${speed * 10})
    await runloop.sleep_ms(3000)
    motor_pair.stop(motor_pair.PAIR_1)

runloop.run(main())
`; };
/* 換了腳以後：剛好轉幾圈就停，才能跟電腦算的比 */
export const laps = ({ speed, turn, n = 5 }, parts) => { const g = gait(turn, parts.legs); return `import runloop, motor_pair
from hub import port

${pair(g.a, g.b)}

async def main():
    await motor_pair.move_for_degrees(motor_pair.PAIR_1, ${n * 360}, ${g.ahead}, velocity=${speed * 10})
    motor_pair.stop(motor_pair.PAIR_1)

runloop.run(main())
`; };
