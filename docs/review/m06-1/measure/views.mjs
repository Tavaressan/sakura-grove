// Captures the views of the page. node views.mjs <outdir> [names...]
import { open, READY } from "./cdp.mjs";
import { mkdirSync } from "node:fs";

const out = process.argv[2];
const only = process.argv.slice(3);
mkdirSync(out, { recursive: true });

const SIZES = {
  desktop: { width: 1440, height: 900, dpr: 1 },
  phone: { width: 390, height: 844, dpr: 2, mobile: true },
  small: { width: 360, height: 640, dpr: 2, mobile: true },
};
// Progress of each view (camera/waypoints.ts), in the middle of its rest.
const AT = {
  opening: 0,
  grove: 0.135 + 0.013,
  profile: 0.27 + 0.013,
  approach: 0.36,
  wishes: 0.375 + 0.0175,
  horizon: 1,
};

const url = "http://127.0.0.1:3133/";
for (const [size, metrics] of Object.entries(SIZES)) {
  const page = await open({ ...metrics, reduced: process.env.REDUCED === "1" });
  await page.go(url);
  await page.waitFor(READY, 90000);
  for (const [view, at] of Object.entries(AT)) {
    if (only.length && !only.includes(view)) continue;
    await page.evaluate(`(() => {
      const track = document.getElementById("arrival");
      const range = track.offsetHeight - innerHeight;
      window.scrollTo({ top: Math.round(${at} * range), behavior: "instant" });
    })()`);
    await page.sleep(view === "opening" ? 1500 : 2500);
    if (process.env.HIDE === "1") {
      await page.evaluate(`document.head.insertAdjacentHTML("beforeend", "<style>main > :not(#arrival), #arrival > :not(.hero), .site-header, .journey-caption { visibility: hidden !important }</style>")`);
      await page.sleep(300);
    }
    const file = `${out}/${view}-${size}.png`;
    await page.shot(file);
    const info = await page.evaluate(`JSON.stringify({ caption: document.documentElement.dataset.caption ?? null, ready: !!document.querySelector('.scene-stage[data-ready="true"]'), vis: document.visibilityState, inView: document.getElementById("wishes")?.dataset.inView ?? null, y: scrollY })`);
    console.log(file, info);
  }
  await page.close();
}
