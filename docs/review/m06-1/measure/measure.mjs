// Contrast of the new text over the scene, on pixels: each element is captured with
// its text made transparent (and no shadow), and its text color is compared with every
// pixel of the box behind its glyphs (contrast.py). node measure.mjs <outdir>
import { open, READY } from "./cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const out = process.argv[2];
mkdirSync(out, { recursive: true });
const SIZES = {
  desktop: { width: 1440, height: 900, dpr: 1 },
  phone: { width: 390, height: 844, dpr: 2, mobile: true },
  small: { width: 360, height: 640, dpr: 2, mobile: true },
};
const VIEWS = {
  opening: [0, [".site-mark", ".hero-copy h1", ".lede", ".hero-actions .button", ".hero-actions a:not(.button)", ".hero-actions .motion-toggle"]],
  grove: [0.148, ['.journey-caption[data-caption="grove"]']],
  profile: [0.283, ['.journey-caption[data-caption="profile"]']],
  wishes: [0.3925, [".wish-paper", ".wishes-intro h2", ".wishes-intro p"]],
  horizon: [1, ["#horizon-title", ".contact-links .button", ".contact-links a:not(.button)", ".horizon-credit", ".horizon .motion-toggle"]],
};
const results = [];
for (const [size, metrics] of Object.entries(SIZES)) {
  const p = await open(metrics);
  await p.go("http://127.0.0.1:3133/");
  await p.waitFor(READY, 90000);
  // Still frames, so the two captures agree.
  await p.evaluate(`document.querySelector(".hero-actions .motion-toggle").click()`);
  for (const [view, [at, selectors]] of Object.entries(VIEWS)) {
    await p.evaluate(`(() => { const t = document.getElementById("arrival"); window.scrollTo({ top: Math.round(${at} * (t.offsetHeight - innerHeight)), behavior: "instant" }); })()`);
    await p.sleep(3000);
    for (const sel of selectors) {
      const boxes = JSON.parse(await p.evaluate(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(sel)})].map((el, i) => {
        const range = document.createRange(); range.selectNodeContents(el);
        const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
        const x0 = Math.max(0, Math.min(...rects.map((r) => r.left))), y0 = Math.max(0, Math.min(...rects.map((r) => r.top)));
        const x1 = Math.min(innerWidth, Math.max(...rects.map((r) => r.right))), y1 = Math.min(innerHeight, Math.max(...rects.map((r) => r.bottom)));
        el.dataset.measure = i;
        return { i, color: getComputedStyle(el).color, text: el.textContent.trim().slice(0, 24), x: x0 + scrollX, y: y0 + scrollY, width: x1 - x0, height: y1 - y0 };
      }).filter((b) => b.width > 0 && b.height > 0))`));
      for (const b of boxes) {
        const target = `document.querySelectorAll(${JSON.stringify(sel)})[${b.i}]`;
        await p.evaluate(`(() => { const el = ${target}; el.style.setProperty("color", "transparent", "important"); el.style.setProperty("text-shadow", "none", "important"); el.style.setProperty("text-decoration-color", "transparent", "important"); el.querySelectorAll("*").forEach((c) => { c.style.setProperty("color", "transparent", "important"); c.style.setProperty("text-decoration-color", "transparent", "important"); }); })()`);
        await p.sleep(250);
        const file = `${out}/${view}-${size}-${sel.replace(/[^a-z0-9]+/gi, "_")}-${b.i}.png`;
        await p.shot(file, { x: b.x, y: b.y, width: b.width, height: b.height, scale: 1 });
        await p.evaluate(`(() => { const el = ${target}; el.style.removeProperty("color"); el.style.removeProperty("text-shadow"); el.style.removeProperty("text-decoration-color"); el.querySelectorAll("*").forEach((c) => { c.style.removeProperty("color"); c.style.removeProperty("text-decoration-color"); }); })()`);
        results.push({ size, view, sel, text: b.text, color: b.color, file });
      }
    }
  }
  await p.close();
}
writeFileSync(`${out}/boxes.json`, JSON.stringify(results, null, 1));
console.log(results.length, "boxes");
