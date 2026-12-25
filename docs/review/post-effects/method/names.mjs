// node names.mjs <view>: o que aparece no céu em repouso, apontando, com o teclado e tocando
import { open, sleep } from "./cdp.mjs";
const view = process.argv[2]; const phone = view === "phone";
const p = await open(process.env.URL ?? "http://127.0.0.1:3472/", { view }); await p.go("constellations"); await sleep(phone ? 13000 : 13000);
const shown = () => p.run(`[...document.querySelectorAll(".sky-name")].filter(e=>e.dataset.shown&&+getComputedStyle(e).opacity>.02).map(e=>e.dataset.skyName.replace("domain:","#")+(+getComputedStyle(e).opacity<.5?"~":"")+(e.querySelector("small")&&+getComputedStyle(e.querySelector("small")).opacity>.5?"+céu":"")).join(" ")`);
const at = (s) => p.run(`(()=>{const r=document.getElementById("tool-star-${s}")?.getBoundingClientRect()??document.querySelector('[aria-controls="tool-${s}"]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
const move = async (x, y) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await sleep(600); };
const tap = async (x, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900); };
const S = (n) => p.shot(`../shots/names-${view}-${n}.jpg`);
console.log("repouso:", await shown()); await S("0rest");
const close = `[...document.querySelectorAll(".tool-close")].find(b=>getComputedStyle(b).visibility==="visible")`;
if (!phone) {
  for (const s of ["typescript", "esp32", "spring-boot", "react"]) { await move(...await at(s)); console.log(s + ":", await shown()); await S(s); }
  await move(1300, 300); console.log("saiu:", await shown());
  const [x, y] = await at("docker"); await move(x, y);
  for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  await sleep(700); await move(1300, 250); console.log("painel aberto:", await shown()); await S("open");
  const [cx, cy] = await p.run(`(()=>{const r=${close}.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); await move(cx, cy);
  for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: cx, y: cy, button: "left", clickCount: 1 });
  await sleep(700); console.log("painel fechado:", await shown());
  for (let i = 0; i < 2; i++) for (const type of ["keyDown", "keyUp"]) await p.send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await sleep(700); console.log("Tab:", await p.run("document.activeElement.textContent"), "|", await shown());
} else {
  for (const s of ["docker", "java"]) { await tap(...await at(s)); console.log("toque " + s + ":", await shown()); await S(s);
    await tap(...await p.run(`(()=>{const r=${close}.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`)); console.log("fechado:", await shown()); }
}
console.log(p.errors); await p.close();
