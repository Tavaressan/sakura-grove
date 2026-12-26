import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { TEXTS } from "../../../i18n/texts";
import { createElement, type FunctionComponent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as arrival from "../camera/arrival";
import * as waypoints from "../camera/waypoints";
import * as pointer from "../runtime/pointer";
import * as glide from "./glide";
import * as journeyProgress from "./journeyProgress";

const { DESTINATIONS, WAYPOINTS, scrolled } = waypoints;
const { nextStopAt, nextStopShows, previousStopAt, previousStopShows } = arrival;
const at = (id: string) => DESTINATIONS.find((d) => d.id === id)!.at;

test("from the opening, each press goes to the next stop, in order, to the horizon", () => {
  for (const reduced of [false, true]) {
    const visited = ["arrival"];
    for (let next; (next = nextStopAt(at(visited.at(-1)!), reduced)); ) {
      assert.equal(nextStopShows(at(visited.at(-1)!), reduced), true, visited.at(-1));
      visited.push(next);
    }
    assert.deepEqual(
      visited,
      DESTINATIONS.map((d) => d.id),
    );
    assert.equal(nextStopShows(at("horizon"), reduced), false);
  }
});

test("and the way back undoes it, from the horizon to the opening, where it is gone", () => {
  for (const reduced of [false, true]) {
    const visited = ["horizon"];
    for (let back; (back = previousStopAt(at(visited.at(-1)!), reduced)); ) {
      assert.equal(previousStopShows(at(visited.at(-1)!), reduced), true, visited.at(-1));
      visited.push(back);
    }
    assert.deepEqual(visited, DESTINATIONS.map((d) => d.id).reverse());
    assert.equal(previousStopShows(0, reduced), false);
  }
});

test("a scroll that lands a little off a stop still counts as that stop", () => {
  for (const [i, { id, at }] of DESTINATIONS.slice(0, -1).entries())
    for (const off of [-0.001, 0.001]) {
      const p = Math.max(0, at + off);
      assert.equal(nextStopAt(p, false), DESTINATIONS[i + 1].id, id);
      assert.equal(nextStopShows(p, false), true, id);
    }
});

test("between two stops the camera travels: nothing shows, and the next one is the one ahead", () => {
  for (let i = 0; i < WAYPOINTS.length - 1; i++) {
    const { at, hold } = WAYPOINTS[i];
    const next = WAYPOINTS[i + 1];
    for (const share of [0.3, 0.5, 0.7]) {
      const p = at + hold + (next.at - at - hold) * share;
      assert.equal(nextStopShows(p, false), false, `${share} of the way to ${next.id}`);
      assert.equal(nextStopAt(p, false), next.id);
    }
  }
});

test("the invitation leaves when the visitor scrolls, though the camera still rests", () => {
  for (const reduced of [false, true]) {
    assert.equal(nextStopShows(0, reduced), true);
    assert.equal(nextStopShows(scrolled(3), reduced), true, "not at a touch");
    assert.equal(nextStopShows(scrolled(15), reduced), false);
  }
});

// Node does not load .tsx: the component is transpiled here, and rendered as the build does.
const modules: Record<string, unknown> = {
  "../camera/arrival": arrival,
  "../camera/waypoints": waypoints,
  "../runtime/pointer": pointer,
  "./glide": glide,
  "./journeyProgress": journeyProgress,
  "@/i18n/LocaleProvider": { useTexts: () => TEXTS.en },
};
const load = createRequire(import.meta.url);
const { outputText } = ts.transpileModule(
  readFileSync(new URL("./NextStop.tsx", import.meta.url), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  },
);
const built = { exports: {} as { NextStop: FunctionComponent } };
new Function("require", "exports", outputText)(
  (id: string) => modules[id] ?? load(id),
  built.exports,
);
const html = renderToStaticMarkup(createElement(built.exports.NextStop));
const links = [...html.matchAll(/<a [^>]*>.*?<\/a>/g)].map(([a]) => ({
  a,
  href: a.match(/href="([^"]*)"/)?.[1],
  text: a.replace(/<[^>]*>/g, ""),
}));

