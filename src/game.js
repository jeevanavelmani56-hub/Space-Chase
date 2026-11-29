import {
  TAU,
  clamp,
  lerp,
  rand,
  chance,
  easeInOutCubic,
  easeInCubic,
  mulberry32,
  storage,
} from './utils.js';
import { Background } from './background.js';
import { ParticleSystem } from './particles.js';
import { Player } from './player.js';
import { ObstacleManager } from './obstacle.js';
import { PowerUpManager } from './powerups.js';
import { AlienFleet } from './enemy.js';
import { drawAstronaut, drawAlien, drawUFO, drawRocket, drawPlanet, drawAsteroid } from './sprites.js';

export const STATE = {
  MENU: 'menu',
  INTRO: 'intro',
  LAUNCH: 'launch',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAMEOVER: 'gameover',
};

const BEST_KEY = 'spacechase-best';
const SETTINGS_KEY = 'spacechase-settings';
const SEEN_KEY = 'spacechase-seen-intro';

const INTRO_CUES = [
  { t: 0.5, text: 'MISSION: EXPLORE MARS', tone: 'cool' },
  { t: 6.3, text: 'UNKNOWN LIFE FORMS DETECTED', tone: 'cool', sfx: 'warn', shake: 5 },
  { t: 8.4, text: 'ALIENS APPROACHING!', tone: 'alert', sfx: 'warn', shake: 11 },
  { t: 9.9, text: 'RUN TO THE ROCKET!', tone: 'alert', sfx: 'warn' },
  { t: 12.4, text: 'IGNITION SEQUENCE', tone: 'cool' },
  { t: 14.6, text: 'LIFTOFF', tone: 'cool', sfx: 'launch' },
];

export class Game {
  constructor(canvas, ui, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ui = ui;
    this.audio = audio;

    this.background = new Background();
    this.particles = new ParticleSystem(520);
    this.player = new Player();
    this.obstacles = new ObstacleManager();
    this.powerups = new PowerUpManager();
    this.fleet = new AlienFleet();

    this.settings = Object.assign({ sound: true, music: true, effects: true }, storage.get(SETTINGS_KEY, {}));
    this.best = Number(storage.get(BEST_KEY, 0)) || 0;
    this.seenIntro = !!storage.get(SEEN_KEY, false);

    this.state = STATE.MENU;
    this.time = 0;
    this.last = 0;
    this.raf = 0;
    this.W = 0;
    this.H = 0;
    this.dpr = 1;
    this.s = 1;

    this.input = { up: false, down: false, left: false, right: false, boost: false, dragDir: null };
    this.drag = null;

    this.intro = null;
    this.mars = null;
    this.marsSkyGrad = null;
    this.flash = 0;
    this.flashColor = '#dff8ff';
    this.shake = 0;

    this.elapsed = 0;
    this.score = 0;
    this.distance = 0;
    this.scrollSpeed = 0;
    this.spawnTimer = 1.5;
    this.hudTimer = 0;
    this.trailTimer = 0;
    this.menuTimer = 0;
    this.overTimer = null;
    this.wasBoosting = false;

    this.tick = this.tick.bind(this);
    this.resize = this.resize.bind(this);

    this.audio.setSound(this.settings.sound);
    this.audio.setMusic(this.settings.music);
    this.particles.setReduced(!this.settings.effects);

    this.bindEvents();
    this.resize();

    this.ui.syncSettings(this.settings);
    this.ui.showMenu(this.best);
    this.ui.setMenuBest(this.best);

    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  /* ============================================================
     boot / input
     ============================================================ */

  bindEvents() {
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', () => window.setTimeout(this.resize, 120));

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));

