// Issue #196: samples of a halo glued to the header's glyphs (a CSS drop-shadow chain on the name and the icons), in the
// ink's opposite color, at five strengths, for the owner. Raw CDP, as m06-16/capture.mjs. Serve a folder holding the
// build at /main/ on $PORT and start headless Brave with --remote-debugging-port=$CDP.
//   node halo.mjs <out dir> shots - [cases]   per case: the page with the halo off and at each strength, and two frames with
//                                   the ink in magenta and in green (halo off), whose difference is the glyphs
//   node halo.mjs <out dir> gif <level>   frames of the halo turning on and off at Katawaredoki on the desktop
import fs from "node:fs";

const CDP = process.env.CDP ?? 9396;
const PORT = process.env.PORT ?? 3196;
const VP = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  small: { width: 360, height: 640, deviceScaleFactor: 2, mobile: true },
};
const READY =
  "!!document.querySelector('.scene-stage[data-ready=\"true\"]') && !document.documentElement.dataset.loading && document.visibilityState === 'visible'";
// One drop-shadow chain for the name and the icons: each shadow falls from the glyphs and the shadows before it.
const GLYPHS = ":is(.site-mark, .sound-button svg, .site-menu summary svg)";
// The halo takes the color opposite the ink: --night under the light ink, --paper under the dark (globals.css).
const STRENGTHS = {
  1: ["0 0 2px rgb(var(--halo) / 0.7)"],
  2: ["0 0 1px rgb(var(--halo) / 0.9)", "0 0 3px rgb(var(--halo) / 0.7)"],
  3: [
    "0 0 1px rgb(var(--halo))",
    "0 0 2px rgb(var(--halo))",
    "0 0 5px rgb(var(--halo) / 0.8)",
  ],
  4: [
    "0 0 1px rgb(var(--halo))",
    "0 0 1px rgb(var(--halo))",
    "0 0 3px rgb(var(--halo))",
    "0 0 6px rgb(var(--halo) / 0.8)",
  ],
  5: [
    "0 0 1px rgb(var(--halo))",
    "0 0 1px rgb(var(--halo))",
    "0 0 2px rgb(var(--halo))",
    "0 0 2px rgb(var(--halo))",
    "0 0 6px rgb(var(--halo))",
  ],
};
const CSS = [
  ":root { --halo: 23 26 23 }",
  'html[data-header-ink="dark"] { --halo: 246 237 226 }',
  `html[data-halo-anim] ${GLYPHS} { transition: filter 0.5s ease }`,
  `${GLYPHS} { filter: drop-shadow(0 0 0 transparent) }`,
  ...Object.entries(STRENGTHS).map(
    ([n, s]) =>
      `html[data-halo="${n}"] ${GLYPHS} { filter: ${s.map((x) => `drop-shadow(${x})`).join(" ")} }`,
  ),
  'html[data-probe="m"] :is(.site-mark, .sound-button, .site-menu summary) { color: #f0f !important }',
  'html[data-probe="g"] :is(.site-mark, .sound-button, .site-menu summary) { color: #0f0 !important }',
].join("\n");

async function open(vp) {
  const res = await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, {
    method: "PUT",
  });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.onopen = r;
    ws.onerror = j;
  });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method) events.forEach((on) => on(msg));
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, { resolve, reject });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", VP[vp]);
  if (VP[vp].mobile)
    await send("Emulation.setTouchEmulationEnabled", {
      enabled: true,
      maxTouchPoints: 5,
    });
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const close = async () => {
    await fetch(`http://127.0.0.1:${CDP}/json/close/${target.id}`);
    ws.close();
  };
  return { send, evaluate, close, events };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function load(vp, hash) {
  const page = await open(vp);
  await page.send("Page.navigate", {
    url: `http://127.0.0.1:${PORT}/main/#${hash}`,
  });
  const start = Date.now();
  while (!(await page.evaluate(READY).catch(() => false))) {
    await page.send("Page.bringToFront").catch(() => {});
    if (Date.now() - start > 60000) throw new Error(`not ready: ${vp} ${hash}`);
    await sleep(250);
  }
  await page.evaluate(
    `(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(CSS)}; document.head.append(s); })()`,
  );
  await sleep(2500);
  return page;
}

