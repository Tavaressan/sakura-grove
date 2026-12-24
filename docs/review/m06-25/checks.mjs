// Movimento reduzido e sem JavaScript.
import { writeFileSync } from "node:fs";
const PORT = 9399;
async function page({ reduced = false, noJs = false, width = 390, height = 844 }) {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && pend.has(x.id)) { pend.get(x.id)(x); pend.delete(x.id); } };
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.result?.value;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true });
  await send("Emulation.setScrollbarsHidden", { hidden: true });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] });
  if (noJs) await send("Emulation.setScriptExecutionDisabled", { value: true });
  await send("Page.navigate", { url: "http://127.0.0.1:3199/projects/cafey/" });
  await new Promise((r) => setTimeout(r, 2500));
  return { send, ev, close: async () => { await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`); ws.close(); } };
}
const out = {};
for (const reduced of [false, true]) {
  const p = await page({ reduced });
  out[reduced ? "reduced" : "motion"] = await p.ev(`(async () => {
    const tr = document.querySelector('.carousel-track');
    document.querySelector('[aria-label="Next image"]').click();
    await new Promise(r => setTimeout(r, 40));
    const after40ms = tr.scrollLeft;
    await new Promise(r => setTimeout(r, 1200));
    return { after40ms, settled: tr.scrollLeft, behavior: getComputedStyle(tr).scrollBehavior };
  })()`);
  await p.close();
}
// Sem JS: o DOM vem do HTML do servidor; as setas não existem.
const p = await page({ noJs: true });
out.noJs = await p.ev(`({
  h1: document.querySelector('h1')?.textContent,
  sections: document.querySelectorAll('.case-study > section').length,
  glance: document.querySelectorAll('.case-study-glance li').length,
  slides: document.querySelectorAll('.carousel-track > li').length,
  controls: !!document.querySelector('.carousel-controls'),
  trackScrolls: (() => { const t = document.querySelector('.carousel-track'); return t.scrollWidth > t.clientWidth; })(),
  overflowX: getComputedStyle(document.querySelector('.carousel-track')).overflowX,
  video: (() => { const v = document.querySelector('video'); return { preload: v.getAttribute('preload'), describedBy: v.getAttribute('aria-describedby'), controls: v.controls }; })(),
  logo: document.querySelector('.case-study-logo')?.getAttribute('alt')?.slice(0, 30),
  pageWidth: document.documentElement.scrollWidth,
})`);
await p.ev("(document.querySelector('.carousel').scrollIntoView({block:'center'}), true)");
await new Promise((r) => setTimeout(r, 500));
const shot2 = await p.send("Page.captureScreenshot", { format: "png" });
writeFileSync(process.argv[2] + "/cafey-after-390x844-nojs-carousel.png", Buffer.from(shot2.result.data, "base64"));
await p.close();
console.log(JSON.stringify(out, null, 1));
