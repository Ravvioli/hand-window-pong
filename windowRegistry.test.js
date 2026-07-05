import assert from "node:assert/strict";
import { WindowRegistry } from "./windowRegistry.js";

globalThis.window = { addEventListener() {} };
globalThis.document = { addEventListener() {}, visibilityState: "visible" };
globalThis.localStorage = {
  getItem: () => null,
  setItem() {},
};

const registry = new WindowRegistry();
registry.windows = {
  a: { id: "a", visible: false, lastSeen: Date.now(), x: 0, y: 0, w: 300, h: 200 },
  b: { id: "b", visible: true, lastSeen: Date.now(), x: 0, y: 0, w: 300, h: 200 },
};

assert.equal(registry.aliveWindows().length, 1);
assert.equal(registry.hostId(), "b");
