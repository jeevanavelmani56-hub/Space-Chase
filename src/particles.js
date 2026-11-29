import { TAU, rand, pick, clamp } from './utils.js';

/**
 * Pooled particle system. Every effect in the game goes through here so the
 * total particle count stays bounded even on low-end devices.
 */
export class ParticleSystem {
  constructor(max = 520) {
    this.max = max;
    this.list = [];
    this.floaters = [];
    this.reduced = false;
  }

  setReduced(reduced) {
    this.reduced = reduced;
  }

  clear() {
    this.list.length = 0;
    this.floaters.length = 0;
  }

  _add(p) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push(p);
  }

  emit(x, y, opts = {}) {
    const count = this.reduced ? Math.ceil((opts.count || 1) * 0.5) : opts.count || 1;
    for (let i = 0; i < count; i += 1) {
      const angle = opts.angle != null ? opts.angle + rand(-1, 1) * (opts.spread || 0.5) : rand(0, TAU);
      const speed = rand(opts.speedMin ?? 20, opts.speedMax ?? 120);
      const life = rand(opts.lifeMin ?? 0.3, opts.lifeMax ?? 0.9);
      this._add({
        x: x + rand(-(opts.jitter || 0), opts.jitter || 0),
        y: y + rand(-(opts.jitter || 0), opts.jitter || 0),
        vx: Math.cos(angle) * speed + (opts.vx || 0),
        vy: Math.sin(angle) * speed + (opts.vy || 0),
        life,
        max: life,
        size: rand(opts.sizeMin ?? 1.5, opts.sizeMax ?? 4),
        color: opts.color || '#9fe8ff',
        type: opts.type || 'dot',
        drag: opts.drag ?? 1.6,
        gravity: opts.gravity || 0,
        rot: rand(0, TAU),
        spin: rand(-4, 4),
        glow: opts.glow ?? true,
      });
    }
  }

  engine(x, y, angle, intensity = 1, boost = false) {
    this.emit(x, y, {
      count: Math.round((boost ? 5 : 2) * intensity),
      angle: angle + Math.PI,
      spread: 0.5,
      speedMin: 40,
      speedMax: 160,
      lifeMin: 0.12,
      lifeMax: 0.4,
      sizeMin: 1.5,
      sizeMax: boost ? 5 : 3.4,
      color: boost ? pick(['#ffd9a0', '#ff9a4d', '#ff5e3a']) : pick(['#a8ecff', '#63c7ff', '#ffb36b']),
      jitter: 3,
      drag: 2.4,
      type: 'spark',
    });
  }

  trail(x, y, color = '#7fe7ff') {
    this.emit(x, y, {
      count: 1,
      speedMin: 6,
      speedMax: 26,
      lifeMin: 0.25,
      lifeMax: 0.7,
      sizeMin: 1.5,
      sizeMax: 3.6,
      color,
      drag: 1.2,
      type: 'dot',
    });
  }

  dust(x, y, dir = 1, strength = 1) {
    this.emit(x, y, {
      count: Math.round(2 * strength),
      angle: dir > 0 ? Math.PI * 0.92 : Math.PI * 0.08,
      spread: 0.55,
      speedMin: 20,
      speedMax: 80,
      lifeMin: 0.4,
      lifeMax: 1.2,
      sizeMin: 2,
      sizeMax: 6,
      color: 'rgba(226,140,96,0.55)',
      gravity: -18,
      drag: 1.4,
      type: 'smoke',
      glow: false,
    });
  }

  explosion(x, y, color = '#ffb36b', count = 26, scale = 1) {
    this.emit(x, y, {
      count: Math.round(count * scale),
      speedMin: 40 * scale,
      speedMax: 280 * scale,
      lifeMin: 0.35,
      lifeMax: 1.1,
      sizeMin: 2,
      sizeMax: 6 * scale,
      color,
      drag: 1.1,
      type: 'spark',
    });
    this.emit(x, y, {
      count: Math.round(8 * scale),
      speedMin: 10,
      speedMax: 70,
      lifeMin: 0.6,
      lifeMax: 1.4,
      sizeMin: 6,
      sizeMax: 16 * scale,
      color: 'rgba(120,120,150,0.4)',
      drag: 1.4,
      type: 'smoke',
      glow: false,
    });
    this.ring(x, y, color, 40 * scale);
  }

  ring(x, y, color = '#54f2ff', size = 30) {
    this._add({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.5,
      max: 0.5,
      size,
      color,
      type: 'ring',
      drag: 0,
      gravity: 0,
      rot: 0,
      spin: 0,
      glow: true,
    });
  }

  sparkle(x, y, color = '#ffffff', count = 5) {
    this.emit(x, y, {
      count,
      speedMin: 10,
      speedMax: 80,
      lifeMin: 0.2,
      lifeMax: 0.6,
      sizeMin: 1,
      sizeMax: 2.6,
      color,
      drag: 1.6,
      type: 'dot',
    });
  }

  text(x, y, text, color = '#54f2ff', size = 18) {
    if (this.floaters.length > 14) this.floaters.shift();
    this.floaters.push({ x, y, text, color, size, life: 1.1, max: 1.1 });
  }

  update(dt) {
    const list = this.list;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      const drag = 1 - Math.min(0.95, p.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    for (let i = this.floaters.length - 1; i >= 0; i -= 1) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
  }

  draw(ctx) {
    // smoke first (normal blending)
    ctx.save();
    for (let i = 0; i < this.list.length; i += 1) {
      const p = this.list[i];
      if (p.type !== 'smoke') continue;
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.4 - a * 0.4), 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // glowing particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.list.length; i += 1) {
      const p = this.list[i];
      if (p.type === 'smoke') continue;
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a;
      if (p.type === 'ring') {
        const grow = 1 + (1 - a) * 2.6;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5 * a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * grow, 0, TAU);
        ctx.stroke();
      } else if (p.type === 'spark') {
        const len = Math.min(22, Math.hypot(p.vx, p.vy) * 0.035);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.7, p.size * 0.5);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - (p.vx / (Math.abs(p.vx) + Math.abs(p.vy) + 1)) * len, p.y - (p.vy / (Math.abs(p.vx) + Math.abs(p.vy) + 1)) * len);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();

    // floating score text
    if (this.floaters.length) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const f of this.floaters) {
        const a = clamp(f.life / f.max, 0, 1);
        ctx.globalAlpha = a;
        ctx.font = `700 ${f.size}px Orbitron, sans-serif`;
        ctx.fillStyle = f.color;
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 14;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.restore();
    }
  }
}
