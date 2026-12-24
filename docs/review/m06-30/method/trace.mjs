// How visible the way on is while the camera travels, sampled every frame over one press.
import { open, sleep, SCREENS } from "./cdp.mjs";
const site = process.argv[2];
for (const n of [1440, 390]) { const [width, height] = SCREENS[n]; const p = await open(site, { width, height }); await sleep(1200);
  for (const id of ["arrival", "wishes", "katawaredoki"]) {
    await p.run(`document.getElementById("${id}").scrollIntoView({ behavior: "instant" })`); await sleep(2500);
    await p.run(`window.__t = []; { const e = document.querySelector(".next-stop"); const t0 = performance.now(); const f = () => { const t = performance.now() - t0; __t.push([Math.round(t), Math.round(scrollY), +(+getComputedStyle(e).opacity).toFixed(2), e.dataset.shown]); if (t < 3000) requestAnimationFrame(f); }; e.click(); f(); }`);
    await sleep(3300); const t = await p.run("__t"); const y1 = t.at(-1)[1], y0 = t[0][1];
    const pick = t.filter((_, i) => i % 6 === 0).map(([ms, y, o]) => `${ms}ms:${Math.round((100 * (y - y0)) / (y1 - y0))}%:${o}`);
    console.log(n, id, pick.slice(0, 24).join(" ")); }
  await p.close(); }
