// #155: capturas do site estático por CDP puro (Brave headless já aberto com --remote-debugging-port).
//   node cap.mjs <cdp port> <site url> <out dir> '<jobs json>'
//   job: {name, vp: desktop|phone|small|{width, height, deviceScaleFactor, mobile}, hash?, progress?: [p...],
//         tap?: true, motion?: true, still?: true}
// Com `hash`, abre a âncora (reduced motion, papéis parados) e fotografa; com `tap`, mede os links dos
// papéis e toca no terceiro. Com `progress`, rola a jornada até cada progresso e fotografa. Com `still`, a
// foto da abertura em PNG sem o HTML, pelo método de docs/review/m03/scene-still/REVIEW.md.
import fs from "node:fs";

const [port, site, out, jobsJson] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const VP = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  small: { width: 360, height: 640, deviceScaleFactor: 2, mobile: true },
};
const HIDE =
  ".site-header,.hero-copy,.skip-link,.wishes,#companion,.about,.constellations,.horizon{visibility:hidden!important}";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { webSocketDebuggerUrl } = await (
  await fetch(`http://127.0.0.1:${port}/json/version`)
).json();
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

const results = {};
for (const job of JSON.parse(jobsJson)) {
  const vp = typeof job.vp === "string" ? VP[job.vp] : job.vp;
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const evaluate = async (expression) =>
    (await s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
  await s("Page.enable");
  await s("Runtime.enable");
  await s("Emulation.setDeviceMetricsOverride", vp);
  await s("Emulation.setTouchEmulationEnabled", vp.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await s("Emulation.setScrollbarsHidden", { hidden: true });
  await s("Emulation.setFocusEmulationEnabled", { enabled: true });
  await s("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: job.motion ? "no-preference" : "reduce" }],
  });
  await s("Page.navigate", { url: `${site}/${job.hash ? `#${job.hash}` : ""}` });
  for (let t = 0; t < 180; t++) {
    if (await evaluate(`document.querySelector('.scene-stage')?.dataset.ready === "true" && document.documentElement.dataset.papers === "hung"`)) break;
    await sleep(500);
  }
  await sleep(3000);
  const state = async () =>
    evaluate(`({ visible: document.visibilityState, ready: document.querySelector('.scene-stage')?.dataset.ready })`);
  const shot = async (file) => {
    const { data } = await s("Page.captureScreenshot", { format: "jpeg", quality: 88 });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
  };
  const r = { ...(await state()) };
  if (job.still) {
    for (let t = 0; t < 60; t++) {
      if (await evaluate(`performance.getEntriesByType("resource").some((e) => e.name.endsWith("bird.glb"))`)) break;
      await sleep(500);
    }
    await sleep(2000);
    await evaluate(`(() => { const st = document.createElement("style"); st.textContent = ${JSON.stringify(HIDE)}; document.head.append(st); })()`);
    await sleep(1500);
    const { data } = await s("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${out}/${job.name}.png`, Buffer.from(data, "base64"));
  }
  if (job.hash) {
    await shot(`${out}/${job.name}.jpg`);
    if (job.tap) {
      r.papers = await evaluate(`[...document.querySelectorAll(".wish-paper")].map((a) => {
        const b = a.getBoundingClientRect();
        const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return { w: Math.round(b.width), h: Math.round(b.height), takes: top === a || a.contains(top) };
      })`);
      const box = await evaluate(`(() => { const b = document.querySelectorAll(".wish-paper")[2].getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
      if (vp.mobile) {
        await s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [box] });
        await s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else {
        await s("Input.dispatchMouseEvent", { type: "mouseMoved", ...box });
      }
      await sleep(600);
      r.revealed = await evaluate(`document.querySelector('.wish[data-revealed="true"] .wish-name')?.textContent ?? null`);
    }
  }
  if (job.progress) {
    r.frames = [];
    for (const p of job.progress) {
      await evaluate(`(() => {
        const track = document.getElementById("arrival");
        const sticky = track.querySelector("[data-journey-stage]");
        const range = track.offsetHeight - sticky.offsetHeight;
        window.scrollTo(0, track.getBoundingClientRect().top + window.scrollY + ${p} * range);
      })()`);
      await sleep(2500);
      const file = `${out}/${job.name}-${p.toFixed(3)}.jpg`;
      await shot(file);
      r.frames.push({ p, file, ...(await state()) });
    }
  }
  results[job.name] = r;
  console.log(job.name, JSON.stringify(r));
  await send("Target.closeTarget", { targetId });
}
fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
ws.close();
