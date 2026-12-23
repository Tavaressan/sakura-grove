// Capture dos tres stills de abertura (método de docs/review/m03/scene-still): node stills.mjs <site> <saida>
import fs from "node:fs";
const CDP = 9391, PORT = 3191;
const [site, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const VPS = { wide: [1440, 600, 1.5, false], narrow: [768, 549, 2, false], portrait: [390, 867, 2, true] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [name, [w, h, dpr, mobile]] of Object.entries(VPS)) {
  const t = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result ?? d.error); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise((res) => { const n = ++id; pend.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
  if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{scrollbar-width:none}'; document.head.append(s); })" });
  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/${site}/` });
  const t0 = Date.now();
  while (!(await ev(`!!document.querySelector('.scene-stage[data-ready="true"]') && !document.documentElement.dataset.loading && document.visibilityState === 'visible'`))) {
    await send("Page.bringToFront"); if (Date.now() - t0 > 90000) throw new Error("not ready " + name); await sleep(250);
  }
  await sleep(8000); // tanabata.glb e bird.glb depois da cena pronta
  await ev(`(() => { const s = document.createElement('style'); s.textContent = '.site-header,.hero-copy,.skip-link,.wishes,#companion,.about,.constellations,.horizon{visibility:hidden!important}'; document.head.append(s); })()`);
  await sleep(1500);
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${out}/${name}.png`, Buffer.from(data, "base64"));
  await fetch(`http://127.0.0.1:${CDP}/json/close/${t.id}`); ws.close();
  console.log(name, w, h, dpr, await 0);
}
