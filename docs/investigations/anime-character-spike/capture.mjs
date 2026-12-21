// Spike #109: stills of each look. Serve the built site on port 3109 first.
//   node capture.mjs <out dir> <jobs.json>
// jobs: [{ name, look, view, hash, vp: "desktop" | "phone", hideUi }]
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
    const q = new URLSearchParams();
    if (j.look) q.set("look", j.look);
    if (j.view) q.set("view", j.view);
    await page.goto(
      `http://127.0.0.1:3109/?${decodeURIComponent(q.toString())}${j.hash ? "#" + j.hash : ""}`,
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
    await page.waitForTimeout(j.wait || 2500);
    await page.screenshot({ path: `${out}/${j.name}.png`, clip: j.clip });
    await ctx.close();
  }
  console.log(browser.version());
  await browser.close();
})();
