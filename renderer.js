import { viewportRect } from "./viewport.js";

const TRAIL = 72;
const HAND_LINES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [0, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [0, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [5, 9],
  [9, 13],
  [13, 17],
];

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.points = [];
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  draw(state, now) {
    const ctx = this.ctx;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.strokeRect(0.5, 0.5, window.innerWidth - 1, window.innerHeight - 1);

    if (!state) return;

    const viewport = viewportRect();
    const ball = state.particles?.[0] || state;
    const p = { x: ball.x - viewport.x, y: ball.y - viewport.y, hue: now / 28 };
    const last = this.points.at(-1);
    if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 0.5) this.points.push(p);
    this.points = this.points.slice(-TRAIL);

    ctx.globalCompositeOperation = "lighter";
    this.points.forEach((point, i) => {
      const age = i / Math.max(this.points.length - 1, 1);
      const ease = 1 - Math.pow(1 - age, 3);
      const r = 1 + ease * 13;
      const a = ease * ease;
      const color = `hsla(${(point.hue + i * 4) % 360},100%,60%,${a})`;
      ctx.fillStyle = color;
      ctx.shadowBlur = i > this.points.length - 5 ? 20 : 0;
      ctx.shadowColor = color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, r, 0, Math.PI * 2);
      ctx.fill();
    });

    if (state.hand) {
      const landmarks = state.hand.landmarks?.map((point) => ({
        x: point.x - viewport.x,
        y: point.y - viewport.y,
      }));
      const hand = { x: state.hand.x - viewport.x, y: state.hand.y - viewport.y };
      ctx.strokeStyle = state.hand.pinch ? "rgba(255,255,255,0.95)" : "rgba(0,255,255,0.75)";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 24;
      ctx.shadowColor = state.hand.pinch ? "#fff" : "#00ffff";
      if (landmarks?.length === 21) {
        ctx.beginPath();
        for (const [a, b] of HAND_LINES) {
          ctx.moveTo(landmarks[a].x, landmarks[a].y);
          ctx.lineTo(landmarks[b].x, landmarks[b].y);
        }
        ctx.stroke();

        ctx.fillStyle = state.hand.pinch ? "rgba(255,255,255,0.95)" : "rgba(0,255,255,0.75)";
        for (const point of landmarks) {
          ctx.beginPath();
          ctx.arc(point.x, point.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, state.hand.pinch ? 42 : 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
