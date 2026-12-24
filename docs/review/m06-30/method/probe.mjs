// Issue #216: how the way on (NextStop.tsx) behaves, over raw CDP in headless Brave.
//   CDP=<port> node probe.mjs <site> <out dir>
import fs from "node:fs";
import { open, sleep, SCREENS, NO_WEBGL } from "./cdp.mjs";
const [site, out] = process.argv.slice(2);
const results = {};
const log = (k, v) => { results[k] = v; console.log(k, JSON.stringify(v)); };
// The stop on screen, by the scroll position of each destination.
const HERE = `(() => {
  const range = document.getElementById("arrival").offsetHeight - innerHeight;
  const tops = ["arrival","grove","profile","wishes","companion","katawaredoki","constellations","horizon"].map((id) => {
    const e = document.getElementById(id); const m = parseFloat(getComputedStyle(e).scrollMarginTop) || 0;
    return [id, Math.min(range, Math.max(0, e.getBoundingClientRect().top + scrollY - m))]; });
  return tops.reduce((a, b) => (Math.abs(b[1] - scrollY) < Math.abs(a[1] - scrollY) ? b : a))[0]; })()`;
const CUE = `(() => { const e = [...document.querySelectorAll(".next-stop")].find((e) => getComputedStyle(e).display !== "none"); if (!e) return null;
  const b = e.getBoundingClientRect(), c = getComputedStyle(e), o = +c.opacity, x = b.x + b.width / 2, y = b.y + b.height / 2;
  return { text: e.textContent, href: e.getAttribute("href"), shown: c.visibility === "visible" && o > 0.99, opacity: +o.toFixed(2), x, y, w: Math.round(b.width), h: Math.round(b.height), box: [b.left, b.top, b.right, b.bottom].map(Math.round), top: e.contains(document.elementFromPoint(x, y)), focused: document.activeElement === e, petal: e.querySelector("svg")?.getAnimations().length ?? null }; })()`;
// Texts, links and controls that the cue lies over.
const OVER = `(() => { const c = [...document.querySelectorAll(".next-stop")].find((e) => getComputedStyle(e).visibility === "visible" && +getComputedStyle(e).opacity > 0.5 && e.getClientRects().length)?.getBoundingClientRect(); if (!c) return "not shown";
  return [...document.querySelectorAll('.hero-copy h1,.lede,.hero-actions>*,.journey-caption,.wish-paper,.wishes-intro,.wish-card,.tool-star,.constellations-intro,.tool-panel,#companion [class*=card],#companion [popover],.sky-name,.horizon-content,.site-header a,.site-header button,.site-header summary')].filter((e) => {
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    for (let n = e; n; n = n.parentElement) if (+getComputedStyle(n).opacity < 0.05) return false;
    const b = e.getBoundingClientRect(); return b.width && b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top; }).map((e) => e.className || e.textContent.slice(0, 20)); })()`;
const settle = async (p, ms = 12000) => { await sleep(300); let y = -1; for (const t = Date.now(); Date.now() - t < ms; await sleep(150)) { const n = await p.run("scrollY"); if (n === y) break; y = n; } await sleep(1400); };

async function walk(p, how, name) {
  const path = []; const over = {}; let travel = 0;
  for (let k = 0; k < 9; k++) {
    const here = await p.run(HERE); const cue = await p.run(CUE);
    path.push(here);
    if (!cue?.shown) { path.push(cue ? "hidden" : "none"); break; }
    over[here] = await p.run(OVER);
    if (k === 0) await p.shot(`${out}/${name}-opening.png`);
    if (how === "keyboard") await p.key("Enter", "Enter", 13, "\r"); else await p.press(cue.x, cue.y);
    await sleep(650); travel = Math.max(travel, (await p.run(CUE)).opacity);
    await settle(p);
  }
  const popover = await p.run(`!!document.querySelector(":popover-open")`);
  return { popover, path: path.join(" > "), over: Object.fromEntries(Object.entries(over).filter(([, v]) => v.length)), opacityOnTheWay: travel };
}

