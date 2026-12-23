// #164: capturas do site estático por CDP puro (Brave headless já aberto com --remote-debugging-port).
//   node cap.mjs <cdp port> <out dir> '<jobs json>'
// job: {name, site, vp: desktop|phone, hash, motion (default false = reduced motion),
//       kind: still | strip | travel | probe | gpu | pause | video,
//       frames, every (ms), progress: [p...], seconds}
// `probe` lê window.__paperProbe, que só existe num build com probe.py aplicado.
// Todo job injeta um contador de draw calls por frame; `petals` diz se o último frame desenhou
// a malha das pétalas (um drawElementsInstanced de 6 índices com 700 ou 300 instâncias).
import crypto from "node:crypto";
import fs from "node:fs";

const [port, out, jobsJson] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const VP = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HOOK = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const S = (window.__s = { calls: 0, petals: false, frames: [], gpu: [], on: false });
  const seen = { calls: 0, petals: false };
  for (const [k, cnt, inst] of [["drawElements", 1, -1], ["drawArrays", 2, -1],
      ["drawElementsInstanced", 1, 4], ["drawArraysInstanced", 2, 3]]) {
    const o = P[k];
    P[k] = function (...a) {
      S.gl = this;
      seen.calls++;
      if (inst > 0 && a[cnt] === 6 && (a[inst] === 700 || a[inst] === 300)) seen.petals = true;
      return o.apply(this, a);
    };
  }
  const raf = window.requestAnimationFrame.bind(window);
  const pend = [];
  let ext;
  window.requestAnimationFrame = (cb) => raf((t) => {
    const gl = S.gl;
    if (gl && !ext) ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    seen.calls = 0; seen.petals = false;
    let q;
    if (ext && S.on) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    cb(t);
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); pend.push(q); }
    if (seen.calls) { S.calls = seen.calls; S.petals = seen.petals; if (S.on) S.frames.push(seen.calls); }
    while (gl && pend.length && gl.getQueryParameter(pend[0], gl.QUERY_RESULT_AVAILABLE)) {
      const p = pend.shift();
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) S.gpu.push(gl.getQueryParameter(p, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(p);
    }
  });
})()`;

const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const events = [];
ws.addEventListener("message", ({ data }) => {
  const m = JSON.parse(data);
  if (m.method) events.forEach((f) => f(m));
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
const med = (a) => {
  const b = [...a].sort((x, y) => x - y);
  return b[b.length >> 1];
};

const results = {};
for (const job of JSON.parse(jobsJson)) {
  const vp = VP[job.vp];
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const evaluate = async (expression) =>
    (await s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
  await s("Page.enable");
  await s("Runtime.enable");
  await s("Page.addScriptToEvaluateOnNewDocument", { source: HOOK });
  await s("Emulation.setDeviceMetricsOverride", vp);
  await s("Emulation.setTouchEmulationEnabled", vp.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await s("Emulation.setScrollbarsHidden", { hidden: true });
  await s("Emulation.setFocusEmulationEnabled", { enabled: true });
  await s("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: job.motion ? "no-preference" : "reduce" }],
  });
  await s("Page.navigate", { url: `${job.site}/${job.hash ? `#${job.hash}` : ""}` });
  for (let t = 0; t < 180; t++) {
    if (await evaluate(`document.querySelector('.scene-stage')?.dataset.ready === "true" && document.documentElement.dataset.papers === "hung"`)) break;
    await sleep(500);
  }
  for (let t = 0; t < 60; t++) {
    if (await evaluate(`performance.getEntriesByType("resource").some((e) => e.name.endsWith("bird.glb"))`)) break;
    await sleep(500);
  }
  await sleep(job.wait ?? 4000);
  const state = () =>
    evaluate(`({ visible: document.visibilityState, ready: document.querySelector('.scene-stage')?.dataset.ready, calls: window.__s.calls, petals: window.__s.petals })`);
  const shot = async (file, format = "jpeg") => {
    const { data } = await s("Page.captureScreenshot", format === "png" ? { format } : { format, quality: 90 });
    const buf = Buffer.from(data, "base64");
    fs.writeFileSync(file, buf);
    return crypto.createHash("md5").update(buf).digest("hex");
  };
  const scrollTo = (p) =>
    evaluate(`(() => {
      const track = document.getElementById("arrival");
      const sticky = track.querySelector("[data-journey-stage]");
      const range = track.offsetHeight - sticky.offsetHeight;
      window.scrollTo(0, track.getBoundingClientRect().top + window.scrollY + ${p} * range);
    })()`);
  const r = { ...(await state()) };
  if (job.kind === "still") {
    await sleep(1500);
    r.md5 = await shot(`${out}/${job.name}.png`, "png");
  }
  if (job.kind === "strip") {
    r.frames = [];
    for (let k = 0; k < (job.frames ?? 4); k++) {
      if (k) await sleep(job.every ?? 500);
      const file = `${out}/${job.name}-${k}.jpg`;
      r.frames.push({ md5: await shot(file), ...(await state()) });
    }
  }
  if (job.kind === "travel") {
    r.frames = [];
    for (const p of job.progress) {
      await scrollTo(p);
      await sleep(job.settle ?? 3000);
      const file = `${out}/${job.name}-${p.toFixed(3)}.jpg`;
      r.frames.push({ p, md5: await shot(file), ...(await state()) });
    }
  }
  if (job.kind === "probe") {
    await evaluate(`window.__paperProbe && Object.assign(window.__paperProbe, { max: 0, sum: 0, n: 0 })`);
    await sleep((job.seconds ?? 60) * 1000);
    r.probe = await evaluate(`window.__paperProbe ?? null`);
  }
  if (job.kind === "gpu") {
    await evaluate(`Object.assign(window.__s, { frames: [], gpu: [], on: true })`);
    await sleep(2500);
    const g = await evaluate(`({ frames: window.__s.frames, gpu: window.__s.gpu })`);
    r.gpu = med(g.gpu);
    r.callsSeen = [...new Set(g.frames)];
    r.renderer = await evaluate(`(() => { const gl = window.__s.gl; const e = gl.getExtension("WEBGL_debug_renderer_info"); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : null; })()`);
  }
  if (job.kind === "pause") {
    r.before = await state();
    const ok = await evaluate(`(() => { const b = [...document.querySelectorAll("button")].find((b) => /Pause motion/.test(b.textContent)); if (!b) return false; b.click(); return true; })()`);
    r.clicked = ok;
    await sleep(1500);
    const a = await shot(`${out}/${job.name}-a.png`, "png");
    await sleep(2500);
    const b = await shot(`${out}/${job.name}-b.png`, "png");
    r.after = await state();
    r.heldFrameIdentical = a === b;
  }
  if (job.kind === "video") {
    // Screencast do CDP por `seconds`: quadros com o carimbo de tempo, para o ffmpeg.
    const dir = `${out}/${job.name}`;
    fs.mkdirSync(dir, { recursive: true });
    const frames = [];
    const onFrame = (m) => {
      if (m.method !== "Page.screencastFrame" || m.sessionId !== sessionId) return;
      const file = `${dir}/${String(frames.length).padStart(4, "0")}.jpg`;
      fs.writeFileSync(file, Buffer.from(m.params.data, "base64"));
      frames.push({ file, t: m.params.metadata.timestamp });
      s("Page.screencastFrameAck", { sessionId: m.params.sessionId }).catch(() => {});
    };
    events.push(onFrame);
    await s("Page.startScreencast", { format: "jpeg", quality: 88, everyNthFrame: 1 });
    await sleep((job.seconds ?? 4) * 1000);
    await s("Page.stopScreencast");
    events.splice(events.indexOf(onFrame), 1);
    const list = frames.map((f, i) => `file '${f.file.split("/").pop()}'\nduration ${((frames[i + 1]?.t ?? f.t + 1 / 30) - f.t).toFixed(4)}`);
    fs.writeFileSync(`${dir}/list.txt`, list.join("\n") + `\nfile '${frames.at(-1).file.split("/").pop()}'\n`);
    r.video = { frames: frames.length, seconds: frames.at(-1).t - frames[0].t };
  }
  results[job.name] = r;
  console.log(job.name, JSON.stringify(r));
  await send("Target.closeTarget", { targetId });
}
fs.writeFileSync(`${out}/results-${Date.now()}.json`, JSON.stringify(results, null, 1));
ws.close();
