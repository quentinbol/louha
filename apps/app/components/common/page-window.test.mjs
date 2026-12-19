import assert from "node:assert/strict";
import { test } from "node:test";
import { pageWindow } from "./page-window.ts";

test("pageWindow", () => {
  assert.deepEqual(pageWindow(1, 1), [1]);
  assert.deepEqual(pageWindow(1, 4), [1, 2, "…", 4]);
  assert.deepEqual(pageWindow(3, 4), [1, 2, 3, 4]);
  assert.deepEqual(pageWindow(5, 10), [1, "…", 4, 5, 6, "…", 10]);
  assert.deepEqual(pageWindow(10, 10), [1, "…", 9, 10]);
});