    window.addEventListener('blur', () => {
      this.clearInput();
      if (this.state === STATE.PLAYING) this.pause();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === STATE.PLAYING) this.pause();
    });

    // pointer drag steering on the canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state !== STATE.PLAYING) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.audio.unlock();
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    });
    const endDrag = (e) => {
      if (!this.drag || (e && e.pointerId !== this.drag.id)) return;
      this.drag = null;
      this.input.dragDir = null;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    // touch controls
    document.querySelectorAll('[data-touch]').forEach((btn) => {
      const key = btn.dataset.touch;
      const press = (e) => {
        e.preventDefault();
        this.audio.unlock();
        this.input[key] = true;
        btn.classList.add('pressed');
      };
      const release = (e) => {
        if (e) e.preventDefault();
        this.input[key] = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    // unlock audio on the first interaction (autoplay policies)
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  clearInput() {
    this.input.up = false;
    this.input.down = false;
    this.input.left = false;
    this.input.right = false;
    this.input.boost = false;
    this.input.dragDir = null;
    this.drag = null;
  }

  onKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.audio.unlock();

    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        this.input.up = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.input.down = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.input.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.input.right = true;
        break;
      case 'Space':
        this.input.boost = true;
        break;
      case 'KeyP':
      case 'Escape':
        this.togglePause();
        break;
      case 'Enter':
      case 'NumpadEnter':
        this.handleEnter();
        break;
      case 'KeyM':
        this.action('toggle-sound');
        break;
      default:
        break;
    }
  }

  onKeyUp(e) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.input.up = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.input.down = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.input.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.input.right = false;
        break;
      case 'Space':
        this.input.boost = false;
        break;
      default:
        break;
    }
  }

  handleEnter() {
    if (this.state === STATE.MENU) {
      if (this.ui.isModalOpen()) this.ui.closeModal();
      else this.action('play');
    } else if (this.state === STATE.GAMEOVER) {
      this.action('restart');
    } else if (this.state === STATE.PAUSED) {
      this.action('resume');
    }
  }

  resize() {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(320, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.W = w;
    this.H = h;
    this.dpr = dpr;
    this.s = clamp(Math.min(w, h) / 860, 0.55, 1.32);

    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.background.resize(w, h);
    this.background._w = w;

    this.marsSkyGrad = this.ctx.createLinearGradient(0, 0, 0, h * 0.9);
    this.marsSkyGrad.addColorStop(0, 'rgba(23,10,32,0)');
    this.marsSkyGrad.addColorStop(0.16, 'rgba(52,16,38,0.72)');
    this.marsSkyGrad.addColorStop(0.42, '#57182f');
    this.marsSkyGrad.addColorStop(0.68, '#a83a27');
    this.marsSkyGrad.addColorStop(0.84, '#dc6236');
    this.marsSkyGrad.addColorStop(1, '#f08a52');

    if (this.player.alive && (this.state === STATE.PLAYING || this.state === STATE.PAUSED)) {
      const b = this.getBounds();
      this.player.x = clamp(this.player.x, b.minX, b.maxX);
      this.player.y = clamp(this.player.y, b.minY, b.maxY);
    }
  }

  getBounds() {
    return {
      minX: this.W * 0.07,
      maxX: this.W * 0.56,
      minY: this.H * 0.14,
      maxY: this.H * 0.86,
    };
  }

  /* ============================================================
     main loop
     ============================================================ */

  tick(now) {
    const dt = clamp((now - this.last) / 1000 || 0.016, 0, 0.05);
    this.last = now;
    this.time += dt;

    this.update(dt);
    this.render();

    this.raf = requestAnimationFrame(this.tick);
  }

  update(dt) {
    const factor =
      this.state === STATE.PLAYING
        ? this.player.boosting
          ? 2.2
          : 1.2
        : this.state === STATE.MENU
          ? 0.35
          : 0.45;

    this.background.update(dt, factor, this.time, this.state === STATE.MENU || this.state === STATE.PLAYING);

    switch (this.state) {
      case STATE.MENU:
        this.menuTimer -= dt;
        this.emitMenuParticles();
        this.particles.update(dt);
        this.flash = Math.max(0, this.flash - dt * 1.5);
        break;
      case STATE.INTRO:
      case STATE.LAUNCH:
        this.updateIntro(dt);
        this.particles.update(dt);
        break;
      case STATE.PLAYING:
        this.updateGame(dt);
        this.particles.update(dt);
        break;
      case STATE.PAUSED:
        break;
      case STATE.GAMEOVER:
        this.particles.update(dt);
        this.shake = Math.max(0, this.shake - dt * 40);
        this.flash = Math.max(0, this.flash - dt * 1.5);
        break;
      default:
        break;
    }
  }

  /* ============================================================
     menu particles
     ============================================================ */

  emitMenuParticles() {
    if (this.menuTimer > 0) return;
    this.menuTimer = rand(0.22, 0.55);
    const x = rand(0, this.W);
    const y = rand(this.H * 0.25, this.H);
    this.particles.emit(x, y, {
      count: 1,
      speedMin: 4,
      speedMax: 22,
      lifeMin: 1.4,
      lifeMax: 3.2,
      sizeMin: 0.8,
      sizeMax: 2.2,
      color: chance(0.5) ? '#9fd8ff' : '#c9b4ff',
      drag: 0.2,
      type: 'dot',
    });
  }

  /* ============================================================
     gameplay
     ============================================================ */

  updateGame(dt) {
    const { W, H, s } = this;
    const p = this.player;

    this.elapsed += dt;
    const diff = clamp(this.elapsed / 90, 0, 1);

    // drag steering
    if (this.drag) {
      const dx = this.drag.x - p.x;
      const dy = this.drag.y - p.y;
      const d = Math.hypot(dx, dy);
      this.input.dragDir = d > 18 * s ? { x: dx / d, y: dy / d } : null;
    } else {
      this.input.dragDir = null;
    }

    const speed = (405 + 300 * diff) * s * (p.boosting ? 1.75 : 1);
    this.scrollSpeed = speed;
    this.distance += speed * dt * 0.024;
    this.score += dt * (9 + diff * 8) + speed * dt * 0.01;

    p.update(dt, this.input, this.getBounds(), s);

    if (p.boosting && !this.wasBoosting) {
      this.audio.boost();
      this.shake = Math.max(this.shake, 4);
    }
    this.wasBoosting = p.boosting;

    // engine exhaust
    const ex = p.x - 76 * s;
    this.particles.engine(ex, p.y, p.tilt, p.boosting ? 1.5 : 1, p.boosting);
    if (p.boosting && Math.random() < 0.6) {
      this.particles.trail(ex, p.y + rand(-6, 6) * s, 'rgba(255,170,90,0.85)');
    }
    if (p.shield > 0 && Math.random() < 0.18) {
      this.particles.sparkle(p.x + rand(-40, 40) * s, p.y + rand(-40, 40) * s, '#a9c1ff', 1);
    }

    this.obstacles.update(dt, speed, W, s);
    for (const o of this.obstacles.items) {
      if (!o.passed && o.x + o.r < p.x) {
        o.passed = true;
        this.score += 5;
      }
    }

    this.powerups.update(dt, speed, W, H, s);

    this.fleet.update(dt, p, W, H, s, diff, this.time, (ship) => {
      this.audio.warn();
      this.ui.toast('ALIEN INTERCEPT', 1000);
      this.particles.ring(ship.x, ship.y, '#ff4d6e', 26 * s);
    });

    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = 0.06;
      this.fleet.trail(this.particles);
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.obstacles.spawnPattern(W, H, s, diff);
      this.spawnTimer = Math.max(0.62, 1.45 - diff * 0.62) * rand(0.88, 1.2);
    }

    this.checkCollisions();

    this.hudTimer += dt;
    if (this.hudTimer > 0.08) {
      this.hudTimer = 0;
      this.ui.updateHUD({
        score: this.score,
        distance: this.distance,
        time: this.elapsed,
        best: Math.max(this.best, Math.floor(this.score)),
        hull: p.hull,
        shield: p.shield,
        boost: p.boost,
      });
    }

    this.shake = Math.max(0, this.shake - dt * 40);
    this.flash = Math.max(0, this.flash - dt * 1.7);
  }

  checkCollisions() {
    const p = this.player;
    const s = this.s;
    const pr = p.radius;

    for (let i = this.obstacles.items.length - 1; i >= 0; i -= 1) {
      const o = this.obstacles.items[i];
      const rr = o.r + pr * 0.78;
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      if (dx * dx + dy * dy > rr * rr) continue;

      if (p.shield > 0) {
        this.obstacles.items.splice(i, 1);
        this.particles.explosion(o.x, o.y, '#a9c1ff', 16, o.scale || 1);
        this.particles.text(o.x, o.y, '+25', '#b9d2ff', 15 * s);
        this.audio.shieldHit();
        this.score += 25;
        this.shake = Math.max(this.shake, 7);
      } else if (p.invuln <= 0) {
        this.obstacles.items.splice(i, 1);
        this.damage(o.x, o.y, o.scale || 1);
      }
    }

    for (let i = this.powerups.items.length - 1; i >= 0; i -= 1) {
      const it = this.powerups.items[i];
      const rr = it.r + pr * 0.85;
      const dx = it.x - p.x;
      const dy = it.y - p.y;
      if (dx * dx + dy * dy <= rr * rr) {
        this.powerups.items.splice(i, 1);
        this.collect(it);
      }
    }

    if (p.invuln > 0) return;

    for (const ship of this.fleet.ships) {
      const rr = ship.r + pr * 0.9;
      const dx = ship.x - p.x;
      const dy = ship.y - p.y;
      if (dx * dx + dy * dy > rr * rr) continue;

      if (p.shield > 0) {
        ship.x -= 240 * s;
        ship.vx = -420 * s;
        ship.state = 'retreat';
        ship.timer = 1.2;
        ship.cooldown = 8;
        this.particles.ring(ship.x, ship.y, '#a9c1ff', 34 * s);
        this.audio.shieldHit();
      } else {
        ship.x -= 240 * s;
        ship.vx = -380 * s;
        ship.state = 'retreat';
        ship.timer = 1.4;
        ship.cooldown = 9;
        this.damage(ship.x, ship.y, 1);
        break;
      }
    }
  }

  collect(item) {
    const p = this.player;
    const s = this.s;

    if (item.type === 'energy') {
      this.score += 150;
      p.boost = Math.min(100, p.boost + 10);
      this.audio.energy();
      this.particles.sparkle(item.x, item.y, '#9ffaff', 14);
      this.particles.text(item.x, item.y, '+150', '#7ff6ff', 18 * s);
      this.particles.ring(item.x, item.y, '#54f2ff', 26 * s);
    } else if (item.type === 'shield') {
      p.shield = 8;
      this.audio.shield();
      this.particles.sparkle(item.x, item.y, '#a9c1ff', 18);
      this.particles.text(item.x, item.y, 'SHIELD', '#b8c6ff', 16 * s);
      this.particles.ring(item.x, item.y, '#8a9dff', 34 * s);
    } else {
      p.boost = Math.min(100, p.boost + 55);
      this.audio.energy();
      this.particles.sparkle(item.x, item.y, '#ffd0a0', 16);
      this.particles.text(item.x, item.y, 'BOOST', '#ffb36b', 16 * s);
      this.particles.ring(item.x, item.y, '#ff9a4d', 32 * s);
    }
  }

  damage(x, y, scale = 1) {
    const p = this.player;
    if (p.invuln > 0) return;

    p.hull -= 1;
    p.invuln = 1.9;
    p.hitFlash = 1;
    this.shake = 26;
    this.flash = 0.5;
    this.flashColor = '#ff5a6a';
    this.audio.hit();
    this.particles.explosion(p.x, p.y, '#ff8a6b', 26, 1.2 * scale);
    this.particles.ring(p.x, p.y, '#ff4d5e', 60 * this.s);

    if (p.hull <= 0) this.gameOver();
  }

  gameOver() {
    if (this.state === STATE.GAMEOVER) return;
    this.state = STATE.GAMEOVER;

    const p = this.player;
    p.alive = false;
    p.boosting = false;
    this.input.boost = false;

    this.particles.explosion(p.x, p.y, '#ffb36b', 70, 1.9);
    this.particles.ring(p.x, p.y, '#ff8a6b', 80 * this.s);
    this.audio.gameover();

    this.shake = 40;
    this.flash = 0.85;
    this.flashColor = '#ffb0a0';

    const finalScore = Math.floor(this.score);
    const newBest = finalScore > this.best;
    if (newBest) {
      this.best = finalScore;
      storage.set(BEST_KEY, this.best);
    }
    this.ui.setMenuBest(this.best);
    this.clearOverTimer();
    this.overTimer = window.setTimeout(() => {
      this.ui.showGameOver({
        score: finalScore,
        distance: this.distance,
        time: this.elapsed,
        best: this.best,
        newBest,
      });
    }, 900);
    this.ui.showSkip(false);
  }

  /* ============================================================
     run lifecycle
     ============================================================ */

  resetRun() {
    const { W, H, s } = this;
    this.player.reset(W * 0.22, H * 0.5, s);
    this.obstacles.reset();
    this.powerups.reset();
    this.fleet.reset(W, H, s);
    this.particles.clear();

    this.elapsed = 0;
    this.score = 0;
    this.distance = 0;
    this.spawnTimer = 1.6;
    this.hudTimer = 0;
    this.trailTimer = 0;
    this.wasBoosting = false;
    this.flash = 0.8;
    this.flashColor = '#dff8ff';
    this.shake = 0;
    this.drag = null;
    this.clearInput();

    this.ui.resetHUDCache();
    this.ui.updateHUD({
      score: 0,
      distance: 0,
      time: 0,
      best: this.best,
      hull: this.player.hull,
      shield: 0,
      boost: this.player.boost,
    });
  }

  startIntro() {
    this.audio.unlock();
    this.clearOverTimer();
    this.ui.closeModal();
    this.state = STATE.INTRO;
    this.intro = { t: 0, cue: 0, dust: 0, smoke: 0 };
    this.mars = this.buildMars();
    this.particles.clear();
    this.flash = 1;
    this.flashColor = '#dff8ff';
    this.shake = 0;
    this.player.alive = true;
    this.ui.enterCinematic();
    this.ui.showSkip(true);
    this.ui.setMenuBest(this.best);
  }

  finishIntro() {
    if (this.state === STATE.PLAYING || this.state === STATE.GAMEOVER) return;
    storage.set(SEEN_KEY, true);
    this.seenIntro = true;
    this.resetRun();
    this.state = STATE.PLAYING;
    this.ui.showSkip(false);
    this.ui.hideSubtitle();
    this.ui.showHUD(true);
    this.audio.launch();
    this.audio.duck(1);
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    this.ui.toast(
      coarse ? 'DRAG TO STEER  ·  HOLD BOOST' : 'WASD / ARROWS TO STEER  ·  SPACE TO BOOST',
      3400
    );
    if (this.W < this.H && !coarse) {
      window.setTimeout(() => this.ui.toast('ROTATE FOR A WIDER VIEW', 2600), 3800);
    }
  }

  restart() {
    this.clearOverTimer();
    this.ui.hideGameOver();
    this.ui.showPause(false);
    this.ui.closeModal();
    this.resetRun();
    this.state = STATE.PLAYING;
    this.ui.showHUD(true);
    this.ui.showSkip(false);
    this.ui.hideSubtitle();
    this.flash = 1;
    this.flashColor = '#dff8ff';
    this.audio.unlock();
    this.audio.duck(1);
  }

  toMenu() {
    this.clearOverTimer();
    this.state = STATE.MENU;
    this.player.alive = false;
    this.obstacles.reset();
    this.powerups.reset();
    this.fleet.ships = [];
    this.particles.clear();
    this.clearInput();
    this.ui.showMenu(this.best);
    this.ui.showPause(false);
    this.ui.closeModal();
    this.ui.showSkip(false);
    this.ui.hideSubtitle();
    this.audio.duck(1);
  }

  pause() {
    if (this.state !== STATE.PLAYING) return;
    this.state = STATE.PAUSED;
    this.clearInput();
    this.ui.showPause(true);
    this.audio.pause();
    this.audio.duck(0.4);
  }

  resume() {
    if (this.state !== STATE.PAUSED) return;
    this.state = STATE.PLAYING;
    this.ui.showPause(false);
    this.audio.duck(1);
    this.last = performance.now();
  }

  togglePause() {
    if (this.ui.isModalOpen()) {
      this.ui.closeModal();
      return;
    }
    if (this.state === STATE.PLAYING) this.pause();
    else if (this.state === STATE.PAUSED) this.resume();
  }

  clearOverTimer() {
    if (this.overTimer) {
      window.clearTimeout(this.overTimer);
      this.overTimer = null;
    }
  }

  /* ============================================================
     actions + settings
     ============================================================ */

  action(name) {
    this.audio.unlock();
    if (name !== 'toggle-sound') this.audio.click();

    switch (name) {
      case 'play':
        this.startIntro();
        break;
      case 'howto':
        this.ui.openModal('howto');
        break;
      case 'settings':
        this.ui.openModal('settings');
        break;
      case 'close-modal':
        this.ui.closeModal();
        break;
      case 'menu':
        this.toMenu();
        break;
      case 'pause':
        this.pause();
        break;
      case 'resume':
        this.resume();
        break;
      case 'restart':
        this.restart();
        break;
      case 'skip-intro':
        this.finishIntro();
        break;
      case 'toggle-sound':
        this.setSound(!this.settings.sound);
        break;
      case 'toggle-music':
        this.setMusic(!this.settings.music);
        break;
      case 'toggle-effects':
        this.setEffects(!this.settings.effects);
        break;
      case 'reset-best': {
        const ok = window.confirm('Reset your best score to zero?');
        if (ok) {
          this.best = 0;
          storage.set(BEST_KEY, 0);
          this.ui.setMenuBest(0);
          this.ui.toast('BEST SCORE RESET');
        }
        break;
      }
      default:
        break;
    }
  }

  saveSettings() {
    storage.set(SETTINGS_KEY, this.settings);
    this.ui.syncSettings(this.settings);
  }

  setSound(on) {
    this.settings.sound = on;
    this.audio.setSound(on);
    this.saveSettings();
    if (on) this.audio.click();
  }

  setMusic(on) {
    this.settings.music = on;
    this.audio.setMusic(on);
    this.saveSettings();
  }

  setEffects(on) {
    this.settings.effects = on;
    this.particles.setReduced(!on);
    this.saveSettings();
    this.ui.toast(on ? 'SCREEN EFFECTS ON' : 'SCREEN EFFECTS REDUCED');
  }

  /* ============================================================
     intro simulation
     ============================================================ */

  buildMars() {
    const rnd = mulberry32(0x5eed);
    const rocks = [];
    const craters = [];
    for (let i = 0; i < 32; i += 1) {
      rocks.push({ x: rnd(), y: rnd() * 0.1, size: 0.35 + rnd() * 1.5, tone: rnd() });
    }
    for (let i = 0; i < 16; i += 1) {
      craters.push({ x: rnd(), w: 0.02 + rnd() * 0.08, tone: rnd() });
    }
    const dust = Array.from({ length: 40 }, () => ({
      x: rnd(),
      y: rnd(),
      sp: 0.2 + rnd() * 0.9,
      ph: rnd() * TAU,
    }));
    return { rocks, craters, dust, scroll: 0 };
  }

  introAstronaut() {
    const { W, H } = this;
    const t = this.intro ? this.intro.t : 0;
    const groundY = H * 0.8;
    const scale = (H * 0.26) / 190;
    let x = W * 0.13;
    let mode = 'walk';
    let alpha = 1;

    if (t < 6) {
      x = lerp(W * 0.13, W * 0.32, easeInOutCubic(t / 6));
      mode = 'walk';
    } else if (t < 8.4) {
      x = W * 0.32;
      mode = 'idle';
    } else if (t < 10.9) {
      x = lerp(W * 0.32, W * 0.7, easeInOutCubic((t - 8.4) / 2.5));
      mode = 'run';
    } else if (t < 11.8) {
      const p = (t - 10.9) / 0.9;
      x = lerp(W * 0.7, W * 0.735, p);
      alpha = 1 - p;
      mode = 'run';
    } else {
      x = W * 0.735;
      alpha = 0;
      mode = 'idle';
    }

    return {
      x,
      y: groundY,
      scale,
      mode,
      alpha,
      phase: t * (mode === 'run' ? 15 : 7),
      groundY,
    };
  }

  updateIntro(dt) {
    const I = this.intro;
    if (!I) return;
    I.t += dt;
    const t = I.t;
    const s = this.s;

    while (I.cue < INTRO_CUES.length && t >= INTRO_CUES[I.cue].t) {
      const cue = INTRO_CUES[I.cue];
      I.cue += 1;
      if (cue.text) this.ui.setSubtitle(cue.text, cue.tone);
      if (cue.sfx && this.audio[cue.sfx]) this.audio[cue.sfx]();
      if (cue.shake) this.shake = Math.max(this.shake, cue.shake);
    }

    const a = this.introAstronaut();
    let scrollSpeed = 0;
    if (t < 6) scrollSpeed = 135;
    else if (t >= 8.4 && t < 10.9) scrollSpeed = 330;
    this.mars.scroll += scrollSpeed * s * dt;

    // boot dust
    if (a.mode !== 'idle' && a.alpha > 0.15) {
      I.dust -= dt;
      if (I.dust <= 0) {
        I.dust = a.mode === 'run' ? 0.05 : 0.15;
        this.particles.dust(a.x + 10 * a.scale, a.groundY - 2, 1, a.mode === 'run' ? 1.5 : 0.7);
      }
    }

    // ignition smoke + sparks
    if (t > 12.2 && t < 15.2) {
      I.smoke -= dt;
      if (I.smoke <= 0) {
        I.smoke = 0.045;
        const rocketScale = (this.H * 0.3) / 230;
        const nx = this.W * 0.815 - 155 * rocketScale;
        const ny = this.H * 0.8 - 112 * rocketScale;
        this.particles.emit(nx, ny, {
          count: 2,
          angle: Math.PI,
          spread: 0.7,
          speedMin: 30,
          speedMax: 140,
          lifeMin: 0.6,
          lifeMax: 1.7,
          sizeMin: 6,
          sizeMax: 20,
          color: 'rgba(190,180,200,0.35)',
          type: 'smoke',
          glow: false,
          drag: 0.8,
          gravity: -34,
        });
        if (Math.random() < 0.5) this.particles.sparkle(nx, ny, '#ffb36b', 2);
      }
    }

    if (t > 13.8 && t < 18.6) this.shake = Math.max(this.shake, 4);

    if (this.state === STATE.INTRO && t >= 12.2) {
      this.state = STATE.LAUNCH;
      this.audio.ignition();
      this.shake = 10;
    }

    if (t >= 19.4) this.finishIntro();

    this.shake = Math.max(0, this.shake - dt * 26);
    this.flash = Math.max(0, this.flash - dt * 1.2);
  }

  wrap(value, max) {
    return ((value % max) + max) % max;
  }

  /* ============================================================
     rendering
     ============================================================ */

  render() {
    const { ctx, W, H } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    ctx.save();
    if (this.shake > 0.5) {
      ctx.fillStyle = '#04060f';
      ctx.fillRect(-80, -80, W + 160, H + 160);
      ctx.translate(rand(-this.shake, this.shake) * 0.42, rand(-this.shake, this.shake) * 0.42);
    }

    switch (this.state) {
      case STATE.MENU:
        this.drawMenu();
        break;
      case STATE.INTRO:
      case STATE.LAUNCH:
        this.drawIntro();
        break;
      default:
        this.drawSpace();
        break;
    }
    ctx.restore();

    if (this.flash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.flash);
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /* ---------- main menu composition ---------- */

  drawMenu() {
    const { ctx, W, H, s } = this;
    const t = this.time;
    const portrait = W / H < 0.95;

    this.background.draw(ctx, W, H, t, { nebula: 0.42, mars: null });

    // huge red planet rising from the bottom corner
    if (portrait) {
      drawPlanet(ctx, W * 0.52, H * 1.04, W * 0.82, 'mars', 1);
    } else {
      drawPlanet(ctx, W * 0.87, H * 1.02, H * 0.66, 'mars', 1);
    }

    // small moon
    drawPlanet(ctx, portrait ? W * 0.18 : W * 0.64, H * 0.14, Math.min(W, H) * 0.04, 'gas', 0.75);

    // distant saucer
    drawUFO(
      ctx,
      portrait ? W * 0.16 : W * 0.56,
      portrait ? H * 0.6 : H * 0.2,
      0.2 * s,
      Math.sin(t * 0.35) * 0.12,
      t,
      { phase: 0.7 }
    );

    // hero rocket
    const rx = portrait ? W * 0.76 : W * 0.72;
    const ry = (portrait ? H * 0.8 : H * 0.4) + Math.sin(t * 0.9) * 9;
    const rscale = (portrait ? 0.42 : 0.62) * s;
    drawRocket(ctx, rx, ry, rscale, -0.24 + Math.sin(t * 0.7) * 0.035, {
      flame: 0.85,
      t,
    });

    // astronaut standing on a drifting asteroid
    const ax = portrait ? W * 0.22 : W * 0.57;
    const ay = (portrait ? H * 0.9 : H * 0.74) + Math.sin(t * 1.1) * 4;
    drawAsteroid(ctx, ax + 6 * s, ay + 16 * s, (portrait ? 0.4 : 0.55) * s, t * 0.08, 2);
    drawAstronaut(ctx, ax, ay, (portrait ? H * 0.105 : H * 0.2) / 190, t, {
      mode: 'idle',
      facing: 1,
    });

    // lurking alien
    drawAlien(
      ctx,
      portrait ? W * 0.84 : W * 0.9,
      portrait ? H * 0.7 : H * 0.28,
      (portrait ? H * 0.085 : H * 0.18) / 220,
      t,
      { float: Math.sin(t * 1.3) * 8, phase: 1.2, armsUp: false }
    );

    this.particles.draw(ctx);
  }

  /* ---------- intro ---------- */

  drawIntro() {
    const { ctx, W, H } = this;
    const t = this.intro.t;
    const launchP = clamp((t - 14) / 5.4, 0, 1);
    const starA = clamp((t - 14.4) / 2, 0, 1);
    const camY = easeInOutCubic(launchP) * H * 1.15;

    if (starA > 0) {
      ctx.save();
      ctx.globalAlpha = starA;
      this.background.draw(ctx, W, H, this.time, { nebula: 0.32, mars: null });
      ctx.restore();
    } else {
      ctx.fillStyle = '#080409';
      ctx.fillRect(0, 0, W, H);
    }

    ctx.save();
    ctx.translate(0, camY);
    this.drawMars(t);
    this.drawIntroAliens(t);
    const a = this.introAstronaut();
    if (a.alpha > 0.01) {
      drawAstronaut(ctx, a.x, a.y, a.scale, t, {
        mode: a.mode,
        alpha: a.alpha,
        phase: a.phase,
        facing: 1,
      });
    }
    ctx.restore();

    const rocket = this.drawIntroRocket();

    // grounding shadow while the rocket is still on the pad
    const lift = clamp((H * 0.8 - 100 * rocket.scale - rocket.y) / (H * 0.3), 0, 1);
    if (t < 16.5 && lift < 1) {
      ctx.save();
      ctx.globalAlpha = 0.32 * (1 - lift);
      ctx.fillStyle = '#3a120c';
      ctx.beginPath();
      ctx.ellipse(
        rocket.x,
        H * 0.8 + 8,
        150 * rocket.scale * (1 - lift * 0.45),
        16 * rocket.scale * (1 - lift * 0.3),
        0,
        0,
        TAU
      );
      ctx.fill();
      ctx.restore();
    }

    if (t > 15) this.drawChaseUFOs(t, rocket);
    drawRocket(ctx, rocket.x, rocket.y, rocket.scale, rocket.angle, {
      flame: rocket.flame,
      t,
    });

    if (starA > 0.02) this.drawLaunchStreaks(starA);
  }

  drawMars(t) {
    const { ctx, W, H, s } = this;
    const m = this.mars;
    const groundY = H * 0.8;

    ctx.fillStyle = this.marsSkyGrad;
    ctx.fillRect(0, 0, W, H);

    // faint high-altitude stars
    ctx.save();
    for (let i = 0; i < 34; i += 1) {
      const d = m.dust[i % m.dust.length];
      const x = d.x * W;
      const y = d.y * H * 0.34;
      ctx.globalAlpha = 0.18 + 0.22 * Math.abs(Math.sin(t * 1.4 + d.ph));
      ctx.fillStyle = '#ffd9c2';
      ctx.fillRect(x, y, 1.4, 1.4);
    }
    ctx.restore();

    // sun glow
    const sx = W * 0.74;
    const sy = H * 0.27;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sunG = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.42);
    sunG.addColorStop(0, 'rgba(255,220,170,0.85)');
    sunG.addColorStop(0.1, 'rgba(255,170,100,0.42)');
    sunG.addColorStop(0.45, 'rgba(255,110,60,0.12)');
    sunG.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(sx, sy, H * 0.42, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,238,205,0.95)';
    ctx.beginPath();
    ctx.arc(sx, sy, H * 0.026, 0, TAU);
    ctx.fill();
    ctx.restore();

    // distant gas giant
    drawPlanet(ctx, W * 0.17, H * 0.2, H * 0.07, 'gas', 0.55);

    // mountain ridges
    this.drawRidge(groundY - H * 0.15, H * 0.085, m.scroll * 0.12, '#43131f');
    this.drawRidge(groundY - H * 0.07, H * 0.06, m.scroll * 0.24, '#6b1f24');

    // atmospheric haze
    const haze = ctx.createLinearGradient(0, groundY - H * 0.24, 0, groundY + H * 0.04);
    haze.addColorStop(0, 'rgba(255,140,90,0)');
    haze.addColorStop(0.72, 'rgba(255,130,80,0.24)');
    haze.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, groundY - H * 0.24, W, H * 0.28);

    // ground
    const gg = ctx.createLinearGradient(0, groundY, 0, H * 1.15);
    gg.addColorStop(0, '#d66b3f');
    gg.addColorStop(0.28, '#b64d2c');
    gg.addColorStop(0.7, '#7d2818');
    gg.addColorStop(1, '#4a130e');
    ctx.fillStyle = gg;
    ctx.fillRect(0, groundY, W, H - groundY + H * 0.2);

    // dune crest
    ctx.fillStyle = 'rgba(255,168,112,0.4)';
    ctx.beginPath();
    ctx.moveTo(-10, groundY + 2);
    for (let x = -10; x <= W + 10; x += 26) {
      ctx.lineTo(x, groundY + 2 + Math.sin((x + m.scroll * 0.5) * 0.006) * 5);
    }
    ctx.lineTo(W + 10, groundY + H * 0.05);
    ctx.lineTo(-10, groundY + H * 0.05);
    ctx.closePath();
    ctx.fill();

    // craters
    for (const c of m.craters) {
      const x = this.wrap(c.x * W * 1.6 - m.scroll * 0.6, W * 1.6) - W * 0.3;
      const cy = groundY + H * 0.07 + c.tone * H * 0.1;
      const rw = c.w * W;
      ctx.fillStyle = 'rgba(66,16,12,0.38)';
      ctx.beginPath();
      ctx.ellipse(x, cy, rw, rw * 0.24, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,175,125,0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, cy - 2, rw, rw * 0.24, 0, Math.PI, TAU);
      ctx.stroke();
    }

    // rocks
    for (const r of m.rocks) {
      const x = this.wrap(r.x * W * 1.7 - m.scroll * 0.8, W * 1.7) - W * 0.35;
      const y = groundY + H * 0.045 + r.tone * H * 0.11;
      const size = (6 + r.size * 17) * s;
      this.drawRock(x, y, size, r.tone);
    }

    // drifting dust motes
    ctx.save();
    for (const d of m.dust) {
      const x = this.wrap(d.x * W - m.scroll * 0.35 - t * 12 * d.sp, W);
      const y = H * 0.34 + d.y * H * 0.5;
      ctx.globalAlpha = 0.1 + 0.2 * Math.abs(Math.sin(t * 1.5 + d.ph));
      ctx.fillStyle = '#ffc9a0';
      ctx.beginPath();
      ctx.arc(x, y, 0.6 + d.sp * 1.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawRidge(baseY, amp, offset, color) {
    const { ctx, W, H } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-40, H * 1.5);
    for (let x = -40; x <= W + 40; x += 26) {
      const jag = Math.pow(Math.abs(Math.sin((x + offset) * 0.0095 + 0.8)), 0.55);
      const y =
        baseY -
        (Math.sin((x + offset) * 0.004) * 0.5 +
          Math.sin((x + offset) * 0.011 + 1.7) * 0.26 +
          jag * 0.42) *
          amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 40, H * 1.5);
    ctx.closePath();
    ctx.fill();
  }

  drawRock(x, y, size, tone) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(52,12,8,0.35)';
    ctx.beginPath();
    ctx.ellipse(size * 0.25, size * 0.12, size * 1.15, size * 0.3, 0, 0, TAU);
    ctx.fill();

    const g = ctx.createLinearGradient(-size, -size, size, size);
    g.addColorStop(0, tone > 0.5 ? '#a9553a' : '#8a402f');
    g.addColorStop(0.55, '#67281f');
    g.addColorStop(1, '#38130f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.lineTo(-size * 0.62, -size * 0.82);
    ctx.lineTo(0, -size * 1.12);
    ctx.lineTo(size * 0.7, -size * 0.6);
    ctx.lineTo(size, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,166,116,0.24)';
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, -size * 0.7);
    ctx.lineTo(0, -size * 1.05);
    ctx.lineTo(size * 0.12, -size * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawIntroRocket() {
    const { W, H } = this;
    const t = this.intro.t;
    const scale = (H * 0.3) / 230;
    const baseX = W * 0.815;
    const baseY = H * 0.8 - 100 * scale;

    let x = baseX;
    let y = baseY;
    let angle = -0.06;
    let flame = 0;

    if (t > 12.2) flame = clamp((t - 12.2) / 1.8, 0, 1) * 0.55;
    if (t > 14) {
      const p = clamp((t - 14) / 4.8, 0, 1);
      y = baseY - easeInCubic(p) * H * 0.52;
      x = baseX + p * W * 0.045;
      angle = -0.06 - p * 0.48;
      flame = 0.55 + p * 1.1;
    }
    return { x, y, scale, angle, flame };
  }

  drawIntroAliens(t) {
    if (t < 6.2) return;
    const { ctx, W, H } = this;
    const a = this.introAstronaut();
    const appear = clamp((t - 6.2) / 1.4, 0, 1);
    const runP = clamp((t - 8.4) / 2.5, 0, 1);

    for (let i = 0; i < 3; i += 1) {
      if (t > 11.2) continue;
      const homeX = W * (0.06 + i * 0.075);
      const chaseX = a.x - (175 + i * 85) * this.s;
      const x = lerp(homeX, chaseX, easeInOutCubic(runP));
      const rise = appear * (105 + i * 16) + Math.sin(t * 2.2 + i * 1.4) * 7;
      const y = a.groundY - 30 - rise;
      const scale = ((H * 0.2) / 220) * (0.88 + i * 0.08);
      let alpha = appear;
      if (t > 10.9) alpha *= clamp(1 - (t - 10.9) / 1.6, 0, 1);
      drawAlien(ctx, x, y, scale, t, {
        alpha,
        phase: i * 2.1,
        float: 0,
        armsUp: t > 8.4,
      });
    }
  }

  drawChaseUFOs(t, rocket) {
    const { ctx, s } = this;
    for (let i = 0; i < 3; i += 1) {
      const d = (t - 15 - i * 0.3) * 2;
      if (d < 0) continue;
      const x = rocket.x - (150 + i * 60) * s - d * 40 * s;
      const y = rocket.y + (100 + i * 55) * s + Math.sin(t * 3 + i) * 12;
      drawUFO(ctx, x, y, 0.18 * s, Math.sin(t * 2 + i) * 0.06, t, { phase: i * 1.4 });
    }
  }

  drawLaunchStreaks(alpha) {
    const { ctx, W, H } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i += 1) {
      const x = ((i * 137 + 53) % 1000) / 1000 * W;
      const y = ((this.time * 520 + i * 91) % (H + 220)) - 110;
      ctx.strokeStyle = `rgba(175,228,255,${0.16 * alpha})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 70);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- gameplay ---------- */

  drawSpace() {
    const { ctx, W, H, s } = this;
    const playing = this.state === STATE.PLAYING;

    this.background.draw(ctx, W, H, this.time, {
      boost: playing && this.player.boosting ? 1 : 0,
      mars: this.state === STATE.GAMEOVER ? 0 : clamp(1 - this.elapsed / 18, 0, 1),
      nebula: 0.38,
    });

    this.fleet.draw(ctx, this.time, s);
    this.obstacles.draw(ctx, this.time, s);
    this.powerups.draw(ctx, this.time, s);
    this.player.draw(ctx, this.time);
    this.particles.draw(ctx);

    if (playing && this.player.boosting) this.drawSpeedLines();
  }

  drawSpeedLines() {
    const { ctx, W, H } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i += 1) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const len = 50 + Math.random() * 150;
      ctx.strokeStyle = `rgba(160,230,255,${0.04 + Math.random() * 0.09})`;
      ctx.lineWidth = 1 + Math.random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
