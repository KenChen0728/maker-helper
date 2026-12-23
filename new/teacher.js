/* 老師看的頁：登入、首頁、我的課、一堂課的資料夾、接到新的課。孩子和基地的電腦看不到這些頁。 */
import { KINDS, courses, themes, course, theme, kindOf, daysTo, ago, say, days, iso, until, night, state, coming, been, ticked, tick, left, note, write, advice, addTheme, addDate, match } from "./courses.js?v=2026.12.24.1";
import { PLAN } from "./plan.js?v=2026.12.24.1";
import { pane, stage, light, flat } from "./art.js?v=2026.12.24.1";
import { play } from "./machines.js?v=2026.12.24.1";
import { downhill } from "./rider.js?v=2026.12.24.1";
import { deck } from "./deck.js?v=2026.12.24.1";
import { Show, Desk } from "./show.js?v=2026.12.24.1";
import { FIRE, VERSION } from "./site.js?v=2026.12.24.1";
import { state as store, all, login, logout, join, warm, backup, restore } from "./store.js?v=2026.12.24.1";
import * as K from "./klass.js?v=2026.12.24.1";
import { last } from "./leave.js?v=2026.12.24.1";
import { Scan } from "./scan.js?v=2026.12.24.1";
import { readPhoto } from "./photo.js?v=2026.12.24.1";
import { toPart } from "./part.js?v=2026.12.24.1";
import { plates, dishes, many, longest } from "./plates.js?v=2026.12.24.1";

const art = t => t.pic === "none" ? kindOf(t).id : t.pic; // 剛接到、還沒畫圖的課，先用那種機器的圖
const $ = id => document.getElementById(id), esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const back = (to, t) => `<a class="back" href="#${to}">‹ ${esc(t)}</a>`;
/* 這台裝置有沒有登入。樣張只記一個記號；自己的網站真的用 Google 登入，記號只是讓畫面先出來，資料庫會再認一次 */
export const signed = { ok: false, after: "home" }; try { signed.ok = localStorage.getItem("mh-in") === "1"; } catch { }
export const setSigned = v => { signed.ok = v; try { v ? localStorage.setItem("mh-in", "1") : localStorage.removeItem("mh-in"); } catch { } };

/* ---------- 大門：孩子和大螢幕輸入號碼；老師走另一邊 ---------- */
/* LINE、臉書裡面開的網頁，Google 不給登入 */
const boxed = /\bLine\/|FBAN|FBAV|Instagram/.test(navigator.userAgent);
export function door(me, word) {
  const el = $("door"); el.className = "v door";
  el.innerHTML = `<div class="wall" aria-hidden="true"><i></i></div><div class="shut" aria-hidden="true"><span class="glass"></span><i></i><i></i></div><div class="enter">${me
    ? `${back("door", "回去")}<h1 tabindex="-1">老師登入</h1><p>只有你的 Google 帳號進得來。你自己的手機和筆電登入一次就好，下次直接開。</p><div class="go"><button class="main" type="button" id="goIn">用 Google 帳號登入</button></div><p id="codeP" role="status">${esc(word) || (FIRE ? boxed ? "LINE 裡面不能用 Google 登入。按選單，改用瀏覽器打開這一頁。" : "" : store.owner === false ? "" : "樣張不會真的問帳號，按了就進去。")}</p><p class="borrow"><b>這是別人的電腦？</b>不用登入。用你的手機按「開教室」，再回來這裡輸入大螢幕的號碼。</p>`
    : `<h1 tabindex="-1">創客小幫手</h1><form id="codeF"><label for="code">輸入老師給的號碼</label><div class="row"><input id="code" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="四個數字" value="${last()}"><button class="main" type="submit">進教室</button></div></form><p id="codeP" role="status">${esc(word)}</p><a class="sub" href="#login">老師登入</a>${VERSION ? `<small>${VERSION}</small>` : ""}`}</div>`;
  if (me) { warm(); return $("goIn").addEventListener("click", async () => { const b = $("goIn"), p = $("codeP"); if (b.disabled) return; b.disabled = true; p.textContent = ""; const why = await login(); b.disabled = false; if (why) return p.textContent = why; setSigned(true); const to = signed.after; signed.after = "home"; visit(to); }); }
  $("codeF").addEventListener("submit", e => { e.preventDefault(); knock($("code").value.trim()); });
}
/* 換到某一頁；已經在那個網址上（例如重新整理後還沒進門），就再敲一次 */
const visit = to => { if (location.hash.slice(1) === to) dispatchEvent(new Event("hashchange")); else location.hash = to; };
/* 敲門：號碼對了，窗板打開，看得到裡面才進去 */
let tries = 0;
export async function knock(n) {
  const say = x => { const p = $("codeP"); if (p) p.textContent = x; }, run = ++tries; if (!/^\d{4}$/.test(n)) return say("號碼是四個數字。");
  if (FIRE && !signed.ok) { say("正在開門"); const ok = await join(n); if (run !== tries || $("door").hidden) return; if (!ok) return say("連不上網路。看一下有沒有連線，再按一次。"); say(""); }
  const w = K.who(n), t = w && theme(w.id); if (!t) return say(K.now() || FIRE ? "沒有這個號碼，或是過期了。看一下大螢幕，再打一次。" : "教室還沒開，或這個號碼過期了。");
  K.pass(n); last(""); const to = w.big ? "screen" : t.kid, el = $("door"), g = el.querySelector(".glass"); if (!g || el.hidden) return visit(to); g.innerHTML = pane(art(t), 100); el.classList.add("open", kindOf(t).scene); setTimeout(() => visit(to), matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 850);
}

