/* 把網址加上 #名字 變成 QR code。在 Claude 裡看不到自己的網址，所以樣張寫死；放到自己的網站就用當下的網址。 */
import { encode } from "./uqr.js?v=2026.12.30.12";
const SITE = window.claude || !/github\.io$/.test(location.hostname) ? "https://claude.ai/artifact/WeBmC6sPqdNomBsgC3Ut3p" : location.origin + location.pathname;
export const link = hash => SITE + "#" + hash;
/* 要傳給別人的：LINE 看到這個參數，會用平常的瀏覽器打開，才能登入、才能加到主畫面 */
export const out = hash => SITE + "?openExternalBrowser=1" + (hash ? "#" + hash : "");
export function qr(hash, url = link(hash), say = "這一堂") { const { data, size } = encode(url, { ecc: "M", border: 0 }); let d = ""; data.forEach((row, y) => { for (let x = 0; x < size; x++) if (row[x]) { let w = 1; while (row[x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } }); return `<svg viewBox="-3 -3 ${size + 6} ${size + 6}" role="img" aria-label="QR code，掃了會打開${say}"><path d="M-3 -3h${size + 6}v${size + 6}h-${size + 6}z" fill="#fff"/><path d="${d}" fill="#1a2226"/></svg>`; }
