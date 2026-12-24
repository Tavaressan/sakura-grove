// Issues #217 and #218: captures and checks over raw CDP, in headless Brave (from docs/review/m06-29/method/probe.mjs).
//   CDP=<port> SITE=http://127.0.0.1:<port>/sakura-grove/ node probe.mjs <out dir> [papers,stars,still,fallback,keyboard,visit,hybrid,slow,lost,pulse,low]
import fs from "node:fs";
const { CDP, SITE } = process.env;
const [out, only] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const READY = `!!document.querySelector('.scene-stage[data-ready="true"]') && !document.documentElement.dataset.loading`;
const STATIC = `document.documentElement.dataset.scene === "static" && !document.documentElement.dataset.loading`;
const NO_WEBGL = `{ const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : get.call(this, type, ...a); }; }`;
// Headless has no pointer: on the desktop, answer as a computer with a mouse does (its star targets are 24 px).
const MOUSE = `{ const match = window.matchMedia.bind(window);
  window.matchMedia = (q) => match(q === "(hover: hover) and (pointer: fine)" ? "all" : q); }`;
const VIEWS = {
  1440: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  390: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  360: { width: 360, height: 640, deviceScaleFactor: 2, mobile: true },
};
// Variant B, written over the page: the site has only variant A.
const B = {
  wishes: { touch: "Tap a paper to turn it over.", mouse: "Click a paper to open its project." },
  constellations: { touch: "Each star is a tool. Tap one to see where I used it.", mouse: "Each star is a tool. Click one to see where I used it." },
};

// Writes, each frame, what changes: the loading screen, the stage, and the cues (null, or "1" once spent).
const TIMELINE = `{ window.__log = []; let last = "";
  const look = () => { const root = document.documentElement; const now = [root.dataset.loading ?? "closed", document.querySelector(".scene-stage")?.dataset.ready ?? "none",
      sessionStorage.getItem("grovePapersCue"), sessionStorage.getItem("groveStarsCue"), document.getElementById("constellations")?.dataset.cue ?? null];
    if (String(now) !== last) { last = String(now); __log.push([Math.round(performance.now()), ...now]); } requestAnimationFrame(look); };
  requestAnimationFrame(look); }`;
const LOSABLE = `{ const get = HTMLCanvasElement.prototype.getContext; window.__gl = new Set();
  HTMLCanvasElement.prototype.getContext = function (...a) { const c = get.apply(this, a); if (c && /webgl/.test(a[0])) window.__gl.add(c); return c; }; }`;

