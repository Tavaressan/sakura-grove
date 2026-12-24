// Issue #220: reproduces items 1 to 5 over raw CDP, in headless Brave (from docs/review/m06-24/capture.mjs).
//   CDP=<port> SITE=http://127.0.0.1:<port>/sakura-grove/ node probe.mjs <label> <out dir> [stars,sound,panel,end,ink]
import fs from "node:fs";
const { CDP, SITE } = process.env;
const [label, out, only] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const READY = `!!document.querySelector('.scene-stage[data-ready="true"]') && !document.documentElement.dataset.loading`;
const NO_WEBGL = `{ const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : get.call(this, type, ...a); }; }`;
const LOSABLE = `{ const get = HTMLCanvasElement.prototype.getContext; window.__gl = new Set();
  HTMLCanvasElement.prototype.getContext = function (...a) { const c = get.apply(this, a); if (c && /webgl/.test(a[0])) window.__gl.add(c); return c; }; }`;

async function open({ width = 1440, height = 900, script, hash = "", ready = READY } = {}) {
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
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const size = (w, h) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const scroll = async (y, wait = 120) => { await run(`scrollTo({ top: ${y}, behavior: "instant" })`); await sleep(wait); };
  for (const d of ["Page", "Runtime", "Network"]) await send(`${d}.enable`);
  await size(width, height);
  if (script) await send("Page.addScriptToEvaluateOnNewDocument", { source: script });
  await send("Page.navigate", { url: SITE + hash });
  await send("Page.bringToFront");
  for (const start = Date.now(); !(await run(ready).catch(() => false)); await sleep(100))
    if (Date.now() - start > 90000) throw new Error("not ready");
  const shot = async (name) => fs.writeFileSync(`${out}/${name}.png`, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const click = async (selector) => {
    const { x, y } = await run(`(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  const close = async () => { await fetch(`http://127.0.0.1:${CDP}/json/close/${target.id}`); ws.close(); };
  return { send, run, size, scroll, shot, click, close, errors };
}

const HEADER = `(document.documentElement.dataset.header ?? "visible")`;
const STARS = `(() => {
  const bar = document.querySelector(".site-header").getBoundingClientRect();
  const stars = [...document.querySelectorAll(".tool-star")].map((e) => {
    const b = e.getBoundingClientRect(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
    return { id: e.id, x, y, under: y - b.height / 2 < bar.bottom, takes: e.contains(document.elementFromPoint(x, y)) };
  });
  return { header: ${HEADER}, headerBottom: bar.bottom, stars: stars.length, under: stars.filter((s) => s.under).length,
    noClick: stars.filter((s) => !s.takes).length, places: stars.map((s) => [s.id, Math.round(s.x), Math.round(s.y)]) };
})()`;
const nightY = `(() => { const e = document.getElementById("constellations"); return Math.round(e.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(e).scrollMarginTop)); })()`;

const PROBES = {
  // 1. Lays the sky out with the header visible, then again (a change of width) with it hidden.
  async stars() {
    const p = await open();
    const y = await p.run(nightY);
    for (let k = 1; k <= 4; k++) await p.scroll((y * k) / 4);
    await p.scroll(y + 20); await p.scroll(y, 3000);
    const visible = await p.run(STARS);
    await p.scroll(y - 40); await p.scroll(y, 1000);
    const hidden = await p.run(HEADER);
    await p.size(1300, 900); await sleep(1500);
    await p.size(1440, 900); await sleep(1500);
    await p.scroll(y + 20); await p.scroll(y, 3000);
    const again = await p.run(STARS);
    await p.shot(`stars-${label}`);
    await p.close();
    // A late load: the address opens at the night, and the sky is laid out once there.
    const late = await open({ hash: "#constellations" });
    await sleep(2000);
    const y2 = await late.run("scrollY");
    await late.scroll(y2 + 20); await late.scroll(y2, 3000);
    const loaded = await late.run(STARS);
    await late.close();
    const same = (a, b) => JSON.stringify(a.places) === JSON.stringify(b.places);
    const short = (r) => ({ ...r, places: undefined });
    return { visible, headerAtResize: hidden, afterResize: short(again), afterResizeSamePlaces: same(visible, again), lateLoad: short(loaded), lateLoadSamePlaces: same(visible, loaded) };
  },
  // 2. The engine's file fails to load, then the network comes back.
  async sound() {
    const p = await open();
    const state = `document.querySelector(".sound-switch").innerText.replace(/\\s+/g, " ") + " / pressed " + document.querySelector(".sound-switch").ariaPressed`;
    await p.run(`{ const A = AudioContext; window.__ctx = []; window.__engines = 0; const m = A.prototype.createMediaElementSource; A.prototype.createMediaElementSource = function (e) { __engines++; return m.call(this, e); }; window.AudioContext = class extends A { constructor() { super(); __ctx.push(this); } }; }`);
    await p.click(".sound-button"); await sleep(200);
    await p.send("Network.setBlockedURLs", { urls: ["*/_next/*"] });
    await p.click(".sound-switch"); await sleep(1500);
    const r = { afterFailure: await p.run(state), contexts: await p.run("__ctx.map((c) => c.state)"), errors: [...p.errors] };
    await p.send("Network.setBlockedURLs", { urls: [] });
    // Until the button says On again: two clicks when it stayed on, one when it went back.
    if (r.afterFailure.includes("true")) { await p.click(".sound-switch"); await sleep(300); }
    await p.click(".sound-switch"); await sleep(2000);
    r.nextTry = await p.run(state);
    r.contextsAfter = await p.run("__ctx.map((c) => c.state)");
    r.enginesStarted = await p.run("__engines");
    r.allErrors = p.errors;
    await p.close();
    return r;
  },
  // 3. The panel without WebGL, and with a scene that fails while the panel is open.
  async panel() {
    const isOpen = `!!document.querySelector("[popover]:popover-open")`;
    const r = {};
    for (const hash of ["", "#companion"]) {
      const p = await open({ script: NO_WEBGL, hash, ready: `document.documentElement.dataset.scene === "static" && !document.documentElement.dataset.loading` });
      await sleep(500);
      await p.run(`document.getElementById("companion").scrollIntoView({ behavior: "instant" })`); await sleep(300);
      await p.run(`document.querySelector("button[popovertarget]").click()`); await sleep(300);
      const s = { y: await p.run("scrollY"), opened: await p.run(isOpen) };
      for (const by of [-60, -200, -400]) { await p.run(`scrollBy({ top: ${by}, behavior: "instant" })`); await sleep(200); s[`after ${by}`] = await p.run(isOpen); }
      r[`noWebGL${hash}`] = s;
      await p.close();
    }
    const p = await open({ script: LOSABLE, hash: "#companion" });
    await sleep(1000);
    await p.run(`document.querySelector("button[popovertarget]").click()`); await sleep(500);
    const s = { opened: await p.run(isOpen) };
    for (let k = 0; k < 8 && (await p.run(`document.documentElement.dataset.scene !== "static"`)); k++) {
      await p.run(`(async () => { for (const c of __gl) { if (c.isContextLost()) continue; const e = c.getExtension("WEBGL_lose_context"); if (!e) continue; e.loseContext(); await new Promise((r) => setTimeout(r, 300)); e.restoreContext(); } })()`);
      await sleep(1000);
    }
    s.scene = await p.run("document.documentElement.dataset.scene ?? 'on'");
    s.whenItFails = await p.run(isOpen);
    if (!s.whenItFails) { await p.run(`document.querySelector("button[popovertarget]").click()`); await sleep(300); }
    await p.run(`scrollBy({ top: -200, behavior: "instant" })`); await sleep(300);
    s.afterScrollUp = await p.run(isOpen);
    r.lostScene = s;
    await p.close();
    return r;
  },
  // 4. The last move to the end of the page is shorter than the threshold; then a wheel.
  async end() {
    const p = await open();
    const max = await p.run("document.documentElement.scrollHeight - innerHeight");
    await p.scroll(max - 600); await p.scroll(max - 6);
    const r = { max, before: await p.run(HEADER) };
    await p.scroll(max, 600);
    Object.assign(r, { y: await p.run("scrollY"), atEnd: await p.run(HEADER) });
    await p.shot(`end-${label}`);
    await p.scroll(max - 100); r.up = await p.run(HEADER);
    await p.scroll(max - 60); r.down = await p.run(HEADER);
    await p.close();
    return r;
  },
  // 5. The window's height changes with the page still, around the point where the ink turns.
  async ink() {
    const p = await open();
    const INK = `(document.documentElement.dataset.headerInk ?? "light")`;
    const full = await p.run("document.documentElement.scrollHeight - innerHeight");
    let turn = 0;
    for (let y = 0; y < full; y += 40) { await p.scroll(y, 25); if ((await p.run(INK)) === "light") { turn = y; break; } }
    await p.scroll(turn + 200, 300);
    await p.run(`{ window.__scrolls = 0; addEventListener("scroll", () => __scrolls++); }`);
    const r = { turn, y: await p.run("scrollY"), at900: await p.run(INK) };
    await p.size(1440, 1000); await sleep(600);
    r.scrollEvents = await p.run("__scrolls");
    r.at1000 = await p.run(INK);
    await p.shot(`ink-${label}`);
    await p.run(`scrollBy({ top: 1, behavior: "instant" })`); await sleep(300);
    r.at1000AfterScroll = await p.run(INK);
    await p.close();
    return r;
  },
};
fs.mkdirSync(out, { recursive: true });
const file = `${out}/results-${label}.json`;
const results = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
for (const name of only ? only.split(",") : Object.keys(PROBES)) {
  results[name] = await PROBES[name]();
  console.log(name, JSON.stringify(results[name], (k, v) => (k === "places" ? undefined : v), 1));
  fs.writeFileSync(file, JSON.stringify(results, null, 1));
}
