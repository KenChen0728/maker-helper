/* 簡報的縮圖列：課的頁面和講桌共用。一格就是大螢幕的一張，左邊是圖、右邊是那句話。
   圖是 slides.py 先拍好的（slides-paper.webp、slides-beast.webp），plan.js 或 vis.js 改過要重跑一次。 */
import { PLAN } from "./plan.js?v=2026.12.23.15";
const VER = (import.meta.url.split("?")[1] || ""), clock = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
/* now＝大螢幕現在這張，look＝正在看的那張 */
export const deck = (key, { now = -1, look = -1 } = {}) => { const S = PLAN[key].steps, n = S.length; return `<ol class="deck ${key === "beast" ? "dark" : ""}" aria-label="簡報，${n} 張">${S.map((s, i) => `<li><button type="button" data-s="${i}" class="${i === now ? "now" : ""} ${i === look ? "look" : ""}" ${i === look ? 'aria-current="true"' : ""} aria-label="第 ${i + 1} 張，${s.h}，${s.m} 分鐘${i === now ? "，大螢幕現在這張" : ""}"><span class="mini"><i style="background-image:url(slides-${key}.webp${VER && "?" + VER});background-position:${(i / (n - 1) * 100).toFixed(3)}% 0;background-size:${n * 100}% 100%"></i><b>${s.show[0]}</b></span><small><b>${i + 1}</b>${i === now ? "大螢幕現在這張" : clock(s.t)}</small></button></li>`).join("")}</ol>`; };
/* 這一列先回到原本捲到的地方，那一張還是看不到才捲過去；只動這一列，不動整頁 */
export const reveal = (box, i, left) => { const L = box.querySelector(".deck"), b = L && L.querySelector(`[data-s="${i}"]`); if (!b) return; if (left !== null) L.scrollLeft = left; const x = b.parentElement.offsetLeft - L.offsetLeft, w = b.offsetWidth; if (left === null || x < L.scrollLeft || x + w > L.scrollLeft + L.clientWidth) L.scrollLeft = x - 20; };
