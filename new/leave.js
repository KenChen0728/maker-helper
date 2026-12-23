/* 大螢幕和孩子按「離開」：先問一次。真的離開了，號碼還記在這個分頁，回大門不用重打 */
import * as K from "./klass.js?v=2026.12.23.13";
const LAST = "mh-last";
export const last = v => { try { if (v === undefined) return sessionStorage.getItem(LAST) || ""; v ? sessionStorage.setItem(LAST, v) : sessionStorage.removeItem(LAST); } catch { } return ""; };
export function leave(e) {
  e.preventDefault(); const from = e.currentTarget, to = from.getAttribute("href"), n = K.pass(), box = document.createElement("div"); box.id = "leave"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "要離開教室嗎");
  box.innerHTML = `<div><h2>要離開教室嗎？</h2>${n ? `<p>號碼 ${n} 會記著，不用重打。</p>` : ""}<div class="act"><button type="button" class="sub">離開</button><button type="button" class="main">留下來</button></div></div>`; document.body.append(box);
  const [go, stay] = box.querySelectorAll("button"), shut = () => { removeEventListener("keydown", key, true); removeEventListener("hashchange", shut); box.remove(); if (from.isConnected) from.focus({ preventScroll: true }); }, key = x => { x.stopPropagation(); if (x.key === "Escape") shut(); if (x.key === "Tab") { x.preventDefault(); (document.activeElement === stay ? go : stay).focus(); } };
  addEventListener("keydown", key, true); addEventListener("hashchange", shut); stay.addEventListener("click", shut); box.addEventListener("click", x => { if (x.target === box) shut(); }); go.addEventListener("click", () => { last(n); K.pass(""); shut(); location.hash = to; }); stay.focus();
}
