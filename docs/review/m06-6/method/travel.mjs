// #143: quadros da viagem (sem reduced motion), por progresso da jornada.
//   node travel.mjs <site> <vp desktop|phone> <out dir> <p1,p2,...> [hide]
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT);
const VP = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
};
const [site, vp, out, list, hide] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const HIDE =
  ".site-header,.hero-copy,.skip-link,.wishes,#companion,.about,.constellations,.horizon,.journey-captions,[class*=caption]{visibility:hidden!important}";
const browser = await chromium.launch({
  executablePath: "/opt/brave-bin/brave",
  headless: true,
  args: [
    "--use-angle=vulkan",
    "--enable-features=Vulkan",
    "--ignore-gpu-blocklist",
    "--enable-gpu",
    "--force-color-profile=srgb",
    "--remote-debugging-port=9338",
  ],
});
const ctx = await browser.newContext({
  ...VP[vp],
  reducedMotion: "no-preference",
});
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", e.message));
await page.goto(`http://127.0.0.1:3138/${site}/`);
await page.waitForSelector('.scene-stage[data-ready="true"]', {
  timeout: 90000,
  state: "attached",
});
await page.waitForTimeout(3000);
if (hide) await page.addStyleTag({ content: HIDE });
const info = [];
for (const p of list.split(",").map(Number)) {
  await page.evaluate((p) => {
    const track = document.getElementById("arrival");
    const sticky = track.querySelector("[data-journey-stage]");
    const range = track.offsetHeight - sticky.offsetHeight;
    window.scrollTo(
      0,
      track.getBoundingClientRect().top + window.scrollY + p * range,
    );
  }, p);
  await page.waitForTimeout(2200);
  const s = await page.evaluate(() => ({
    vis: document.visibilityState,
    ready: document.querySelector(".scene-stage")?.dataset.ready,
  }));
  const file = `${out}/${vp}-${p.toFixed(4)}.jpg`;
  await page.screenshot({ path: file, type: "jpeg", quality: 85 });
  info.push({ p, file, ...s });
}
console.log(JSON.stringify(info));
await browser.close();
