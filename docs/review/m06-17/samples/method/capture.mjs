// Issue #176: stills of the page with a mock of the sound control and the music card,
// by raw CDP. Brave headless on $CDP, the static build served on $PORT.
//   node capture.mjs <out dir> <jobs.json> <mock.js>
// job: { name, hash, vp: "desktop"|"phone"|"small", mock: {control, open, player} | null, wait }
import fs from "node:fs";

const CDP = process.env.CDP ?? 9376;
const PORT = process.env.PORT ?? 3176;
const VP = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  small: { width: 360, height: 640, deviceScaleFactor: 2, mobile: true },
};
const READY =
  "!!document.querySelector('.scene-stage[data-ready=\"true\"]') && !document.documentElement.dataset.loading && document.visibilityState === 'visible'";

async function open(vp) {
  const res = await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const logs = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === "Runtime.exceptionThrown") logs.push(msg.params.exceptionDetails.text);
    else if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type))
      logs.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", VP[vp]);
  if (VP[vp].mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const close = async () => { await fetch(`http://127.0.0.1:${CDP}/json/close/${target.id}`); ws.close(); };
  return { send, evaluate, close, logs };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [out, jobsFile, mockFile] = process.argv.slice(2);
const MOCK = mockFile ? fs.readFileSync(mockFile, "utf8") : "";
fs.mkdirSync(out, { recursive: true });
const results = {};
for (const j of JSON.parse(fs.readFileSync(jobsFile))) {
  const page = await open(j.vp ?? "desktop");
  const url = `http://127.0.0.1:${PORT}/${j.hash ? "#" + j.hash : ""}`;
  await page.send("Page.navigate", { url });
  let start = Date.now();
  let reloaded = false;
  while (!(await page.evaluate(READY).catch(() => false))) {
    await page.send("Page.bringToFront").catch(() => {});
    if (Date.now() - start > 60000) {
      if (reloaded) throw new Error(`not ready: ${j.name}`);
      reloaded = true;
      start = Date.now();
      await page.send("Page.reload");
    }
    await sleep(250);
  }
  await sleep(j.wait ?? 2500);
  if (j.mock) await page.evaluate(`(${MOCK})(${JSON.stringify(j.mock)})`);
  await sleep(500);
  // Boxes of what the mock could cover: stars, names, the cards, the header.
  const rects = await page.evaluate(`[...document.querySelectorAll('.site-mark, .site-menu summary, .tool-star, .sky-name, [class*="card"], .journey-caption, .hero-copy, .horizon-content, .mock-control, .mock-pop, .mock-player')].map((e) => {
    const b = e.getBoundingClientRect();
    return { sel: e.className.toString().slice(0, 40), seen: e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  }).filter((b) => b.seen && b.w > 0 && b.h > 0)`);
  const { data } = await page.send("Page.captureScreenshot", { format: "png" });
  const file = `${out}/${j.name}.png`;
  fs.writeFileSync(file, Buffer.from(data, "base64"));
  results[j.name] = { url, mock: j.mock, rects, logs: page.logs };
  console.log(j.name, page.logs.length ? page.logs.join(" | ") : "");
  await page.close();
}
const summary = `${out}/results.json`;
const before = fs.existsSync(summary) ? JSON.parse(fs.readFileSync(summary)) : {};
fs.writeFileSync(summary, JSON.stringify({ ...before, ...results }, null, 1));
