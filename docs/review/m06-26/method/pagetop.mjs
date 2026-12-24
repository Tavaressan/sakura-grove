// #202: o topo das páginas de projeto (logo arredondado). node pagetop.mjs <out dir>
import fs from "node:fs";
const [out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const CDP = process.env.CDP ?? 9397, SITE = process.env.SITE ?? "http://127.0.0.1:3197/after";
const VP = { "1440x900": { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, "390x844": { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const slug of ["vetor", "portfolio-gisele"]) for (const [k, vp] of Object.entries(VP)) {
  const t = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && pend.has(x.id)) { pend.get(x.id)(x); pend.delete(x.id); } };
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", vp);
  await send("Emulation.setScrollbarsHidden", { hidden: true });
  await send("Page.navigate", { url: `${SITE}/projects/${slug}/` });
  await sleep(2500);
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.result?.value;
  const info = await ev(`(async () => { const i = document.querySelector('.case-study-logo'); await i.decode(); const b = i.getBoundingClientRect(); return { cls: i.className, radius: getComputedStyle(i).borderRadius, w: b.width, h: b.height }; })()`);
  const { result } = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${out}/${slug}-top-${k}.png`, Buffer.from(result.data, "base64"));
  console.log(slug, k, JSON.stringify(info));
  ws.close();
  await fetch(`http://127.0.0.1:${CDP}/json/close/${t.id}`);
}
