import { rand, clamp, TAU } from './utils.js';
import { drawNebula, drawPlanet } from './sprites.js';

/**
 * Layered deep-space backdrop: gradient, nebulae, three parallax star fields,
 * distant planets and occasional shooting stars.
 */
export class Background {
  constructor() {
    this.layers = [];
    this.shooting = [];
    this.grad = null;
    this.gradW = 0;
    this.gradH = 0;
    this.shootTimer = 3;
  }

  resize(W, H) {
    const defs = [
      { count: Math.round((W * H) / 14000), speed: 12, size: 1.2, alpha: 0.5 },
      { count: Math.round((W * H) / 26000), speed: 34, size: 1.8, alpha: 0.75 },
      { count: Math.round((W * H) / 48000), speed: 72, size: 2.6, alpha: 0.95 },
    ];
    this.layers = defs.map((def) => ({
      ...def,
      items: Array.from({ length: Math.max(30, def.count) }, () => ({
        x: Math.random(),
        y: Math.random(),
        tw: rand(0, TAU),
        hue: Math.random(),
      })),
    }));
    this.grad = null;
  }

  update(dt, factor, t, allowShooting = true) {
    const W = this._w || 1;
    for (const layer of this.layers) {
      for (const st of layer.items) {
        st.x -= (layer.speed * factor * dt) / W;
        if (st.x < -0.01) {
          st.x += 1.01;
          st.y = Math.random();
          st.tw = rand(0, TAU);
        }
      }
    }
    this.shootTimer -= dt;
    if (allowShooting && this.shootTimer <= 0) {
      this.shootTimer = rand(4, 11);
      const fromLeft = Math.random() < 0.5;
      this.shooting.push({
        x: fromLeft ? rand(-0.1, 0.3) : rand(0.7, 1.05),
        y: rand(0.05, 0.4),
        vx: (fromLeft ? 1 : -1) * rand(0.35, 0.6),
        vy: rand(0.12, 0.26),
        life: 1.1,
        max: 1.1,
      });
    }
    for (let i = this.shooting.length - 1; i >= 0; i -= 1) {
      const s = this.shooting[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life <= 0) this.shooting.splice(i, 1);
    }
  }

  draw(ctx, W, H, t, opts = {}) {
    this._w = W;
    this._h = H;

    if (!this.grad || this.gradW !== W || this.gradH !== H) {
      const g = ctx.createLinearGradient(0, 0, W * 0.35, H);
      g.addColorStop(0, '#040814');
      g.addColorStop(0.38, '#071026');
      g.addColorStop(0.72, '#0a0c24');
      g.addColorStop(1, '#100820');
      this.grad = g;
      this.gradW = W;
      this.gradH = H;
    }
    ctx.fillStyle = this.grad;
    ctx.fillRect(0, 0, W, H);

    // nebula clouds
    const drift = Math.sin(t * 0.045) * W * 0.03;
    drawNebula(ctx, W * 0.24 + drift, H * 0.34, Math.max(W, H) * 0.95, opts.nebula ?? 0.42, 0);
    drawNebula(ctx, W * 0.84 - drift * 0.6, H * 0.72, Math.max(W, H) * 0.82, (opts.nebula ?? 0.42) * 0.75, 1);
    drawNebula(ctx, W * 0.6 + drift, H * 0.08, Math.max(W, H) * 0.55, (opts.nebula ?? 0.42) * 0.5, 0);

    // stars
    const boost = opts.boost || 0;
    for (const layer of this.layers) {
      for (const st of layer.items) {
        const twinkle = 0.55 + 0.45 * Math.sin(t * 2.1 + st.tw);
        ctx.globalAlpha = layer.alpha * twinkle;
        ctx.fillStyle =
          st.hue > 0.94 ? '#ffd9c2' : st.hue > 0.86 ? '#c9b4ff' : st.hue > 0.7 ? '#a8e4ff' : '#e8f6ff';
        const x = st.x * W;
        const y = st.y * H;
        if (boost > 0.1) {
          const len = 6 + boost * 34 * (layer.speed / 60);
          ctx.fillRect(x, y, len, layer.size);
        } else {
          const sz = layer.size;
          ctx.fillRect(x, y, sz, sz);
        }
      }
    }
    ctx.globalAlpha = 1;

    // distant planets
    if (opts.mars != null) {
      const p = clamp(opts.mars, 0, 1);
      const r = (1 - p * 0.85) * Math.max(W, H) * 0.42;
      drawPlanet(ctx, -W * 0.12 - p * W * 0.35, H * 0.42, Math.max(40, r), 'mars', 0.95 - p * 0.5);
    }
    drawPlanet(ctx, W * 0.9, H * 0.16, Math.min(W, H) * 0.055, 'gas', 0.55);
    drawPlanet(ctx, W * 0.08, H * 0.78, Math.min(W, H) * 0.03, 'gas', 0.32);

    // shooting stars
    for (const s of this.shooting) {
      const a = clamp(s.life / s.max, 0, 1);
      const x = s.x * W;
      const y = s.y * H;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a;
      const grad = ctx.createLinearGradient(x, y, x - s.vx * 180, y - s.vy * 180);
      grad.addColorStop(0, 'rgba(220,250,255,0.95)');
      grad.addColorStop(0.4, 'rgba(130,200,255,0.5)');
      grad.addColorStop(1, 'rgba(120,160,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - s.vx * 180, y - s.vy * 180);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
}
