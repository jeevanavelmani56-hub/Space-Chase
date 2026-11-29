import { TAU, clamp, lerp } from './utils.js';
import { drawRocket } from './sprites.js';

export const MAX_HULL = 3;
export const MAX_BOOST = 100;

export class Player {
  constructor() {
    this.reset(0, 0, 1);
  }

  reset(x, y, s = 1) {
    this.x = x;
    this.y = y;
    this.s = s;
    this.vx = 0;
    this.vy = 0;
    this.hull = MAX_HULL;
    this.invuln = 0;
    this.shield = 0;
    this.boost = 45;
    this.boosting = false;
    this.tilt = 0;
    this.alive = true;
    this.hitFlash = 0;
    this.thrust = 0;
    this.scale = 0.52;
    this.radius = 30;
  }

  get shieldActive() {
    return this.shield > 0;
  }

  update(dt, input, bounds, s) {
    this.s = s;
    this.scale = 0.52;
    this.radius = 30 * s;

    let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (input.dragDir) {
      dx = input.dragDir.x;
      dy = input.dragDir.y;
    }
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }

    // boost
    const wantsBoost = !!input.boost && this.boost > 1;
    this.boosting = wantsBoost;
    if (wantsBoost) {
      this.boost = Math.max(0, this.boost - 30 * dt);
    }

    const accel = 2400 * s * (this.boosting ? 1.22 : 1);
    const maxSpeed = 560 * s * (this.boosting ? 1.28 : 1);

    this.vx += dx * accel * dt;
    this.vy += dy * accel * dt;

    const damp = Math.pow(0.0009, dt);
    if (!dx) this.vx *= damp;
    if (!dy) this.vy *= damp;

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > maxSpeed) {
      this.vx = (this.vx / speed) * maxSpeed;
      this.vy = (this.vy / speed) * maxSpeed;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // soft boundaries
    if (this.x < bounds.minX) {
      this.x = bounds.minX;
      this.vx = Math.max(0, this.vx);
    }
    if (this.x > bounds.maxX) {
      this.x = bounds.maxX;
      this.vx = Math.min(0, this.vx);
    }
    if (this.y < bounds.minY) {
      this.y = bounds.minY;
      this.vy = Math.max(0, this.vy);
    }
    if (this.y > bounds.maxY) {
      this.y = bounds.maxY;
      this.vy = Math.min(0, this.vy);
    }

    const targetTilt = clamp(this.vy / (maxSpeed || 1), -1, 1) * 0.34 - (this.boosting ? 0.05 : 0);
    this.tilt = lerp(this.tilt, targetTilt, Math.min(1, dt * 9));

    this.invuln = Math.max(0, this.invuln - dt);
    this.shield = Math.max(0, this.shield - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 2.4);

    const targetThrust = this.boosting ? 1.35 : 0.55 + Math.min(0.45, Math.abs(dx) * 0.5 + Math.abs(dy) * 0.3);
    this.thrust = lerp(this.thrust, targetThrust, Math.min(1, dt * 8));
  }

  draw(ctx, t) {
    if (!this.alive) return;
    const blink = this.invuln > 0 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 24)) : 1;
    const s = this.s;

    ctx.save();
    ctx.globalAlpha = blink;

    // engine glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glowR = (this.boosting ? 90 : 54) * s;
    const glow = ctx.createRadialGradient(this.x - 60 * s, this.y, 4, this.x - 60 * s, this.y, glowR);
    glow.addColorStop(0, this.boosting ? 'rgba(255,190,110,0.55)' : 'rgba(120,220,255,0.35)');
    glow.addColorStop(1, 'rgba(80,160,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x - 60 * s, this.y, glowR, 0, TAU);
    ctx.fill();
    ctx.restore();

    drawRocket(ctx, this.x, this.y, s * this.scale, this.tilt, {
      flame: this.thrust,
      t,
    });
    ctx.restore();

    // shield bubble
    if (this.shield > 0) {
      const low = this.shield < 2;
      const pulse = low ? 0.35 + 0.65 * Math.abs(Math.sin(t * 14)) : 0.7 + Math.sin(t * 4) * 0.2;
      const r = 56 * s;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55 * pulse;
      const g = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
      g.addColorStop(0, 'rgba(90,160,255,0)');
      g.addColorStop(0.75, 'rgba(120,170,255,0.28)');
      g.addColorStop(1, 'rgba(180,150,255,0.5)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();

      ctx.globalAlpha = 0.85 * pulse;
      ctx.strokeStyle = 'rgba(160,200,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();

      // hex facets
      ctx.globalAlpha = 0.35 * pulse;
      ctx.strokeStyle = 'rgba(150,220,255,0.8)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * TAU + t * 0.5;
        const x1 = Math.cos(a) * r * 0.55;
        const y1 = Math.sin(a) * r * 0.55;
        const x2 = Math.cos(a) * r;
        const y2 = Math.sin(a) * r;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // damage flash
    if (this.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.hitFlash * 0.5;
      ctx.fillStyle = 'rgba(255,70,90,0.6)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, 60 * s, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
}
