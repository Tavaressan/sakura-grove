// node scroll.mjs <url> <wheel|touch|keys> : onde a página para a cada gesto
import { open, sleep, STOPS } from "./cdp.mjs";
const [url, kind] = process.argv.slice(2);
const AT = [0,.108,.216,.3,.4,.5,.7,.8,1];
const p = await open(url, { view: kind === "touch" ? "phone" : "desktop" });
await sleep(700);
const range = await p.run(`(()=>{const t=document.getElementById("arrival");return t.offsetHeight-innerHeight})()`);
const name = (y) => { const i = AT.findIndex((a) => Math.abs(a * range - y) < 3); return i < 0 ? `ENTRE(${(y / range).toFixed(3)})` : STOPS[i]; };
const settle = async () => { let a = -1, t = Date.now(), last = Date.now(); for (;;) { const y = await p.run("scrollY"); if (y !== a) { a = y; last = Date.now(); } if (Date.now() - last > 400) return { y, ms: last - t }; if (Date.now() - t > 6000) return { y, ms: -1 }; await sleep(30); } };
const say = async (what) => { const { y, ms } = await settle(); console.log(what.padEnd(26), name(y).padEnd(16), ms + "ms"); };
console.log("stops:", await p.run("document.documentElement.dataset.stops"), "coarse:", await p.run(`matchMedia("(pointer: coarse)").matches`));
const wheel = (dy) => p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 700, y: 300, deltaX: 0, deltaY: dy });
const flick = async (dir, v = 180) => { for (let i = 0; i < 55; i++) { p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 700, y: 300, deltaX: 0, deltaY: dir * Math.max(1, v * Math.exp(-i * 16 / 325)) }); await sleep(16); } };
const key = async (k, code, n = 1) => { for (let i = 0; i < n; i++) { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: code, autoRepeat: i > 0 }); await sleep(30); } await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: code }); };
const swipe = async (dist, ms) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 60, y: dist > 0 ? 700 : 150 }] }); const n = Math.round(ms / 12);
  for (let i = 1; i <= n; i++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 60, y: (dist > 0 ? 700 : 150) - dist * i / n }] }); await sleep(8); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
if (kind === "wheel") {
  for (let i = 0; i < 4; i++) { await flick(1); await say("trackpad forte ↓"); }
  await flick(-1); await say("trackpad forte ↑");
  await wheel(100); await say("1 clique de roda ↓");
  for (let i = 0; i < 4; i++) { await wheel(100); await sleep(60); } await say("4 cliques de roda ↓");
  for (let i = 0; i < 40; i++) { await wheel(120); await sleep(50); } await say("roda 2 s sem parar ↓");
  await p.run(`document.querySelector(".next-stop:not(.previous-stop)").click()`); await say("botão seguir");
  await p.run(`document.querySelector(".previous-stop").click()`); await say("botão voltar");
} else if (kind === "keys") {
  await key("ArrowDown", 40); await say("seta ↓"); await key("PageDown", 34); await say("PageDown"); await key("PageDown", 34, 60); await say("PageDown segurado");
  await key(" ", 32); await say("espaço"); await key("ArrowUp", 38); await say("seta ↑"); await key("End", 35); await say("End"); await key("Home", 36); await say("Home");
} else {
  for (let i = 0; i < 2; i++) { await swipe(550, 60); await say("deslize forte ↑"); }
  for (let i = 0; i < 7; i++) { await swipe(220, 250); await say("deslize fraco ↑"); }
  await swipe(-500, 60); await say("deslize forte ↓");
  await p.run(`document.querySelector(".previous-stop").click()`); await say("botão voltar");
}
console.log("erros", p.errors.length, p.errors[0]?.slice(0, 300), [...new Set(p.logs)].slice(0,3)); await p.close();
