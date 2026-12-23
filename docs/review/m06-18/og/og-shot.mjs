import { open } from "../../m06-1/measure/cdp.mjs";
const page = await open({ width: 1200, height: 630, dpr: 1 });
await page.go("http://127.0.0.1:3178/__og.html");
await page.evaluate("document.fonts.ready.then(() => true)");
await page.sleep(500);
console.log(await page.evaluate(`JSON.stringify([...document.fonts].filter(f => f.status === "loaded").map(f => f.family + " " + f.weight))`));
await page.shot(process.argv[2] ?? "og.png", { x: 0, y: 0, width: 1200, height: 630, scale: 1 });
await page.close();
