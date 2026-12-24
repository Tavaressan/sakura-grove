// Raw CDP helpers for headless Brave (from docs/review/m06-29/method/probe.mjs).
import fs from "node:fs";
const { CDP } = process.env;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const READY = `!!document.querySelector('.scene-stage[data-ready="true"]') && !document.documentElement.dataset.loading`;
export const NO_WEBGL = `{ const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : get.call(this, type, ...a); }; }`;
export const SCREENS = { 1440: [1440, 900], 390: [390, 844], 360: [360, 640] };
export async function open(site, { width = 1440, height = 900, touch = width < 600, reduced = false, noScript = false, script, hash = "", ready = READY } = {}) {
  const target = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id) { const p = pending.get(msg.id); pending.delete(msg.id); if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result); }
    else if (msg.method === "Runtime.exceptionThrown") errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).split("\n")[0]);
    else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  for (const d of ["Page", "Runtime"]) await send(`${d}.enable`);
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch });
  if (touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  if (noScript) await send("Emulation.setScriptExecutionDisabled", { value: true });
  if (script) await send("Page.addScriptToEvaluateOnNewDocument", { source: script });
  await send("Page.navigate", { url: site + hash });
  await send("Page.bringToFront");
  for (const start = Date.now(); !(await run(ready).catch(() => false)); await sleep(100))
    if (Date.now() - start > 90000) throw new Error("not ready");
  const grab = async (format = "png", quality) => Buffer.from((await send("Page.captureScreenshot", { format, quality })).data, "base64");
  const shot = async (file) => fs.writeFileSync(file, await grab());
  const key = async (key, code = key, vk = 0, text) => {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk, text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk });
  };
  const press = async (x, y) => {
    if (touch) {
      await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  const close = async () => { await fetch(`http://127.0.0.1:${CDP}/json/close/${target.id}`); ws.close(); };
  return { send, run, grab, shot, key, press, close, errors };
}
