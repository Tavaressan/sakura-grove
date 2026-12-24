// Quadros do carrossel: setas, ponto, teclado e (no celular) toque. Uso: node gif.mjs <w> <h> <mobile 0|1> <saída-dir> [slug]
import { writeFileSync, mkdirSync } from "node:fs";

const [w, h, mob, outDir, slug = "cafey"] = process.argv.slice(2);
const width = +w, height = +h, mobile = mob === "1";
mkdirSync(outDir, { recursive: true });
const PORT = 9399;
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map();
ws.onmessage = (m) => {
  const x = JSON.parse(m.data);
  if (x.id && pend.has(x.id)) { pend.get(x.id)(x); pend.delete(x.id); }
};
const send = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.result?.value;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
await send("Emulation.setScrollbarsHidden", { hidden: true });
if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true });
await send("Page.navigate", { url: `http://127.0.0.1:3199/projects/${slug}/` });
await sleep(2500);
await ev("(document.documentElement.style.scrollBehavior='auto', document.querySelector('.carousel').scrollIntoView({block:'center'}), Promise.all([...document.querySelectorAll('.carousel img')].map(i => (i.loading='eager', i.decode().catch(()=>{})))).then(()=>true))");
await sleep(600);
const r = await ev("(() => { const b = document.querySelector('.carousel').getBoundingClientRect(); return {x: b.x, y: b.y, sy: scrollY, w: b.width, h: b.height}; })()");
const pad = 12;
const clip = mobile ? null : { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad) + r.sy, width: r.w + 2 * pad, height: Math.min(height - r.y + pad, r.h + 2 * pad), scale: 1 };
let k = 0;
const frames = async (n, gap = 70) => {
  for (let i = 0; i < n; i++) {
    const { result } = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip } : {}) });
    writeFileSync(`${outDir}/f${String(k++).padStart(3, "0")}.png`, Buffer.from(result.data, "base64"));
    await sleep(gap);
  }
};
const state = () => ev("JSON.stringify({left: document.querySelector('.carousel-track').scrollLeft, dot: [...document.querySelectorAll('.carousel-dots button')].findIndex(b => b.getAttribute('aria-current') === 'true'), prev: document.querySelector('[aria-label=\"Previous image\"]').disabled, next: document.querySelector('[aria-label=\"Next image\"]').disabled})");
const log = [];
await frames(8);
log.push(["start", await state()]);
await ev("document.querySelector('[aria-label=\"Next image\"]').click(), true");
await frames(14);
log.push(["next", await state()]);
await ev("document.querySelector('[aria-label=\"Next image\"]').click(), true");
await frames(14);
log.push(["next", await state()]);
await ev("document.querySelector('.carousel-dots button').click(), true");
await frames(14);
log.push(["dot 1", await state()]);
// Teclado: foco na trilha e seta para a direita.
await ev("document.querySelector('.carousel-track').focus(), true");
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
await frames(14);
log.push(["ArrowRight", await state()]);
if (mobile) {
  const y = r.y + r.h / 3;
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: width * 0.8, y }] });
  for (let i = 1; i <= 8; i++) {
    await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: width * 0.8 - i * 25, y }] });
    await sleep(16);
  }
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await frames(14);
  log.push(["swipe left", await state()]);
}
console.log(JSON.stringify(log));
await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`);
ws.close();
