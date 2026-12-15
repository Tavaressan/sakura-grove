import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isToolLit,
  pointedTool,
  selectedTool,
  setPointedTool,
  setSelectedTool,
} from "./selectedTool";

test("a star shines while its tool is pointed at or selected", () => {
  setSelectedTool(null);
  setPointedTool(null);
  assert.equal(isToolLit("rust"), false);

  setPointedTool("rust");
  assert.equal(pointedTool(), "rust");
  assert.equal(isToolLit("rust"), true);
  // Pointing is not selecting: the reflection (#82) follows the selection only.
  assert.equal(selectedTool(), null);

  setSelectedTool("java");
  setPointedTool(null);
  assert.equal(isToolLit("rust"), false);
  assert.equal(isToolLit("java"), true);
  setSelectedTool(null);
});
