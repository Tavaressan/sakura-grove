// Mede, em cada estrela, a distância entre o centro do anel (o botão, mais o deslocamento
// do anel se houver) e o centro da estrela desenhada, achado nos pixels da captura.
// node measure.mjs <label> <outdir>
import { open, READY } from "./cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const [label, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const SIZES = {
  "390x844": { width: 390, height: 844, dpr: 2, mobile: true, touch: true },
  "360x640": { width: 360, height: 640, dpr: 2, mobile: true, touch: true },
  "1440x900": { width: 1440, height: 900, dpr: 1, mouse: true },
  "1440x900-touch": { width: 1440, height: 900, dpr: 1 },
};
// Só no script de captura: o gancho de devtools do three guarda a cena e a câmera do
// último render na tela, para projetar a posição 3D de cada estrela desenhada.
const HOOK = `window.__THREE_DEVTOOLS__ = new EventTarget(); window.__w174 = {};
__THREE_DEVTOOLS__.addEventListener("observe", (e) => { const o = e.detail;
  if (typeof o.render === "function" && o.domElement) { const r = o.render.bind(o);
    o.render = (s, c) => { if (o.getRenderTarget() === null) Object.assign(__w174, { scene: s, camera: c, canvas: o.domElement }); return r(s, c); }; } });`;
// O desktop com mouse: o headless não tem ponteiro, então só a consulta de Stars.tsx responde que sim.
const MOUSE = `{ const mm = window.matchMedia.bind(window); window.matchMedia = (q) => q === "(hover: hover) and (pointer: fine)" ? ({ matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) : mm(q); }`;
const HIDE_NAMES = `.sky-name{visibility:hidden!important}`;
const RINGS = `.tool-star,.tool-star::before{border-color:#ff3b6b!important;transition:none!important}`;
const style = (id, css) =>
  `(() => { let s = document.getElementById(${JSON.stringify(id)}); if (!s) { s = document.createElement("style"); s.id = ${JSON.stringify(id)}; document.head.append(s); } s.textContent = ${JSON.stringify(css)}; })()`;

