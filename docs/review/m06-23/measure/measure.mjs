// Mede, em posições de scroll em volta da entrada e da saída de #constellations, o lugar
// na tela de cada nome do céu e de cada botão de estrela contra o lugar que Stars.tsx
// calculou pela câmera (--x/--y, em px da viewport), e contra a estrela projetada.
// node measure.mjs <label> <outdir>
import { open, READY } from "./cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const [label, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const SIZES = {
  "1440x900": { width: 1440, height: 900, dpr: 1 },
  "390x844": { width: 390, height: 844, dpr: 2, mobile: true, touch: true },
};
// Posições do topo da viewport, em svh de scroll (a estrela nasce de 950 a 980; o
// waypoint é 980; os botões saem em 1050).
const AT = [940, 950, 958, 965, 972, 977, 980, 1000, 1030, 1045, 1049, 1051, 1056, 1065];
// Só no script: o gancho de devtools do three guarda a cena e a câmera do último render.
const HOOK = `window.__THREE_DEVTOOLS__ = new EventTarget(); window.__w197 = {};
__THREE_DEVTOOLS__.addEventListener("observe", (e) => { const o = e.detail;
  if (typeof o.render === "function" && o.domElement) { const r = o.render.bind(o);
    o.render = (s, c) => { if (o.getRenderTarget() === null) Object.assign(__w197, { scene: s, camera: c, canvas: o.domElement }); return r(s, c); }; } });`;

const SAMPLE = `(() => {
  const sec = document.getElementById("constellations");
  const screen = sec.querySelector(".constellations-screen");
  const num = (el, p) => parseFloat(el.style.getPropertyValue(p));
  const { scene, camera, canvas } = window.__w197, cr = canvas.getBoundingClientRect();
  const sprites = [];
  scene.traverse((o) => { if (o.type !== "Sprite") return;
    const v = o.getWorldPosition(o.position.clone()).project(camera);
    if (v.z >= 1) return;
    sprites.push({ X: cr.left + ((1 + v.x) / 2) * cr.width, Y: cr.top + ((1 - v.y) / 2) * cr.height }); });
  const nearest = (x, y) => sprites.reduce((b, s) => { const d = Math.hypot(s.X - x, s.Y - y); return d < b ? d : b; }, Infinity);
  const names = [...sec.querySelectorAll('.sky-name[data-shown="true"]')].map((e) => {
    const r = e.getBoundingClientRect(), x = num(e, "--x"), y = num(e, "--y");
    return { key: e.dataset.skyName, x, y, cx: r.left + r.width / 2, cy: r.top + r.height / 2,
      off: Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y), opacity: +getComputedStyle(e).opacity };
  });
  const stars = [...sec.querySelectorAll(".tool")].map((li) => {
    const b = li.querySelector(".tool-star"), r = b.getBoundingClientRect();
    const x = num(li, "--x"), y = num(li, "--y"), rx = num(li, "--ring-x") || 0, ry = num(li, "--ring-y") || 0;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return { slug: b.id, x, y, off: Math.hypot(cx - x, cy - y),
      // O anel na tela contra a estrela projetada mais perto do lugar calculado.
      ringVsSprite: nearest(cx + rx, cy + ry), placeVsSprite: nearest(x + rx, y + ry) };
  });
  const sr = screen.getBoundingClientRect();
  // O cartão: no seu lugar, a base fica 2rem acima da base da tela (globals.css).
  const ie = sec.querySelector(".constellations-intro"), ir = ie.getBoundingClientRect();
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const intro = { off: ir.bottom - (innerHeight - 2 * rem), opacity: +getComputedStyle(ie).opacity, top: ir.top, bottom: ir.bottom };
  return JSON.stringify({ intro, scrollY, inView: sec.dataset.inView, left: sec.dataset.left, skyOut: sec.style.getPropertyValue("--sky-out"),
    screenTop: sr.top, ready: !!document.querySelector('.scene-stage[data-ready="true"]'), vis: document.visibilityState, names, stars });
})()`;

const results = {};
for (const [name, m] of Object.entries(SIZES)) {
  const p = await open(m);
  if (m.touch) await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.send("Page.addScriptToEvaluateOnNewDocument", { source: HOOK });
  await p.go("http://127.0.0.1:3197/");
  await p.waitFor(READY, 120000);
  const rows = [];
  for (const at of AT) {
    await p.evaluate(`window.scrollTo({ top: Math.round(${at} * innerHeight / 100), behavior: "instant" })`);
    // Em repouso: a câmera para (os lugares param de mudar) e as transições acabam.
    const where = `JSON.stringify([...document.querySelectorAll(".tool, .sky-name")].map((e) => e.style.cssText)) + document.getElementById("constellations").style.cssText`;
    let last = "";
    for (let i = 0; i < 40; i++) {
      await p.sleep(300);
      const now = await p.evaluate(where);
      if (now === last) break;
      last = now;
    }
    await p.sleep(700);
    const s = JSON.parse(await p.evaluate(SAMPLE));
    await p.shot(`${out}/${name}-${at}.png`);
    const vis = s.names.filter((n) => n.opacity > 0.01);
    const shownStars = s.inView === "true" && s.left !== "true";
    const row = { at, scrollY: s.scrollY, ready: s.ready, vis: s.vis, inView: s.inView, left: s.left, skyOut: s.skyOut, screenTop: Math.round(s.screenTop),
      namesShown: s.names.length, namesVisible: vis.length,
      nameOffMax: Math.max(0, ...s.names.map((n) => n.off)), visibleNameOffMax: Math.max(0, ...vis.map((n) => n.off)),
      starOffMax: Math.max(0, ...s.stars.map((t) => t.off)), introOff: +s.intro.off.toFixed(2), introOpacity: +s.intro.opacity.toFixed(3), starsActive: shownStars,
      placeVsSpriteMax: Math.max(0, ...s.stars.map((t) => t.placeVsSprite)), ringVsSpriteMax: Math.max(0, ...s.stars.map((t) => t.ringVsSprite)) };
    rows.push({ ...row, raw: s });
    console.log(label, name, JSON.stringify(row));
  }
  results[name] = rows;
  await p.close();
}
writeFileSync(`${out}/${label}.json`, JSON.stringify(results, null, 1));
