// Behaviour checks of #133 on the built page. node verify.mjs
import { open, READY } from "./cdp.mjs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const url = "http://127.0.0.1:3133/";
const md5 = (f) => createHash("md5").update(readFileSync(f)).digest("hex");
const log = (k, v) => console.log(k.padEnd(44), typeof v === "string" ? v : JSON.stringify(v));
const scrollTo = (p, at) =>
  p.evaluate(`(() => { const t = document.getElementById("arrival"); window.scrollTo({ top: Math.round(${at} * (t.offsetHeight - innerHeight)), behavior: "instant" }); })()`);

{
  const p = await open({ width: 1440, height: 900 });
  await p.evaluate(`new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) (window.__cls = (window.__cls ?? 0) + e.value); }).observe({ type: "layout-shift", buffered: true })`);
  await p.go(url);
  await p.evaluate(`new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) (window.__cls = (window.__cls ?? 0) + e.value); }).observe({ type: "layout-shift", buffered: true })`);
  await p.waitFor(READY, 90000);
  await p.sleep(1500);
  log("CLS after load (desktop)", await p.evaluate("window.__cls ?? 0"));
  log("fonts loaded", await p.evaluate(`JSON.stringify([...document.fonts].filter(f => f.status === "loaded").map(f => f.family + " " + f.weight + " " + f.unicodeRange.slice(0, 14)))`));
  log("woff2 requests", p.events.filter((e) => e.method === "Network.requestWillBeSent" && /woff2/.test(e.params.request.url)).map((e) => e.params.request.url.replace(/.*media\//, "")));
  log("h1 font", await p.evaluate(`getComputedStyle(document.querySelector("h1")).fontFamily`));

  // The opening's links.
  const hit = `(() => { const a = [...document.querySelectorAll(".hero-actions > *")]; return a.map((el) => { const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return el.textContent + ":" + (top === el || el.contains(top)) + ":" + getComputedStyle(el).visibility; }); })()`;
  log("opening actions at top (hit:visibility)", await p.evaluate(hit));
  await p.evaluate(`window.scrollTo({ top: innerHeight * 0.6, behavior: "instant" })`);
  await p.sleep(400);
  log("opening actions at 60svh", await p.evaluate(hit));
  await p.evaluate(`window.scrollTo({ top: innerHeight * 0.3, behavior: "instant" })`);
  await p.sleep(400);
  log("opening actions at 30svh", await p.evaluate(hit));
  await p.evaluate(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await p.sleep(1500);

  // Motion: playing, his idle moves the frame.
  const track = `document.getElementById("arrival").offsetHeight`;
  const label = `document.querySelector(".hero-actions .motion-toggle").textContent`;
  log("label at start (no preference)", await p.evaluate(label));
  const h0 = await p.evaluate(track);
  await p.shot("v-play-1.png"); await p.sleep(1200); await p.shot("v-play-2.png");
  log("playing: two frames 1.2 s apart differ", md5("v-play-1.png") !== md5("v-play-2.png"));
  await p.evaluate(`document.querySelector(".hero-actions .motion-toggle").click()`);
  await p.sleep(2500); // he settles into his still pose
  await p.shot("v-pause-1.png"); await p.sleep(1200); await p.shot("v-pause-2.png");
  log("paused: two frames 1.2 s apart identical", md5("v-pause-1.png") === md5("v-pause-2.png"));
  log("paused: label, data-motion, session", await p.evaluate(`[${label}, document.documentElement.dataset.motion, sessionStorage.groveMotion, document.querySelector(".horizon .motion-toggle").textContent]`));
  log("track height unchanged", [h0, await p.evaluate(track)]);
  // The papers, paused, at their view.
  await scrollTo(p, 0.3925);
  await p.sleep(2500);
  await p.shot("v-wish-pause-1.png"); await p.sleep(1200); await p.shot("v-wish-pause-2.png");
  log("paused at the papers: identical", md5("v-wish-pause-1.png") === md5("v-wish-pause-2.png"));
  await p.go(url);
  await p.waitFor(READY, 90000);
  log("after reload: label (remembered)", await p.evaluate(label));
  await p.evaluate(`document.querySelector(".hero-actions .motion-toggle").click()`);
  await p.sleep(300);
  log("played again: label, session", await p.evaluate(`[${label}, sessionStorage.groveMotion]`));

  // The card waits for the camera to reach the papers.
  for (const at of [0.33, 0.36, 0.3925]) {
    await scrollTo(p, at);
    await p.sleep(2500);
    log(`wishes card at progress ${at}`, await p.evaluate(`[document.getElementById("wishes").dataset.inView, getComputedStyle(document.querySelector(".wishes-intro")).opacity]`));
  }
  // The captions.
  for (const at of [0.1, 0.148, 0.2, 0.283, 0.33]) {
    await scrollTo(p, at);
    await p.sleep(1200);
    log(`caption at ${at}`, await p.evaluate(`[document.documentElement.dataset.caption ?? null, ...[...document.querySelectorAll(".journey-caption")].map((c) => getComputedStyle(c).opacity)]`));
  }
  await p.close();
}

{
  const p = await open({ width: 390, height: 844, dpr: 2, mobile: true, reduced: true });
  await p.go(url);
  await p.waitFor(READY, 90000);
  await p.sleep(1000);
  log("reduced motion: label at start", await p.evaluate(`document.querySelector(".hero-actions .motion-toggle").textContent`));
  log("reduced motion: track height (900svh)", await p.evaluate(`document.getElementById("arrival").offsetHeight / innerHeight`));
  await p.evaluate(`document.querySelector(".hero-actions .motion-toggle").click()`);
  await p.sleep(300);
  log("reduced motion, played: track height", await p.evaluate(`document.getElementById("arrival").offsetHeight / innerHeight`));
  await p.close();
}