const results = {};
for (const [name, m] of Object.entries(SIZES)) {
  const p = await open(m);
  if (m.touch) await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.send("Page.addScriptToEvaluateOnNewDocument", { source: HOOK + (m.mouse ? MOUSE : "") });
  await p.go("http://127.0.0.1:3174/");
  await p.waitFor(READY, 120000);
  await p.evaluate(`document.getElementById("constellations").scrollIntoView({ behavior: "instant" })`);
  await p.waitFor(`document.getElementById("constellations").dataset.inView === "true" && document.getElementById("constellations").style.getPropertyValue("--sky-out") === "1"`, 60000);
  // Em repouso: as posições dos botões param de mudar.
  const where = `JSON.stringify([...document.querySelectorAll(".tool")].map((li) => li.style.cssText))`;
  let last = "";
  for (let i = 0; i < 40; i++) {
    const now = await p.evaluate(where);
    if (now === last) break;
    last = now;
    await p.sleep(500);
  }
  await p.sleep(1500);
  const env = JSON.parse(await p.evaluate(`JSON.stringify({ precise: matchMedia("(hover: hover) and (pointer: fine)").matches, ready: !!document.querySelector('.scene-stage[data-ready="true"]'), vis: document.visibilityState, w: innerWidth, h: innerHeight })`));
  await p.evaluate(style("w174-names", HIDE_NAMES));
  await p.sleep(400);
  const { data } = await p.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${out}/${name}-plain.png`, Buffer.from(data, "base64"));
  // Os centros das estrelas, nos pixels: o pico de brilho (soma 5x5) perto do botão, depois o centroide.
  const stars = JSON.parse(await p.evaluate(`(async () => {
    const img = new Image(); img.src = "data:image/png;base64," + ${JSON.stringify(data)}; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    const dpr = img.width / innerWidth;
    const lum = (x, y) => { const i = (y * c.width + x) * 4; return 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; };
    return JSON.stringify([...document.querySelectorAll(".tool-star")].map((b) => {
      const r = b.getBoundingClientRect();
      const li = b.parentElement, cs = getComputedStyle(li);
      const rx = parseFloat(cs.getPropertyValue("--ring-x")) || 0, ry = parseFloat(cs.getPropertyValue("--ring-y")) || 0;
      const ringX = r.left + r.width / 2 + rx, ringY = r.top + r.height / 2 + ry;
      const pad = 6, k = Math.round(2 * dpr);
      const x0 = Math.max(k, Math.floor((r.left - pad) * dpr)), x1 = Math.min(c.width - k - 1, Math.ceil((r.right + pad) * dpr));
      const y0 = Math.max(k, Math.floor((r.top - pad) * dpr)), y1 = Math.min(c.height - k - 1, Math.ceil((r.bottom + pad) * dpr));
      let best = -1, bx = 0, by = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        let s = 0; for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) s += lum(x + dx, y + dy);
        if (s > best) { best = s; bx = x; by = y; }
      }
      // Centroide do brilho acima do fundo, num raio de 4 px CSS em volta do pico, duas vezes.
      let cx = bx, cy = by;
      for (let it = 0; it < 2; it++) {
        const R = 4 * dpr; let lo = Infinity;
        for (let y = Math.round(cy - R); y <= Math.round(cy + R); y++) for (let x = Math.round(cx - R); x <= Math.round(cx + R); x++) lo = Math.min(lo, lum(x, y));
        let sw = 0, sx = 0, sy = 0;
        for (let y = Math.round(cy - R); y <= Math.round(cy + R); y++) for (let x = Math.round(cx - R); x <= Math.round(cx + R); x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 > R * R) continue;
          const w = lum(x, y) - lo; sw += w; sx += w * x; sy += w * y;
        }
        cx = sx / sw; cy = sy / sw;
      }
      // Centro do pixel: +0.5.
      const starX = (cx + 0.5) / dpr, starY = (cy + 0.5) / dpr;
      // A estrela desenhada, projetada com a câmera da cena: o sprite mais perto do botão.
      const { scene, camera, canvas } = window.__w174, cr = canvas.getBoundingClientRect();
      let proj = null;
      scene.traverse((o) => { if (o.type !== "Sprite" || !o.visible) return;
        const v = o.getWorldPosition(o.position.clone()).project(camera);
        if (v.z >= 1) return;
        const X = cr.left + ((1 + v.x) / 2) * cr.width, Y = cr.top + ((1 - v.y) / 2) * cr.height;
        const dd = Math.hypot(X - (r.left + r.width / 2), Y - (r.top + r.height / 2));
        if (!proj || dd < proj.dd) proj = { X, Y, dd }; });
      return { slug: b.id, projX: proj.X, projY: proj.Y, dProj: Math.hypot(ringX - proj.X, ringY - proj.Y), pixVsProj: Math.hypot(starX - proj.X, starY - proj.Y), size: r.width, height: r.height, ringX, ringY, starX, starY, peak: best / (2 * k + 1) ** 2, d: Math.hypot(ringX - starX, ringY - starY) };
    }));
  })()`));
  const names = JSON.parse(await p.evaluate(`JSON.stringify([...document.querySelectorAll('.sky-name[data-shown="true"]')].map((e) => [e.dataset.skyName, e.style.getPropertyValue("--x"), e.style.getPropertyValue("--y")]))`));
  await p.evaluate(style("w174-names", ""));
  await p.evaluate(style("w174-rings", RINGS));
  await p.sleep(400);
  await p.shot(`${out}/${name}-rings.png`);
  await p.evaluate(style("w174-rings", ""));
  results[name] = { env, stars, names };
  await p.close();
}
writeFileSync(`${out}/${label}.json`, JSON.stringify(results, null, 1));
for (const [name, { env, stars }] of Object.entries(results)) {
  const ds = stars.map((s) => s.d);
  const dp = stars.map((s) => s.dProj);
  const agree = stars.filter((s) => s.peak > 80).map((s) => s.pixVsProj);
  console.log(label, name, JSON.stringify(env), "stars", stars.length, "PROJ max", Math.max(...dp).toFixed(2), "mean", (dp.reduce((a, b) => a + b, 0) / dp.length).toFixed(2), "| pix-vs-proj (peak>80, n=" + agree.length + ") max", Math.max(...agree).toFixed(2), "| PIX max", Math.max(...ds).toFixed(2), "mean", (ds.reduce((a, b) => a + b, 0) / ds.length).toFixed(2), "target", stars[0].size, "minPeak", Math.min(...stars.map((s) => s.peak)).toFixed(0));
}
