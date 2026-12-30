/* 分享：加到主畫面以後看不到網址，所以在頁面裡放 QR code、複製網址，手機還能直接傳出去。
   只給網址，教室的號碼不放進來。首頁、一堂課的簡報、上課模式按的都是這一個。 */
import { qr, out } from "./qr.js?v=2026.12.30.12";

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* hash：哪一頁，空的就是首頁。name：這一頁叫什麼。who：誰打得開，一兩句 */
export function share(hash, name, who) {
  if (document.getElementById("share")) return;
  const url = out(hash), from = document.activeElement, can = !!navigator.share, box = document.createElement("div"); box.id = "share"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "分享" + name);
  box.innerHTML = `<div><i class="grip"></i><h2 tabindex="-1">分享${esc(name)}</h2><div class="code">${qr(hash, url, esc(name))}</div><div class="how"><p><b>用平板或手機的相機掃</b></p><p class="d">${esc(who)}</p><p class="url">${esc(url.replace(/^https:\/\//, ""))}</p><p class="said" role="status"></p></div><div class="act"><button type="button" class="sub" data-s="no">關閉</button><button type="button" class="${can ? "sub" : "main"}" data-s="copy">複製網址</button>${can ? `<button type="button" class="main" data-s="send">傳給別人</button>` : ""}</div></div>`;
  document.body.append(box); const sheet = box.firstChild, say = box.querySelector(".said"), F = [...box.querySelectorAll("button")];
  const shut = () => { removeEventListener("keydown", key, true); removeEventListener("hashchange", shut); box.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); };
  const key = e => { e.stopPropagation(); if (e.key === "Escape") return shut(); if (e.key !== "Tab") return; e.preventDefault(); const i = F.indexOf(document.activeElement); F[(i < 0 ? e.shiftKey ? F.length - 1 : 0 : i + (e.shiftKey ? -1 : 1) + F.length) % F.length].focus(); };
  const copy = async () => { try { await navigator.clipboard.writeText(url); say.textContent = "複製好了，貼到 LINE 就能傳。"; } catch { getSelection().selectAllChildren(box.querySelector(".url")); say.textContent = "這裡不能自動複製，長按上面的網址再複製。"; } };
  const send = async () => { try { await navigator.share({ title: "創客小幫手　" + name, url }); } catch (e) { if (e.name !== "AbortError") copy(); } };
  addEventListener("keydown", key, true); addEventListener("hashchange", shut);
  box.addEventListener("click", e => { if (e.target === box) return shut(); const b = e.target.closest("[data-s]"), k = b && b.dataset.s; if (k === "no") shut(); if (k === "copy") copy(); if (k === "send") send(); });
  /* 手指往下滑就關；裡面捲到一半，往下是捲動 */
  let t0 = null; box.addEventListener("touchstart", e => { const t = e.touches[0]; t0 = e.touches.length === 1 && sheet.scrollTop <= 0 ? [t.clientX, t.clientY] : null; }, { passive: true });
  box.addEventListener("touchmove", e => { if (!t0) return; const t = e.touches[0], x = t.clientX - t0[0], y = t.clientY - t0[1]; if (y < -8 || Math.abs(x) > Math.abs(y) + 8) { t0 = null; sheet.style.transform = ""; return; } if (e.cancelable) e.preventDefault(); sheet.style.transform = `translateY(${Math.max(0, y)}px)`; }, { passive: false });
  const lift = e => { if (!t0) return; const y = e.changedTouches[0].clientY - t0[1]; t0 = null; if (y > 70) shut(); else sheet.style.transform = ""; }; box.addEventListener("touchend", lift); box.addEventListener("touchcancel", () => { t0 = null; sheet.style.transform = ""; });
  box.querySelector("h2").focus({ preventScroll: true });
}
/* 簡報要登入才看得到，這句話兩個地方都用 */
export const DECK = "自己的平板第一次要登入你的 Google 帳號。別人的平板不要登入，按「開教室」再輸入大螢幕的號碼。";
