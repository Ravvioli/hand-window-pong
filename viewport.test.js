import assert from "node:assert/strict";
import { viewportRect } from "./viewport.js";

globalThis.window = {
  screenX: 100,
  screenY: 50,
  outerWidth: 820,
  outerHeight: 700,
  innerWidth: 800,
  innerHeight: 600,
};

assert.deepEqual(viewportRect(), { x: 100, y: 50, w: 800, h: 600 });