test("in the page's HTML: the invitation (for a finger, until a mouse is known), a link to the first stop, which its name says", () => {
  const cue = links.find((l) => l.a.includes("data-opening"));
  assert.ok(cue);
  assert.equal(cue.href, "#grove");
  assert.equal(cue.text, "Swipe up to walk. Next: The grove");
  assert.match(cue.a, /<svg[^>]*aria-hidden="true"/);
});

test("on the way to the bird it only goes there: it does not open the conversation, as the menu does", () => {
  const read = (path: string) =>
    readFileSync(new URL(path, import.meta.url), "utf8");
  assert.match(read("./NextStop.tsx"), /e\.preventDefault\(\)/);
  assert.match(
    read("../../companion/Conversation.tsx"),
    /closest\('a\[href="#companion"\]'\);\s*if \(!link \|\| e\.defaultPrevented/,
  );
});

const css = readFileSync(
  new URL("../../../app/globals.css", import.meta.url),
  "utf8",
);

test("past the opening it is folded to its petal, and opens for the pointer and the focus", () => {
  assert.match(css, /\n\.next-stop-label \{[^}]*grid-template-columns: 0fr;/);
  assert.match(
    css,
    /\.next-stop:is\(\[data-opening="true"\], \[data-named="true"\], :focus-visible\) \.next-stop-label \{[^}]*1fr;/,
  );
  // Not on a touch screen, where a tap would leave it open.
  assert.match(
    css,
    /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.next-stop:hover \.next-stop-label \{[^}]*1fr;/,
  );
  // Nem em outra regra: depois do toque, o celular ainda diz que o ponteiro está em cima.
  const hovers = [...css.matchAll(/\.next-stop[^{};]*:hover[^{};]*\.next-stop-label/g)].map((m) => m.index);
  assert.equal(hovers.length, 2);
  for (const i of hovers)
    assert.match(css.slice(css.lastIndexOf("@media", i), i), /^@media \(hover: hover\) and \(pointer: fine\) \{/);
});

test("the way back is never hidden for the text of the constellations", () => {
  assert.doesNotMatch(css, /\.previous-stop[^{,]*\{\s*display: none;/);
});

test("without the scene, or without script, there is no walk to invite to", () => {
  assert.match(css, /html\[data-scene="static"\] \.next-stop \{\s*display: none;/);
});

test("the gesture moves only at the opening, and not paused nor with reduced motion", () => {
  const from = css.indexOf('html:not([data-motion="paused"]) .next-stop[data-opening="true"] {');
  assert.ok(from > 0);
  assert.match(
    css.slice(0, from),
    /@media \(prefers-reduced-motion: no-preference\) \{\s*$/,
  );
  const uses = [...css.matchAll(/animation: gesture-[a-z]+/g)].map((m) => m.index);
  assert.equal(uses.length, 3);
  const end = css.indexOf("@keyframes gesture-swipe");
  assert.ok(uses.every((i) => i > from && i < end));
});

test("a finger is held at the stops where the scene is, by the browser itself", () => {
  assert.match(css, /\n\.journey-stop \{[^}]*scroll-snap-align: start;\s*scroll-snap-stop: always;/);
  assert.match(
    css,
    /@media \(pointer: coarse\) \{\s*html\[data-stops="on"\]:not\(\[data-scene="static"\]\) \{\s*scroll-snap-type: y mandatory;/,
  );
});

test("the text keeps 4.5:1 over the brightest and the darkest view, on a 44 px target", () => {
  const rule = css.match(/\n\.next-stop \{([^}]*)\}/)?.[1] ?? "";
  assert.match(rule, /min-height: 2\.75rem/);
  assert.match(rule, /color: var\(--paper\)/);
  const back = rule.match(/background: rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/);
  assert.ok(back);
  const [r, g, b, alpha] = back.slice(1).map(Number);
  const luminance = (rgb: number[]) =>
    rgb
      .map((v) => v / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const paper = luminance([0xf6, 0xed, 0xe2]);
  for (const view of [255, 0]) {
    const behind = luminance([r, g, b].map((v) => v * alpha + view * (1 - alpha)));
    const ratio = (paper + 0.05) / (behind + 0.05);
    assert.ok(ratio >= 4.5, `${ratio.toFixed(1)}:1 over ${view}`);
  }
});
