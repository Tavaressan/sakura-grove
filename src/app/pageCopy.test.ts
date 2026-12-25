import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { SITE_URL } from "../basePath";
import { TEXTS } from "../i18n/texts";

const { en } = TEXTS;

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const page = read("./Home.tsx");
const layout = read("./Shell.tsx");
const css = read("./globals.css");
const wishes = read("../components/experience/wishes/Wishes.tsx");
const tanabata = read("../components/experience/scene/Tanabata.tsx");

const section = (pattern: RegExp) => {
  const found = page.match(pattern);
  assert.ok(found, String(pattern));
  return found[0];
};

test("the opening: the name, one line of work, the work and the résumé", () => {
  const hero = section(/<section className="hero-copy"[\s\S]*?<\/section>/);
  assert.doesNotMatch(page, /Portfolio · Sakura Grove|className="eyebrow"/);
  assert.match(hero, /<h1 id="hero-title">Vitor Tavares<\/h1>/);
  assert.match(hero, /\{hero\.lede\}/);
  assert.equal(
    en.hero.lede.replaceAll("\u00a0", " "),
    "I build for the web, from front end to back end, along with connected devices and applied AI. Software engineer in São Paulo.",
  );
  assert.match(hero, /className="button" href="#wishes">\s*\{hero\.work\}\s*</);
  assert.equal(en.hero.work, "See the work");
  assert.match(hero, /resumePath\(locale\)\)\}>\s*\{hero\.resume\}\s*</);
  assert.equal(en.hero.resume, "Résumé (PDF)");
});

test("the opening's links take the pointer, and leave with the copy", () => {
  const actions = css.match(
    /html:not\(\[data-scene="static"\]\) \.hero-actions \{([^}]*)\}/,
  );
  assert.ok(actions, "a rule for the actions where the copy is fixed");
  assert.match(actions[1], /pointer-events:\s*auto/);
  assert.match(actions[1], /animation-timeline:\s*scroll\(root/);
  const keyframes = css.match(/@keyframes hero-actions-leave \{([^]*?)\n\}/);
  assert.ok(keyframes);
  assert.match(keyframes[1], /visibility:\s*hidden/);
});

test("the faces are served by the site itself, Latin only", () => {
  assert.match(layout, /from "next\/font\/google"/);
  assert.match(
    layout,
    /Cormorant_Garamond\(\{[^}]*subsets: \["latin"\][^}]*\}/,
  );
  assert.match(layout, /weight: \["500", "600"\]/);
  assert.match(layout, /Inter\(\{[^}]*subsets: \["latin"\][^}]*\}/);
  assert.match(css, /--font-display: var\(--font-cormorant\)/);
  assert.match(css, /--font-body: var\(--font-inter\)/);
});

test("each paper's name is for screen readers; the card shows it when a paper is pointed at", () => {
  assert.match(page, /"portfolio-gisele": "Gisele Tavares"/);
  const hung = css.match(
    /html\[data-papers="hung"\]:has\(\.scene-stage\[data-ready="true"\]\) \{[\s\S]*?\n  \.wish-paper \{([^}]*)\}/,
  );
  assert.ok(hung);
  assert.match(hung[1], /text-indent:\s*100vw/);
  assert.doesNotMatch(hung[1], /writing-mode/);
  assert.doesNotMatch(css, /\.wish::before/);
});

test("the card names the projects and says what to do", () => {
  assert.match(page, /title=\{wishes\.title\(PROJECTS\.length\)\}/);
  assert.equal(en.wishes.title(5), "Five projects");
  assert.match(wishes, /<Invitation text=\{texts\.invitation\} \/>/);
  assert.equal(
    en.wishes.invitation.plain,
    "Open one to see how it was built.",
  );
  // Not before the camera reaches the papers.
  assert.match(
    tanabata,
    /hasArrived\("wishes", progress\) && restsAt\("wishes", progress\)/,
  );
});

test("the Horizon: an invitation, two buttons, two links, the credit apart", () => {
  const horizon = section(/<section[^>]*id="horizon"[\s\S]*?<\/section>/);
  assert.match(
    horizon,
    /<h2 id="horizon-title">\s*\{horizon\.title\}\s*<\/h2>/,
  );
  assert.equal(
    en.horizon.title,
    "If something here caught your eye, write to me.",
  );
  assert.doesNotMatch(horizon, /This is a prototype/);
  assert.match(horizon, /BUTTONS\.includes\(l\.id\) \? "button" : undefined/);
  assert.match(page, /const BUTTONS[^;]*\["email", "resume"\]/);
  assert.match(horizon, /className="horizon-credit"/);
});

test("the link preview: title, description, a 1200×630 image, under the base path", () => {
  assert.equal(en.site.title, "Vitor Tavares · Software engineer");
  assert.equal(
    en.site.description,
    "I build for the web, from front end to back end, along with connected devices and applied AI. Software engineer in São Paulo.",
  );
  assert.match(layout, /= TEXTS\[locale\]\.site;/);
  assert.match(layout, /\n\s*title,\s*description,/);
  assert.match(layout, /metadataBase: new URL\(SITE_URL\)/);
  assert.match(SITE_URL, /^https:\/\/.+\/$/, "whole, with the base path");
  assert.match(layout, /width: 1200,\s*height: 630/);
  assert.match(layout, /card: "summary_large_image"/);
  const image = layout.match(/url: "\/([^"]+\.(?:png|jpg))"/);
  assert.ok(image, "the image's path");
  const file = new URL(`../../public/${image[1]}`, import.meta.url);
  assert.ok(existsSync(file), `public/${image[1]}`);
  // PNG: the size is in the IHDR chunk; JPEG is not expected.
  const bytes = readFileSync(file);
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
});