async function open(view, { reduced = false, script, noJs = false, ready = READY, hash = "", hold = 0 } = {}) {
  const target = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id) { const p = pending.get(msg.id); pending.delete(msg.id); if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result); }
    else if (msg.method === "Fetch.requestPaused") setTimeout(() => send("Fetch.continueRequest", { requestId: msg.params.requestId }), hold);
    else if (msg.method === "Runtime.exceptionThrown") errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).split("\n")[0]);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const until = async (expression, ms = 60000) => {
    for (const start = Date.now(); !(await run(expression).catch(() => false)); await sleep(50))
      if (Date.now() - start > ms) throw new Error(`timeout: ${expression}`);
  };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", VIEWS[view]);
  if (VIEWS[view].mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  if (noJs) await send("Emulation.setScriptExecutionDisabled", { value: true });
  if (!VIEWS[view].mobile) await send("Page.addScriptToEvaluateOnNewDocument", { source: MOUSE });
  if (script) await send("Page.addScriptToEvaluateOnNewDocument", { source: script });
  if (hold) await send("Fetch.enable", { patterns: [{ urlPattern: "*vitor-character*" }] });
  await send("Page.navigate", { url: SITE + hash });
  await send("Page.bringToFront");
  if (noJs) await sleep(2500); else await until(ready, 90000);
  const go = (section) => run(`document.getElementById("${section}").scrollIntoView({ behavior: "instant" })`);
  const shot = async (name, format = "png") => {
    const { data } = await send("Page.captureScreenshot", { format, ...(format === "jpeg" ? { quality: 88 } : {}) });
    fs.writeFileSync(`${out}/${name}.${format === "jpeg" ? "jpg" : format}`, Buffer.from(data, "base64"));
  };
  const centre = (selector) => run(`(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height }; })()`);
  const mouse = async (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, ...(type === "mouseMoved" ? {} : { button: "left", clickCount: 1 }) });
  const tap = async (selector) => {
    const { x, y } = await centre(selector);
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const click = async (selector) => {
    const { x, y } = await centre(selector);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await mouse(type, x, y);
  };
  const key = async (k, code) => {
    for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, ...(k === "Enter" && type === "keyDown" ? { text: "\r" } : {}) });
  };
  /** Frames for a GIF, with the time of each. */
  const film = async (name, ms, every) => {
    fs.mkdirSync(`${out}/${name}`, { recursive: true });
    const t0 = Date.now(); const times = [];
    while (Date.now() - t0 < ms) {
      times.push(Date.now() - t0);
      await shot(`${name}/${String(times.length - 1).padStart(4, "0")}`, "jpeg");
      const next = t0 + times.length * every; if (next > Date.now()) await sleep(next - Date.now());
    }
    fs.writeFileSync(`${out}/${name}/times.json`, JSON.stringify(times));
  };
  const close = async () => { await fetch(`http://127.0.0.1:${CDP}/json/close/${target.id}`); ws.close(); };
  return { send, run, until, go, shot, film, centre, mouse, tap, click, key, close, errors };
}

/** What shows of an introduction, and the state around it. */
const SAYS = (section) => `(() => {
  const s = document.getElementById("${section}");
  const p = s.querySelector(".over-scene").parentElement;
  const shown = [...p.children].filter((e) => e.checkVisibility());
  const box = p.parentElement.getBoundingClientRect();
  return { text: shown.map((e) => e.textContent).join(" | "), bottom: Math.round(innerHeight - box.bottom),
    focus: document.activeElement.id || document.activeElement.tagName, revealed: s.querySelector('[data-revealed="true"] a')?.id ?? null, y: Math.round(scrollY) };
})()`;
const cueKey = (k) => `sessionStorage.getItem("${k}")`;
const inView = (section) => `document.getElementById("${section}").dataset.inView === "true"`;
const variantB = (section) => `(() => { const e = document.querySelector("#${section} .over-scene"); e.textContent = ${JSON.stringify(B[section])}[e.textContent.startsWith("Tap") ? "touch" : "mouse"]; })()`;
const RINGS = `[...document.querySelectorAll('.tool[data-main="true"] .tool-star')].map((e) => { const s = getComputedStyle(e, "::before"); return [s.animationName, s.borderTopColor]; })`;

