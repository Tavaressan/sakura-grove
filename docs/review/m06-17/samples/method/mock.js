// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- capture.mjs calls it
(opts) => {
  // Mock of #176's sound control and the music card, for samples only.
  const { control, open, player, on } = opts;
  const css = `
  .mock-tools{display:flex;align-items:center;gap:.35rem}
  .mock-control{display:inline-flex;align-items:center;justify-content:center;width:2.75rem;height:2.75rem;border:0;border-radius:999px;background:none;color:inherit;padding:0;cursor:pointer}
  .mock-control svg{fill:none;stroke:currentcolor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
  html[data-header-ink="dark"]:not([data-scene="static"]) .site-header .mock-control{color:var(--night)}
  .mock-control.float{position:fixed;right:1rem;bottom:1rem;z-index:12;background:rgb(23 26 23 / .72);color:var(--paper);border:1px solid rgb(246 237 226 / .25)}
  .mock-pop{position:absolute;top:calc(100% + .5rem);right:0;width:min(17.5rem,calc(100vw - 2rem));padding:.85rem 1rem;border:1px solid rgb(246 237 226 / .25);border-radius:1rem;background:rgb(23 26 23 / .94);color:var(--paper);font-size:.9rem;z-index:12}
  .mock-pop.float{position:fixed;top:auto;bottom:4.25rem;right:1rem}
  .mock-pop .row{display:flex;align-items:center;justify-content:space-between;gap:.75rem;min-height:2.75rem}
  .mock-pop .switch{min-height:2.25rem;padding:0 .9rem;border-radius:999px;background:var(--paper);color:var(--bark);font-weight:600;font-size:.85rem;display:inline-flex;align-items:center}
  .mock-pop label{flex:0 0 5.2rem}
  .mock-pop input[type=range]{flex:1;accent-color:#dba3ae;min-width:0}
  .mock-pop hr{border:0;border-top:1px solid rgb(246 237 226 / .2);margin:.5rem 0}
  .mock-pop .music b{display:block;font-family:var(--font-display);font-size:1.15rem;font-weight:600;line-height:1.2}
  .mock-pop .music small{opacity:.75}
  .mock-pop .play{margin-top:.5rem;min-height:2.5rem;padding:0 1rem;border-radius:999px;border:1px solid rgb(246 237 226 / .5);display:inline-flex;align-items:center;font-size:.85rem}
  .site-menu nav .mock-pop{position:static;width:auto;border:0;border-top:1px solid rgb(246 237 226 / .2);border-radius:0;background:none;padding:.5rem 1rem 0;margin-top:.25rem}
  .mock-player{position:fixed;z-index:12;background:rgb(23 26 23 / .96);color:var(--paper);border:1px solid rgb(246 237 226 / .25);border-radius:.75rem;overflow:hidden;box-shadow:0 .25rem 1.5rem rgb(23 26 23 / .35)}
  .mock-player .bar{display:flex;align-items:center;gap:.5rem;min-height:2.75rem;padding-left:.75rem;font-size:.8rem}
  .mock-player .bar span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mock-player .bar i{width:2.75rem;height:2.75rem;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:1.2rem}
  .mock-player .yt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.4rem;background:#0f0f0f;color:#aaa;font-size:.7rem;text-align:center}
  .mock-player .yt em{width:3.4rem;height:2.4rem;border-radius:.6rem;background:#f00;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-style:normal;font-size:1.1rem}
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.append(st);
  const phone = innerWidth < 600;
  const icon = (sound) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/>${sound ? '<path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
  const pop = (cls) => `<div class="mock-pop ${cls}">
    <div class="row"><strong>Sound</strong><span class="switch">${on ? "On" : "Off"}</span></div>
    <div class="row"><label>Ambience</label><input type="range" value="60"></div>
    <div class="row"><label>Effects</label><input type="range" value="40"></div>
    <hr><div class="music"><small>Music · YouTube</small><b>Merry Christmas Mr.&nbsp;Lawrence</b><small>Ryuichi Sakamoto</small><br><span class="play">▶ Play the video</span></div></div>`;
  const menu = document.querySelector(".site-menu");
  if (control === "header") {
    const tools = document.createElement("div");
    tools.className = "mock-tools";
    tools.style.position = "relative";
    menu.before(tools);
    tools.innerHTML = `<button class="mock-control" type="button">${icon(on)}</button>`;
    tools.append(menu);
    if (open) tools.insertAdjacentHTML("beforeend", pop(""));
  } else if (control === "menu") {
    if (open) {
      menu.open = true;
      menu.querySelector("nav").insertAdjacentHTML("beforeend", pop(""));
    }
  } else if (control === "float") {
    document.body.insertAdjacentHTML("beforeend", `<button class="mock-control float" type="button">${icon(on)}</button>`);
    if (open) document.body.insertAdjacentHTML("beforeend", pop("float"));
  }
  if (player) {
    const w = phone ? 200 : 356;
    const yt = (ww, hh) => `<div class="yt" style="width:${ww};height:${hh}px"><em>▶</em>YouTube player<br>(youtube-nocookie) ${typeof ww === "number" ? ww : "full width"}×${hh}</div>`;
    const card = document.createElement("div");
    card.className = "mock-player";
    let place = "";
    if (player === "bottom-right") place = `right:1rem;bottom:1rem;width:${w + 2}px`;
    if (player === "top-right") place = `right:1rem;top:4.5rem;width:${w + 2}px`;
    if (player === "bottom-left") place = phone ? "left:0;right:0;bottom:0;border-radius:.75rem .75rem 0 0" : `left:1rem;bottom:1rem;width:${w + 2}px`;
    card.style.cssText = place;
    const full = player === "bottom-left" && phone;
    card.innerHTML = `<div class="bar"><span>Merry Christmas Mr. Lawrence · Ryuichi Sakamoto</span><i>×</i></div>${yt(full ? "100%" : w, 200).replace(`width:${w}`, `width:${w}px`)}`;
    document.body.append(card);
  }
}
