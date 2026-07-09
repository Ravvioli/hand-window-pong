const BALL_KEY = "pong:ball";
const RADIUS = 8;
const WRITE_MS = 33;
const BASE_SPEED = 720;
const MAX_SPEED = 1800;

const readJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
};

const coveredAt = (rects, x, y) =>
  rects.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);

const seedBall = (rects) => {
  const b = rects[0];
  const angle = Math.random() * Math.PI * 2;
  return {
    x: b.x + b.w / 2,
    y: b.y + b.h / 2,
    vx: Math.cos(angle) * BASE_SPEED,
    vy: Math.sin(angle) * BASE_SPEED,
    t: performance.now(),
  };
};

export class Physics {
  constructor() {
    this.ball = null;
    this.lastWrite = 0;
    window.addEventListener("storage", (event) => {
      if (event.key === BALL_KEY) this.ball = readJson(BALL_KEY, this.ball);
    });
  }

  currentBall() {
    this.ball ||= readJson(BALL_KEY, null);
    return this.ball;
  }

  tick(rects, now, hand = null) {
    if (!rects.length) return null;
    this.ball ||= readJson(BALL_KEY, null) || seedBall(rects);
    if (this.ball.particles) this.ball = this.ball.particles[0] || seedBall(rects);

    const dt = Math.min((now - this.ball.t) / 1000, 0.05);
    let { x, y, vx, vy } = this.ball;

    if (hand) {
      if (hand.pinch && coveredAt(rects, hand.x, hand.y)) {
        const next = { x: hand.x, y: hand.y, vx: hand.vx * 0.8, vy: hand.vy * 0.8, hand, t: now };
        this.ball = next;
        if (now - this.lastWrite > WRITE_MS) {
          localStorage.setItem(BALL_KEY, JSON.stringify(this.ball));
          this.lastWrite = now;
        }
        return this.ball;
      }

      const dx = hand.x - x;
      const dy = hand.y - y;
      const d2 = Math.max(dx * dx + dy * dy, 900);
      const pull = (hand.pinch ? 260000 : 85000) / d2;
      vx += dx * pull * dt;
      vy += dy * pull * dt;
      if (hand.pinch) {
        vx += hand.vx * 0.35;
        vy += hand.vy * 0.35;
      }
    }

    let nx = x + vx * dt;
    if (vx !== 0) {
      const edgeX = vx > 0 ? nx + RADIUS : nx - RADIUS;
      if (!coveredAt(rects, edgeX, y)) {
        nx = x;
        vx = -vx * 0.92;
      }
    }

    let ny = y + vy * dt;
    if (vy !== 0) {
      const edgeY = vy > 0 ? ny + RADIUS : ny - RADIUS;
      if (!coveredAt(rects, nx, edgeY)) {
        ny = y;
        vy = -vy * 0.92;
      }
    }

    vx *= 0.996;
    vy *= 0.996;
    const speed = Math.hypot(vx, vy);
    if (speed > MAX_SPEED) {
      vx = (vx / speed) * MAX_SPEED;
      vy = (vy / speed) * MAX_SPEED;
    }

    let next = { x: nx, y: ny, vx, vy, hand, t: now };
    if (
      !Number.isFinite(next.x) ||
      !Number.isFinite(next.y) ||
      !coveredAt(rects, next.x, next.y)
    ) {
      next = { ...seedBall(rects), hand };
    }

    this.ball = next;
    if (now - this.lastWrite > WRITE_MS) {
      localStorage.setItem(BALL_KEY, JSON.stringify(this.ball));
      this.lastWrite = now;
    }
    return this.ball;
  }
}
