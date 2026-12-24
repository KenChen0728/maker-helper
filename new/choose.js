/* 要印哪幾片：存列印檔之前先挑，勾了幾片就是一個檔。存過的標出來、預設不勾，所以分兩次存的時候，第二次會自己勾好剩下的。
   大螢幕、講桌、課的頁面按下載，跳出來的都是這一個。 */
import { flat } from "./art.js?v=2026.12.24.14";
import { plates, roughly, MOST } from "./plates.js?v=2026.12.24.14";

/* 每一片算一個記號，存過就記在這台。換了掛環的位置，形狀不一樣，就算新的 */
const KEY = "mh-printed", sign = p => { let h = 7; for (const l of p.loops) for (const q of l) h = h * 31 + Math.round(q[0] * 1000) * 7 + Math.round(q[1] * 1000) | 0; return h.toString(36); };
const past = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, note = L => { try { localStorage.setItem(KEY, JSON.stringify([...past().filter(x => !L.includes(x)), ...L].slice(-300))); } catch { } };

/* P 是剪好的每一片。回傳存好以後要說的那一句；按「先不要」就是空的 */
export const choose = P => new Promise(done => {
  const from = document.activeElement, ids = P.map(sign), old = past(), was = ids.map(x => old.includes(x)), box = document.createElement("div"); box.id = "choose"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "要印哪幾片");
  box.innerHTML = `<div><h2>要印哪幾片？</h2>${was.some(Boolean) ? `<p class="d">存過的先不勾，要再印一次就點它。</p>` : ""}<ul class="picks">${P.map((p, i) => `<li><label><input type="checkbox" data-i="${i}" ${was[i] ? "" : "checked"}><span class="glass">${flat(p)}</span><b>${i + 1}</b>${was[i] ? "<small>存過了</small>" : ""}</label></li>`).join("")}</ul><p role="status"></p><div class="act"><button type="button" class="sub" data-c="no">先不要</button><button type="button" class="sub" data-c="all"></button><button type="button" class="main" data-c="ok"></button></div></div>`;
  document.body.append(box); const L = [...box.querySelectorAll("input")], say = box.querySelector("[role=status]"), B = k => box.querySelector(`[data-c=${k}]`), picked = () => L.flatMap((e, i) => e.checked ? [i] : []); let busy = false;
  const tell = () => { const n = picked().length, much = n > MOST; B("all").textContent = n === P.length ? "全部不選" : "全部選"; B("ok").textContent = n ? `存 ${n} 片` : "存列印檔"; B("ok").setAttribute("aria-disabled", !n || much); say.textContent = !n ? "點要印的那幾片。" : much ? `一盤最多放 ${MOST} 片，先存一部分。` : `${n} 片在同一個檔，${roughly(picked().map(i => P[i]))}。${n > 5 ? "要兩台一起印，就先存一半，再存另一半。" : ""}`; };
  const shut = v => { removeEventListener("keydown", key, true); removeEventListener("hashchange", off); box.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); done(v); }, off = () => shut("");
  const key = e => { e.stopPropagation(); if (e.key === "Escape") return off(); if (e.key !== "Tab") return; const F = [...L, ...box.querySelectorAll("button")], i = F.indexOf(document.activeElement); e.preventDefault(); F[(i + (e.shiftKey ? -1 : 1) + F.length) % F.length].focus(); };
  const go = async () => { const I = picked(); if (busy) return; if (!I.length) return say.textContent = "還沒選。點要印的那幾片。"; if (I.length > MOST) return; busy = true; say.textContent = "正在做列印檔"; const x = await plates(I.map(i => P[i]), I.map(i => i + 1)); busy = false; if (!x) return say.textContent = "沒有存成，再按一次。"; note(I.map(i => ids[i])); shut(x); };
  addEventListener("keydown", key, true); addEventListener("hashchange", off); box.addEventListener("change", tell); box.addEventListener("click", e => { if (e.target === box) return busy ? 0 : off(); const b = e.target.closest("[data-c]"), k = b && b.dataset.c; if (k === "no" && !busy) off(); if (k === "ok") go(); if (k === "all") { const on = picked().length < P.length; for (const e of L) e.checked = on; tell(); } });
  tell(); B("ok").focus({ preventScroll: true });
});
