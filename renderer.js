import { viewportRect } from "./viewport.js";

const TRAIL = 360;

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
    const particles = state.particles || [state];
    this.points.push(
      ...particles.map((ball, i) => ({
        x: ball.x - viewport.x,
        y: ball.y - viewport.y,
        hue: now / 28 + i * 18,
      })),
    );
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
      const hand = { x: state.hand.x - viewport.x, y: state.hand.y - viewport.y };
      ctx.strokeStyle = state.hand.pinch ? "rgba(255,255,255,0.95)" : "rgba(0,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 24;
      ctx.shadowColor = state.hand.pinch ? "#fff" : "#00ffff";
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, state.hand.pinch ? 42 : 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    for (const ball of particles) {
      ctx.beginPath();
      ctx.arc(ball.x - viewport.x, ball.y - viewport.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
