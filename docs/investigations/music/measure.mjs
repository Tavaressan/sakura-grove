// Mede requisições, bytes transferidos e cookies de uma página com embed, sem interação.
import { writeFileSync } from 'node:fs';
const [, , cdpPort, url, outPrefix, waitMs = '15000'] = process.argv;
const ver = await (await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).json();
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id; pending.set(i, { res, rej });
  ws.send(JSON.stringify({ id: i, method, params, sessionId }));
});
const reqs = new Map(); // requestId -> {url, bytes}
const sessions = new Set();
ws.addEventListener('message', async ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); if (m.error) p.rej(new Error(JSON.stringify(m.error))); else p.res(m.result); return; }
  const s = m.sessionId;
  if (m.method === 'Target.attachedToTarget') {
    const sid = m.params.sessionId; sessions.add(sid);
    send('Network.enable', {}, sid).catch(() => {});
    send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sid).catch(() => {});
    send('Runtime.runIfWaitingForDebugger', {}, sid).catch(() => {});
  }
  if (m.method === 'Network.requestWillBeSent') reqs.set(s + m.params.requestId, { url: m.params.request.url, bytes: 0, type: m.params.type });
  if (m.method === 'Network.loadingFinished') { const r = reqs.get(s + m.params.requestId); if (r) r.bytes = m.params.encodedDataLength; }
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
sessions.add(sessionId);
await send('Network.enable', {}, sessionId);
await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 640, height: 400, deviceScaleFactor: 1, mobile: false }, sessionId);
await send('Page.enable', {}, sessionId);
await send('Page.navigate', { url }, sessionId);
await new Promise(r => setTimeout(r, Number(waitMs)));
const shot = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
writeFileSync(`${outPrefix}.png`, Buffer.from(shot.data, 'base64'));
const { cookies } = await send('Storage.getCookies', {});
const list = [...reqs.values()];
const byHost = {};
for (const r of list) { let h; try { h = new URL(r.url).host; } catch { h = r.url.slice(0, 30); } byHost[h] ??= { n: 0, bytes: 0 }; byHost[h].n++; byHost[h].bytes += r.bytes; }
const out = { url, waitMs: Number(waitMs), requests: list.length, bytes: list.reduce((a, r) => a + r.bytes, 0), byHost,
  cookies: cookies.map(c => ({ domain: c.domain, name: c.name, expires: c.expires > 0 ? new Date(c.expires * 1000).toISOString().slice(0, 10) : 'session' })) };
writeFileSync(`${outPrefix}.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify({ requests: out.requests, bytes: out.bytes, cookies: out.cookies.length }));
ws.close(); process.exit(0);
