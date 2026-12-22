// Spike #157: frames of a held view with the wind clock stepped by hand (window.__windT),
// so each frame is the scene at a known wind time, whatever the capture speed.
// Serve the build (python3 -m http.server 3157 -d out) and start headless Brave with
// --remote-debugging-port=9357 first.
//   node frames.mjs <out dir> <jobs.json>
// jobs: [{ name, query, hash, vp: "desktop" | "phone", frames, dt, t0, hideUi, motion }]
// playwright-core is not a dependency of the project: point PLAYWRIGHT at an installed copy.
import fs from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT ?? "playwright-core",
);
const VP = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
};
const PORT = process.env.PORT ?? 3157;
const CDP = process.env.CDP ?? 9357;
const [out, jobsFile] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const jobs = JSON.parse(fs.readFileSync(jobsFile));
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`);
for (const j of jobs) {
  const ctx = await browser.newContext({
    ...VP[j.vp],
    reducedMotion: j.motion === false ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(j.name, "pageerror", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(j.name, "console", m.text().slice(0, 200));
  });
  await page.addInitScript((t0) => {
    if (t0 !== null) window.__windT = t0;
  }, j.t0 ?? null);
  await page.goto(
    `http://127.0.0.1:${PORT}/${j.query ? "?" + j.query : ""}#${j.hash}`,
  );
  await page.waitForSelector('.scene-stage[data-ready="true"]', {
    timeout: 60000,
    state: "attached",
  });
  if (j.hideUi)
    await page.addStyleTag({
      content:
        "body *:not(:has(canvas)):not(canvas){visibility:hidden!important} canvas{visibility:visible!important}",
    });
  await page.waitForTimeout(j.wait ?? 3500);
  const visible = await page.evaluate(() => document.visibilityState);
  const n = j.frames ?? 1;
  for (let k = 0; k < n; k++) {
    if (j.t0 !== undefined)
      await page.evaluate((t) => {
        window.__windT = t;
        return new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
      }, j.t0 + k * (j.dt ?? 1 / 24));
    if (!j.noShot || k === n - 1) await page.screenshot({
      path: `${out}/${j.name}${n > 1 ? "-" + String(k).padStart(3, "0") : ""}.png`,
    });
  }
  const probe = await page.evaluate(() => window.__paperProbe ?? null);
  console.log(j.name, visible, n, "frames", probe ? JSON.stringify(probe) : "");
  await ctx.close();
}
await browser.close();
