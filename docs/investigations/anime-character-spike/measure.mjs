// Spike #109: draw calls, triangles and GPU time per frame (EXT_disjoint_timer_query_webgl2),
// for each look, view and screen. Serve the built site on port 3109 first.
//   node measure.mjs <out.json> '{"current":"","toon":"toon"}' <rounds>
// playwright-core is not a dependency of the project: point PLAYWRIGHT at an installed copy.
import fs from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT ?? "playwright-core",
);
const VP = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
};
const LOOKS = JSON.parse(process.argv[3]);
const ROUNDS = +process.argv[4];
const HOOK = () => {
  const P = WebGL2RenderingContext.prototype;
  const S = (window.__s = {
    calls: 0,
    tris: 0,
    frames: [],
    gpu: [],
    shadow: 0,
  });
  const tri = (m, c, n) => {
    if (m === 4) S.tris += (c / 3) * n;
  };
  for (const [k, cnt, inst] of [
    ["drawElements", 1, -1],
    ["drawArrays", 2, -1],
    ["drawElementsInstanced", 1, 4],
    ["drawArraysInstanced", 2, 3],
  ]) {
    const o = P[k];
    P[k] = function (...a) {
      S.gl = this;
      S.calls++;
      tri(a[0], a[cnt], inst < 0 ? 1 : a[inst]);
      return o.apply(this, a);
    };
  }
  const raf = window.requestAnimationFrame.bind(window);
  const pend = [];
  let ext;
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      const gl = S.gl;
      if (gl && !ext) ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      S.calls = 0;
      S.tris = 0;
      let q;
      if (ext && S.on) {
        q = gl.createQuery();
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      }
      const c0 = performance.now();
      cb(t);
      const cpu = performance.now() - c0;
      if (q) {
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        pend.push(q);
      }
      if (S.calls) S.frames.push([S.calls, Math.round(S.tris), cpu]);
      while (
        pend.length &&
        gl.getQueryParameter(pend[0], gl.QUERY_RESULT_AVAILABLE)
      ) {
        const p = pend.shift();
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT))
          S.gpu.push(gl.getQueryParameter(p, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(p);
      }
    });
};
const med = (a) => {
  a = [...a].sort((x, y) => x - y);
  return a[a.length >> 1];
};
(async () => {
  const browser = await chromium.launch({
    executablePath: "/opt/brave-bin/brave",
    headless: true,
    args: [
      "--use-angle=vulkan",
      "--enable-features=Vulkan",
      "--ignore-gpu-blocklist",
      "--enable-gpu",
    ],
  });
  const R = {};
  for (let r = 0; r < ROUNDS; r++)
    for (const vp of ["desktop", "phone"])
      for (const hash of [
        "arrival",
        "profile",
        "katawaredoki",
        "constellations",
      ])
        for (const [k, look] of Object.entries(LOOKS)) {
          const ctx = await browser.newContext({
            ...VP[vp],
            reducedMotion: "reduce",
          });
          const page = await ctx.newPage();
          await page.addInitScript(HOOK);
          await page.goto(`http://127.0.0.1:3109/?look=${look}#${hash}`);
          await page.waitForSelector('.scene-stage[data-ready="true"]', {
            timeout: 60000,
            state: "attached",
          });
          await page.waitForTimeout(1500);
          await page.evaluate(() => {
            const s = window.__s;
            s.frames = [];
            s.gpu = [];
            s.on = true;
          });
          await page.waitForTimeout(2500);
          const s = await page.evaluate(() => ({
            frames: window.__s.frames,
            gpu: window.__s.gpu,
            look: performance
              .getEntriesByName("applyLook")
              .map((e) => e.duration),
          }));
          const id = `${vp} ${hash} ${k}`;
          const e = (R[id] ??= {
            calls: new Set(),
            tris: new Set(),
            gpu: [],
            cpu: [],
            look: [],
          });
          s.frames.forEach((f) => {
            e.calls.add(f[0]);
            e.tris.add(f[1]);
          });
          e.gpu.push(med(s.gpu));
          e.cpu.push(med(s.frames.map((f) => f[2])));
          e.look.push(...s.look);
          await ctx.close();
        }
  for (const e of Object.values(R)) {
    e.calls = [...e.calls];
    e.tris = [...e.tris];
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(R, null, 1));
  for (const [k, e] of Object.entries(R))
    console.log(
      k.padEnd(34),
      e.calls.join("/"),
      e.tris.join("/"),
      "gpu",
      med(e.gpu)?.toFixed(3),
      "[" + e.gpu.map((x) => x?.toFixed(2)) + "]",
      "cpu",
      med(e.cpu)?.toFixed(2),
      "look",
      e.look.length ? med(e.look).toFixed(1) : "-",
    );
  await browser.close();
})();
