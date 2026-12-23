// #165: capturas do build estático por CDP puro (Brave headless já aberto na porta $CDP),
// servido em $SITE com /before/ e /after/.
//   node cap.mjs <out dir> '<jobs json>'
// job: { name, site: before|after, vp: desktop|phone|small, hash?, motion?, noscript?,
//        hide?: esconde o HTML, textOff?: texto transparente + caixas (contraste),
//        gpu?: janelas de 2500 ms, progress?: [p...], wait? }
import fs from "node:fs";

const CDP = process.env.CDP ?? 9365;
const SITE = process.env.SITE ?? "http://127.0.0.1:3165";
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
const TEXT = ".site-mark, .site-menu summary, .horizon h2, .horizon-content a, .horizon-credit, .horizon-foot button";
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
  await s("Emulation.setDeviceMetricsOverride", vp);
  await s("Emulation.setTouchEmulationEnabled", vp.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await s("Emulation.setScrollbarsHidden", { hidden: true });
  await s("Emulation.setFocusEmulationEnabled", { enabled: true });
  await s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: job.motion ? "no-preference" : "reduce" }] });
  if (job.noscript) await s("Emulation.setScriptExecutionDisabled", { value: true });
  else await s("Page.addScriptToEvaluateOnNewDocument", { source: HOOK });
  await s("Page.bringToFront");
  await s("Page.navigate", { url: `${SITE}/${job.site}/${job.hash ? `#${job.hash}` : ""}` });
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
    if (job.cam) await evaluate(`globalThis.__cam = ${JSON.stringify(job.cam)}`);
    if (job.sunAz !== undefined) await evaluate(`globalThis.__sunAz = ${job.sunAz}`);
    await sleep(job.wait ?? 3000);
  }
  const state = async () =>
    evaluate(`({ visible: document.visibilityState, ready: document.querySelector('.scene-stage')?.dataset.ready ?? null, scene: document.documentElement.dataset.scene ?? null, ink: document.documentElement.dataset.headerInk ?? null, header: document.documentElement.dataset.header ?? null })`);
  const shot = async (file) => {
    const { data } = await s("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
  };
  if (job.textOff) {
    r.boxes = await evaluate(`[...document.querySelectorAll(${JSON.stringify(TEXT)})].map((e) => {
      const b = e.getBoundingClientRect(); const st = getComputedStyle(e);
      const bg = st.backgroundColor.match(/[\\d.]+/g) ?? [];
      return { seen: e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), text: e.textContent.trim().slice(0, 30), x: b.x, y: b.y, w: b.width, h: b.height, color: st.color, size: st.fontSize, filled: bg.length === 4 ? +bg[3] > 0.5 : bg.length === 3 };
    }).filter((b) => b.seen && b.w > 0 && b.h > 0 && !b.filled)`);
    const sel = TEXT.split(",").map((t) => `${t.trim()}, ${t.trim()} *`).join(", ");
    await evaluate(`(() => { const st = document.createElement('style'); st.textContent = ${JSON.stringify(sel + " { color: transparent !important; text-decoration-color: transparent !important; fill: transparent !important; stroke: transparent !important; }")}; document.head.append(st); })()`);
    await sleep(800);
  }
  if (job.hide)
    await evaluate(`(() => { const st = document.createElement('style'); st.textContent = '*{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(st); })()`);
  if (job.hash || job.noscript) {
    if (job.hide) await sleep(800);
    r.file = `${out}/${job.name}.png`;
    await shot(r.file);
    Object.assign(r, await state());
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
  if (job.progress) {
    r.frames = [];
    for (const p of job.progress) {
      await evaluate(`(() => {
        const track = document.getElementById("arrival");
        const sticky = track.querySelector("[data-journey-stage]");
        const range = track.offsetHeight - sticky.offsetHeight - parseFloat(getComputedStyle(sticky).marginBottom);
        window.scrollTo(0, track.getBoundingClientRect().top + window.scrollY + ${p} * range);
      })()`);
      await sleep(job.wait ?? 3000);
      const file = `${out}/${job.name}-${p.toFixed(4)}.png`;
      await shot(file);
      r.frames.push({ p, file, ...(await state()) });
    }
  }
  results[job.name] = r;
  console.log(job.name, JSON.stringify({ ...r, boxes: r.boxes?.length, frames: r.frames?.length }));
  await send("Target.closeTarget", { targetId });
}
fs.writeFileSync(summary, JSON.stringify(results, null, 1));
ws.close();
