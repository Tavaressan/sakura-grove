import fs from "node:fs";
export const CDP = process.env.CDP ?? 9471;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const READY = `!!document.querySelector('.scene-stage[data-ready="true"]') && !document.documentElement.dataset.loading`;
export const VIEWS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
};
export async function open(url, { view = "desktop", reduced = false, script, ready = READY } = {}) {
  const v = typeof view === "string" ? VIEWS[view] : view;
  const t = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map(); const errors = []; const logs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data);
    if (d.id) { const p = pend.get(d.id); pend.delete(d.id); if (d.error) p.reject(new Error(d.error.message)); else p.resolve(d.result); }
    else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
    else if (d.method === "Runtime.consoleAPICalled" && /error|warn/.test(d.params.type)) logs.push(d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 900));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { pend.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const until = async (e, ms = 90000) => { for (const s = Date.now(); !(await run(e).catch(() => false)); await sleep(80)) if (Date.now() - s > ms) throw new Error("timeout " + e + " " + errors.concat(logs).join("\n")); };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", v);
  if (v.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  if (script) await send("Page.addScriptToEvaluateOnNewDocument", { source: script });
  await send("Page.navigate", { url }); await send("Page.bringToFront");
  await until(ready);
  const shot = async (file) => { const { data } = await send("Page.captureScreenshot", { format: file.endsWith("png") ? "png" : "jpeg", quality: 90 }); fs.writeFileSync(file, Buffer.from(data, "base64")); };
  const go = (s) => run(`document.getElementById("${s}").scrollIntoView({ behavior: "instant" })`);
  const close = async () => { await fetch(`http://127.0.0.1:${CDP}/json/close/${t.id}`); ws.close(); };
  return { send, run, until, shot, go, close, errors, logs, v };
}
export const STOPS = ["arrival","grove","profile","wishes","companion","katawaredoki","constellations","night-sky","horizon"];
