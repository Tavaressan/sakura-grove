// Spike #124: frames of the scroll from #companion to #constellations, with motion on.
// Serve the two builds first (see capture.mjs).
//   node video.mjs <out dir> <site> <query> <desktop|phone> [frames]
// Writes <out dir>/0000.png ... ; encode with ffmpeg at 24 fps.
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
const PORT = process.env.PORT ?? 3124;
// Progress of #companion and #constellations: 560 and 980 of 1120 svh of travel.
const FROM = 560 / 1120;
const TO = 980 / 1120;
const HOLD = 12;
(async () => {
  const [out, site, query, vp, n = "120"] = process.argv.slice(2);
  const frames = +n;
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: "/opt/brave-bin/brave",
    headless: true,
    args: [
      "--use-angle=vulkan",
      "--enable-features=Vulkan",
      "--ignore-gpu-blocklist",
      "--enable-gpu",
    ],
  });
  const ctx = await browser.newContext({
    ...VP[vp],
    reducedMotion: "no-preference",
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.goto(
    `http://127.0.0.1:${PORT}/${site}/${query ? "?" + query : ""}#companion`,
  );
  await page.waitForSelector('.scene-stage[data-ready="true"]', {
    timeout: 60000,
    state: "attached",
  });
  const scrollTo = (p) =>
    page.evaluate((p) => {
      const track = document.getElementById("arrival");
      const sticky = track.querySelector("[data-journey-stage]");
      const range = track.offsetHeight - sticky.offsetHeight;
      const top = track.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top + p * range);
      return new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
    }, p);
  await scrollTo(FROM);
  await page.waitForTimeout(2500);
  let i = 0;
  const shot = () =>
    page.screenshot({ path: `${out}/${String(i++).padStart(4, "0")}.png` });
  for (let k = 0; k < HOLD; k++) await shot();
  for (let k = 1; k <= frames; k++) {
    const t = k / frames;
    // Eased, as a visitor slows down at the ends.
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    await scrollTo(FROM + (TO - FROM) * e);
    await page.waitForTimeout(40);
    await shot();
  }
  await page.waitForTimeout(1500);
  for (let k = 0; k < HOLD; k++) await shot();
  console.log(
    out,
    i,
    "frames",
    await page.evaluate(() => document.visibilityState),
  );
  await browser.close();
})();
