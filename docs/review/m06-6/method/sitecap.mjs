// #132: capturas do site estático (servido em 3138, cada build com BASE_PATH) e o teste do toque nos papéis.
//   node sitecap.mjs <out dir> '<jobs json>'   jobs: [{name, site, hash, vp}]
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
  small: {
    viewport: { width: 360, height: 640 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
};
const [out, jobsJson] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/opt/brave-bin/brave",
  headless: true,
  args: [
    "--use-angle=vulkan",
    "--enable-features=Vulkan",
    "--ignore-gpu-blocklist",
    "--enable-gpu",
    "--remote-debugging-port=9338",
  ],
});
const results = {};
for (const j of JSON.parse(jobsJson)) {
  const ctx = await browser.newContext({
    ...VP[j.vp],
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(j.name, "pageerror", e.message));
  await page.goto(`http://127.0.0.1:3138/${j.site}/#${j.hash}`);
  await page.waitForSelector('.scene-stage[data-ready="true"]', {
    timeout: 90000,
    state: "attached",
  });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(() => ({
    visible: document.visibilityState,
    ready: document.querySelector(".scene-stage")?.dataset.ready,
    papers: [...document.querySelectorAll(".wish-paper")].map((a) => {
      const b = a.getBoundingClientRect();
      const top = document.elementFromPoint(
        b.x + b.width / 2,
        b.y + b.height / 2,
      );
      return {
        w: Math.round(b.width),
        h: Math.round(b.height),
        takes: top === a || a.contains(top),
      };
    }),
  }));
  if (j.hash === "wishes") {
    // Tocar no terceiro papel mostra o nome dele.
    const third = page.locator(".wish-paper").nth(2);
    const box = await third.boundingBox();
    if (box) {
      if (VP[j.vp].hasTouch)
        await page.touchscreen.tap(
          box.x + box.width / 2,
          box.y + box.height / 2,
        );
      else await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(400);
      r.revealed = await page.evaluate(
        () =>
          document.querySelector('.wish[data-revealed="true"] .wish-name')
            ?.textContent ?? null,
      );
      await page.mouse.move(1, 1).catch(() => {});
    }
  }
  await page.goto(`http://127.0.0.1:3138/${j.site}/#${j.hash}`).catch(() => {});
  await page.waitForSelector('.scene-stage[data-ready="true"]', {
    timeout: 90000,
    state: "attached",
  });
  await page.waitForTimeout(2500);
  await page.screenshot({
    path: `${out}/${j.name}.jpg`,
    type: "jpeg",
    quality: 88,
  });
  results[j.name] = r;
  console.log(
    j.name,
    JSON.stringify({
      ...r,
      papers: r.papers
        .map((p) => `${p.w}x${p.h}${p.takes ? "" : "!"}`)
        .join(" "),
    }),
  );
  await ctx.close();
}
fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
await browser.close();
