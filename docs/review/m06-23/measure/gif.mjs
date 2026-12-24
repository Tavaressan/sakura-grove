// Quadros do scroll para dentro e para fora de #constellations (935 a 1075 svh e volta
// a 1000), um a cada passo de scroll, para virar GIF. node gif.mjs <label> <outdir>
import { open, READY } from "./cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const [label, out] = process.argv.slice(2);
const SIZES = {
  "1440x900": { width: 1440, height: 900, dpr: 1 },
  "390x844": { width: 390, height: 844, dpr: 2, mobile: true, touch: true },
};
const path = [];
for (let s = 935; s <= 1075; s += 1.25) path.push(s);
for (let s = 1075; s >= 1000; s -= 2.5) path.push(s);

for (const [name, m] of Object.entries(SIZES)) {
  const dir = `${out}/${name}`;
  mkdirSync(dir, { recursive: true });
  const p = await open(m);
  if (m.touch) await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.go("http://127.0.0.1:3197/");
  await p.waitFor(READY, 120000);
  await p.evaluate(`window.scrollTo({ top: Math.round(${path[0]} * innerHeight / 100), behavior: "instant" })`);
  await p.sleep(3000);
  let i = 0;
  const log = [];
  for (const s of path) {
    await p.evaluate(`window.scrollTo({ top: Math.round(${s} * innerHeight / 100), behavior: "instant" })`);
    // Alguns quadros: a câmera segue o scroll com uma pequena suavização.
    await p.evaluate(`new Promise((r) => { let n = 0; const f = () => (++n < 5 ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); })`);
    const { data } = await p.send("Page.captureScreenshot", { format: "jpeg", quality: 85 });
    writeFileSync(`${dir}/${String(i++).padStart(4, "0")}.jpg`, Buffer.from(data, "base64"));
    log.push([s, await p.evaluate(`document.querySelector('.scene-stage[data-ready="true"]') !== null && document.visibilityState`)]);
  }
  writeFileSync(`${dir}/frames.json`, JSON.stringify(log));
  console.log(label, name, "frames", i, "all ready+visible:", log.every(([, v]) => v === "visible"));
  await p.close();
}