/* ---------- 首頁：上面是現在最該做的事，下面是三種機器 ---------- */
const row = (to, a, b) => `<li><a href="#${to}"><b>${esc(a)}</b><span>${b}</span></a></li>`;
const count = k => { const t = themes().filter(t => course(t.course).kind === k.id), n = s => t.filter(x => state(x) === s).length; return [n("next") && `要上 ${n("next")} 堂`, n("idea") && `點子 ${n("idea")} 個`, n("done") && `上過 ${n("done")} 堂`].filter(Boolean).join("、") || "還沒有課"; };
const wait = t => { const n = left(t); return n ? `還有 ${n} 件事沒準備` : "都準備好了"; };
/* 最上面跟著日子變：教室開著 → 回講桌；剛上完 → 寫心得；當天 → 開始上課；平常 → 還有幾天 */
export function home() {
  const T = themes(), next = T.filter(t => state(t) === "next").sort((a, b) => coming(a).d.localeCompare(coming(b).d)), x0 = next.length && coming(next[0]), d = x0 ? daysTo(x0) : 0, day = next.filter(t => coming(t).d === x0.d), more = next.length - day.length, k = K.now();
  const owe = T.filter(t => been(t).some(x => ago(x) < 15 && !note(t, x))).map(t => row("c" + t.id, t.name, "寫心得")).join(""), far = day.map(t => row("c" + t.id, t.name, wait(t))).join("");
  const top = k ? [`教室開著<small>孩子 ${k.kid}，大螢幕 ${k.big}</small>`, row("desk", theme(k.id).name, "回到講桌")]
    : day.length && !d ? [`今天上課<small>${days(x0)}</small>`, day.map(t => row("c" + t.id, t.name, "開教室")).join("") + owe]
    : owe ? [`剛上完課<small>趁記得，寫兩句${day.length ? `。下一堂 ${days(x0)}` : ""}</small>`, owe + far]
    : day.length ? [`${days(x0)}<small>還有 ${d} 天${more ? `，後面還有 ${more} 堂` : ""}</small>`, far]
    : store.owner && FIRE && !Object.keys(all("teacher")).length ? ["還沒有上課的日期<small>這裡只有你看得到</small>", `<li><button type="button" id="putBack"><b>放進備份檔</b><span>一次放好</span></button></li>`] : ["目前沒有排課<small>接到需求再加進來</small>", ""];
  const el = $("home"), head = `<h1 tabindex="-1">${top[0]}</h1><ul>${top[1]}</ul><nav><a class="sub" href="#kall">找課</a><a class="sub" href="#new">接到新的課</a><button class="sub" type="button" id="out">登出</button></nav>`;
  if (!el.firstChild) { el.innerHTML = `<header class="soon"></header><div class="triple">${KINDS.map(k => `<a class="half ${k.scene}" href="#k${k.id}" data-k="${k.id}"><span class="frame"><span class="glass">${pane(k.id, 78)}</span></span><span class="rail"><b>${k.name}</b><small></small></span><i class="desk">${light(k.scene)}</i></a>`).join("")}</div>`; for (const a of el.querySelectorAll(".half")) a.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") play(a); }); }
  el.firstChild.innerHTML = head; KINDS.forEach((k, i) => { el.querySelectorAll(".rail small")[i].innerHTML = bits(count(k), "、"); });
  $("out").addEventListener("click", () => { setSigned(false); K.pass(""); logout(); location.hash = "door"; }); const pb = $("putBack"); if (pb) pb.addEventListener("click", () => $("bk").click());
}

/* 打開首頁時，三台機器一台接一台動一下 */
/* 用逗號接起來的一串，換行只換在逗號後面，「8 到 12 歲」不會被切開 */
const bits = (s, c = "，") => s.split(c).map((x, i, A) => `<span class="nb">${x}${i < A.length - 1 ? c : ""}</span>`).join(""), whole = a => bits(a.filter(Boolean).map(esc).join("，"));
export const greet = () => $("home").querySelectorAll(".half").forEach((a, i) => setTimeout(() => play(a), 350 + i * 260));

/* ---------- 我的課：一份清單，用機器篩、用字找；一種做法一排，點開看主題和上過的日期 ---------- */
const order = { next: 0, idea: 1, done: 2 }, when = t => { const n = been(t).length; return { next: () => `${days(coming(t))}，${wait(t)}`, idea: () => `點子，${esc(t.tag || "還沒定時間")}`, done: () => `${days(been(t)[0], true)}上過${n > 1 ? `，共 ${n} 次` : ""}` }[state(t)](); };
const shut = {}; let q = "";
export function kind(id) {
  const k = KINDS.find(k => k.id === id), el = $("kind"); el.className = "v kind";
  el.innerHTML = `<header>${back("home", "首頁")}<h1 tabindex="-1">我的課</h1><nav class="tabs" aria-label="用哪種機器">${[{ id: "all", name: "全部" }, ...KINDS].map(x => `<a href="#k${x.id}" ${x.id === id ? 'aria-current="page"' : ""}>${x.name}</a>`).join("")}</nav><label class="find"><span>找課</span><input type="search" id="find" placeholder="主題、節日、地點、心得" value="${esc(q)}" autocomplete="off"></label></header><div id="shelves"></div><footer class="keep"><p><button class="sub" type="button" id="bkOut">存一份備份</button><button class="sub" type="button" id="bkIn">放回備份</button><span role="status" id="bkSay"></span></p>${VERSION ? `<small>${VERSION}</small>` : ""}</footer>`;
  $("bkIn").addEventListener("click", () => $("bk").click()); $("bkOut").addEventListener("click", async () => { $("bkSay").textContent = await save(`maker-helper-${iso()}.json`, new Blob([backup()], { type: "application/json" })) ? "存好了，日期、地點、心得都在裡面。" : "沒有存成，再按一次。"; });
  const draw = () => {
    const hit = t => (!k || course(t.course).kind === id) && (!q || match(t, q)), T = themes(), list = courses().map(c => [c, T.filter(t => t.course === c.id && hit(t)).sort((a, b) => order[state(a)] - order[state(b)])]).filter(x => x[1].length).sort((a, b) => order[state(a[1][0])] - order[state(b[1][0])]);
    $("shelves").innerHTML = list.map(([c, ts], i) => { const open = c.id in shut ? !shut[c.id] : q || list.length < 5 || i < 2, times = ts.flatMap(t => been(t).map(x => [t, x])).sort((a, b) => b[1].d.localeCompare(a[1].d)); return `<details class="shelf" data-c="${c.id}" ${open ? "open" : ""}><summary><h2>${esc(c.name)}</h2><span>${ts.length} 個主題，${times.length ? `上過 ${times.length} 次` : "還沒上過"}</span></summary>
      <div class="in"><p>${esc(c.say)}</p><ul>${ts.map(t => `<li class="${state(t)}"><a href="#c${t.id}"><span class="glass">${pane(art(t), 92)}</span><b>${esc(t.name)}</b><small>${bits(when(t))}</small></a></li>`).join("")}<li class="more"><a href="#new" data-course="${c.id}"><span class="glass"><em>＋</em></span><b>換個主題</b><small>同一種做法再上一堂</small></a></li></ul>
      ${times.length ? `<ol class="log" aria-label="上過的日期">${times.map(([t, x]) => { const n = note(t, x); return `<li><a href="#c${t.id}"><time>${days(x, true)}</time><span>${whole([t.name, x.place, n && n.n ? n.n + " 人" : x.who])}</span><em class="${n ? "" : "yet"}">${n ? esc(n.next ? "下次：" + n.next : n.good) : "還沒寫心得"}</em></a></li>`; }).join("")}</ol>` : ""}</div></details>`; }).join("") || `<p class="none">找不到「${esc(q)}」。換個說法，或看「全部」。</p>`;
    for (const d of $("shelves").querySelectorAll("details")) d.addEventListener("toggle", () => shut[d.dataset.c] = !d.open); for (const a of $("shelves").querySelectorAll("[data-course]")) a.addEventListener("click", () => { fresh.course = a.dataset.course; });
  };
  $("find").addEventListener("input", e => { q = e.target.value.trim(); draw(); }); draw();
}

/* ---------- 一堂課的資料夾 ---------- */
/* 教室開了沒、大螢幕在第幾張：別台改了，這一頁要跟著改 */
const spot = () => { const k = K.now(); return k ? [k.id, k.kid, k.i].join() : ""; };
export const stale = () => $("folder").dataset.room !== spot();
const unfold = {}, roomy = matchMedia("(min-width:840px) and (min-height:480px)"); // 打開或收起來過的，重畫時照舊；沒動過的，寬的畫面直接打開
export function folder(id, fresh) {
  gone = null; const t = theme(id), k = kindOf(t), s = state(t), el = $("folder"), x = coming(t) || been(t)[0], d = coming(t) ? daysTo(x) : 0, old = been(t), tip = advice(t), room = K.now(), here = room && room.id === id, lend = K.lent(id);
  const facts = whole([x && days(x, s === "done"), t.hours, x && x.place, x && x.who]);
  const door = g => `<a ${/^https:/.test(g[0]) ? `href="${esc(g[0])}" target="_blank" rel="noopener"` : `href="#${g[0]}"`}><b>${g[1]}</b></a>`;
  const go = [t.plan && ["plan" + id, "流程和分工"], t.kid && [t.kid, "孩子的畫面"], t.build && [t.build[0], t.build[1]]].filter(Boolean);
  const fold = (k, h, n, x) => { const o = unfold[id + k]; return `<details data-k="${k}" ${(o === undefined ? roomy.matches : o) ? "open" : ""}><summary><b>${h}</b><span>${n}</span></summary>${x}</details>`; };
  const openup = t.plan ? `<div class="openup"><button class="main" type="button" id="openup">${here ? "回到講桌，繼續上課" : "開教室"}</button><p>${here ? `教室開著。孩子 ${room.kid}，大螢幕 ${room.big}` : room ? `「${esc(theme(room.id).name)}」還開著，按了會先關掉那一間的大螢幕。` : `${d > 0 ? "還沒到那天，現在按就是排演。" : ""}手機變成遙控器。`}</p>${lend && !here ? `<p class="lend">孩子的號碼 <b>${lend.n}</b> 還能用到${night(lend.till)}，回家也能玩。<button class="sub" type="button" id="revoke">現在就關掉</button></p>` : ""}</div>` : "";
  const felt = old.length ? `<section class="felt"><h2>上過的日期</h2>${old.map((x, i) => { const n = note(t, x) || {}; return `<details ${!n.good && !n.next && !i ? "open" : ""}><summary><b>${days(x, true)}</b><span>${whole([x.place, x.who])}</span></summary><div class="few"><label>來了幾個人<input inputmode="numeric" id="n${i}" data-n="${i}" data-k="n" maxlength="3" value="${esc(n.n)}"></label>${k.id === "lego" ? "" : `<label>機器跑了幾分鐘<input inputmode="numeric" id="min${i}" data-n="${i}" data-k="min" maxlength="3" value="${esc(n.min)}"></label>`}</div><label>這次上得怎樣<textarea rows="2" id="good${i}" data-n="${i}" data-k="good" placeholder="哪裡順、哪裡卡住、時間夠不夠">${esc(n.good)}</textarea></label><label>下次要改什麼<textarea rows="2" id="next${i}" data-n="${i}" data-k="next" placeholder="下次排這堂課，會放在最上面提醒你">${esc(n.next)}</textarea></label><p class="saved" role="status"></p></details>`; }).join("")}</section>` : "";
  el.className = `v folder ${k.scene} ${s}`; el.dataset.room = spot();
  el.innerHTML = `<div class="scene">${stage(art(t))}${back("k" + k.id, "我的課")}</div>
    <div class="body"><header><h1 tabindex="-1">${esc(t.name)}</h1><p>${facts || `點子，${esc(t.tag)}`}${d > 0 ? `，還有 ${d} 天` : ""}</p></header>
      ${tip ? `<p class="tip"><b>上次你說，下次要改</b>${esc(tip[0])}</p>` : ""}${t.idea ? `<p class="lead">${esc(t.idea)}</p>` : ""}${t.note ? `<p class="lead">${esc(t.note)}</p>` : ""}
      ${s === "done" ? felt + openup : openup + felt}
      ${t.plan ? `<section class="talk"><div class="hd2"><h2>簡報</h2>${here ? roomy.matches ? `<button class="pill" type="button" id="follow">這台接大螢幕</button>` : "" : `<button class="pill" type="button" id="talk">從頭放</button>`}</div><p class="d">${here ? "點一張先看，大螢幕不會動。" : `${PLAN[t.plan].steps.length} 張，點哪一張就從那裡放。`}</p>${deck(t.plan, { now: here ? room.i : -1 })}</section>` : ""}
      ${go.length ? `<nav class="doors">${go.map(door).join("")}</nav>` : ""}
      ${paper(t) ? `<section class="files cuts"><div class="hd2"><h2>剪好的紙</h2><button class="pill" type="button" id="scanIt">掃剪紙</button></div><div id="tray" data-id="${id}"></div></section>` : ""}
      ${t.todo && s === "next" || t.files ? `<div class="folds">${t.todo && s === "next" ? fold("todo", "準備清單", t.todo.some((x, i) => !ticked(t, i)) ? `還有 ${t.todo.filter((x, i) => !ticked(t, i)).length} 件` : "都好了", `<section class="todo"><ul>${t.todo.map((x, i) => `<li><label><input type="checkbox" data-i="${i}" ${ticked(t, i) ? "checked" : ""}><span>${esc(x)}</span></label></li>`).join("")}</ul></section>`) : ""}
      ${t.files ? fold("files", "先印好帶去的", `${t.files.length} 個檔`, `<section class="files"><ul>${t.files.map(f => `<li><button type="button" data-f="${f[1]}"><b>${f[0]}</b><span>${f[2]}</span></button></li>`).join("")}</ul></section>`) : ""}
      </div>` : ""}
      ${s !== "next" ? `<div class="go"><a class="${t.plan ? "sub" : "main"}" href="#new" id="again">${s === "idea" ? "排一天來上" : "再上一次"}</a></div>` : ""}</div>`;
  if (art(t) === "horse") downhill(el.querySelector(".scene"), fresh);
  for (const d of el.querySelectorAll(".folds summary")) d.addEventListener("click", () => unfold[id + d.parentElement.dataset.k] = !d.parentElement.open);
  /* 點一張：教室開著就到講桌先看，大螢幕不動；沒開就在這台放 */
  const at = i => { if (here) { Desk.look = i; location.hash = "desk"; } else { Show.from = i; location.hash = "show" + id; } }; for (const b of el.querySelectorAll(".deck [data-s]")) b.addEventListener("click", () => at(+b.dataset.s)); const tk = $("talk"); if (tk) tk.addEventListener("click", () => at(0)); const fw = $("follow"); if (fw) fw.addEventListener("click", () => location.hash = "show" + id);
  shelve(id); const sc = $("scanIt"); if (sc) sc.addEventListener("click", () => { const f = $("shot3"); f.onchange = async () => { const p = f.files[0]; f.value = ""; if (!p) return; told(id, "正在看照片"); let r; try { r = await readPhoto(p); } catch { r = {}; } if (!r.F) return told(id, r.why === "edge" ? "紙要整張拍進去，四邊留一點空白，再拍一次。" : "找不到剪紙。墊一張顏色不一樣的紙，從正上方再拍一次。"); collect(id, r); }; matchMedia("(hover:hover)").matches ? f.click() : Scan.open({ file: f, keep: "收起來", use: r => collect(id, r) }); });
  for (const c of el.querySelectorAll("[data-i]")) c.addEventListener("change", () => { tick(t, +c.dataset.i, c.checked); const n = t.todo.filter((x, i) => !ticked(t, i)).length; c.closest("details").querySelector("summary span").textContent = n ? `還有 ${n} 件` : "都好了"; });
  for (const b of el.querySelectorAll("[data-f]")) b.addEventListener("click", async () => { const s = b.querySelector("span"), old = s.textContent; try { s.textContent = await save(b.dataset.f, await (await fetch(b.dataset.f + "?v=2026.12.24.1")).blob()) ? "存好了" : "沒有存成，再按一次"; } catch { s.textContent = "沒有存成，再按一次"; } setTimeout(() => s.textContent = old, 3500); });
  for (const a of el.querySelectorAll("[data-n]")) a.addEventListener("input", () => { const x = old[+a.dataset.n], n = { ...(note(t, x) || {}) }; n[a.dataset.k] = a.value.trim(); const say = a.closest("details").querySelector(".saved"); clearTimeout(say.slow); say.slow = setTimeout(() => say.textContent = "還沒連上網路，先記在這台，連上會自己補。", 5000); const run = say.run = (say.run || 0) + 1; write(t, x, n).then(ok => { if (run !== say.run) return; clearTimeout(say.slow); say.textContent = ok ? "記好了" : "沒有存成，先記在這台，下次打開會再試。"; }); });
  const ag = $("again"), op = $("openup"), rv = $("revoke"); if (rv) rv.addEventListener("click", () => { K.revoke(id); folder(id); }); if (ag) ag.addEventListener("click", () => { fresh.theme = t.id; }); if (op) op.addEventListener("click", () => { if (!here) K.open(id, t.plan, PLAN[t.plan].steps[0].m, until(t)); location.hash = "desk"; });
}
/* 掃過的剪紙：手機一掃，電腦這一頁就出現，直接下載列印檔 */
const told = (id, x) => { const p = document.querySelector("#tray .tr"); if (p && $("tray").dataset.id === id) p.textContent = x; };
/* 掃到一片：這堂課正在上，就順便掛上大螢幕；不然直接收著 */
function collect(id, r) { const p = r.part || toPart(r.F), k = K.now(); gone = null; if (k && k.id === id) { const C = K.cuts(), i = C.findIndex(x => !x), at = i < 0 ? C.length : i; if (at < K.MANY) return K.hang(at, p); } K.keep(id, p); }
const paper = t => /^(paper|snow)$/.test(t.kid || ""); let gone = null;
export function shelve(id) {
  const el = $("tray"); if (!el || el.dataset.id !== id) return; const T = K.tray(id), P = T.map(o => o.part), n = T.length, key = T.map(o => o.x + o.raw.a).join() + (gone ? "-" + gone.length : ""); if (el.dataset.key === key) return; el.dataset.key = key;
  el.innerHTML = (n ? `<ul><li><button type="button" id="trSave"><b>下載列印檔，${n} 片</b><span>${many(dishes(n))}，粗估一盤 ${longest(P)} 分鐘</span></button></li></ul><div class="ten">${P.map((p, i) => `<button type="button" class="glass" data-x="${i}" aria-label="第 ${i + 1} 片，點一下拿掉">${flat(p)}</button>`).join("")}</div>` : `<p class="d">還沒有。用手機掃，掃完會收在這裡，不用開教室也可以。</p>`) + `<p class="tr" role="status">${gone ? `<span>拿掉 ${gone.length} 片了 <button type="button" class="sub" id="trBack">放回來</button></span>` : n ? "<span>不要的點一下就拿掉</span>" : ""}${n ? `<button type="button" class="sub" id="trAll">印完了，全部清掉</button>` : ""}</p>`;
  const drop = list => { gone = list; K.toss(list); shelve(id); }; for (const b of el.querySelectorAll("[data-x]")) b.addEventListener("click", () => drop([T[+b.dataset.x]])); const on = (k, f) => { const b = $(k); if (b) b.addEventListener("click", f); };
  on("trAll", () => drop(T)); on("trBack", () => { const g = gone; gone = null; K.untoss(g); shelve(id); }); on("trSave", async () => { const s = $("trSave").querySelector("span"), old = s.textContent; s.textContent = await plates(P) || "沒有存成，再按一次"; setTimeout(() => s.textContent = old, 9000); });
}
/* 存檔：在 Claude 裡要先問過你；放到自己的網站就直接下載。只有一個檔就不包 zip。回傳檔名，空的就是沒存成 */
export async function save(name, data) {
  try { const dl = window.claude && window.claude.use ? await window.claude.use("downloads").catch(() => null) : null, lone = !dl && Array.isArray(data) && data.length === 1; if (lone) name = name.replace(/zip$/, "stl"); const blob = data instanceof Blob ? data : lone ? new Blob([data[0][1]], { type: "model/stl" }) : new Blob([zip(data)], { type: "application/zip" }); if (dl) await dl.save({ filename: name, data: blob }); else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } return name; } catch { return ""; }
}
/* 不壓縮的 zip */
function zip(files) {
  const T = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; } const crc = b => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; }, enc = new TextEncoder(), out = [], dir = []; let at = 0;
  const now = new Date(), tm = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, dt = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
  const head = (sig, name, b, c, extra) => { const h = new DataView(new ArrayBuffer(extra ? 46 : 30)); let o = 0; const s = v => { h.setUint16(o, v, true); o += 2; }, l = v => { h.setUint32(o, v, true); o += 4; }; l(sig); if (extra) s(20); s(20); s(0x800); s(0); s(tm); s(dt); l(c); l(b.length); l(b.length); s(name.length); s(0); if (extra) { s(0); s(0); s(0); l(0); l(at); } return new Uint8Array(h.buffer); };
  for (const [n, b] of files) { const name = enc.encode(n), c = crc(b); dir.push(head(0x02014b50, name, b, c, true), name); const h = head(0x04034b50, name, b, c); out.push(h, name, b); at += h.length + name.length + b.length; }
  const size = dir.reduce((t, b) => t + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true); const all = [...out, ...dir, new Uint8Array(e.buffer)], z = new Uint8Array(all.reduce((t, b) => t + b.length, 0)); let o = 0; for (const b of all) { z.set(b, o); o += b.length; } return z;
}

