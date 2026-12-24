// Issue #196: frames of a pass through the journey, Katawaredoki -> night -> dawn, for a GIF for the owner. Raw CDP,
// as m06-16/capture.mjs, with motion on: the page loads at #katawaredoki, then the scroll goes to #horizon at an even
// pace in SECONDS and holds 2 s there, while Page.startScreencast keeps the compositor's frames with their times.
//   node journeygif.mjs <out dir> <site> <desktop|phone> [seconds]
import fs from "node:fs";

const CDP = process.env.CDP ?? 9396;
const PORT = process.env.PORT ?? 3196;
const VP = {
  desktop: {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
    maxWidth: 720,
  },
  phone: {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
    maxWidth: 390,
  },
};
const [out, site, vp, seconds = "12"] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });

const target = await (
  await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })
).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r, j) => {
  ws.onopen = r;
  ws.onerror = j;
});
let id = 0;
const pending = new Map();
const frames = [];
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === "Page.screencastFrame") {
    frames.push([
      msg.params.metadata.timestamp,
      Buffer.from(msg.params.data, "base64"),
    ]);
    send("Page.screencastFrameAck", { sessionId: msg.params.sessionId }).catch(
      () => {},
    );
  }
};
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
const { maxWidth, ...metrics } = VP[vp];
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", metrics);
if (metrics.mobile)
  await send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 5,
  });
await send("Page.navigate", {
  url: `http://127.0.0.1:${PORT}/${site}/#katawaredoki`,
});
const start = Date.now();
while (
  !(await evaluate(
    "!!document.querySelector('.scene-stage[data-ready=\"true\"]') && !document.documentElement.dataset.loading && document.visibilityState === 'visible'",
  ).catch(() => false))
) {
  await send("Page.bringToFront").catch(() => {});
  if (Date.now() - start > 60000) throw new Error("not ready");
  await sleep(250);
}
await sleep(4000);
const from = await evaluate("window.scrollY");
const to = await evaluate(
  "document.getElementById('horizon').getBoundingClientRect().top + window.scrollY",
);
await send("Page.startScreencast", {
  format: "jpeg",
  quality: 85,
  maxWidth,
  maxHeight: 2000,
  everyNthFrame: 1,
});
await sleep(1000);
// The halo's parts along the way, to check the switch.
const halo = await evaluate(`new Promise((done) => {
  const t0 = performance.now(), seen = [];
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ${Number(seconds) * 1000});
    window.scrollTo({ top: ${from} + (${to} - ${from}) * k, behavior: "instant" });
    const h = document.documentElement.dataset.headerHalo ?? "", ink = document.documentElement.dataset.headerInk ?? "light";
    if (!seen.length || seen[seen.length - 1].h !== h || seen[seen.length - 1].ink !== ink) seen.push({ k: +k.toFixed(3), h, ink });
    if (k < 1) requestAnimationFrame(step); else done(seen);
  };
  requestAnimationFrame(step);
})`);
await sleep(2500);
await send("Page.stopScreencast");
frames.forEach(([t, f], i) =>
  fs.writeFileSync(
    `${out}/f-${String(i).padStart(4, "0")}-${t.toFixed(3)}.jpg`,
    f,
  ),
);
fs.writeFileSync(
  `${out}/halo.json`,
  JSON.stringify({ from, to, halo }, null, 1),
);
console.log("frames", frames.length, JSON.stringify(halo));
await fetch(`http://127.0.0.1:${CDP}/json/close/${target.id}`);
ws.close();
