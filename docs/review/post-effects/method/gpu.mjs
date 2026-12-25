// node gpu.mjs <view> : ms de GPU por quadro (mediana), base e novo, por parada
import { open, sleep } from "./cdp.mjs";
const view = process.argv[2];
const TIMER = `{ const get = HTMLCanvasElement.prototype.getContext; let gl, ext; const pend = []; window.__ms = [];
 HTMLCanvasElement.prototype.getContext = function (...a) { const c = get.apply(this, a); if (a[0] === "webgl2" && this.isConnected !== false) { gl = c; ext = c.getExtension("EXT_disjoint_timer_query_webgl2"); } return c; };
 const raf = window.requestAnimationFrame; let busy = false;
 window.requestAnimationFrame = (f) => raf((t) => { if (!ext || busy) return f(t); busy = true; const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); try { f(t); } finally { gl.endQuery(ext.TIME_ELAPSED_EXT); busy = false; }
  pend.push(q); while (pend.length && gl.getQueryParameter(pend[0], gl.QUERY_RESULT_AVAILABLE)) { const d = pend.shift(); const v = gl.getQueryParameter(d, gl.QUERY_RESULT) / 1e6; if (v > 0.05) __ms.push(v); gl.deleteQuery(d); } }); }`;
const out = {};
for (const [n, port] of [["novo", 3472]]) {
  const p = await open(`http://127.0.0.1:${port}/`, { view, script: TIMER }); await sleep(1500);
  for (const s of ["arrival", "profile", "companion", "katawaredoki", "night-sky", "horizon"]) { await p.go(s); await sleep(900); await p.run("__ms.length=0"); await sleep(1300);
    (out[s] ??= {})[n] = await p.run("(()=>{const a=__ms.slice().sort((x,y)=>x-y);return a.length+' q, '+(a[a.length>>1]||0).toFixed(1)+' ms'})()"); }
  await p.close();
}
console.table(out);
