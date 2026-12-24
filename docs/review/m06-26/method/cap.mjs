// #202: capturas dos papéis virados, por CDP puro (Brave headless na porta $CDP), build em $SITE/<site>/.
//   node cap.mjs <out dir> '<jobs json>'
// job: { name, site, vp: desktop|phone|small, reveal?: slug, motion?, gpu?: janelas, frames?: n (GIF), noscript? }
import fs from "node:fs";

const CDP = process.env.CDP ?? 9397;
const SITE = process.env.SITE ?? "http://127.0.0.1:3197";
const [out, jobsJson] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const VP = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  small: { width: 360, height: 640, deviceScaleFactor: 2, mobile: true },
};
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const med = (a) => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1]; };
const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json();
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) reject(new Error(JSON.stringify(m.error)));
    else resolve(m.result);
  }
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

const summary = `${out}/results.json`;
const results = fs.existsSync(summary) ? JSON.parse(fs.readFileSync(summary)) : {};
for (const job of JSON.parse(jobsJson)) {
  const vp = VP[job.vp];
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const evaluate = async (expression) =>
    (await s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
  await s("Page.enable");
  await s("Runtime.enable");
  await s("Network.enable");
  const requests = [];
  ws.addEventListener("message", ({ data }) => {
    const m = JSON.parse(data);
    if (m.sessionId === sessionId && m.method === "Network.responseReceived")
      requests.push({ url: m.params.response.url.replace(SITE, ""), t: Date.now() });
    if (m.sessionId === sessionId && m.method === "Network.loadingFinished") {
      const r = requests.find((x) => x.id === m.params.requestId);
      if (r) r.bytes = m.params.encodedDataLength;
    }
    if (m.sessionId === sessionId && m.method === "Network.responseReceived") requests.at(-1).id = m.params.requestId;
  });
  await s("Emulation.setDeviceMetricsOverride", vp);
  await s("Emulation.setTouchEmulationEnabled", vp.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await s("Emulation.setScrollbarsHidden", { hidden: true });
  await s("Emulation.setFocusEmulationEnabled", { enabled: true });
  await s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: job.motion ? "no-preference" : "reduce" }] });
  if (job.noscript) await s("Emulation.setScriptExecutionDisabled", { value: true });
  else await s("Page.addScriptToEvaluateOnNewDocument", { source: HOOK });
  // Sem WebGL: o canvas não dá contexto webgl/webgl2.
  if (job.nogl) await s("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; })();` });
  await s("Page.bringToFront");
  const t0 = Date.now();
  await s("Page.navigate", { url: `${SITE}/${job.site}/${job.top ? "" : "#wishes"}` });
  const r = { site: job.site, vp: job.vp };
  if (job.noscript) {
    await sleep(3000);
  } else {
    let ready = false;
    for (let t = 0; t < 240; t++) {
      ready = await evaluate(`document.documentElement.dataset.scene === "static" || (document.querySelector('.scene-stage')?.dataset.ready === "true" && !document.documentElement.dataset.loading && document.visibilityState === "visible")`);
      if (ready) break;
      await s("Page.bringToFront").catch(() => {});
      await sleep(500);
    }
    r.ready = ready;
    // Só no build de medida (time-probe.patch): a luz de outro ponto da jornada.
    if (job.p !== undefined) await evaluate(`globalThis.__p = ${job.p}`);
    r.readyAt = Date.now() - t0;
    await sleep(job.wait ?? 3500);
    if (job.top) {
      r.atTop = requests.filter((q) => q.url.includes("/projects/")).map((q) => q.url);
      await evaluate(`document.getElementById("wishes").scrollIntoView({ behavior: "instant" }), true`);
      await sleep(4000);
    }
    r.inView = await evaluate(`document.getElementById("wishes")?.dataset.inView ?? null`);
    r.inViewRequests = requests.filter((q) => q.url.includes("/projects/")).map((q) => q.url);
  }
  const shot = async (file, clip) => {
    const { data } = await s("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
  };
  const box = (slug) => evaluate(`(() => { const b = document.getElementById("paper-${slug}")?.getBoundingClientRect(); return b && { x: b.x, y: b.y, w: b.width, h: b.height, sy: scrollY }; })()`);
  const frames = async (n, base, clip, gap = 60) => {
    for (let i = 0; i < n; i++) {
      await shot(`${base}-${String(i).padStart(3, "0")}.png`, clip);
      await sleep(gap);
    }
  };
  if (job.reveal) {
    const b = await box(job.reveal);
    r.box = b;
    const x = b.x + b.w / 2, y = b.y + b.h / 2;
    const clip = job.clip && { x: Math.max(0, Math.min(vp.width - job.clip[0], x - job.clip[0] / 2)), y: b.sy + Math.max(0, b.y - job.clip[1] * 0.2), width: job.clip[0], height: job.clip[1] };
    if (job.frames) fs.mkdirSync(`${out}/${job.name}`, { recursive: true });
    if (job.frames) await frames(6, `${out}/${job.name}/a`, clip);
    if (vp.mobile) {
      await s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 20, y: 20 });
      await s("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    }
    if (job.frames) await frames(job.frames, `${out}/${job.name}/b`, clip);
    else await sleep(1800);
    r.revealed = await evaluate(`document.querySelector('.wish[data-revealed="true"] a')?.id ?? null`);
    r.href = await evaluate(`location.href`);
    r.file = `${out}/${job.name}.png`;
    await shot(r.file);
    if (clip) await shot(`${out}/${job.name}-close.png`, clip);
    if (job.frames && job.back) {
      // Volta: o ponteiro sai (desktop) ou toque fora (celular).
      if (vp.mobile) {
        await s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 10, y: 10 }] });
        await s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else await s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 20, y: 20 });
      await frames(job.frames, `${out}/${job.name}/c`, clip);
    }
  } else if (!job.gpu) {
    r.file = `${out}/${job.name}.png`;
    await shot(r.file);
  }
  if (job.gpu) {
    r.windows = [];
    for (let w = 0; w < job.gpu; w++) {
      await evaluate("(() => { const s = window.__s; s.frames = []; s.gpu = []; s.on = true; })()");
      await sleep(2500);
      const g = await evaluate("({ frames: window.__s.frames, gpu: window.__s.gpu })");
      r.calls = [...new Set(g.frames.map((f) => f[0]))];
      r.tris = [...new Set(g.frames.map((f) => f[1]))];
      r.windows.push(med(g.gpu));
    }
    r.gpuMs = med(r.windows);
  }
  r.requests = requests.filter((q) => q.url.includes("/projects/") || q.url.includes(".glb")).map(({ url, bytes, t }) => ({ url, bytes, ms: t - t0 }));
  results[job.name] = r;
  console.log(job.name, JSON.stringify(r));
  await send("Target.closeTarget", { targetId });
}
fs.writeFileSync(summary, JSON.stringify(results, null, 1));
ws.close();
