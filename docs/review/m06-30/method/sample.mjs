// Issue #216: the frames of the sample's boards and GIFs. CDP=<port> node sample.mjs <origin> <out dir>
import fs from "node:fs";
import { open, sleep, SCREENS } from "./cdp.mjs";
const [origin, out] = process.argv.slice(2);
for (const v of ["a", "b"]) for (const [n, [width, height]] of Object.entries(SCREENS)) {
  const p = await open(`${origin}/${v}/`, { width, height }); await sleep(1500);
  for (const id of ["arrival", "grove", "profile", "wishes", "companion", "katawaredoki", "constellations"]) {
    await p.run(`document.getElementById("${id}").scrollIntoView({ behavior: "instant" })`); await sleep(2500);
    // The petal halfway down, on every board.
    if (id === "arrival") await p.run(`document.querySelector(".next-stop svg").getAnimations().forEach((a) => { a.pause(); a.currentTime = 1500; })`);
    await sleep(100); await p.shot(`${out}/${v}-${n}-${id}.png`);
    if (id === "arrival") await p.run(`document.querySelector(".next-stop svg").getAnimations().forEach((a) => a.play())`);
  }
  if (n !== "360") {
    await p.run(`scrollTo({ top: 0, behavior: "instant" })`); await sleep(2500);
    const dir = `${out}/gif-${v}-${n}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    await p.run(`document.querySelector(".next-stop svg").getAnimations().forEach((a) => { a.currentTime = 0; })`);
    const press = [4200, 7000, 9800]; const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < 12000) {
      if (press.length && Date.now() - t0 > press[0]) { press.shift(); const b = await p.run(`(() => { const b = document.querySelector(".next-stop").getBoundingClientRect(); return [b.x + b.width / 2, b.y + 22]; })()`); await p.press(...b); }
      fs.writeFileSync(`${dir}/${String(k++).padStart(4, "0")}.jpg`, await p.grab("jpeg", 90));
      const next = t0 + k * 100; if (next > Date.now()) await sleep(next - Date.now());
    }
  }
  await p.close();
}
