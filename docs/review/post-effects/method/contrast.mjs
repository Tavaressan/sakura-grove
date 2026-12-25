// node contrast.mjs <view>: contraste do texto com o que está atrás (percentil 1), base e novo
import { execFileSync } from "node:child_process"; import { open, sleep, STOPS } from "./cdp.mjs";
const view = process.argv[2]; const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); const out = {};
for (const [n, port] of [["base", 3471], ["novo", 3472]]) { const p = await open(`http://127.0.0.1:${port}/`, { view, reduced: true });
  for (const s of STOPS) { await p.go(s); await sleep(1100);
    const els = await p.run(`(()=>{const r=[];const w=document.createTreeWalker(document.body,4);let t;while(t=w.nextNode()){if(!t.data.trim())continue;const e=t.parentElement;if(!e.checkVisibility({opacityProperty:true,visibilityProperty:true})||e.closest(".visually-hidden,.skip-link,.tool,script,style"))continue;const g=document.createRange();g.selectNodeContents(t);const b=g.getBoundingClientRect();if(b.width<6||b.top<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth)continue;const h=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);if(!h||!(h===e||e.contains(h)||h.contains(e)))continue;r.push([t.data.trim().slice(0,24),b.x,b.y,b.width,b.height,getComputedStyle(e).color])}return r})()`);
    await p.run(`document.head.insertAdjacentHTML("beforeend","<style id=zz>*{-webkit-text-fill-color:transparent!important;text-decoration-color:transparent!important;transition:none!important}</style>")`); await sleep(150);
    const f = `../shots/c.png`; await p.shot(f); await p.run(`document.getElementById("zz").remove()`); const d = p.v.deviceScaleFactor;
    for (const [t, x, y, w, h, c] of els) { const [r, g, b] = c.match(/[\d.]+/g).map(Number); const buf = execFileSync("magick", [f, "-crop", `${Math.round(w * d)}x${Math.round(h * d)}+${Math.round(x * d)}+${Math.round(y * d)}`, "+repage", "-depth", "8", "rgb:-"]); const a = L(r, g, b), v = [];
      for (let i = 0; i < buf.length; i += 3) { const q = L(buf[i], buf[i + 1], buf[i + 2]); v.push((Math.max(a, q) + 0.05) / (Math.min(a, q) + 0.05)); } v.sort((m, k) => m - k); (out[`${s}: ${t}`] ??= {})[n] = +v[Math.floor(v.length / 100)].toFixed(1); } }
  await p.close(); }
for (const [k, v] of Object.entries(out)) if (!(v.novo >= 7)) console.log(k.padEnd(44), v.base, "->", v.novo);
console.log(Object.keys(out).length, "textos medidos");
