import { TAU, rand, pick, chance, clamp } from './utils.js';
import { drawAsteroid, drawDebris } from './sprites.js';

const KIND = { ASTEROID: 'asteroid', DEBRIS: 'debris', METEOR: 'meteor' };

export class ObstacleManager {
  constructor() {
    this.items = [];
    this.lastGapY = null;
  }

  reset() {
    this.items.length = 0;
    this.lastGapY = null;
  }

  _add(item) {
    this.items.push(item);
  }

  _asteroid(x, y, size, s, kind = KIND.ASTEROID, opts = {}) {
    const r = 74 * size * s;
    this._add({
      kind,
      x,
      y,
      scale: size,
      r: r * 0.84,
      rot: rand(0, TAU),
      spin: rand(-0.9, 0.9),
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      variant: (Math.random() * 6) | 0,
      passed: false,
      seed: rand(0, 10),
      alive: true,
    });
  }

  _debris(x, y, size, s, opts = {}) {
    this._add({
      kind: KIND.DEBRIS,
      x,
      y,
      scale: size,
      r: 48 * size * s,
      rot: rand(0, TAU),
      spin: rand(-1.6, 1.6),
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      variant: (Math.random() * 3) | 0,
      passed: false,
      seed: rand(0, 10),
      alive: true,
    });
  }

  /**
   * Spawn a readable, dodgeable obstacle pattern from the right edge.
   * Difficulty is 0..1 and only nudges sizes, gaps and drift.
   */
  spawnPattern(W, H, s, difficulty) {
    const diff = clamp(difficulty, 0, 1);
    const x = W + 130 * s;
    const roll = Math.random();
    const margin = H * 0.13;

    if (roll < 0.38) {
      // single asteroid
      const size = chance(0.25) ? rand(1.0, 1.3) : rand(0.55, 0.95);
      const y = rand(margin + 90 * s, H - margin - 90 * s);
      this._asteroid(x, y, size, s, KIND.ASTEROID, {
        vy: rand(-26, 26) * s * (0.4 + diff),
      });
    } else if (roll < 0.6) {
      // debris cluster
      const count = 2 + ((Math.random() * 2) | 0);
      const baseY = rand(margin + 60 * s, H - margin - 60 * s);
      for (let i = 0; i < count; i += 1) {
        this._debris(x + i * rand(70, 130) * s, baseY + rand(-110, 110) * s, rand(0.8, 1.25), s, {
          vy: rand(-18, 18) * s,
        });
      }
    } else if (roll < 0.82) {
      // gate: a wall of rocks with one clear opening
      const gapH = Math.max(200 * s, (300 - diff * 70) * s);
      const prev = this.lastGapY ?? H / 2;
      let gapY = clamp(prev + rand(-0.28, 0.28) * H, margin + gapH / 2, H - margin - gapH / 2);
      this.lastGapY = gapY;

      const size = rand(0.8, 1.0);
      const r = 74 * size * s;
      let y = gapY - gapH / 2 - r * 0.85;
      while (y > -r) {
        this._asteroid(x + rand(-30, 30) * s, y, size * rand(0.85, 1.1), s);
        y -= r * 2.35;
      }
      y = gapY + gapH / 2 + r * 0.85;
      while (y < H + r) {
        this._asteroid(x + rand(-30, 30) * s, y, size * rand(0.85, 1.1), s);
        y += r * 2.35;
      }
      // a tempting energy orb in the middle of the gap is handled by powerups
    } else {
      // diagonal drift line
      const count = 3 + ((Math.random() * 2) | 0);
      const startY = rand(margin + 100 * s, H - margin - 100 * s);
      const dir = chance(0.5) ? 1 : -1;
      for (let i = 0; i < count; i += 1) {
        this._asteroid(x + i * 150 * s, startY + dir * i * 95 * s, rand(0.6, 0.85), s, KIND.ASTEROID, {
          vy: dir * 16 * s,
        });
      }
    }

    // occasional meteor streak at higher difficulty
    if (diff > 0.35 && chance(0.28)) {
      const y = rand(margin + 50 * s, H - margin - 50 * s);
      this._asteroid(W + 260 * s, y, rand(0.5, 0.7), s, KIND.METEOR, {
        vy: rand(-70, 70) * s,
      });
    }
  }

  update(dt, speed, W, s) {
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const o = this.items[i];
      o.x -= (speed + o.vx) * dt;
      o.y += o.vy * dt;
      o.rot += o.spin * dt;

      if (o.y < -220 * s) {
        o.y = -220 * s;
        o.vy = Math.abs(o.vy) * 0.4;
      }
      if (o.y > 1000 * s) {
        o.y = 1000 * s;
        o.vy = -Math.abs(o.vy) * 0.4;
      }

      if (o.x < -280 * s) {
        this.items.splice(i, 1);
      }
    }
  }

  draw(ctx, t, s) {
    for (const o of this.items) {
      if (o.kind === KIND.DEBRIS) {
        drawDebris(ctx, o.x, o.y, o.scale * s, o.rot, o.variant);
      } else {
        if (o.kind === KIND.METEOR) {
          // fiery trail
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const len = 130 * o.scale * s;
          const grad = ctx.createLinearGradient(o.x, o.y, o.x + len, o.y);
          grad.addColorStop(0, 'rgba(255,220,160,0.85)');
          grad.addColorStop(0.3, 'rgba(255,130,60,0.5)');
          grad.addColorStop(1, 'rgba(255,70,30,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(o.x, o.y - 26 * o.scale * s);
          ctx.quadraticCurveTo(o.x + len * 0.6, o.y, o.x, o.y + 26 * o.scale * s);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        drawAsteroid(ctx, o.x, o.y, o.scale * s, o.rot, o.variant);
      }
    }
  }
}
