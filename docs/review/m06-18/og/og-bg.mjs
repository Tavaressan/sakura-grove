// Fundo da prévia de link: o método de docs/review/m06-1/measure/og-bg.mjs; o cdp.mjs de lá usa a porta 9333, esta sessão usou 9378.
import { open, READY } from "../../m06-1/measure/cdp.mjs";
const page = await open({ width: 1200, height: 630, dpr: 2, reduced: true });
await page.go("http://127.0.0.1:3178/");
await page.waitFor(READY, 90000);
await page.evaluate(`(() => { const t = document.getElementById("arrival"); window.scrollTo({ top: Math.round(${process.argv[2] ?? 0.643} * (t.offsetHeight - innerHeight)), behavior: "instant" }); })()`);
await page.sleep(3000);
await page.evaluate(`document.head.insertAdjacentHTML("beforeend", "<style>main > :not(#arrival), #arrival > :not(.hero), .site-header { visibility: hidden !important } html { scrollbar-width: none !important }</style>")`);
await page.sleep(500);
await page.shot(process.argv[3] ?? "og-bg.png");
console.log(await page.evaluate(`JSON.stringify({ready: !!document.querySelector('.scene-stage[data-ready="true"]'), vis: document.visibilityState, y: scrollY, hash: location.hash})`));
await page.close();
