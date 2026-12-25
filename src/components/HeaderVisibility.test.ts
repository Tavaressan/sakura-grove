import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";
import { INK_LIGHT_FROM } from "./headerRule";
import * as headerRule from "./headerRule";
import * as headerHalo from "./headerHalo";
import * as interpolate from "./experience/camera/interpolate";
import * as timeOfDay from "./experience/scene/timeOfDay";
import * as journeyProgress from "./experience/scroll/journeyProgress";

// Node does not load .tsx: the component is transpiled here, and mounted on a page with
// only what it reads. The journey is the track, 12.2 screens tall, from the top.
const modules: Record<string, unknown> = {
  react: { useEffect: (effect: () => void) => effect() },
  "./headerRule": headerRule,
  "./headerHalo": headerHalo,
  "./experience/camera/interpolate": interpolate,
  "./experience/scene/timeOfDay": timeOfDay,
  "./experience/scroll/journeyProgress": journeyProgress,
};
const { outputText } = ts.transpileModule(
  readFileSync(new URL("./HeaderVisibility.tsx", import.meta.url), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
);

/** The track, and the document around it, of a page at a height and a scroll. */
const trackOf = (page: { innerHeight: number; scrollY: number }) => ({
  get offsetHeight() {
    return page.innerHeight * 12.2;
  },
  querySelector: () => ({ offsetHeight: page.innerHeight }),
  getBoundingClientRect: () => ({ top: -page.scrollY }),
});

class Page extends EventTarget {
  innerWidth = 1440;
  innerHeight = 900;
  scrollY = 0;
  dataset: Record<string, string> = {};
  matchMedia = () => Object.assign(new EventTarget(), { matches: false });

  constructor() {
    super();
    const track = trackOf(this);
    const documentElement = {
      dataset: this.dataset,
      get scrollHeight() {
        return track.offsetHeight;
      },
    };
    Object.assign(globalThis, {
      window: this,
      document: { documentElement, getElementById: () => track },
      getComputedStyle: () => ({ marginBottom: "0px" }),
    });
    const exports: { HeaderVisibility?: () => null } = {};
    new Function("require", "exports", outputText)(
      (id: string) => modules[id],
      exports,
    );
    exports.HeaderVisibility?.();
  }

  get end() {
    return this.innerHeight * 11.2;
  }
  scrollTo(to: number | { top: number }) {
    this.scrollY = typeof to === "number" ? to : to.top;
    this.dispatchEvent(new Event("scroll"));
  }
  resizeTo(height: number) {
    this.innerHeight = height;
    this.dispatchEvent(new Event("resize"));
  }
  get header() {
    return this.dataset.header ?? "visible";
  }
  get ink() {
    return this.dataset.headerInk ?? "light";
  }
}

test("the header hides on the way down and returns on the way up", () => {
  const page = new Page();
  page.scrollTo(600);
  assert.equal(page.header, "hidden");
  page.scrollTo(596);
  assert.equal(page.header, "hidden", "a small move keeps it");
  page.scrollTo(500);
  assert.equal(page.header, "visible");
});

test("the header returns at the end of the page, however short the last move is (#220)", () => {
  const page = new Page();
  page.scrollTo(page.end - 6);
  assert.equal(page.header, "hidden");
  page.scrollTo(page.end);
  assert.equal(page.header, "visible");
});

test("a change of the window's height keeps the view, and the ink that goes with it (#220)", () => {
  const page = new Page();
  // The first point of the journey under the light ink.
  let turn = 0;
  while (timeOfDay.skyTimeOfDay(turn) < INK_LIGHT_FROM) turn += 0.001;
  page.scrollTo((turn + 0.02) * page.end);
  assert.equal(page.ink, "light");
  // A shorter window has a shorter track: by the old measure this would be an earlier point.
  page.resizeTo(800);
  assert.equal(Math.round(page.scrollY), Math.round((turn + 0.02) * page.end));
  assert.equal(page.ink, "light");
});
