// Fade (opacidade de um nome ao longo do tempo quando data-in-view vira), o foco por Tab
// numa estrela vindo de longe, e o painel aberto: antes e depois.
// node check.mjs <label> <outdir>
import { open, READY } from "./cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const [label, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const SIZES = {
  "1440x900": { width: 1440, height: 900, dpr: 1 },
  "390x844": { width: 390, height: 844, dpr: 2, mobile: true, touch: true },
  "1440x900-reduced": { width: 1440, height: 900, dpr: 1, reduced: true },
};
// Em svh do trilho normal (1120 de percurso): a mesma fração do percurso com reduced motion.
const scrollTo = (svh) => `window.scrollTo({ top: Math.round(${svh} / 1120 * (document.getElementById("arrival").offsetHeight - innerHeight)), behavior: "instant" })`;
const settle = async (p) => {
  const where = `JSON.stringify([...document.querySelectorAll(".tool, .sky-name")].map((e) => e.style.cssText)) + document.getElementById("constellations").style.cssText + document.getElementById("constellations").dataset.inView`;
  let last = "";
  for (let i = 0; i < 40; i++) {
    await p.sleep(300);
    const now = await p.evaluate(where);
    if (now === last) break;
    last = now;
  }
  await p.sleep(600);
};
// Opacidade do primeiro nome mostrado, amostrada no relógio da página a cada quadro.
const TRACE = (ms) => `new Promise((res) => {
  const e = document.querySelector('.sky-name[data-shown="true"]'), sec = document.getElementById("constellations");
  const t0 = performance.now(), rows = [];
  const step = () => { const t = performance.now() - t0;
    rows.push([Math.round(t), +(+getComputedStyle(e).opacity).toFixed(3), sec.dataset.inView, sec.dataset.left]);
    if (t < ${ms}) requestAnimationFrame(step); else res(JSON.stringify(rows)); };
  requestAnimationFrame(step); })`;

const results = {};
for (const [name, m] of Object.entries(SIZES)) {
  const p = await open(m);
  if (m.touch) await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.go("http://127.0.0.1:3197/");
  await p.waitFor(READY, 120000);
  const r = {};
  r.transition = await p.evaluate(`(() => { const e = document.querySelector('.sky-name[data-shown="true"]'); const cs = getComputedStyle(e); return cs.transitionProperty + " " + cs.transitionDuration + " " + cs.position; })()`);
  r.starPosition = await p.evaluate(`getComputedStyle(document.querySelector(".tool-star")).position`);
  // Saída: das estrelas na tela a uma estrela fora dela (data-in-view vira false).
  await p.evaluate(scrollTo(1000));
  await settle(p);
  // Com reduced motion a câmera pula: em 1030 ela ainda está nas estrelas; vai além da metade.
  const exitAt = m.reduced ? 1060 : 1030;
  const [, exit] = await Promise.all([p.evaluate(scrollTo(exitAt)), p.evaluate(TRACE(700))]);
  r.exit = JSON.parse(exit);
  await settle(p);
  const [, back] = await Promise.all([p.evaluate(scrollTo(1000)), p.evaluate(TRACE(700))]);
  r.back = JSON.parse(back);
  await settle(p);
  // Foco: do topo, Tab até a primeira estrela (a página leva até ela).
  await p.evaluate(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await p.sleep(800);
  await p.evaluate(`(() => { const all = [...document.querySelectorAll("a[href], button, [tabindex]:not([tabindex='-1'])")].filter((e) => e.offsetParent || getComputedStyle(e).position === "fixed"); const i = all.indexOf(document.querySelector(".tool-star")); all[i - 1].focus({ preventScroll: true }); })()`);
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await settle(p);
  r.focus = JSON.parse(await p.evaluate(`JSON.stringify({ active: document.activeElement.id, focusVisible: document.activeElement.matches(":focus-visible"), scrollSvh: +(scrollY * 100 / innerHeight).toFixed(2), inView: document.getElementById("constellations").dataset.inView })`));
  await p.shot(`${out}/${name}-focus.png`);
  // Painel: Enter abre o painel da estrela focada.
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await p.sleep(800);
  r.panel = JSON.parse(await p.evaluate(`(() => { const d = document.querySelector('.tool-panel[role="dialog"]'); const b = d && d.getBoundingClientRect(); const i = document.querySelector(".constellations-intro").getBoundingClientRect(); return JSON.stringify({ open: !!d, active: document.activeElement.id, panel: b && [b.left, b.top, b.width, b.height].map(Math.round), intro: [i.left, i.top, i.width, i.height].map(Math.round) }); })()`));
  await p.shot(`${out}/${name}-panel.png`);
  results[name] = r;
  console.log(label, name, JSON.stringify({ transition: r.transition, starPosition: r.starPosition, focus: r.focus, panel: r.panel }));
  console.log(label, name, "exit", JSON.stringify(r.exit.filter((_, i) => i % 3 === 0)));
  console.log(label, name, "back", JSON.stringify(r.back.filter((_, i) => i % 3 === 0)));
  await p.close();
}
writeFileSync(`${out}/${label}-check.json`, JSON.stringify(results, null, 1));
