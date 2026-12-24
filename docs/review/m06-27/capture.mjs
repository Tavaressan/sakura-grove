// Issue #206 (de docs/review/m06-24/capture.mjs, #198): stills, passadas de máscara e tempo de GPU por CDP cru.
//   CDP=9406 PORT=3206 GLBS=<pasta das variantes de probe_glb.py> node capture.mjs <out> <jobs.json>
// jobs: [{ name, site, query, hash, vp: desktop|phone|small, motion, wait, gpu (ms), windows,
//          glb: variante do personagem servida no lugar da de hoje, passes: true = máscara e normais,
//          shots: false = sem imagem }]
// Cada still sai duas vezes: <name>-ui.png (a página como o visitante vê) e <name>.png (só o canvas).
// As passadas trocam só a última linha dos fragment shaders, no navegador, antes de compilar: o site não muda.
import fs from "node:fs";
const CDP = process.env.CDP ?? 9406;
const PORT = process.env.PORT ?? 3206;
const SITE = process.env.SITE ?? "base";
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
// Passada de máscara: uDbg 1 = a cor de vértice crua do personagem (o código das regiões), 2 = a normal no
// espaço do mundo; o resto da cena sai preto e continua tapando o que tapa. O personagem é o único com rimStrength.
const PASSES = `(() => {
  const P = WebGL2RenderingContext.prototype;
  window.__dbg = 0;
  const source = P.shaderSource;
  P.shaderSource = function (sh, text) {
    if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER && text.includes("gl_FragColor") && !text.includes("#define DEPTH_PACKING")) {
      const him = text.includes("uniform float rimStrength;");
      const end = text.lastIndexOf("}");
      text = text.slice(0, end) + "if (uDbg > 0.5) {" + (him
        ? " gl_FragColor = vec4(uDbg < 1.5 ? vColor.rgb : 0.5 + 0.5 * normalize((vec4(normal, 0.0) * viewMatrix).xyz), 1.0);"
        : " if (gl_FragColor.a < 0.5) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);") + " }\\n}";
      text = text.replace("void main() {", "uniform float uDbg;\\nvoid main() {");
    }
    return source.call(this, sh, text);
  };
  const locations = new WeakMap();
  for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
    const o = P[k];
    P[k] = function (...a) {
      const p = this.getParameter(this.CURRENT_PROGRAM);
      if (!locations.has(p)) locations.set(p, this.getUniformLocation(p, "uDbg"));
      const l = locations.get(p);
      if (l) this.uniform1f(l, window.__dbg);
      return o.apply(this, a);
    };
  }
})();`;
async function open(vp, motion, glb, passes) {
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
    } else if (msg.method === "Fetch.requestPaused")
      send("Fetch.fulfillRequest", { requestId: msg.params.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "model/gltf-binary" }], body: fs.readFileSync(`${process.env.GLBS}/${glb}.glb`).toString("base64") });
    else if (msg.method === "Runtime.exceptionThrown") logs.push(msg.params.exceptionDetails.text);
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
  if (passes) await send("Page.addScriptToEvaluateOnNewDocument", { source: PASSES });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: HOOK });
  if (glb) await send("Fetch.enable", { patterns: [{ urlPattern: "*vitor-character.glb*" }] });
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
for (const j of JSON.parse(fs.readFileSync(jobsFile))) {
  const page = await open(j.vp ?? "desktop", j.motion, j.glb, j.passes);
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
  const r = { url };
  const shot = async (name) => {
    const { data } = await page.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${out}/${name}.png`, Buffer.from(data, "base64"));
  };
  // Sem a barra de rolagem do headless: a página fica com a largura toda do viewport.
  await page.evaluate("(() => { const s = document.createElement('style'); s.textContent = 'html{scrollbar-width:none}'; document.head.append(s); })()");
  await sleep(j.wait ?? 5000);
  if (j.shots !== false) {
    if (!j.passes) await shot(`${j.name}-ui`);
    await page.evaluate(`(() => { const s = document.createElement('style'); s.textContent = '*{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(s); })()`);
    await sleep(500);
    await shot(j.name);
    for (const [k, pass] of j.passes ? ["regions", "normals"].entries() : []) {
      await page.evaluate(`window.__dbg = ${k + 1}`);
      await sleep(500);
      await shot(`${j.name}-${pass}`);
    }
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
  console.log(j.name, r.gpuMs ?? "", r.logs.length ? r.logs.slice(0, 2) : "");
  await page.close();
  fs.writeFileSync(resultsFile, JSON.stringify(results, null, 1));
}