for (const [n, [width, height]] of Object.entries(SCREENS)) {
  const p = await open(site, { width, height }); await sleep(1500);
  log(`${n} cue`, await p.run(CUE));
  log(`${n} ${width < 600 ? "touch" : "mouse"}`, await walk(p, "press", `walk-${n}`));
  // An open star, an open conversation, a revealed paper.
  for (const [id, act] of [["wishes", `document.querySelector(".wish-paper")`], ["companion", `document.querySelector("#companion button")`], ["constellations", `document.querySelector(".tool-star")`]]) {
    if (id === "wishes" && width > 600) continue; // a click opens the case study
    await p.run(`document.getElementById("${id}").scrollIntoView({ behavior: "instant" })`); await sleep(2500);
    const b = await p.run(`(() => { const b = ${act}.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
    await p.press(...b); await sleep(1200);
    log(`${n} ${id} open`, { over: await p.run(OVER) }); await p.shot(`${out}/open-${n}-${id}.png`);
  }
  log(`${n} errors`, p.errors); await p.close();
}
{ // The keyboard: Tab from the opening's actions, then Enter all the way.
  const p = await open(site, {}); await sleep(1000);
  await p.run(`document.querySelector(".hero-actions .motion-toggle").focus()`); await p.key("Tab", "Tab", 9); await sleep(400);
  log("keyboard focus", (await p.run(CUE)).focused); await p.shot(`${out}/focus.png`);
  log("keyboard", await walk(p, "keyboard", "walk-keyboard"));
  log("keyboard focus at the end", await p.run("document.activeElement.id"));
  log("status said", await p.run(`document.querySelector(".journey [role=status]").textContent`));
  await p.key("Tab", "Tab", 9); await sleep(300);
  log("then Tab", await p.run("document.activeElement.textContent")); await p.close();
}
{ // It moves only when asked.
  const p = await open(site, {}); await sleep(6000); log("scroll after 6 s alone", await p.run("scrollY"));
  await p.run(`scrollTo({ top: 150, behavior: "instant" })`); await sleep(900); log("invitation after 150 px", await p.run(CUE));
  await p.run(`scrollTo({ top: 0, behavior: "instant" })`); await sleep(900);
  await p.run(`document.querySelector(".hero-actions .motion-toggle").click()`); await sleep(300);
  log("Pause motion", await p.run(CUE)); await p.close();
}
for (const n of [1440, 390]) { const [width, height] = SCREENS[n];
  const p = await open(site, { width, height, reduced: true }); await sleep(1500);
  log(`${n} reduced cue`, await p.run(CUE)); log(`${n} reduced`, await walk(p, "press", `reduced-${n}`)); await p.close(); }
for (const [n, [width, height]] of Object.entries(SCREENS)) for (const mode of ["webgl", "script"]) {
  const p = await open(site, { width, height, ...(mode === "webgl" ? { script: NO_WEBGL, ready: `document.documentElement.dataset.scene === "static"` } : { noScript: true, ready: `document.readyState === "complete"` }) });
  await sleep(1200); const cue = await p.run(CUE); const over = await p.run(OVER); await p.shot(`${out}/no-${mode}-${n}.png`);
  await p.press(cue.x, cue.y); await sleep(1500);
  log(`${n} no ${mode}`, { text: cue.text, href: cue.href, shown: cue.shown, over, wishesTop: await p.run(`Math.round(document.getElementById("wishes").getBoundingClientRect().top)`) }); await p.close();
}
// Other shapes: short phones, a phone on its side, tablets, 200% zoom.
for (const [width, height] of [[360, 560], [320, 500], [844, 390], [768, 1024], [1024, 768], [720, 450], [1280, 640], [900, 700], [1920, 1080]]) {
  const p = await open(site, { width, height }); const bad = {};
  for (const id of ["arrival", "grove", "profile", "wishes", "companion", "katawaredoki", "constellations", "horizon"]) {
    await p.run(`document.getElementById("${id}").scrollIntoView({ behavior: "instant" })`); await sleep(1800);
    const o = await p.run(OVER); if (o.length) bad[id] = o; await p.shot(`${out}/shape-${width}x${height}-${id}.png`);
  }
  log(`${width}x${height} over`, bad); await p.close();
}
fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