const set = (page, halo, probe) =>
  page.evaluate(
    `(() => { const d = document.documentElement.dataset; d.halo = '${halo}'; if (${JSON.stringify(probe)}) d.probe = '${probe}'; else delete d.probe; })()`,
  );

const [out, mode, level] = process.argv.slice(2); // level: the strength for gif; shots takes `-` and a list of cases
fs.mkdirSync(out, { recursive: true });
if (mode === "shots") {
  // tag:hash:screen,... (by default the views where the ume stands behind the header, and the night on the desktop)
  const CASES = (
    process.argv[5] ??
    "k:katawaredoki:desktop,k:katawaredoki:phone,k:katawaredoki:small,h:horizon:phone,h:horizon:small,c:constellations:desktop"
  )
    .split(",")
    .map((c) => c.split(":"));
  const results = fs.existsSync(`${out}/results.json`)
    ? JSON.parse(fs.readFileSync(`${out}/results.json`))
    : {};
  for (const [tag, hash, vp] of CASES) {
    const page = await load(vp, hash);
    const name = `${tag}-${vp[0]}`;
    const r = { vp, hash, files: {} };
    r.boxes =
      await page.evaluate(`[['name', '.site-mark'], ['sound', '.sound-button svg'], ['menu', '.site-menu summary svg']].map(([k, q]) => {
      const e = document.querySelector(q); const b = e.getBoundingClientRect();
      return { k, x: b.x, y: b.y, w: b.width, h: b.height, color: getComputedStyle(e.closest('a, button, summary')).color };
    })`);
    r.ink = await page.evaluate(
      "document.documentElement.dataset.headerInk ?? 'light'",
    );
    for (const [state, halo, probe] of [
      ["m", 0, "m"],
      ["g", 0, "g"],
      ["0", 0, ""],
      ["1", 1, ""],
      ["2", 2, ""],
      ["3", 3, ""],
      ["4", 4, ""],
      ["5", 5, ""],
    ]) {
      await set(page, halo, probe);
      await sleep(500);
      const { data } = await page.send("Page.captureScreenshot", {
        format: "png",
      });
      const file = `${out}/${name}-${state}.png`;
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      r.files[state] = file;
    }
    results[name] = r;
    process.stdout.write(
      `${name} ${r.ink} ${r.boxes.map((b) => b.color).join(" ")}\n`,
    );
    await page.close();
  }
  fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
} else if (mode === "gif") {
  const page = await load("desktop", "katawaredoki");
  await page.evaluate("document.documentElement.dataset.haloAnim = ''");
  // The compositor's frames (Page.startScreencast), with their times: a frame comes when the page changes.
  const frames = [];
  page.events.push((msg) => {
    if (msg.method !== "Page.screencastFrame") return;
    frames.push([
      msg.params.metadata.timestamp,
      Buffer.from(msg.params.data, "base64"),
    ]);
    page
      .send("Page.screencastFrameAck", { sessionId: msg.params.sessionId })
      .catch(() => {});
  });
  await set(page, 0, "");
  await page.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  await sleep(800);
  const on = Date.now() / 1000;
  await set(page, level, "");
  await sleep(1600);
  const off = Date.now() / 1000;
  await set(page, 0, "");
  await sleep(1600);
  await page.send("Page.stopScreencast");
  frames.forEach(([t, f], i) =>
    fs.writeFileSync(
      `${out}/gif-${String(i).padStart(3, "0")}-${t.toFixed(3)}.png`,
      f,
    ),
  );
  fs.writeFileSync(`${out}/times.json`, JSON.stringify({ on, off }));
  console.log("frames", frames.length);
  await page.close();
}