/* ---------- 接到新的課：先記下來變成點子，順便產生一段可以貼給 Claude 的話 ---------- */
const fresh = {};
const four = (v = {}) => `<div class="two"><label>哪一天<input name="date" type="date" max="2099-12-31" ${v.need ? "required" : ""}></label><label>到哪一天，只有一天就空著<input name="to" type="date" max="2099-12-31"></label><label>多久<input name="hours" value="${esc(v.hours || "2 小時")}"></label><label>幾個人、幾年級<input name="who" placeholder="例如 國小混齡 10 人"></label><label class="full">在哪裡<input name="place" placeholder="例如 社區活動中心"></label></div>`;
const span = v => { const d = v("date"), to = v("to"), x = { d, place: v("place"), who: v("who") }; if (to > d) x.to = to; return x; };
export function make() {
  const old = fresh.theme && theme(fresh.theme), pre = fresh.course && course(fresh.course), f = (e, n) => String(new FormData(e.target).get(n) || "").trim(); fresh.course = fresh.theme = null;
  if (old) { // 同一堂再上一次：只要問日期
    $("new").innerHTML = `${back("c" + old.id, old.name)}<form id="newF"><h1 tabindex="-1">${esc(old.name)}，排一天</h1><p>內容照原本的，只要填時間和對象。</p>${four({ need: 1, hours: old.hours })}<div class="go"><button class="main" type="submit">排進去</button></div></form>`;
    return $("newF").addEventListener("submit", e => { e.preventDefault(); addDate(old, span(n => f(e, n))); location.hash = "c" + old.id; });
  }
  $("new").innerHTML = `${back("home", "首頁")}<form id="newF"><h1 tabindex="-1">接到新的課</h1><p>${pre ? `照「${esc(pre.name)}」的做法，換個主題。` : "先記下來，內容再慢慢想。"}</p>
    <fieldset><legend>用哪種機器</legend>${KINDS.map((k, i) => `<label class="pickone"><input type="radio" name="kind" value="${k.id}" ${(pre ? pre.kind === k.id : !i) ? "checked" : ""}><span>${k.name}</span></label>`).join("")}</fieldset>
    <label>主題，沒有節日也可以<input name="name" required placeholder="例如 海洋、恐龍、校慶"></label>${four()}<label>對方說了什麼<textarea name="note" rows="3" placeholder="想要什麼、有什麼限制"></textarea></label><div class="go"><button class="main" type="submit">記下來</button></div></form><div id="newD" class="noted" hidden></div>`;
  $("newF").addEventListener("submit", e => {
    e.preventDefault(); const v = n => f(e, n), kd = KINDS.find(k => k.id === v("kind")), base = pre && pre.kind === kd.id && !/^mine/.test(pre.id) ? pre : null, t = { id: "my" + Date.now().toString(36), course: base ? base.id : "mine" + kd.id, name: v("name"), tag: "還沒定做法", idea: v("note"), pic: "none", hours: v("hours") }; if (v("date")) t.dates = [span(v)]; addTheme(t);
    const ask = `建議投入等級：高\n幫我設計一堂創客課，做好放進創客小幫手。\n機器：${kd.name}\n日期：${v("date") ? v("date") + (v("to") > v("date") ? " 到 " + v("to") : "") : "還沒定"}，${v("hours")}\n對象：${v("who") || "還沒問"}\n地點：${v("place") || "還沒定"}\n主題：${v("name")}\n${base ? `做法：照「${base.name}」那一堂改\n` : ""}對方說的：${v("note") || "沒有特別要求"}\n先找有沒有人上過類似的，再給我流程、上課模式、孩子那一頁和要印的東西。`;
    e.target.hidden = true; const d = $("newD"); d.hidden = false; d.innerHTML = `<h1 tabindex="-1">記好了</h1><p>放在「${kd.name}」裡。把下面這段貼給 Claude，就可以開始設計。</p><pre></pre><div class="go"><button class="main" type="button">複製</button><a class="sub" href="#c${t.id}">看這堂課</a></div>`; d.querySelector("pre").textContent = ask; d.querySelector("h1").focus();
    d.querySelector("button").addEventListener("click", async e => { try { await navigator.clipboard.writeText(ask); e.target.textContent = "複製好了"; } catch { const r = document.createRange(); r.selectNodeContents(d.querySelector("pre")); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = "已選好，長按複製"; } });
  });
}

/* 放回備份：首頁和「我的課」共用一個選檔案的格子 */
$("bk").addEventListener("change", async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const n = restore(await f.text()), say = $("bkSay"); if (n >= 0 && !$("home").hidden) return home(); if (n > 0 && !$("kind").hidden) dispatchEvent(new Event("mh-back")); const p = $("bkSay") || say; if (p) p.textContent = n < 0 ? "這不是備份檔。" : `放回 ${n} 筆了。`; });
