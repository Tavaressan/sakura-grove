// Spike #124: stills of today's scene and of the prototype. Serve the two builds first
// (python3 -m http.server 3124 -d <dir with today/ and proto/>).
//   node capture.mjs <out dir> <jobs.json>
// jobs: [{ name, site: "today" | "proto", query, hash, vp: "desktop" | "phone" | "small",
//          hideUi, textOff, motion, wait, boxes }]
// playwright-core is not a dependency of the project: point PLAYWRIGHT at an installed copy.
import fs from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT ?? "playwright-core",
);
export const VP = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
  small: {
    viewport: { width: 360, height: 640 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
};
const PORT = process.env.PORT ?? 3124;
(async () => {
  const [out, jobsFile] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const jobs = JSON.parse(fs.readFileSync(jobsFile));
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
  const boxes = {};
  for (const j of jobs) {
    const ctx = await browser.newContext({
      ...VP[j.vp || "desktop"],
      reducedMotion: j.motion ? "no-preference" : "reduce",
    });
    const page = await ctx.newPage();
    page.on("console", (m) => {
      if (["error", "warning"].includes(m.type()))
        console.log(j.name, m.type(), m.text().slice(0, 300));
    });
    page.on("pageerror", (e) => console.log(j.name, "pageerror", e.message));
    await page.goto(
      `http://127.0.0.1:${PORT}/${j.site}/${j.query ? "?" + j.query : ""}${j.hash ? "#" + j.hash : ""}`,
    );
    await page.waitForSelector('.scene-stage[data-ready="true"]', {
      timeout: 60000,
      state: "attached",
    });
    const visible = await page.evaluate(() => document.visibilityState);
    if (visible !== "visible") console.log(j.name, "tab", visible);
    if (j.boxes)
      boxes[j.name] = await page.evaluate(() =>
        [...document.querySelectorAll(".site-header a")]
          .map((a) => {
            const r = a.getBoundingClientRect();
            const s = getComputedStyle(a);
            return {
              text: a.textContent,
              x: r.x,
              y: r.y,
              w: r.width,
              h: r.height,
              color: s.color,
              shadow: s.textShadow,
              size: s.fontSize,
              weight: s.fontWeight,
            };
          })
          .filter((b) => b.w > 0 && b.h > 0),
      );
    // The page as it is, without the header's text: the background behind it.
    if (j.textOff)
      await page.addStyleTag({
        content: ".site-header a{color:transparent!important}",
      });
    if (j.hideUi)
      await page.addStyleTag({
        content:
          "body *:not(:has(canvas)):not(canvas){visibility:hidden!important} canvas{visibility:visible!important}",
      });
    await page.waitForTimeout(j.wait || 2500);
    await page.screenshot({ path: `${out}/${j.name}.png` });
    await ctx.close();
  }
  if (Object.keys(boxes).length)
    fs.writeFileSync(`${out}/boxes.json`, JSON.stringify(boxes, null, 1));
  console.log(browser.version());
  await browser.close();
})();
