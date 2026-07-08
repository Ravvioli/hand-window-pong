import { WindowRegistry } from "./windowRegistry.js";
import { Physics } from "./physics.js";
import { Renderer } from "./renderer.js";
import { HandTracker } from "./handTracker.js";

const registry = new WindowRegistry();
const physics = new Physics();
const renderer = new Renderer(document.querySelector("#game"));
const handTracker = new HandTracker();

registry.start();

function frame(now) {
  const windows = registry.aliveWindows();
  const hand = registry.isHost() ? handTracker.update(true, now) : null;
  const state = registry.isHost() ? physics.tick(windows, now, hand) : physics.currentBall();
  renderer.draw(state, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
