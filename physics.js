const BALL_KEY = "pong:ball";
const RADIUS = 8;
const COUNT = 18;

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
    vx: Math.cos(angle) * 420,
    vy: Math.sin(angle) * 420,
    t: performance.now(),
  };
};

const seedState = (rects, now) => ({
  particles: Array.from({ length: COUNT }, () => seedBall(rects)),
  hand: null,
  t: now,
});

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
    this.ball ||= readJson(BALL_KEY, null) || seedState(rects, now);
    if (!this.ball.particles) this.ball = { particles: [this.ball], hand: null, t: this.ball.t };

    const dt = Math.min((now - this.ball.t) / 1000, 0.05);
    const particles = this.ball.particles.map((particle) => {
      let { x, y, vx, vy } = particle;

      if (hand?.fresh) {
        const dx = hand.x - x;
        const dy = hand.y - y;
        const d2 = Math.max(dx * dx + dy * dy, 900);
        const pull = (hand.pinch ? 260000 : 85000) / d2;
        vx += dx * pull * dt;
        vy += dy * pull * dt;
        if (hand.pinch && Math.random() < 0.035) {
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

      const next = { x: nx, y: ny, vx, vy, t: now };
      return !Number.isFinite(next.x) ||
        !Number.isFinite(next.y) ||
        !coveredAt(rects, next.x, next.y)
        ? seedBall(rects)
        : next;
    });

    this.ball = { particles, hand, t: now };
    if (now - this.lastWrite > 16) {
      localStorage.setItem(BALL_KEY, JSON.stringify(this.ball));
      this.lastWrite = now;
    }
    return this.ball;
  }
}