const PROBES = {
  async papers() {
    const r = {};
    for (const view of ["1440", "390", "360"]) {
      const mobile = VIEWS[view].mobile;
      const p = await open(view);
      if (!mobile) await p.mouse("mouseMoved", 200, 700);
      await p.go("wishes");
      await p.until(inView("wishes"));
      await sleep(700);
      const s = { waiting: await p.run(cueKey("grovePapersCue")), before: await p.run(SAYS("wishes")) };
      await p.shot(`papers-${view}-a`);
      await p.until(`${cueKey("grovePapersCue")} === "1"`, 15000);
      await p.film(`papers-${view}`, 3800, 100);
      s.after = await p.run(SAYS("wishes"));
      await p.run(variantB("wishes"));
      await p.shot(`papers-${view}-b`);
      if (mobile) {
        await p.tap(".wish:nth-child(3) .wish-paper"); await sleep(1300);
        s.tapped = { ...(await p.run(SAYS("wishes"))), url: await p.run("location.pathname"), open: await p.centre('[data-revealed="true"] .wish-open') };
        await p.shot(`papers-${view}-tapped`);
        await p.key("Escape", 27); await sleep(500);
        s.escape = (await p.run(SAYS("wishes"))).revealed;
        await p.tap(".wish:nth-child(3) .wish-paper"); await sleep(900);
        await p.tap(".wish:nth-child(3) .wish-paper"); await sleep(1500);
      } else {
        const { x, y } = await p.centre(".wish:nth-child(3) .wish-paper");
        await p.mouse("mouseMoved", x, y); await sleep(1300);
        s.hovered = { ...(await p.run(SAYS("wishes"))), open: await p.centre('[data-revealed="true"] .wish-open') };
        await p.shot(`papers-${view}-hovered`);
        await p.click(".wish:nth-child(3) .wish-paper"); await sleep(1500);
      }
      s.opened = await p.run("location.pathname");
      s.errors = p.errors;
      r[view] = s;
      await p.close();
    }
    return r;
  },
  async stars() {
    const r = {};
    for (const view of ["1440", "390", "360"]) {
      const p = await open(view);
      if (!VIEWS[view].mobile) await p.mouse("mouseMoved", 20, 880);
      await p.go("constellations");
      await p.until(`${cueKey("groveStarsCue")} === "1"`, 30000);
      await p.film(`stars-${view}`, 2000, 80);
      const s = { says: await p.run(SAYS("constellations")) };
      await p.shot(`stars-${view}-a`);
      await p.run(variantB("constellations"));
      await p.shot(`stars-${view}-b`);
      await sleep(3000);
      s.cueAfter = await p.run(`document.getElementById("constellations").dataset.cue`);
      const star = '.tool[data-main="true"] .tool-star';
      s.target = await p.centre(star);
      if (VIEWS[view].mobile) await p.tap(star); else await p.click(star);
      await sleep(600);
      s.panel = await p.run(`document.querySelector('.tool[data-selected="true"] h4')?.textContent ?? null`);
      await p.key("Escape", 27); await sleep(400);
      s.escape = await p.run(`!document.querySelector('.tool[data-selected="true"]')`);
      s.errors = p.errors;
      r[view] = s;
      await p.close();
    }
    return r;
  },
  // Reduced motion: the texts and still rings, and no paper turns.
  async still() {
    const r = {};
    for (const view of ["1440", "390"]) {
      const p = await open(view, { reduced: true });
      await p.go("wishes"); await p.until(inView("wishes"));
      await p.shot(`still-papers-${view}-0`); await sleep(6000); await p.shot(`still-papers-${view}-6`);
      const s = { says: await p.run(SAYS("wishes")), turned: await p.run(cueKey("grovePapersCue")) };
      await p.go("constellations"); await p.until(`${cueKey("groveStarsCue")} === "1"`, 30000);
      await sleep(400);
      s.rings = [...new Set((await p.run(RINGS)).map(String))];
      await p.shot(`still-stars-${view}`);
      s.stars = await p.run(SAYS("constellations"));
      await sleep(4500);
      s.ringsAfter = [...new Set((await p.run(RINGS)).map(String))];
      r[view] = s;
      await p.close();
    }
    return r;
  },
  // Without WebGL, and without JavaScript.
  async fallback() {
    const r = {};
    for (const [name, options] of [["noWebGL", { script: NO_WEBGL, ready: STATIC }], ["noJs", { noJs: true }]]) {
      const p = await open("390", options);
      r[name] = [await p.run(SAYS("wishes")), await p.run(SAYS("constellations"))].map((s) => s.text);
      await p.close();
    }
    return r;
  },
  // The keyboard reaches a paper before the turn: it reveals, there is no turn, Enter opens.
  async keyboard() {
    const p = await open("1440");
    await p.go("wishes"); await p.until(inView("wishes"));
    await p.run(`document.getElementById("wishes").focus({ preventScroll: true })`);
    await p.key("Tab", 9); await sleep(1300);
    const r = { focused: await p.run(SAYS("wishes")), cue: await p.run(cueKey("grovePapersCue")) };
    await p.key("Escape", 27); await sleep(300);
    r.escape = await p.run(SAYS("wishes"));
    await p.key("Enter", 13); await sleep(1500);
    r.opened = await p.run("location.pathname");
    await p.close();
    return r;
  },
  // A direct link on a slow network: the character's model comes 9 s late, the rest at once.
  async slow() {
    const r = {};
    for (const section of ["wishes", "constellations"]) {
      const cue = section === "wishes" ? 3 : 4;
      /** When the scene could be seen, and when the cue was spent. */
      const read = async (p) => {
        const log = await p.run("__log");
        const first = (test) => log.find(test)?.[0] ?? null;
        const s = { shown: first((e) => /closed|wait/.test(e[1]) && e[2] === "true"), cue: first((e) => e[cue] === "1") };
        return { ...s, seen: s.cue !== null && s.cue >= s.shown, log };
      };
      const name = section === "wishes" ? "papers" : "stars";
      const late = { hash: `#${section}`, hold: 9000, script: TIMELINE, ready: "true" };
      const spent = cueKey(section === "wishes" ? "grovePapersCue" : "groveStarsCue") + ` === "1"`;
      for (const [label, options, act] of [
        ["firstVisit", late],
        ["continue", late, async (p) => { await p.until(`document.documentElement.dataset.loading === "show"`); await sleep(2500); await p.run(`document.querySelector("[data-loading-close]").click()`); }],
        ["seenSlow", { ...late, script: TIMELINE + `sessionStorage.groveSeen = "1";` }],
        ["seenFast", { ...late, hold: 0, script: TIMELINE + `sessionStorage.groveSeen = "1";` }],
      ]) {
        const p = await open("390", options);
        await act?.(p);
        await p.until(READY, 30000);
        if (label === "firstVisit") await p.film(`slow-${name}`, 8000, 400);
        await p.until(spent, 9000).catch(() => {});
        await sleep(200);
        r[`${name} ${label}`] = await read(p);
        await p.close();
      }
    }
    return r;
  },
  // The context is lost before the paper's turn, for 6 s: it does not turn unseen.
  async lost() {
    const p = await open("390", { script: TIMELINE + LOSABLE });
    await p.go("wishes"); await p.until(inView("wishes")); await sleep(1500);
    await p.run(`(() => { for (const c of __gl) if (!c.isContextLost()) { window.__lost = c.getExtension("WEBGL_lose_context"); __lost.loseContext(); } })()`);
    await sleep(6000);
    const r = { whileLost: await p.run(cueKey("grovePapersCue")), stage: await p.run(`document.querySelector(".scene-stage").dataset.ready`) };
    await p.run("__lost.restoreContext()");
    await p.until(`${cueKey("grovePapersCue")} === "1"`, 15000).catch(() => {});
    await sleep(200);
    r.log = await p.run("__log");
    await p.close();
    return r;
  },
  // Pause, play, and a new layout during the pulse: how many times it starts.
  async pulse() {
    const COUNT = `window.__starts = 0; addEventListener("animationstart", (e) => { if (e.animationName === "star-pulse" && e.target.id === "star-typescript") __starts++; });`;
    const r = {};
    for (const how of ["nothing", "pause", "resize"]) {
      const p = await open("1440", { script: COUNT });
      await p.go("constellations");
      await p.until("__starts > 0", 30000);
      if (how === "pause") for (const wait of [700, 100]) { await sleep(300); await p.run(`document.querySelector(".motion-toggle").click()`); await sleep(wait); }
      if (how === "resize") { await sleep(300); await p.send("Emulation.setDeviceMetricsOverride", { ...VIEWS[1440], width: 1400 }); }
      await sleep(4500);
      r[how] = { starts: await p.run("__starts"), cue: await p.run(`document.getElementById("constellations").dataset.cue ?? null`) };
      await p.close();
    }
    return r;
  },
  // Low windows: how much of the papers the revealed card covers, with the link of before and the button.
  async low() {
    const OLD = `.wish-open { display: inline-block !important; min-height: 0 !important; margin: 0 !important; padding: 0.65rem 0 !important; background: none !important; color: inherit !important; font-weight: 400 !important; text-decoration: underline !important; }`;
    const COVER = `(() => { const c = document.querySelector('[data-revealed="true"] .wish-card').getBoundingClientRect();
      return { card: [c.x, c.y, c.width, c.height].map(Math.round), bottomRoom: Math.round(innerHeight - c.bottom), covered: [...document.querySelectorAll(".wish-paper")].map((e) => { const b = e.getBoundingClientRect();
        const w = Math.max(0, Math.min(b.right, c.right) - Math.max(b.left, c.left)), h = Math.max(0, Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top)); return Math.round((100 * w * h) / (b.width * b.height)); }) }; })()`;
    const r = {};
    for (const [width, height, mobile] of [[1440, 900, false], [1024, 560, false], [844, 390, true], [360, 640, true]]) {
      VIEWS.low = { width, height, deviceScaleFactor: 1, mobile };
      const p = await open("low");
      await p.go("wishes"); await p.until(inView("wishes")); await sleep(500);
      for (const slug of await p.run(`[...document.querySelectorAll(".wish-paper")].map((e) => e.id)`)) {
        await p.run(`document.getElementById("${slug}").focus({ preventScroll: true })`); await sleep(1200);
        const after = await p.run(COVER);
        if (slug === "paper-delphos") await p.shot(`low-${width}x${height}-after`);
        await p.run(`(() => { const s = document.createElement("style"); s.id = "old"; s.textContent = ${JSON.stringify(OLD)}; document.head.append(s); })()`); await sleep(100);
        const before = await p.run(COVER);
        if (slug === "paper-delphos") await p.shot(`low-${width}x${height}-before`);
        await p.run(`document.getElementById("old").remove()`);
        (r[`${width}x${height}`] ??= {})[slug] = { before, after };
      }
      await p.close();
    }
    return r;
  },
  // The same tab, loaded again after the turn: no second one. The frames say it.
  async visit() {
    const p = await open("390");
    await p.go("wishes"); await p.until(`${cueKey("grovePapersCue")} === "1"`, 20000);
    await sleep(3500);
    await p.send("Page.reload"); await sleep(1000); await p.until(READY, 90000);
    await p.go("wishes"); await p.until(inView("wishes"));
    await p.film("visit", 8500, 700);
    await p.close();
    return { frames: fs.readdirSync(`${out}/visit`).length - 1 };
  },
  // A screen with a mouse and touch: the text follows the last one used. And the pause button.
  async hybrid() {
    const p = await open("1440");
    await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await p.go("wishes"); await p.until(inView("wishes"));
    const text = async () => (await p.run(SAYS("wishes"))).text;
    const r = {};
    await p.mouse("mouseMoved", 300, 500); await sleep(100); r.mouse = await text();
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: 700 }] });
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await sleep(100); r.touch = await text();
    await p.close();
    const q = await open("1440");
    await q.run(`document.querySelector(".motion-toggle").click()`);
    await q.go("wishes"); await q.until(inView("wishes")); await sleep(6000);
    r.paused = { cue: await q.run(cueKey("grovePapersCue")), text: (await q.run(SAYS("wishes"))).text };
    // At the bird the papers' turn does not start.
    await q.close();
    const c = await open("1440", { hash: "#companion" });
    await sleep(8000);
    r.atCompanion = { cue: await c.run(cueKey("grovePapersCue")), inView: await c.run(inView("wishes")) };
    await c.close();
    return r;
  },
};
fs.mkdirSync(out, { recursive: true });
const file = `${out}/results.json`;
const results = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
for (const name of only ? only.split(",") : Object.keys(PROBES)) {
  results[name] = await PROBES[name]();
  console.log(name, JSON.stringify(results[name], null, 1));
  fs.writeFileSync(file, JSON.stringify(results, null, 1));
}
