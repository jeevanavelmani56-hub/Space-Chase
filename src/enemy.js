import { TAU, clamp, rand, lerp, chance } from './utils.js';
import { drawUFO } from './sprites.js';

const SHIP_COUNT = 3;

class AlienShip {
  constructor(i, W, H, s) {
    this.i = i;
    this.scale = 0.46 + i * 0.05;
    this.x = -180 * s - i * 150 * s;
    this.y = H * (0.28 + i * 0.22);
    this.vx = 0;
    this.vy = 0;
    this.phase = rand(0, TAU);
    this.state = 'enter';
    this.timer = 1.2 + i * 1.4;
    this.cooldown = 9 + i * 5 + rand(0, 4);
    this.angle = 0;
    this.r = 46 * this.scale * s;
    this.glow = 0;
  }
}

export class AlienFleet {
  constructor() {
    this.ships = [];
    this.s = 1;
  }

  reset(W, H, s) {
    this.s = s;
    this.ships = [];
    for (let i = 0; i < SHIP_COUNT; i += 1) {
      this.ships.push(new AlienShip(i, W, H, s));
    }
  }

  update(dt, player, W, H, s, difficulty, t, onWarn) {
    this.s = s;
    const diff = clamp(difficulty, 0, 1);

    for (const ship of this.ships) {
      ship.r = 46 * ship.scale * s;
      ship.timer -= dt;
      ship.cooldown -= dt;
      ship.glow = Math.max(0, ship.glow - dt * 1.6);

      const behind = player.x - (130 + ship.i * 90) * s;
      const baseX = Math.max(60 * s, behind);
      const baseY = player.y + Math.sin(t * 0.9 + ship.phase) * 70 * s + (ship.i - 1) * 62 * s;

      let tx = baseX;
      let ty = baseY;
      let speed = (150 + diff * 130 + ship.i * 18) * s;

      if (ship.state === 'telegraph') {
        tx = baseX - 40 * s;
        ty = baseY;
        speed = 90 * s;
        if (ship.timer <= 0) {
          ship.state = 'lunge';
          ship.timer = 1.5;
          ship.glow = 1;
        }
      } else if (ship.state === 'lunge') {
        tx = player.x + 90 * s;
        ty = player.y;
        speed = (360 + diff * 130) * s;
        if (ship.timer <= 0) {
          ship.state = 'retreat';
          ship.timer = 1.6;
          ship.cooldown = rand(9, 16) - diff * 3;
        }
      } else if (ship.state === 'retreat') {
        tx = baseX - 70 * s;
        ty = baseY;
        speed = 220 * s;
        if (ship.timer <= 0) ship.state = 'chase';
      } else if (ship.state === 'enter') {
        tx = baseX;
        ty = baseY;
        speed = 220 * s;
        if (ship.timer <= 0) ship.state = 'chase';
      }

      // idle lunge decision
      if (ship.state === 'chase' && ship.cooldown <= 0 && diff > 0.18 && chance(dt * 0.9)) {
        ship.state = 'telegraph';
        ship.timer = 0.85;
        if (onWarn) onWarn(ship);
      }

      const dx = tx - ship.x;
      const dy = ty - ship.y;
      const dist = Math.hypot(dx, dy) || 1;
      const desired = Math.min(speed, dist * 2.2);
      ship.vx = lerp(ship.vx, (dx / dist) * desired, Math.min(1, dt * 2.2));
      ship.vy = lerp(ship.vy, (dy / dist) * desired, Math.min(1, dt * 2.2));
      ship.x += ship.vx * dt;
      ship.y += ship.vy * dt;

      // keep ships on screen vertically
      if (ship.y < 90 * s) {
        ship.y = 90 * s;
        ship.vy = Math.abs(ship.vy);
      }
      if (ship.y > H - 90 * s) {
        ship.y = H - 90 * s;
        ship.vy = -Math.abs(ship.vy);
      }

      const targetAngle = clamp(ship.vy / (320 * s), -0.3, 0.3) + (ship.state === 'lunge' ? 0.12 : 0);
      ship.angle = lerp(ship.angle, targetAngle, Math.min(1, dt * 4));
    }
  }

  draw(ctx, t, s) {
    for (const ship of this.ships) {
      if (ship.state === 'telegraph') {
        const p = 1 - Math.max(0, ship.timer) / 0.85;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.35 + Math.sin(t * 24) * 0.2;
        ctx.strokeStyle = '#ff4d6e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ship.x, ship.y, ship.r * (1.3 + p * 0.9), 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      drawUFO(ctx, ship.x, ship.y, ship.scale * s, ship.angle, t, {
        phase: ship.phase,
      });
    }
  }

  trail(particles) {
    for (const ship of this.ships) {
      if (ship.x < -50) continue;
      particles.trail(ship.x + 90 * ship.scale * this.s, ship.y + 8 * this.s, 'rgba(150,255,180,0.7)');
      if (ship.glow > 0.2) {
        particles.trail(ship.x, ship.y, 'rgba(190,120,255,0.7)');
      }
    }
  }
}
