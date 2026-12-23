import fs from "fs";
const OUT=process.argv[2], PORT=9379;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tabs=await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`,{method:"PUT"})).json();
const ws=new WebSocket(tabs.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend={}; const reqs=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend[m.id]){pend[m.id](m.result);delete pend[m.id];}
 if(m.method==="Network.requestWillBeSent") reqs.set(m.params.requestId,{url:m.params.request.url,bytes:0});
 if(m.method==="Network.loadingFinished"&&reqs.get(m.params.requestId)) reqs.get(m.params.requestId).bytes=m.params.encodedDataLength;};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
const ev=async x=>(await send("Runtime.evaluate",{expression:x,returnByValue:true,awaitPromise:true})).result?.value;
const shot=async(n)=>{const r=await send("Page.captureScreenshot",{format:"jpeg",quality:70});fs.writeFileSync(`${OUT}/${n}.jpg`,Buffer.from(r.data,"base64"));};
await send("Network.enable");await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride",{width:1100,height:1400,deviceScaleFactor:1,mobile:false});
const url="http://127.0.0.1:3179/projects/cafey/";
const sum=()=>{const a=[...reqs.values()];const li=a.filter(r=>/linkedin|licdn/.test(r.url));return {all:a.length,allBytes:a.reduce((s,r)=>s+r.bytes,0),li:li.length,liBytes:li.reduce((s,r)=>s+r.bytes,0),liHosts:[...new Set(li.map(r=>new URL(r.url).host))]};};
const res={};
// 1 sem JS
await send("Emulation.setScriptExecutionDisabled",{value:true});
await send("Page.navigate",{url}); await sleep(2500);
res.noScript={...sum(),text:await ev(`document.querySelector('.post-embed')?.innerText`),buttons:await ev(`document.querySelectorAll('.post-embed button').length`)};
await shot("1-no-script");
await send("Emulation.setScriptExecutionDisabled",{value:false});
// 2 placeholder
reqs.clear();
await send("Page.navigate",{url}); await sleep(3000);
res.visible=await ev(`document.visibilityState`);
await ev(`document.querySelector('.post-embed').scrollIntoView({block:'center'})`);await sleep(500);
res.placeholder={...sum(),buttons:await ev(`document.querySelectorAll('.post-embed button').length`),cookies:(await send("Network.getAllCookies")).cookies.length};
await shot("2-placeholder");
// 3 clique
const before=sum();
await ev(`document.querySelector('.post-embed button').focus()`);
res.focusOk=await ev(`document.activeElement.tagName`);
await ev(`document.querySelector('.post-embed button').click()`); await sleep(7000);
await ev(`document.querySelector('.post-embed').scrollIntoView({block:'start'})`);await sleep(800);
res.loaded={...sum(),cookies:(await send("Network.getAllCookies")).cookies.map(c=>c.domain+" "+c.name)};
res.before=before;
res.requests=[...reqs.values()].filter(r=>/linkedin|licdn/.test(r.url)).map(r=>r.url.slice(0,110)+" "+r.bytes);
await shot("3-loaded");
fs.writeFileSync(`${OUT}/measurements.json`,JSON.stringify(res,null,1));
await fetch(`http://127.0.0.1:${PORT}/json/close/${tabs.id}`);
console.log(JSON.stringify(res,null,1));process.exit(0);
