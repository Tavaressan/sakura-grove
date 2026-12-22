// #130: the longest frames when the scroll first crosses into the dusk (the material swap
// compiles the sunset's shaders), today vs new. node hitch.mjs <site...>
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT);
const VP = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};
const browser = await chromium.connectOverCDP("http://127.0.0.1:9330");
for (const vp of ["desktop", "phone"])
  for (const site of process.argv.slice(2)) {
    const ctx = await browser.newContext({ ...VP[vp], reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:3130/${site}/#companion`);
    await page.waitForSelector('.scene-stage[data-ready="true"]', { timeout: 60000, state: "attached" });
    await page.waitForTimeout(3000);
    const r = await page.evaluate(async () => {
      const track = document.getElementById("arrival");
      const sticky = track.querySelector("[data-journey-stage]");
      const range = track.offsetHeight - sticky.offsetHeight;
      const top = track.getBoundingClientRect().top + window.scrollY;
      const d = [];
      let last = performance.now();
      let on = true;
      const tick = (t) => { d.push(t - last); last = t; if (on) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      // From the companion (560/1120) a little into the dusk, in steps.
      for (let k = 0; k <= 20; k++) {
        window.scrollTo(0, top + (560 + k) / 1120 * range);
        await new Promise((r) => setTimeout(r, 50));
      }
      await new Promise((r) => setTimeout(r, 500));
      on = false;
      d.sort((a, b) => b - a);
      return { max: d.slice(0, 3).map((x) => +x.toFixed(1)), median: +d[d.length >> 1].toFixed(1), n: d.length };
    });
    console.log(vp, site, JSON.stringify(r));
    await ctx.close();
  }
await browser.close();
