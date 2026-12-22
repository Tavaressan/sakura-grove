// No script, no WebGL, and the focus at 200% and 400% zoom. node fallbacks.mjs <outdir>
import { open, READY } from "./cdp.mjs";
import { mkdirSync } from "node:fs";

const out = process.argv[2];
mkdirSync(out, { recursive: true });
const url = "http://127.0.0.1:3133/";

for (const [size, m] of Object.entries({ desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844, dpr: 1, mobile: true } })) {
  // No script.
  {
    const p = await open(m);
    await p.send("Emulation.setScriptExecutionDisabled", { value: true });
    await p.go(url);
    await p.sleep(1500);
    await p.send("Page.captureScreenshot", {}); // settle
    const { data } = await p.send("Page.captureScreenshot", { format: "jpeg", quality: 80, captureBeyondViewport: true });
    const { writeFileSync } = await import("node:fs");
    writeFileSync(`${out}/nojs-${size}.jpg`, Buffer.from(data, "base64"));
    console.log("no script", size, await p.evaluate(`JSON.stringify({ h: document.documentElement.scrollHeight, toggles: [...document.querySelectorAll(".motion-toggle")].map((b) => getComputedStyle(b).display), captions: [...document.querySelectorAll(".journey-caption")].map((c) => getComputedStyle(c).display) })`).catch((e) => "eval disabled: " + e.message.slice(0, 60)));
    await p.close();
  }
  // No WebGL.
  {
    const p = await open(m);
    await p.send("Page.addScriptToEvaluateOnNewDocument", { source: `HTMLCanvasElement.prototype.getContext = function () { return null; };` });
    await p.go(url);
    await p.waitFor(`document.documentElement.dataset.scene === "static"`, 30000);
    await p.sleep(1500);
    const { data } = await p.send("Page.captureScreenshot", { format: "jpeg", quality: 80, captureBeyondViewport: true });
    const { writeFileSync } = await import("node:fs");
    writeFileSync(`${out}/nowebgl-${size}.jpg`, Buffer.from(data, "base64"));
    console.log("no webgl", size, await p.evaluate(`JSON.stringify({ h: document.documentElement.scrollHeight, toggles: [...document.querySelectorAll(".motion-toggle")].map((b) => getComputedStyle(b).display), captions: [...document.querySelectorAll(".journey-caption")].map((c) => getComputedStyle(c).display), papers: [...document.querySelectorAll(".wish-paper")].map((a) => a.textContent) })`));
    await p.close();
  }
}

// Zoom: a 1440×900 window at 200% and 400% is a 720×450 and 360×225 viewport.
for (const [zoom, m] of Object.entries({ 200: { width: 720, height: 450, dpr: 2 }, 400: { width: 360, height: 225, dpr: 4 } })) {
  const p = await open(m);
  await p.go(url);
  await p.waitFor(`document.documentElement.dataset.scene === "static" || (${READY})`, 90000);
  await p.sleep(1000);
  const scene = await p.evaluate(`document.documentElement.dataset.scene ?? "scene"`);
  const bad = [];
  let n = 0;
  for (let i = 0; i < 60; i++) {
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await p.sleep(900);
    const r = JSON.parse(await p.evaluate(`(() => {
      const el = document.activeElement; if (!el || el === document.body) return JSON.stringify(null);
      const b = el.getBoundingClientRect();
      const cx = Math.min(innerWidth - 1, Math.max(0, b.x + b.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, b.y + b.height / 2));
      const top = document.elementFromPoint(cx, cy);
      const inView = b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth;
      const shown = inView && (top === el || el.contains(top) || (top && top.contains(el)));
      return JSON.stringify({ what: (el.className || el.tagName) + ":" + (el.textContent || "").trim().slice(0, 20), inView, shown, top: top ? (top.className || top.tagName) : null });
    })()`));
    if (!r) continue;
    n++;
    if (!r.shown) bad.push(r);
    if (/motion-toggle/.test(r.what) || /horizon|Source/.test(r.what)) {
      await p.shot(`${out}/zoom${zoom}-focus-${i}.png`);
    }
  }
  console.log(`zoom ${zoom}% (${scene}): ${n} stops, not shown:`, JSON.stringify(bad));
  await p.close();
}
