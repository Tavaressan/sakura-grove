import assert from "node:assert/strict";
import { test } from "node:test";
import { BACK_CELL, fitInside, PRINT } from "./paperBacks";

// O verso dos papéis (#202): o que se imprime nele cabe na área, centrado, sem esticar.

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test("a square logo keeps its square, as wide as the area allows, centred", () => {
  const r = fitInside({ width: 100, height: 300 }, 1);
  assert.deepEqual(r, { x: 0, y: 100, width: 100, height: 100 });
});

test("a tall or a wide mark keeps its aspect and stays inside", () => {
  for (const aspect of [342 / 468, 157 / 152, 0.1, 5]) {
    const r = fitInside({ width: 100, height: 300 }, aspect);
    assert.ok(close(r.width / r.height, aspect), String(aspect));
    assert.ok(r.width <= 100 + 1e-9 && r.height <= 300 + 1e-9);
    assert.ok(close(r.x * 2 + r.width, 100) && close(r.y * 2 + r.height, 300));
  }
});

test("the printed area lies on the sheet, under its band", () => {
  assert.ok(PRINT.width > 0 && PRINT.width < 1);
  assert.ok(PRINT.top > 0.156, "over the band"); // the lower band ends at 0.156 (build_tanabata.py)
  assert.ok(PRINT.bottom < 1 && PRINT.bottom > PRINT.top);
});

test("a cell of the texture has the shape of the printed area: nothing stretches", () => {
  const area = (0.075 * PRINT.width) / (0.27 * (PRINT.bottom - PRINT.top));
  assert.ok(Math.abs(BACK_CELL.width / BACK_CELL.height - area) < 0.005);
});
