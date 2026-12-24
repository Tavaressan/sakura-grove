// Issue #198 (de docs/review/m06-16/capture.mjs, #175): stills e quadros de GIF por CDP cru, no Brave headless.
//   CDP=9398 PORT=3198 node capture.mjs <out> <jobs.json>
// jobs: [{ name, query, hash, vp: desktop|phone|small, ui, motion, wait, gpu (ms),
//          arrive: { from: svh, to: svh, scrollMs, ms, every } }]  arrive: GIF da chegada (quadros em <out>/<name>/)
import fs from "node:fs";
const CDP = process.env.CDP ?? 9398;
const PORT = process.env.PORT ?? 3198;
const SITE = process.env.SITE ?? "proto";
const VP = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  small: { width: 360, height: 640, deviceScaleFactor: 2, mobile: true },
};
const READY = "!!document.querySelector('.scene-stage[data-ready=\"true\"]') && !document.documentElement.dataset.loading && document.visibilityState === 'visible'";
const HOOK = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const S = (window.__s = { calls: 0, tris: 0, frames: [], gpu: [] });
  const tri = (m, c, n) => { if (m === 4) S.tris += (c / 3) * n; };
  for (const [k, cnt, inst] of [["drawElements", 1, -1], ["drawArrays", 2, -1], ["drawElementsInstanced", 1, 4], ["drawArraysInstanced", 2, 3]]) {
    const o = P[k];
    P[k] = function (...a) { S.gl = this; S.calls++; tri(a[0], a[cnt], inst < 0 ? 1 : a[inst]); return o.apply(this, a); };
  }
  const raf = window.requestAnimationFrame.bind(window);
  const pend = [];
  let ext;
  window.requestAnimationFrame = (cb) => raf((t) => {
    const gl = S.gl;
    if (gl && !ext) ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    S.calls = 0; S.tris = 0;
    let q;
    if (ext && S.on) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    cb(t);
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); pend.push(q); }
    if (S.calls && S.on) S.frames.push([S.calls, Math.round(S.tris)]);
    while (pend.length && gl.getQueryParameter(pend[0], gl.QUERY_RESULT_AVAILABLE)) {
      const p = pend.shift();
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) S.gpu.push(gl.getQueryParameter(p, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(p);
    }
  });
})();`;
async function open(vp, motion) {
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
      if (msg.error) reject(new Error(JSON.stringify(msg.error))); else resolve(msg.result);
    } else if (msg.method === "Runtime.exceptionThrown") logs.push(msg.params.exceptionDetails.text);
    else if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type))
      logs.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params }));
  });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", VP[vp]);
  if (VP[vp].mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  if (!motion) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: HOOK });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const close = async () => { await fetch(`http://127.0.0.1:${CDP}/json/close/${target.id}`); ws.close(); };
  return { send, evaluate, close, logs };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const med = (a) => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1]; };
const [out, jobsFile] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const resultsFile = `${out}/results.json`;
const results = fs.existsSync(resultsFile) ? JSON.parse(fs.readFileSync(resultsFile)) : {};
const RECTS = `[...document.querySelectorAll('.journey-caption, .site-header a, .site-header button')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => {
  const b = e.getBoundingClientRect(); const s = getComputedStyle(e);
  return { kind: e.matches('.journey-caption') ? 'caption' : 'header', op: +s.opacity, text: e.textContent.trim().slice(0, 40), x: b.x, y: b.y, w: b.width, h: b.height };
}).filter((b, i, a) => b.w > 0 && b.h > 0 && b.op > 0.05)`;
for (const j of JSON.parse(fs.readFileSync(jobsFile))) {
  const page = await open(j.vp ?? "desktop", j.motion);
  const url = `http://127.0.0.1:${PORT}/${j.site ?? SITE}/${j.query ? "?" + j.query : ""}${j.hash ? "#" + j.hash : ""}`;
  await page.send("Page.navigate", { url });
  let start = Date.now(), reloaded = false;
  while (!(await page.evaluate(READY).catch(() => false))) {
    await page.send("Page.bringToFront").catch(() => {});
    if (Date.now() - start > 60000) {
      if (reloaded) throw new Error(`not ready: ${j.name}`);
      reloaded = true; start = Date.now(); await page.send("Page.reload");
    }
    await sleep(250);
  }
  if (!j.ui) await page.evaluate(`(() => { const s = document.createElement('style'); s.textContent = '*{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(s); })()`);
  const r = { url };
  if (j.arrive) {
    const a = j.arrive;
    await page.evaluate(`window.scrollTo(0, ${a.from} * innerHeight / 100)`);
    await sleep(a.settle ?? 4000);
    const dir = `${out}/${j.name}`; fs.mkdirSync(dir, { recursive: true });
    // Rola de `from` a `to` em `scrollMs`, suave, como uma roda de mouse contínua.
    await page.evaluate(`(() => { const y0 = ${a.from} * innerHeight / 100, y1 = ${a.to} * innerHeight / 100, t0 = performance.now();
      const f = (t) => { const u = Math.min(1, (t - t0) / ${a.scrollMs}); const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; scrollTo(0, y0 + (y1 - y0) * e); if (u < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f); })()`);
    const t0 = Date.now(); const times = []; let k = 0;
    while (Date.now() - t0 < a.ms) {
      const t = Date.now() - t0;
      const { data } = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
      fs.writeFileSync(`${dir}/${String(k++).padStart(4, "0")}.jpg`, Buffer.from(data, "base64"));
      times.push(t);
      const next = t0 + times.length * a.every; if (next > Date.now()) await sleep(next - Date.now());
    }
    r.times = times;
    r.rects = await page.evaluate(RECTS);
  } else {
    await sleep(j.wait ?? 3000);
    r.rects = await page.evaluate(RECTS);
    const { data } = await page.send("Page.captureScreenshot", { format: "png" });
    r.file = `${out}/${j.name}.png`;
    fs.writeFileSync(r.file, Buffer.from(data, "base64"));
  }
  if (j.gpu) {
    r.windows = [];
    for (let w = 0; w < (j.windows ?? 1); w++) {
      await page.evaluate("(() => { const s = window.__s; s.frames = []; s.gpu = []; s.on = true; })()");
      await sleep(j.gpu);
      const s = await page.evaluate("({ frames: window.__s.frames, gpu: window.__s.gpu })");
      r.calls = [...new Set(s.frames.map((f) => f[0]))]; r.tris = [...new Set(s.frames.map((f) => f[1]))];
      r.windows.push(med(s.gpu)); r.frames = (r.frames ?? 0) + s.gpu.length;
    }
    r.gpuMs = med(r.windows);
  }
  r.logs = page.logs;
  results[j.name] = r;
  console.log(j.name, r.file ?? `${r.times?.length} quadros`, r.gpuMs ?? "", r.logs.length ? r.logs.slice(0, 2) : "");
  await page.close();
  fs.writeFileSync(resultsFile, JSON.stringify(results, null, 1));
}
