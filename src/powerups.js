import { rand, pick, chance } from './utils.js';
import { drawPowerUp } from './sprites.js';

export class PowerUpManager {
  constructor() {
    this.items = [];
    this.timer = 4;
  }

  reset() {
    this.items.length = 0;
    this.timer = 3.5;
  }

  spawn(W, H, s) {
    const roll = Math.random();
    const type = roll < 0.58 ? 'energy' : roll < 0.8 ? 'shield' : 'boost';
    this.items.push({
      type,
      x: W + 90 * s,
      y: rand(H * 0.18, H * 0.82),
      phase: rand(0, Math.PI * 2),
      r: 32 * s,
      drift: rand(-16, 16) * s,
      alive: true,
    });
  }

  update(dt, speed, W, H, s) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = rand(4.2, 7.5);
      if (this.items.length < 3) this.spawn(W, H, s);
    }

    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const p = this.items[i];
      p.x -= speed * 0.92 * dt;
      p.y += p.drift * dt;
      if (p.y < H * 0.14) p.y = H * 0.14;
      if (p.y > H * 0.86) p.y = H * 0.86;
      if (p.x < -90 * s) this.items.splice(i, 1);
    }
  }

  draw(ctx, t, s) {
    for (const p of this.items) drawPowerUp(ctx, p, t, s);
  }
}
