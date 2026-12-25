// node river.mjs <view> <saida.jpg> [ms]: quadros da viagem de katawaredoki às constelações pelo botão
import { execFileSync } from "node:child_process"; import { open, sleep } from "./cdp.mjs";
const [view, out, every = 500, n = 16] = process.argv.slice(2); const p = await open("http://127.0.0.1:3472/", { view }); const f = [];
await p.go("katawaredoki"); await sleep(6500); await p.shot(`../shots/river-${view}-rest.jpg`); const t0 = Date.now(); await p.run(`document.querySelector(".next-stop:not(.previous-stop)").click()`);
for (let i = 0; i < n; i++) { const s = `../shots/river-${view}-${String(i).padStart(2, "0")}.jpg`; await sleep(Math.max(0, t0 + (i + 1) * every - Date.now())); const t = Date.now() - t0; await p.shot(s); f.push("-label", (t / 1000).toFixed(1) + "s", s); }
execFileSync("magick", ["montage", ...f, "-tile", view === "phone" ? "8x" : "4x", "-geometry", view === "phone" ? "300x+3+3" : "600x+3+3", out]); console.log(p.errors, [...new Set(p.logs)]); await p.close();
