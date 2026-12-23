// Sem WebGL e sem script, a 390×844 com toque: o painel abre e (sem WebGL) aceita a pergunta
// com o teclado simulado. Uso: node fallback.mjs <tag>
import { mkdirSync, writeFileSync } from "node:fs";
import { open } from "./cdp.mjs";

const tag = process.argv[2];
const dir = new URL(`./frames/${tag}/`, import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const url = "http://127.0.0.1:3173/";
const m = { width: 390, height: 844, dpr: 2, mobile: true };

const tapAt = async (p, x, y) => {
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await p.sleep(60);
  await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};
const center = (p, sel) =>
  p.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
const panelState = (p) =>
  p.evaluate(`JSON.stringify({ open: document.getElementById("companion-panel").matches(":popover-open"), active: document.activeElement?.id || document.activeElement?.tagName, asked: document.querySelector("#companion-panel h3")?.textContent ?? null, scene: document.documentElement.dataset.scene })`);

// Sem WebGL.
{
  const p = await open(m);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.send("Network.setCacheDisabled", { cacheDisabled: true });
  await p.send("Page.addScriptToEvaluateOnNewDocument", { source: `HTMLCanvasElement.prototype.getContext = function () { return null; };` });
  await p.go(url);
  await p.waitFor(`document.documentElement.dataset.scene === "static"`, 30000);
  await p.sleep(1000);
  await p.evaluate(`document.getElementById("companion").scrollIntoView({ behavior: "instant" })`);
  await p.sleep(500);
  let c = await center(p, 'button[popovertarget="companion-panel"]');
  await tapAt(p, c.x, c.y);
  await p.sleep(400);
  c = await center(p, "#companion-panel-question");
  await tapAt(p, c.x, c.y);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 508, deviceScaleFactor: 2, mobile: true });
  await p.sleep(400);
  await p.send("Input.insertText", { text: "What did he build in Rust?" });
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await p.sleep(800);
  console.log("no webgl", await panelState(p));
  await p.shot(dir + "nowebgl.png");
  await p.close();
}

// Sem script: o painel é um popover nativo; o toque no botão o abre.
{
  const p = await open(m);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.send("Network.setCacheDisabled", { cacheDisabled: true });
  await p.send("Emulation.setScriptExecutionDisabled", { value: true });
  await p.go(url);
  await p.sleep(1500);
  const c = await center(p, 'button[popovertarget="companion-panel"]');
  await p.evaluate(`window.scrollTo(0, scrollY + ${c.y} - 400)`).catch(() => {});
  const d = await center(p, 'button[popovertarget="companion-panel"]');
  await tapAt(p, d.x, d.y);
  await p.sleep(600);
  console.log("no script", await panelState(p));
  await p.shot(dir + "noscript.png");
  await p.close();
}
process.exit(0);
