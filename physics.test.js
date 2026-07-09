import assert from "node:assert/strict";
import { Physics } from "./physics.js";

globalThis.window = { addEventListener() {} };
globalThis.performance = { now: () => 16 };
Math.random = () => 0;

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => store.get(key) || null,
  setItem: (key, value) => store.set(key, value),
};

const tick = (ball, rects, hand = null) => {
  const physics = new Physics();
  physics.ball = ball;
  return physics.tick(rects, 50, hand);
};

const touching = tick(
  { x: 90, y: 50, vx: 300, vy: 0, t: 0 },
  [
    { id: "a", x: 0, y: 0, w: 100, h: 100, lastSeen: Date.now() },
    { id: "b", x: 100, y: 0, w: 100, h: 100, lastSeen: Date.now() },
  ],
);
assert.equal(touching.x, 105);
assert.equal(Math.round(touching.vx), 299);

const gap = tick(
  { x: 90, y: 50, vx: 300, vy: 0, t: 0 },
  [
    { id: "a", x: 0, y: 0, w: 100, h: 100, lastSeen: Date.now() },
    { id: "b", x: 200, y: 0, w: 100, h: 100, lastSeen: Date.now() },
  ],
);
assert.equal(gap.x, 90);
assert.equal(Math.round(gap.vx), -275);

const edge = tick(
  { x: 90, y: 50, vx: 300, vy: 0, t: 0 },
  [{ id: "only", x: 0, y: 0, w: 100, h: 100, lastSeen: Date.now() }],
);
assert.equal(edge.x, 90);
assert.equal(Math.round(edge.vx), -275);

const reseeded = tick(
  { x: 490, y: 100, vx: 100, vy: 0, t: 0 },
  [{ id: "only", x: 0, y: 0, w: 300, h: 200, lastSeen: Date.now() }],
);
assert.equal(reseeded.x, 150);
assert.equal(reseeded.y, 100);

const physics = new Physics();
physics.ball = { x: 50, y: 50, vx: 0, vy: 0, t: 0 };
const grabbed = physics.tick(
  [{ id: "only", x: 0, y: 0, w: 300, h: 200, lastSeen: Date.now() }],
  50,
  { x: 120, y: 80, vx: 200, vy: -100, pinch: true, fresh: true },
);
assert.equal(grabbed.x, 120);
assert.equal(grabbed.y, 80);
assert.equal(grabbed.vx, 160);

const pulledByCachedHand = tick(
  { x: 50, y: 50, vx: 0, vy: 0, t: 0 },
  [{ id: "only", x: 0, y: 0, w: 300, h: 200, lastSeen: Date.now() }],
  { x: 120, y: 80, vx: 0, vy: 0, pinch: false, fresh: false },
);
assert.ok(pulledByCachedHand.vx > 0);

const capped = tick(
  { x: 150, y: 100, vx: 5000, vy: 0, t: 0 },
  [{ id: "only", x: 0, y: 0, w: 1000, h: 1000, lastSeen: Date.now() }],
);
assert.equal(Math.round(Math.hypot(capped.vx, capped.vy)), 1800);
