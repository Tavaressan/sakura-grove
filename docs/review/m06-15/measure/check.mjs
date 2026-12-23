// Botões (retângulos), translate calculado do ::before, e interação: toque na estrela
// desenhada mais longe do alvo e foco por Tab. node check.mjs <label> <outdir> <measure.json>
import { open, READY } from "./cdp.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const [label, out, mjson] = process.argv.slice(2);
const meas = JSON.parse(readFileSync(mjson, "utf8"));
const SIZES = { "390x844": { width: 390, height: 844, dpr: 2, mobile: true, touch: true }, "360x640": { width: 360, height: 640, dpr: 2, mobile: true, touch: true } };
const res = {};
for (const [name, m] of Object.entries(SIZES)) {
  const p = await open(m);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.go("http://127.0.0.1:3174/");
  await p.waitFor(READY, 120000);
  await p.evaluate(`document.getElementById("constellations").scrollIntoView({ behavior: "instant" })`);
  await p.waitFor(`document.getElementById("constellations").dataset.inView === "true" && document.getElementById("constellations").style.getPropertyValue("--sky-out") === "1"`, 60000);
  await p.sleep(4000);
  const buttons = JSON.parse(await p.evaluate(`JSON.stringify([...document.querySelectorAll(".tool-star")].map((b) => { const r = b.getBoundingClientRect(); return [b.id, r.left, r.top, r.width, r.height, getComputedStyle(b, "::before").translate, getComputedStyle(b, "::before").content]; }))`));
  // A estrela de maior deslocamento no antes (a mesma nos dois builds).
  const worst = [...meas[name].stars].sort((a, b) => Math.hypot(b.projX - (b.ringX), b.projY - b.ringY) - Math.hypot(a.projX - a.ringX, a.projY - a.ringY))[0];
  const tap = async (x, y) => {
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await p.sleep(800);
  };
  await tap(worst.projX, worst.projY);
  const selected = await p.evaluate(`document.querySelector('.tool[data-selected="true"] .tool-star')?.id ?? null`);
  const sy = await p.evaluate("scrollY");
  const clip = { x: worst.projX - 60, y: sy + worst.projY - 60, width: 120, height: 120, scale: 3 };
  await p.shot(`${out}/${name}-tapped.png`, clip);
  // Fecha e foca a mesma estrela pelo teclado (Tab até ela).
  await p.evaluate(`document.querySelector('.tool[data-selected="true"] .tool-close')?.click()`);
  await p.sleep(500);
  await p.evaluate(`document.activeElement?.blur()`);
  let focused = null;
  for (let i = 0; i < 80; i++) {
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    focused = await p.evaluate(`document.activeElement?.id ?? ""`);
    if (focused === worst.slug) break;
  }
  await p.sleep(1500);
  const fv = await p.evaluate(`document.activeElement.matches(":focus-visible")`);
  await p.shot(`${out}/${name}-focused.png`, clip);
  res[name] = { worst: worst.slug, selected, focused, focusVisible: fv, buttons };
  await p.close();
}
writeFileSync(`${out}/${label}-check.json`, JSON.stringify(res, null, 1));
for (const [n, r] of Object.entries(res)) console.log(label, n, r.worst, "tap→", r.selected, "tab→", r.focused, r.focusVisible, "before-translate sample", r.buttons.slice(0, 3).map((b) => b[5] + "|" + b[6]).join(" ; "));
