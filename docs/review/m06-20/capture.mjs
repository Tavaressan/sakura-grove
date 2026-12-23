// Issue #175 (#169 capture.mjs, docs/review/m06-13, with the 360x640 screen; #166.s, docs/review/m06-10, with `motion` and `svh` for the close-ups): stills, draw calls, triangles and GPU time per frame, by raw CDP (no
// playwright). Start headless Brave with --remote-debugging-port=$CDP and serve a folder
// holding today's build at /today/ and the prototype's at /proto/ on $PORT.
//   node capture.mjs <out dir> <jobs.json>
// jobs: [{ name, site: "today" | "proto", query, hash, vp: "desktop" | "phone",
//          ui: true to keep the page's text, wait (ms, default 2500), gpu (ms, 0 = none),
//          textOff: true to keep the page but make its text transparent and save the text's
//          boxes and colors (for contrast.py), motion: true to leave reduced motion off, svh: a scroll
//          position to go to after the load (with motion, the camera glides there) }]
import fs from "node:fs";

const CDP = process.env.CDP ?? 9375;
const PORT = process.env.PORT ?? 3175;
const VP = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  wide: { width: 2160, height: 900, deviceScaleFactor: 1, mobile: false },
  narrow: { width: 1260, height: 900, deviceScaleFactor: 1, mobile: false },
  portrait: { width: 390, height: 867, deviceScaleFactor: 2, mobile: true },
  small: { width: 360, height: 640, deviceScaleFactor: 2, mobile: true },
};
const READY =
  "!!document.querySelector('.scene-stage[data-ready=\"true\"]') && !document.documentElement.dataset.loading && document.visibilityState === 'visible'";

// Counts draw calls and triangles, and times each frame on the GPU with
// EXT_disjoint_timer_query_webgl2 (as the #124 spike's measure.mjs).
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
const results = {};
for (const j of JSON.parse(fs.readFileSync(jobsFile))) {
  const page = await open(j.vp ?? "desktop", j.motion);
  const url = `http://127.0.0.1:${PORT}/${j.site}/${j.query ? "?" + j.query : ""}${j.hash ? "#" + j.hash : ""}`;
  await page.send("Page.navigate", { url });
  const r0 = {};
  let start = Date.now();
  let reloaded = false;
  while (!(await page.evaluate(READY).catch(() => false))) {
    // Headless Brave sometimes leaves a new tab hidden: bring it forward, then reload once.
    await page.send("Page.bringToFront").catch(() => {});
    if (Date.now() - start > 60000) {
      if (reloaded) throw new Error(`not ready: ${j.name}`);
      reloaded = true;
      start = Date.now();
      await page.send("Page.reload");
    }
    await sleep(250);
  }
  const TEXT = ".site-header a, .site-header button, .horizon h2, .horizon-content a, .horizon-credit, .horizon-foot button";
  if (j.textOff) {
    r0.boxes = await page.evaluate(`[...document.querySelectorAll('${TEXT}')].map((e) => {
      const b = e.getBoundingClientRect(); const s = getComputedStyle(e);
      const bg = s.backgroundColor.match(/[\\d.]+/g) ?? [];
      return { seen: e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), text: e.textContent.trim().slice(0, 30), x: b.x, y: b.y, w: b.width, h: b.height, color: s.color, size: s.fontSize, filled: bg.length === 4 ? +bg[3] > 0.5 : bg.length === 3 };
    }).filter((b) => b.seen && b.w > 0 && b.h > 0 && !b.filled)`);
    await page.evaluate(`(() => { const s = document.createElement('style'); s.textContent = '${TEXT.replaceAll(",", " *,")} *, ${TEXT} { color: transparent !important; text-decoration-color: transparent !important; fill: transparent !important; stroke: transparent !important }'; document.head.append(s); })()`);
  }
  r0.headerBottom = await page.evaluate("document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? null");
  if (j.svh !== undefined) await page.evaluate(`window.scrollTo(0, ${j.svh} * window.innerHeight / 100)`);
  await sleep(j.wait ?? 2500);
  // The boxes of the star buttons, their names and the Horizon's text, visible on screen.
  r0.rects = await page.evaluate(`[...document.querySelectorAll('.tool-star, .sky-name, .horizon h2, .horizon-content p, .horizon-content a, .horizon-credit, .horizon-foot button, .site-header a, .site-header button')].map((e) => {
    const b = e.getBoundingClientRect();
    return { kind: e.matches('.tool-star') ? 'star' : e.matches('.sky-name') ? 'name' : e.matches('.site-header *') ? 'header' : 'horizon', seen: e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), text: e.textContent.trim().slice(0, 30), x: b.x, y: b.y, w: b.width, h: b.height };
  }).filter((b) => b.seen && b.w > 0 && b.h > 0)`);
  if (!j.ui && !j.textOff)
    await page.evaluate(`(() => { const s = document.createElement('style'); s.textContent = '*{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(s); })()`);
  await sleep(600);
  const { data } = await page.send("Page.captureScreenshot", { format: "png" });
  const file = `${out}/${j.name}.png`;
  fs.writeFileSync(file, Buffer.from(data, "base64"));
  const r = { url, file, ...r0 };
  if (j.gpu) {
    // `windows` windows of `gpu` ms each in the same page: the median of each, then theirs.
    r.windows = [];
    for (let w = 0; w < (j.windows ?? 1); w++) {
      await page.evaluate("(() => { const s = window.__s; s.frames = []; s.gpu = []; s.on = true; })()");
      await sleep(j.gpu);
      const s = await page.evaluate("({ frames: window.__s.frames, gpu: window.__s.gpu })");
      r.calls = [...new Set(s.frames.map((f) => f[0]))];
      r.tris = [...new Set(s.frames.map((f) => f[1]))];
      r.windows.push(med(s.gpu));
      r.frames = (r.frames ?? 0) + s.gpu.length;
    }
    r.gpu = med(r.windows);
  }
  r.logs = page.logs;
  results[j.name] = r;
  console.log(j.name, r.calls?.join("/") ?? "", r.tris?.join("/") ?? "", r.gpu?.toFixed(3) ?? "", page.logs.length ? page.logs.join(" | ") : "");
  await page.close();
}
const summary = `${out}/results.json`;
const before = fs.existsSync(summary) ? JSON.parse(fs.readFileSync(summary)) : {};
fs.writeFileSync(summary, JSON.stringify({ ...before, ...results }, null, 1));
