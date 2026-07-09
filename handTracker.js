import { viewportRect } from "./viewport.js";

const TASKS_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task";
const DETECT_MS = 50;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class HandTracker {
  constructor() {
    this.video = document.createElement("video");
    this.video.muted = true;
    this.video.playsInline = true;
    this.last = null;
    this.lastDetect = 0;
    this.state = null;
    this.error = null;
  }

  async start() {
    if (this.ready || this.loading) return;
    this.loading = true;
    try {
      const { FilesetResolver, HandLandmarker } = await import(`${TASKS_URL}/vision_bundle.mjs`);
      const vision = await FilesetResolver.forVisionTasks(`${TASKS_URL}/wasm`);
      this.detector = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL },
        runningMode: "VIDEO",
        numHands: 1,
      });
      this.video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true });
      await this.video.play();
      this.ready = true;
    } catch (error) {
      this.error = error.message;
      console.warn("hand tracking unavailable", error);
    } finally {
      this.loading = false;
    }
  }

  update(active, now) {
    if (!active) return null;
    if (this.error) return null;
    if (!this.ready) {
      this.start();
      return this.state;
    }
    if (!this.ready || this.video.readyState < 2) return this.state;
    if (now - this.lastDetect < DETECT_MS) return this.state && { ...this.state, fresh: false };
    this.lastDetect = now;

    let result;
    try {
      result = this.detector.detectForVideo(this.video, now);
    } catch (error) {
      this.error = error.message;
      console.warn("hand tracking stopped", error);
      return null;
    }
    const hand = result.landmarks?.[0];
    if (!hand) {
      this.state = null;
      return null;
    }

    const viewport = viewportRect();
    const tip = hand[8];
    const thumb = hand[4];
    const landmarks = hand.map((point) => ({
      x: Math.round(viewport.x + (1 - point.x) * viewport.w),
      y: Math.round(viewport.y + point.y * viewport.h),
    }));
    const x = landmarks[8].x;
    const y = landmarks[8].y;
    const pinch = dist(tip, thumb) < 0.055;
    const last = this.last;

    this.state = {
      x,
      y,
      vx: last ? (x - last.x) / Math.max((now - last.t) / 1000, 0.016) : 0,
      vy: last ? (y - last.y) / Math.max((now - last.t) / 1000, 0.016) : 0,
      landmarks,
      pinch,
      fresh: true,
      t: now,
    };
    this.last = this.state;
    return this.state;
  }
}
