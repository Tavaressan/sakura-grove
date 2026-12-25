// node matrix.mjs <enter-way,...> <locales> <views>, with CDP=<port of a browser> and PORT=<port of the built site>.
// enter: grove or direct; way: link (foot), top, mark, write, history, reload.
import { open, sleep } from "../../post-effects/method/cdp.mjs";

async function click(p, sel, i = 0) {
  await p.run(`[...document.querySelectorAll(${JSON.stringify(sel)})].at(${i}).click()`);
}
const base = `http://127.0.0.1:${process.env.PORT ?? 3491}`;
// every frame: ms of page without scene in sight (not the opening), and the most cards / tool panels in sight over the scene
const MON = `(() => { const m = window.__m = { bare: 0, cards: 0, panels: 0, ready: 0 }; let t = performance.now(); addEventListener("pageshow", (e) => { m.kept = e.persisted; m.shown = performance.now(); }); const f = () => { const n = performance.now(), d = n - t; t = n; const r = document.documentElement, s = document.querySelector(".scene-stage"); if (s) { const on = s.dataset.ready === "true"; const cover = ["show","leaving","failed"].includes(r.dataset.loading); if (!on && !cover && r.dataset.scene !== "static" && scrollY > innerHeight / 2) m.bare += d; if (on) { m.ready ||= Math.round(n); const seen = (q) => [...document.querySelectorAll(q)].filter((e) => { const c = getComputedStyle(e); return c.visibility === "visible" && +c.opacity > 0.02; }).length; m.cards = Math.max(m.cards, seen(".wish-card")); m.panels = Math.max(m.panels, seen(".tool-panel")); } } requestAnimationFrame(f); }; f(); })()`;
const only = process.argv[2]?.split(",");
for (const loc of (process.argv[3] ?? "/,/pt/").split(",")) for (const view of (process.argv[4] ?? "desktop,phone").split(",")) for (const how of only) {
  const [enter, way] = how.split("-");
  const p = await open(enter === "direct" ? base + loc + "projects/cafey/" : base + loc, { view, script: MON, ready: enter === "direct" ? `document.readyState==="complete"` : undefined });
  try {
  if (enter === "grove") { await p.go("wishes"); await sleep(1500); await p.run(`document.getElementById("paper-cafey").click()`); await p.until(`location.pathname.includes("cafey") && document.readyState==="complete"`); await sleep(300); }
  if (way === "link") await click(p, ".back-link", -1); if (way === "top") await click(p, ".back-link", 0); if (way === "mark") await click(p, ".site-mark"); if (way === "write") await click(p, ".case-study-end a", -1);
  if (way === "history") await p.run("history.back()"); if (way === "reload") { await click(p, ".back-link", -1); await p.until(`!!document.querySelector('.scene-stage[data-ready="true"]')`); await sleep(500); await p.send("Page.reload"); await sleep(300); }
  await p.until(`!!document.querySelector('.scene-stage[data-ready="true"]') && !["show","leaving"].includes(document.documentElement.dataset.loading)`, 20000); await sleep(800);
  console.log((loc + " " + view + " " + how).padEnd(30), await p.run(`(()=>{const t=document.getElementById("arrival");const m=window.__m;return "bare "+Math.round(m.bare)+"ms cards "+m.cards+" panels "+m.panels+" kept "+m.kept+" readyAt "+m.ready+" at "+(scrollY/(t.offsetHeight-innerHeight)).toFixed(3)+" "+location.hash})()`), p.errors.length || "");
  } catch (e) { console.log(loc, view, how, "ERR", e.message.slice(0, 200)); }
  await p.close();
}
