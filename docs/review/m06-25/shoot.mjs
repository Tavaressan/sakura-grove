// Capturas da página de projeto e custo de bytes da primeira visita.
// Uso: node shoot.mjs <rótulo> <dir de saída> [slug]
// Requer Brave em CDP 9399 e o out/ servido em 3199.
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";

const PORT = 9399;
const BASE = "http://127.0.0.1:3199";
const [label, outDir, slug = "cafey"] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

async function open({ width, height, mobile }) {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const finished = new Map();
  const types = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === "Network.responseReceived") {
      types.set(msg.params.requestId, { type: msg.params.type, url: msg.params.response.url });
    } else if (msg.method === "Network.loadingFinished") {
      finished.set(msg.params.requestId, msg.params.encodedDataLength);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  await send("Page.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Runtime.enable");
  await send("Emulation.setScrollbarsHidden", { hidden: true });
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Página inteira costurada por rolagem: sem redimensionar a viewport, as
  // unidades svh ficam as da tela real.
  const shot = async (path, full) => {
    if (!full) {
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(path, Buffer.from(data, "base64"));
      return;
    }
    const total = await evaluate("document.documentElement.scrollHeight");
    const parts = [];
    for (let y = 0, k = 0; y < total; y += height, k++) {
      const top = Math.min(y, total - height);
      await evaluate(`(document.documentElement.style.scrollBehavior = 'auto', window.scrollTo(0, ${top}), true)`);
      await sleep(250);
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      const part = `${path}.part${k}.png`;
      writeFileSync(part, Buffer.from(data, "base64"));
      // A última parte se sobrepõe à anterior: corta o que já foi capturado.
      const skip = y - top;
      if (skip > 0) execFileSync("magick", [part, "-crop", `${width}x${height - skip}+0+${skip}`, "+repage", part]);
      parts.push(part);
    }
    execFileSync("magick", [...parts, "-append", "+repage", path]);
    for (const part of parts) rmSync(part);
    await evaluate("(window.scrollTo(0, 0), true)");
  };
  const bytes = () => {
    const by = {};
    let total = 0;
    for (const [rid, len] of finished) {
      const t = types.get(rid)?.type ?? "Other";
      by[t] = (by[t] ?? 0) + len;
      total += len;
    }
    return { total, by, requests: finished.size, urls: [...types.values()].map((t) => t.url) };
  };
  const close = async () => {
    await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`);
    ws.close();
  };
  return { send, evaluate, sleep, shot, bytes, close };
}

const VIEWS = [
  { name: "1440x900", width: 1440, height: 900, mobile: false },
  { name: "390x844", width: 390, height: 844, mobile: true },
  { name: "360x640", width: 360, height: 640, mobile: true },
];

const report = {};
for (const v of VIEWS) {
  const p = await open(v);
  await p.send("Page.navigate", { url: `${BASE}/projects/${slug}/` });
  const start = Date.now();
  while (!(await p.evaluate("document.readyState === 'complete'"))) await p.sleep(100);
  await p.evaluate("document.fonts.ready.then(() => true)");
  await p.sleep(1500);
  // Primeira visita: só o que carrega sem rolar.
  report[v.name] = { ...p.bytes(), visible: await p.evaluate("document.visibilityState"), ms: Date.now() - start };
  await p.shot(`${outDir}/${slug}-${label}-${v.name}-fold.png`, false);
  // Página inteira: imagens lazy carregam com a página alta.
  await p.evaluate("Promise.all([...document.images].map(i => (i.loading = 'eager', i.decode().catch(() => {})))).then(() => true)");
  await p.sleep(800);
  await p.shot(`${outDir}/${slug}-${label}-${v.name}-full.png`, true);
  await p.close();
}
writeFileSync(`${outDir}/${slug}-${label}-bytes.json`, JSON.stringify(report, null, 2));
for (const [k, r] of Object.entries(report)) {
  console.log(k, r.visible, "total", r.total, JSON.stringify(r.by), "requests", r.requests);
}
