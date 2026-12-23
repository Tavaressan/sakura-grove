// Reproduz #173: no celular emulado, abrir o painel da Columbina, tocar no campo,
// simular o teclado (encolher a viewport e/ou rolar como o navegador faz), digitar,
// enviar, ler e perguntar de novo. Uso: node repro.mjs <tag> <width> <height> <keyboard px> <modo>
// modo: resize | scroll | both | none
import { mkdirSync, writeFileSync } from "node:fs";
import { open, READY } from "./cdp.mjs";

const [tag, w, h, kb, mode, base = "http://127.0.0.1:3173/"] = process.argv.slice(2);
const width = Number(w);
const height = Number(h);
const keyboard = Number(kb);
const dir = new URL(`./frames/${tag}/`, import.meta.url).pathname;
mkdirSync(dir, { recursive: true });

// DESKTOP=1: rato e viewport de desktop, sem toque.
const desktop = process.env.DESKTOP === "1";
const page = await open({ width, height, dpr: desktop ? 1 : 2, mobile: !desktop, reduced: process.env.REDUCED === "1" });
const { send, evaluate, waitFor, sleep, go } = page;
if (!desktop) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await send("Network.setCacheDisabled", { cacheDisabled: true });
await go(base);
await waitFor(READY, 120000);
await sleep(1500);

const log = [];
let n = 0;
const state = () =>
  evaluate(`(() => {
    const panel = document.getElementById("companion-panel");
    const a = document.activeElement;
    const track = document.getElementById("arrival");
    const sticky = track.querySelector("[data-journey-stage]");
    const range = track.offsetHeight - sticky.offsetHeight - parseFloat(getComputedStyle(sticky).marginBottom);
    return {
      open: panel.matches(":popover-open"),
      active: a ? a.tagName + (a.id ? "#" + a.id : "") : null,
      progress: +(-track.getBoundingClientRect().top / range).toFixed(4),
      scrollY: Math.round(scrollY),
      innerHeight,
      coarse: matchMedia("(pointer: coarse)").matches,
      here: document.querySelector("[data-here]")?.dataset.here,
      answer: panel.querySelector('[role="status"]')?.textContent.slice(0, 60) ?? "",
      asked: panel.querySelector("h3")?.textContent ?? null,
    };
  })()`);
const step = async (label) => {
  await sleep(400);
  const s = { step: ++n, label, ...(await state()) };
  log.push(s);
  console.log(JSON.stringify(s));
  const name = `${String(n).padStart(2, "0")}.png`;
  await page.shot(dir + name);
  return s;
};
const center = (selector) =>
  evaluate(`(() => {
    const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
const tap = async (selector) => {
  const { x, y } = await center(selector);
  if (desktop) {
    for (const type of ["mousePressed", "mouseReleased"])
      await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    return;
  }
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await sleep(60);
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};
const metrics = (hh) =>
  send("Emulation.setDeviceMetricsOverride", { width, height: hh, deviceScaleFactor: desktop ? 1 : 2, mobile: !desktop });
// O teclado sobe: a viewport encolhe e/ou o navegador rola para mostrar o campo.
const keyboardUp = async () => {
  if (mode === "resize" || mode === "both") await metrics(height - keyboard);
  if (mode === "scroll" || mode === "both")
    await evaluate(`window.scrollBy({ top: ${keyboard}, behavior: "instant" })`);
};
const keyboardDown = async () => {
  if (mode === "resize" || mode === "both") await metrics(height);
};

// Para a Columbina, como o link do menu leva (a âncora da seção).
await evaluate(`document.getElementById("companion").scrollIntoView({ behavior: "instant" })`);
await waitFor(`document.querySelector("[data-here]")?.dataset.here === "true"`, 10000);
await step("at the bird");
await tap('button[popovertarget="companion-panel"]');
await step("tapped Ask Columbina");
await tap("#companion-panel-question");
await step("tapped the field");
await keyboardUp();
await step(`keyboard up (${mode}, ${keyboard}px)`);
await send("Input.insertText", { text: "What did he build in Rust?" });
await step("typed");
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
await keyboardDown();
await step("sent, keyboard down");
await tap("#companion-panel-question");
await keyboardUp();
await step("tapped the field again, keyboard up");
await send("Input.insertText", { text: "Which projects use ESP32?" });
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
await keyboardDown();
await step("asked again, keyboard down");
// FROM_FIELD=1: rola para longe com o foco no campo (no desktop, a roda do rato).
if (process.env.FROM_FIELD === "1") await tap("#companion-panel-question");
// Rolar para longe da ave (para o Katawaredoki): o painel deve fechar.
await evaluate(`window.scrollBy({ top: innerHeight * 1.2, behavior: "instant" })`);
await step("scrolled away from the bird");

writeFileSync(dir + "log.json", JSON.stringify(log, null, 2));
await page.close();
process.exit(0);
