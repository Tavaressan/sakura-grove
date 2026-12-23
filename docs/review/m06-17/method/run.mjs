// Issue #176: drives the built page by raw CDP (headless Brave on $CDP, the build on
// $PORT): clicks, keys and scrolls as a visitor, screenshots, and recordings of what the
// page sends to the speakers (a tap on every connection to the AudioContext's output,
// recorded with MediaRecorder).
//   node run.mjs <out dir> <jobs.json>
// job: { name, vp, hash, reduced, storage: {...} | null, static: bool, steps: [...] }
// steps: ["click", sel] ["key", "Tab"] ["wait", ms] ["go", hash] ["scrollTo", px] ["eval", js]
//        ["rec"] ["stop", name] ["shot", name] ["note", name, js]
import fs from "node:fs";

const CDP = process.env.CDP ?? 9376;
const PORT = process.env.PORT ?? 3176;
const VP = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  small: { width: 360, height: 640, deviceScaleFactor: 2, mobile: true },
};
const TAP = `(() => {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (dest instanceof AudioDestinationNode) {
      const ctx = this.context;
      ctx.__tap ??= ctx.createMediaStreamDestination();
      connect.call(this, ctx.__tap);
      window.__ctx = ctx;
    }
    return connect.call(this, dest, ...rest);
  };
  window.__rec = () => {
    const chunks = [];
    const rec = new MediaRecorder(window.__ctx.__tap.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 160000 });
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
    window.__stop = () => new Promise((done) => {
      rec.onstop = async () => {
        const buf = new Uint8Array(await new Blob(chunks).arrayBuffer());
        let s = "";
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        done(btoa(s));
      };
      rec.stop();
    });
  };
})();`;

async function open(vp, reduced) {
  const res = await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const logs = [];
  const requests = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === "Runtime.exceptionThrown") logs.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    else if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type))
      logs.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
    else if (msg.method === "Network.requestWillBeSent") requests.push({ t: Date.now(), url: msg.params.request.url });
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", VP[vp]);
  if (VP[vp].mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: TAP });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: false });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400));
    return r.result.value;
  };
  const close = async () => { await fetch(`http://127.0.0.1:${CDP}/json/close/${target.id}`); ws.close(); };
  return { send, evaluate, close, logs, requests };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [out, jobsFile] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const results = {};
for (const j of JSON.parse(fs.readFileSync(jobsFile))) {
  const page = await open(j.vp ?? "desktop", j.reduced ?? true);
  // Each job starts from its own stored settings, or none (a first visit).
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: j.storage ? `localStorage.setItem("groveSound", ${JSON.stringify(JSON.stringify(j.storage))})` : `localStorage.removeItem("groveSound")` });
  await page.send("Page.navigate", { url: `http://127.0.0.1:${PORT}/${j.hash ? "#" + j.hash : ""}` });
  const READY = j.static
    ? "document.documentElement.dataset.scene === 'static' && document.visibilityState === 'visible'"
    : "!!document.querySelector('.scene-stage[data-ready=\"true\"]') && !document.documentElement.dataset.loading && document.visibilityState === 'visible'";
  const start = Date.now();
  while (!(await page.evaluate(READY).catch(() => false))) {
    await page.send("Page.bringToFront").catch(() => {});
    if (Date.now() - start > 90000) throw new Error(`not ready: ${j.name}`);
    await sleep(250);
  }
  await sleep(j.settle ?? 2000);
  const r = { notes: {}, files: [] };
  const loadedBefore = page.requests.length;
  for (const [op, a, b] of j.steps) {
    if (op === "wait") await sleep(a);
    else if (op === "click") {
      const box = await page.evaluate(`(() => { const b = document.querySelector(${JSON.stringify(a)}).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      for (const type of ["mousePressed", "mouseReleased"])
        await page.send("Input.dispatchMouseEvent", { type, x: box[0], y: box[1], button: "left", clickCount: 1 });
      await sleep(150);
    } else if (op === "key") {
      const code = { Tab: 9, Enter: 13, Escape: 27, " ": 32, ArrowRight: 39, ArrowLeft: 37 }[a];
      const text = a === "Enter" ? "\r" : a === " " ? " " : undefined;
      await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: a, code: a === " " ? "Space" : a, windowsVirtualKeyCode: code, text });
      await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: a, code: a === " " ? "Space" : a, windowsVirtualKeyCode: code });
      await sleep(150);
    } else if (op === "go") await page.evaluate(`location.hash = ${JSON.stringify(a)}`);
    else if (op === "scrollTo") await page.evaluate(`window.scrollTo(0, ${a})`);
    else if (op === "eval") await page.evaluate(a);
    else if (op === "rec") await page.evaluate("window.__rec()");
    else if (op === "stop") {
      const data = await page.evaluate("window.__stop()");
      const file = `${out}/${a}.webm`;
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      r.files.push(file);
    } else if (op === "shot") {
      const { data } = await page.send("Page.captureScreenshot", { format: "png" });
      const file = `${out}/${a}.png`;
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      r.files.push(file);
    } else if (op === "note") r.notes[a] = await page.evaluate(b);
  }
  r.soundRequests = page.requests.filter((q) => /\/sound\/|chunks/.test(q.url)).map((q) => q.url.replace(/^http:\/\/127\.0\.0\.1:\d+/, ""));
  r.requestsBeforeSteps = page.requests.slice(0, loadedBefore).map((q) => q.url.replace(/^http:\/\/127\.0\.0\.1:\d+/, ""));
  r.logs = page.logs.filter((l) => !/THREE\.Clock/.test(l));
  results[j.name] = r;
  console.log(j.name, r.files.length, r.logs.join(" | "));
  await page.close();
}
const summary = `${out}/results.json`;
const before = fs.existsSync(summary) ? JSON.parse(fs.readFileSync(summary)) : {};
fs.writeFileSync(summary, JSON.stringify({ ...before, ...results }, null, 1));
