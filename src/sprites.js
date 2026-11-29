import { TAU, clamp, mulberry32 } from './utils.js';

/* ============================================================
   All artwork is generated procedurally on offscreen canvases.
   Nothing depends on external images, so there are no checkerboard
   backgrounds, missing assets or CORS problems on deploy.
   ============================================================ */

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function sprite(key, w, h, draw) {
  let c = cache.get(key);
  if (!c) {
    c = makeCanvas(w, h);
    const g = c.getContext('2d');
    draw(g, w, h);
    cache.set(key, c);
  }
  return c;
}

function roundRect(g, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

function radial(g, x, y, r, stops) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [pos, color] of stops) grad.addColorStop(pos, color);
  return grad;
}

/* ============================================================
   ROCKET
   ============================================================ */

function rocketSprite() {
  return sprite('rocket', 380, 230, (g, w, h) => {
    g.translate(w / 2, h / 2);

    const red = g.createLinearGradient(0, -90, 0, 90);
    red.addColorStop(0, '#ff8d7c');
    red.addColorStop(0.35, '#f02b3f');
    red.addColorStop(1, '#8d0f22');

    // rear fins
    g.fillStyle = red;
    g.beginPath();
    g.moveTo(-112, -30);
    g.quadraticCurveTo(-148, -44, -168, -96);
    g.quadraticCurveTo(-126, -70, -56, -36);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-112, 30);
    g.quadraticCurveTo(-148, 44, -168, 96);
    g.quadraticCurveTo(-126, 70, -56, 36);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(90,10,24,0.55)';
    g.lineWidth = 2;
    g.stroke();

    // engine bell
    g.fillStyle = '#39405a';
    roundRect(g, -142, -25, 34, 50, 7);
    g.fill();
    g.fillStyle = '#1b2034';
    roundRect(g, -155, -20, 20, 40, 5);
    g.fill();
    g.strokeStyle = '#7784a5';
    g.lineWidth = 2;
    roundRect(g, -155, -20, 20, 40, 5);
    g.stroke();
    g.fillStyle = '#8b97b8';
    g.fillRect(-146, -22, 3, 44);

    // hull
    const hull = new Path2D();
    hull.moveTo(-112, -33);
    hull.lineTo(48, -44);
    hull.bezierCurveTo(112, -42, 142, -20, 166, 0);
    hull.bezierCurveTo(142, 20, 112, 42, 48, 44);
    hull.lineTo(-112, 33);
    hull.quadraticCurveTo(-126, 0, -112, -33);
    hull.closePath();

    const body = g.createLinearGradient(0, -46, 0, 46);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.32, '#f1f5fd');
    body.addColorStop(0.72, '#c6d0e6');
    body.addColorStop(1, '#8894b1');
    g.fillStyle = body;
    g.fill(hull);

    g.save();
    g.clip(hull);

    // red nose cone
    const nose = g.createLinearGradient(0, -46, 0, 46);
    nose.addColorStop(0, '#ff9c88');
    nose.addColorStop(0.45, '#ef2f42');
    nose.addColorStop(1, '#9d1024');
    g.fillStyle = nose;
    g.beginPath();
    g.moveTo(80, -50);
    g.bezierCurveTo(118, -42, 142, -20, 166, 0);
    g.bezierCurveTo(142, 20, 118, 42, 80, 50);
    g.closePath();
    g.fill();

    // stripes
    g.fillStyle = '#e02a3a';
    g.fillRect(-34, -46, 15, 92);
    g.fillRect(-88, -46, 7, 92);
    g.fillStyle = 'rgba(45,60,100,0.35)';
    g.fillRect(-34, -46, 4, 92);

    // panel seams
    g.strokeStyle = 'rgba(90,110,150,0.28)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(62, -44);
    g.lineTo(62, 44);
    g.moveTo(-58, -40);
    g.lineTo(-58, 40);
    g.stroke();

    // top highlight
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.beginPath();
    g.ellipse(4, -28, 96, 6, -0.02, 0, TAU);
    g.fill();

    // rivets
    g.fillStyle = 'rgba(80,96,130,0.6)';
    for (let x = -92; x < 66; x += 26) {
      g.beginPath();
      g.arc(x, 30, 2, 0, TAU);
      g.fill();
    }

    g.restore();

    // hull outline
    g.strokeStyle = 'rgba(60,75,110,0.55)';
    g.lineWidth = 2.4;
    g.stroke(hull);

    // porthole
    g.fillStyle = '#d8e2f4';
    g.beginPath();
    g.arc(24, 0, 29, 0, TAU);
    g.fill();
    g.fillStyle = '#5c6880';
    g.beginPath();
    g.arc(24, 0, 25, 0, TAU);
    g.fill();
    g.fillStyle = radial(g, 18, -8, 24, [
      [0, '#d8fbff'],
      [0.35, '#4ec9ee'],
      [0.75, '#1667b8'],
      [1, '#081c4c'],
    ]);
    g.beginPath();
    g.arc(24, 0, 22, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(24, 0, 16, -2.5, -1.35);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    g.arc(13, -10, 3.4, 0, TAU);
    g.fill();

    // small red nav light
    g.fillStyle = '#ff4d5e';
    g.beginPath();
    g.arc(-104, -30, 4.5, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,77,94,0.4)';
    g.beginPath();
    g.arc(-104, -30, 10, 0, TAU);
    g.fill();
  });
}

export function drawRocket(ctx, x, y, scale, angle = 0, opts = {}) {
  const flame = clamp(opts.flame ?? 0, 0, 1.6);
  const t = opts.t || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (flame > 0.02) {
    const flick = 0.82 + Math.sin(t * 42) * 0.18;
    const len = (64 + flame * 170) * flick;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = radial(ctx, -160, 0, len * 1.25, [
      [0, 'rgba(255,190,110,0.55)'],
      [0.5, 'rgba(255,110,50,0.22)'],
      [1, 'rgba(255,80,30,0)'],
    ]);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-160, 0, len * 1.25, 0, TAU);
    ctx.fill();

    const grad = ctx.createLinearGradient(-150, 0, -150 - len, 0);
    grad.addColorStop(0, 'rgba(255,255,235,0.98)');
    grad.addColorStop(0.22, 'rgba(255,225,150,0.95)');
    grad.addColorStop(0.55, 'rgba(255,150,60,0.8)');
    grad.addColorStop(1, 'rgba(255,60,30,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-148, -17);
    ctx.quadraticCurveTo(-150 - len * 0.55, -len * 0.32, -150 - len, 0);
    ctx.quadraticCurveTo(-150 - len * 0.55, len * 0.32, -148, 17);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(180,245,255,0.95)';
    ctx.beginPath();
    ctx.moveTo(-148, -7);
    ctx.quadraticCurveTo(-150 - len * 0.35, -len * 0.12, -150 - len * 0.55, 0);
    ctx.quadraticCurveTo(-150 - len * 0.35, len * 0.12, -148, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.drawImage(rocketSprite(), -190, -115, 380, 230);
  ctx.restore();
}

/* ============================================================
   ASTRONAUT
   ============================================================ */

export function drawAstronaut(ctx, x, y, s, t = 0, opts = {}) {
  const mode = opts.mode || 'idle';
  const facing = opts.facing ?? 1;
  const phase = opts.phase ?? t * 7;
  const alpha = opts.alpha ?? 1;
  const walk = mode === 'walk' || mode === 'run';
  const run = mode === 'run';

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  if (opts.shadow !== false) {
    ctx.save();
    ctx.globalAlpha *= 0.32;
    ctx.fillStyle = '#2a0b10';
    ctx.beginPath();
    ctx.ellipse(0, 4, 48, 10, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  const bob = walk ? Math.abs(Math.sin(phase)) * (run ? 6 : 3) : Math.sin(t * 1.7) * 1.8;
  ctx.translate(0, -bob);
  ctx.rotate(run ? -0.12 : 0);

  const swing = run ? 0.95 : 0.45;
  const aL = walk ? Math.sin(phase) * swing : 0.14;
  const aR = walk ? -Math.sin(phase) * swing : -0.14;
  const kneeL = walk ? Math.max(0, -Math.sin(phase)) * (run ? 0.85 : 0.35) : 0.06;
  const kneeR = walk ? Math.max(0, Math.sin(phase)) * (run ? 0.85 : 0.35) : 0.06;

  const suit = '#f2f6ff';
  const suitMid = '#dbe4f6';
  const suitShade = '#b7c3dd';
  const glove = '#2b3350';
  const accent = '#e23b4e';

  const leg = (angle, knee, shade) => {
    ctx.save();
    ctx.translate(shade ? -9 : 6, -58);
    ctx.rotate(angle);
    ctx.fillStyle = shade ? '#c6d1e7' : suit;
    roundRect(ctx, -12, -4, 24, 30, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,55,90,0.16)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.translate(0, 24);
    ctx.rotate(knee);
    ctx.fillStyle = shade ? '#b3c0da' : suitMid;
    roundRect(ctx, -10, 0, 20, 24, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = glove;
    roundRect(ctx, -12, 19, 27, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#5a6482';
    roundRect(ctx, -12, 19, 27, 4, 3);
    ctx.fill();
    ctx.restore();
  };

  const arm = (angle, shade) => {
    ctx.save();
    ctx.translate(shade ? -24 : 24, -112);
    ctx.rotate(angle);
    ctx.fillStyle = shade ? '#c6d1e7' : suit;
    roundRect(ctx, -9, -3, 18, 27, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,55,90,0.16)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.translate(0, 22);
    ctx.rotate(shade ? -0.35 : 0.35);
    ctx.fillStyle = shade ? '#b3c0da' : suitMid;
    roundRect(ctx, -8, 0, 16, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = glove;
    ctx.beginPath();
    ctx.arc(0, 24, 8.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-8.5, 16, 17, 3.5);
    ctx.restore();
  };

  // backpack
  ctx.fillStyle = '#9aa6c2';
  roundRect(ctx, -48, -120, 28, 62, 9);
  ctx.fill();
  ctx.fillStyle = '#c8d3e8';
  roundRect(ctx, -45, -116, 18, 54, 7);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-45, -98, 18, 5);
  ctx.fillStyle = '#7d89a8';
  roundRect(ctx, -52, -106, 8, 34, 4);
  ctx.fill();

  arm(aR, true);
  leg(aR, kneeR, true);

  // torso
  const torso = ctx.createLinearGradient(-30, -124, 30, -56);
  torso.addColorStop(0, '#ffffff');
  torso.addColorStop(0.55, suitMid);
  torso.addColorStop(1, suitShade);
  ctx.fillStyle = torso;
  roundRect(ctx, -30, -124, 60, 70, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(45,60,95,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // belt + red accents
  ctx.fillStyle = '#39425f';
  roundRect(ctx, -30, -70, 60, 9, 4);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-30, -64, 60, 4);
  ctx.fillRect(18, -112, 8, 22);

  // chest panel
  ctx.fillStyle = '#c3cee4';
  roundRect(ctx, -14, -110, 33, 27, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(50,65,100,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#101a33';
  roundRect(ctx, -9, -106, 15, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#54f2ff';
  ctx.fillRect(-7, -104, 11, 2);
  ctx.fillRect(-7, -100, 7, 1.5);
  ctx.fillStyle = '#ff4d5e';
  ctx.beginPath();
  ctx.arc(14, -101, 3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffcf6b';
  ctx.beginPath();
  ctx.arc(14, -92, 2.6, 0, TAU);
  ctx.fill();

  // suit wrinkles
  ctx.strokeStyle = 'rgba(70,85,120,0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-22, -84);
  ctx.quadraticCurveTo(-8, -80, 10, -86);
  ctx.moveTo(-20, -76);
  ctx.quadraticCurveTo(-4, -72, 18, -78);
  ctx.stroke();

  leg(aL, kneeL, false);
  arm(aL, false);

  // neck ring
  ctx.fillStyle = '#98a5c1';
  ctx.beginPath();
  ctx.ellipse(0, -126, 23, 8, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.ellipse(0, -128, 19, 5, 0, 0, TAU);
  ctx.fill();

  // helmet
  const helm = ctx.createRadialGradient(-12, -168, 6, 2, -150, 48);
  helm.addColorStop(0, '#ffffff');
  helm.addColorStop(0.62, '#eef3ff');
  helm.addColorStop(1, '#b7c3dd');
  ctx.fillStyle = helm;
  ctx.beginPath();
  ctx.arc(2, -152, 37, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,75,110,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // visor
  ctx.save();
  ctx.translate(10, -150);
  ctx.rotate(-0.1);
  const visor = ctx.createLinearGradient(-24, -26, 22, 26);
  visor.addColorStop(0, '#1c2a55');
  visor.addColorStop(0.4, '#0b1430');
  visor.addColorStop(0.75, '#050a1c');
  visor.addColorStop(1, '#1b2b52');
  ctx.fillStyle = visor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 28, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,255,0.5)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // visor reflections
  ctx.fillStyle = 'rgba(120,215,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(-10, -9, 9, 5, -0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(-13, -12, 2.2, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4, 6, 1.4, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, -2, 1, 0, TAU);
  ctx.fill();
  ctx.restore();

  // helmet rim + light
  ctx.strokeStyle = '#aebbd6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(2, -152, 36, 0.45, Math.PI - 0.45, true);
  ctx.stroke();
  ctx.fillStyle = accent;
  roundRect(ctx, -30, -158, 9, 15, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, -28, -156, 3, 6, 1.5);
  ctx.fill();

  ctx.restore();
}

/* ============================================================
   ALIEN
   ============================================================ */

export function drawAlien(ctx, x, y, s, t = 0, opts = {}) {
  const alpha = opts.alpha ?? 1;
  const bob = Math.sin(t * 2.2 + (opts.phase || 0)) * 4 + (opts.float || 0);

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);

  if (opts.glow !== false) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= 0.5;
    ctx.fillStyle = radial(ctx, 0, -150 * s, 150 * s, [
      [0, 'rgba(180,90,255,0.35)'],
      [1, 'rgba(120,40,220,0)'],
    ]);
    ctx.beginPath();
    ctx.arc(0, -150 * s, 150 * s, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.translate(0, bob);
  ctx.scale(s, s);

  // legs
  ctx.strokeStyle = '#a15fe0';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -52);
  ctx.lineTo(-16, -16);
  ctx.lineTo(-20, -2);
  ctx.moveTo(12, -52);
  ctx.lineTo(16, -16);
  ctx.lineTo(20, -2);
  ctx.stroke();
  ctx.fillStyle = '#8b45cf';
  ctx.beginPath();
  ctx.ellipse(-23, 0, 13, 5, -0.2, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(23, 0, 13, 5, 0.2, 0, TAU);
  ctx.fill();

  // torso
  const body = ctx.createLinearGradient(-24, -100, 26, -40);
  body.addColorStop(0, '#e3b7ff');
  body.addColorStop(0.5, '#b06aef');
  body.addColorStop(1, '#7a2fc0');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-24, -100);
  ctx.bezierCurveTo(-30, -80, -18, -56, -10, -46);
  ctx.lineTo(10, -46);
  ctx.bezierCurveTo(18, -56, 30, -80, 24, -100);
  ctx.closePath();
  ctx.fill();

  // arms
  const armSwing = opts.armsUp ? -0.7 : 0.25;
  ctx.strokeStyle = '#b06aef';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-22, -94);
  ctx.quadraticCurveTo(-40, -78 + armSwing * 12, -38, -52);
  ctx.moveTo(22, -94);
  ctx.quadraticCurveTo(40, -78 + armSwing * 12, 38, -52);
  ctx.stroke();
  ctx.fillStyle = '#c98bf5';
  ctx.beginPath();
  ctx.arc(-38, -50, 5.5, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(38, -50, 5.5, 0, TAU);
  ctx.fill();

  // head
  const head = ctx.createLinearGradient(-60, -215, 55, -100);
  head.addColorStop(0, '#f6dcff');
  head.addColorStop(0.28, '#d9a4ff');
  head.addColorStop(0.62, '#a25ae6');
  head.addColorStop(1, '#63219f');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(0, -220);
  ctx.bezierCurveTo(-48, -222, -80, -190, -74, -150);
  ctx.bezierCurveTo(-69, -119, -42, -102, 0, -100);
  ctx.bezierCurveTo(42, -102, 69, -119, 74, -150);
  ctx.bezierCurveTo(80, -190, 48, -222, 0, -220);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,20,110,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // head highlight
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-28, -196, 22, 9, -0.5, 0, TAU);
  ctx.fill();

  const eye = (cx, cy, rot, scale = 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    const dark = ctx.createLinearGradient(0, -26, 0, 26);
    dark.addColorStop(0, '#120a2a');
    dark.addColorStop(0.55, '#0a0618');
    dark.addColorStop(1, '#231046');
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-31, 0);
    ctx.bezierCurveTo(-24, -26, 22, -28, 31, 0);
    ctx.bezierCurveTo(22, 23, -24, 23, -31, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,190,0.55)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = 'rgba(80,190,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(7, 8, 11, 6, 0.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(150,240,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(9, 9, 5, 3, 0.1, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-11, -8, 7, 4.6, -0.45, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(12, -12, 2, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  eye(-27, -168, 0.18);
  eye(27, -168, -0.18);

  // nose + mouth
  ctx.fillStyle = 'rgba(90,35,140,0.55)';
  ctx.beginPath();
  ctx.arc(-5, -140, 2.2, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(5, -140, 2.2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,30,120,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -128);
  ctx.quadraticCurveTo(0, -124, 7, -128);
  ctx.stroke();

  ctx.restore();
}

/* ============================================================
   ALIEN SAUCER
   ============================================================ */

function ufoSprite() {
  return sprite('ufo', 340, 200, (g, w, h) => {
    g.translate(w / 2, 120);

    // underside glow
    g.fillStyle = radial(g, 0, 18, 110, [
      [0, 'rgba(120,255,180,0.45)'],
      [1, 'rgba(40,200,120,0)'],
    ]);
    g.beginPath();
    g.arc(0, 18, 110, 0, TAU);
    g.fill();

    // lower hull
    const lower = g.createLinearGradient(0, -10, 0, 46);
    lower.addColorStop(0, '#2f9b55');
    lower.addColorStop(0.5, '#1c7a3c');
    lower.addColorStop(1, '#0b4424');
    g.fillStyle = lower;
    g.beginPath();
    g.ellipse(0, 14, 138, 34, 0, 0, TAU);
    g.fill();

    // blue rim
    const rim = g.createLinearGradient(0, -36, 0, 6);
    rim.addColorStop(0, '#9fe8ff');
    rim.addColorStop(0.4, '#3f9ed6');
    rim.addColorStop(1, '#155a8a');
    g.fillStyle = rim;
    g.beginPath();
    g.ellipse(0, -8, 146, 32, 0, 0, TAU);
    g.fill();

    // main disc
    const disc = g.createLinearGradient(0, -44, 0, 30);
    disc.addColorStop(0, '#c6ff8e');
    disc.addColorStop(0.28, '#7fdd54');
    disc.addColorStop(0.65, '#3aa63e');
    disc.addColorStop(1, '#14622c');
    g.fillStyle = disc;
    g.beginPath();
    g.ellipse(0, -18, 142, 38, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(20,80,40,0.45)';
    g.lineWidth = 2;
    g.stroke();

    // upper hull
    g.fillStyle = disc;
    g.beginPath();
    g.ellipse(0, -30, 118, 26, 0, 0, TAU);
    g.fill();

    // dome base
    g.fillStyle = '#3b8fc4';
    g.beginPath();
    g.ellipse(0, -42, 64, 14, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#7fd8ff';
    g.beginPath();
    g.ellipse(0, -44, 60, 10, 0, 0, TAU);
    g.fill();

    // glass dome
    const dome = g.createRadialGradient(-16, -92, 6, 0, -74, 62);
    dome.addColorStop(0, '#ffd9a0');
    dome.addColorStop(0.28, '#ffab4d');
    dome.addColorStop(0.68, '#ef6a1f');
    dome.addColorStop(1, '#a32c08');
    g.fillStyle = dome;
    g.beginPath();
    g.ellipse(0, -78, 58, 52, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255,220,170,0.6)';
    g.lineWidth = 3;
    g.stroke();

    // alien pilot silhouette
    g.save();
    g.globalAlpha = 0.75;
    g.fillStyle = '#5a2196';
    g.beginPath();
    g.ellipse(0, -72, 22, 24, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#0a0618';
    g.beginPath();
    g.ellipse(-8, -76, 7, 9, 0.2, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(8, -76, 7, 9, -0.2, 0, TAU);
    g.fill();
    g.restore();

    // dome highlight
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath();
    g.ellipse(-18, -96, 18, 10, -0.5, 0, TAU);
    g.fill();

    // lights
    for (let i = 0; i < 7; i += 1) {
      const a = Math.PI * 0.12 + (i / 6) * Math.PI * 0.76;
      const x = Math.cos(a) * 118;
      const y = -18 + Math.sin(a) * 30;
      const orange = i % 2 === 0;
      g.fillStyle = orange ? '#ffb347' : '#b6ff5e';
      g.beginPath();
      g.arc(x, y, 6.5, 0, TAU);
      g.fill();
      g.fillStyle = orange ? 'rgba(255,170,60,0.35)' : 'rgba(160,255,90,0.35)';
      g.beginPath();
      g.arc(x, y, 14, 0, TAU);
      g.fill();
    }

    // beam
    g.fillStyle = 'rgba(150,255,200,0.18)';
    g.beginPath();
    g.moveTo(-30, 40);
    g.lineTo(30, 40);
    g.lineTo(66, 86);
    g.lineTo(-66, 86);
    g.closePath();
    g.fill();
  });
}

export function drawUFO(ctx, x, y, s, angle = 0, t = 0, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);

  if (opts.glow !== false) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.5 + Math.sin(t * 4 + (opts.phase || 0)) * 0.2;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = radial(ctx, 0, 10, 120, [
      [0, 'rgba(120,255,170,0.3)'],
      [1, 'rgba(80,255,160,0)'],
    ]);
    ctx.beginPath();
    ctx.arc(0, 10, 120, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.drawImage(ufoSprite(), -170, -120, 340, 200);

  // animated lights
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i += 1) {
    const a = Math.PI * 0.12 + (i / 6) * Math.PI * 0.76;
    const lx = Math.cos(a) * 118;
    const ly = -18 + Math.sin(a) * 30;
    const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(t * 6 - i * 0.9));
    ctx.globalAlpha = pulse;
    ctx.fillStyle = i % 2 === 0 ? '#ffb347' : '#b6ff5e';
    ctx.beginPath();
    ctx.arc(lx, ly, 4.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

/* ============================================================
   ASTEROIDS + DEBRIS
   ============================================================ */

function asteroidSprite(variant) {
  return sprite(`asteroid-${variant}`, 260, 260, (g, w, h) => {
    const rnd = mulberry32(variant * 9781 + 37);
    const cx = w / 2;
    const cy = h / 2;
    const base = 84 + rnd() * 14;
    const n = 11 + Math.floor(rnd() * 4);
    const pts = [];
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      const r = base * (0.76 + rnd() * 0.3);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }

    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();

    const fill = g.createRadialGradient(cx - 34, cy - 38, 8, cx, cy, base * 1.25);
    fill.addColorStop(0, '#a89aac');
    fill.addColorStop(0.35, '#6f6478');
    fill.addColorStop(0.72, '#443a50');
    fill.addColorStop(1, '#211b2c');
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = 'rgba(20,14,28,0.8)';
    g.lineWidth = 2;
    g.stroke();

    g.save();
    g.clip();

    // craters
    const craters = 3 + Math.floor(rnd() * 4);
    for (let i = 0; i < craters; i += 1) {
      const cxp = cx + (rnd() - 0.5) * base * 1.2;
      const cyp = cy + (rnd() - 0.5) * base * 1.2;
      const cr = 7 + rnd() * 22;
      g.fillStyle = 'rgba(28,22,38,0.55)';
      g.beginPath();
      g.ellipse(cxp, cyp, cr, cr * (0.6 + rnd() * 0.4), rnd() * TAU, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(190,175,200,0.16)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(cxp - 2, cyp - 2, cr, cr * 0.7, 0, 0, TAU);
      g.stroke();
    }

    // speckles
    g.fillStyle = 'rgba(210,200,225,0.2)';
    for (let i = 0; i < 16; i += 1) {
      g.beginPath();
      g.arc(cx + (rnd() - 0.5) * base * 1.7, cy + (rnd() - 0.5) * base * 1.7, rnd() * 2.2, 0, TAU);
      g.fill();
    }

    // rim light
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(120,220,255,0.22)';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, base * 0.86, Math.PI * 1.05, Math.PI * 1.6);
    g.stroke();
    g.strokeStyle = 'rgba(190,120,255,0.16)';
    g.beginPath();
    g.arc(cx, cy, base * 0.84, Math.PI * 0.1, Math.PI * 0.55);
    g.stroke();
    g.restore();
  });
}

export function drawAsteroid(ctx, x, y, scale, rotation = 0, variant = 0, glow = true) {
  const img = asteroidSprite(variant % 6);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  if (glow) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = radial(ctx, 0, 0, 120 * scale, [
      [0, 'rgba(150,120,190,0.35)'],
      [1, 'rgba(100,80,150,0)'],
    ]);
    ctx.beginPath();
    ctx.arc(0, 0, 120 * scale, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.drawImage(img, (-130 * scale), (-130 * scale), 260 * scale, 260 * scale);
  ctx.restore();
}

function debrisSprite(variant) {
  return sprite(`debris-${variant}`, 180, 180, (g, w, h) => {
    const rnd = mulberry32(variant * 331 + 11);
    g.translate(w / 2, h / 2);
    const ww = 54 + rnd() * 16;
    const hh = 38 + rnd() * 12;

    g.beginPath();
    g.moveTo(-ww, -hh * 0.7);
    g.lineTo(-ww * 0.55, -hh);
    g.lineTo(ww * 0.6, -hh * 0.8);
    g.lineTo(ww, -hh * 0.2);
    g.lineTo(ww * 0.82, hh * 0.85);
    g.lineTo(-ww * 0.5, hh);
    g.lineTo(-ww * 0.9, hh * 0.35);
    g.closePath();

    const grad = g.createLinearGradient(-ww, -hh, ww, hh);
    grad.addColorStop(0, '#b9c6de');
    grad.addColorStop(0.4, '#6f7d99');
    grad.addColorStop(1, '#2c3550');
    g.fillStyle = grad;
    g.fill();
    g.strokeStyle = 'rgba(20,28,46,0.8)';
    g.lineWidth = 2;
    g.stroke();

    g.save();
    g.clip();

    // panel lines
    g.strokeStyle = 'rgba(20,28,46,0.5)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-ww * 0.7, -hh * 0.2);
    g.lineTo(ww * 0.7, -hh * 0.2);
    g.moveTo(0, -hh);
    g.lineTo(0, hh);
    g.stroke();

    // hazard stripes
    g.fillStyle = 'rgba(255,154,77,0.8)';
    g.save();
    g.translate(-ww * 0.4, hh * 0.3);
    g.rotate(-0.3);
    for (let i = 0; i < 4; i += 1) g.fillRect(i * 18, 0, 8, 30);
    g.restore();

    // rivets
    g.fillStyle = 'rgba(220,235,255,0.5)';
    for (let i = 0; i < 5; i += 1) {
      g.beginPath();
      g.arc(-ww * 0.6 + i * 22, -hh * 0.62, 2.2, 0, TAU);
      g.fill();
    }

    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(120,220,255,0.25)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-ww * 0.85, -hh * 0.6);
    g.lineTo(ww * 0.55, -hh * 0.75);
    g.stroke();
    g.restore();

    // antenna
    g.strokeStyle = '#8b98b4';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(ww * 0.6, -hh * 0.5);
    g.lineTo(ww * 1.15, -hh * 1.2);
    g.stroke();
    g.fillStyle = '#ff4d5e';
    g.beginPath();
    g.arc(ww * 1.15, -hh * 1.2, 3.4, 0, TAU);
    g.fill();
  });
}

export function drawDebris(ctx, x, y, scale, rotation = 0, variant = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.drawImage(debrisSprite(variant % 3), -90 * scale, -90 * scale, 180 * scale, 180 * scale);
  ctx.restore();
}

/* ============================================================
   POWER-UPS
   ============================================================ */

const PU_COLORS = {
  energy: ['#d9feff', '#54f2ff', '#0b6fa8'],
  shield: ['#eef1ff', '#8a9dff', '#3a2fd0'],
  boost: ['#fff1d6', '#ff9a4d', '#b5350f'],
};

export function drawPowerUp(ctx, item, t, s = 1) {
  const { x, y, type } = item;
  const phase = item.phase || 0;
  const bob = Math.sin(t * 3 + phase) * 7 * s;
  const r = 23 * s;
  const [light, mid, dark] = PU_COLORS[type] || PU_COLORS.energy;

  ctx.save();
  ctx.translate(x, y + bob);

  // halo
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.7 + Math.sin(t * 5 + phase) * 0.3;
  ctx.globalAlpha = 0.5 * pulse;
  ctx.fillStyle = radial(ctx, 0, 0, 62 * s, [
    [0, `${mid}88`],
    [0.5, `${mid}33`],
    [1, `${mid}00`],
  ]);
  ctx.beginPath();
  ctx.arc(0, 0, 62 * s, 0, TAU);
  ctx.fill();
  ctx.restore();

  // rotating ring
  ctx.save();
  ctx.rotate(t * 1.4 + phase);
  ctx.strokeStyle = `${mid}aa`;
  ctx.lineWidth = 2 * s;
  ctx.setLineDash([6 * s, 8 * s]);
  ctx.beginPath();
  ctx.arc(0, 0, 31 * s, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // core orb
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  grad.addColorStop(0, light);
  grad.addColorStop(0.45, mid);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();

  // icon
  ctx.strokeStyle = 'rgba(6,18,32,0.8)';
  ctx.fillStyle = 'rgba(6,18,32,0.85)';
  ctx.lineWidth = 2.4 * s;
  if (type === 'energy') {
    ctx.beginPath();
    ctx.moveTo(2 * s, -12 * s);
    ctx.lineTo(-7 * s, 2 * s);
    ctx.lineTo(0, 2 * s);
    ctx.lineTo(-2 * s, 12 * s);
    ctx.lineTo(8 * s, -3 * s);
    ctx.lineTo(1 * s, -3 * s);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -12 * s);
    ctx.lineTo(10 * s, -7 * s);
    ctx.lineTo(10 * s, 2 * s);
    ctx.quadraticCurveTo(10 * s, 10 * s, 0, 13 * s);
    ctx.quadraticCurveTo(-10 * s, 10 * s, -10 * s, 2 * s);
    ctx.lineTo(-10 * s, -7 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-9 * s, -8 * s);
    ctx.lineTo(0, 0);
    ctx.lineTo(-9 * s, 8 * s);
    ctx.moveTo(0, -8 * s);
    ctx.lineTo(9 * s, 0);
    ctx.lineTo(0, 8 * s);
    ctx.stroke();
  }

  // glint
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.35, -r * 0.45, r * 0.22, r * 0.12, -0.6, 0, TAU);
  ctx.fill();

  ctx.restore();
}

/* ============================================================
   PLANETS + NEBULA
   ============================================================ */

function planetSprite(kind) {
  return sprite(`planet-${kind}`, 512, 512, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = 200;
    const rnd = mulberry32(kind === 'mars' ? 777 : 4242);

    // atmosphere
    g.fillStyle = radial(g, cx, cy, 250, [
      [0.72, kind === 'mars' ? 'rgba(255,120,70,0.35)' : 'rgba(150,120,255,0.3)'],
      [0.86, kind === 'mars' ? 'rgba(255,90,40,0.12)' : 'rgba(120,90,255,0.1)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    g.beginPath();
    g.arc(cx, cy, 250, 0, TAU);
    g.fill();

    const base = g.createRadialGradient(cx - 70, cy - 80, 30, cx, cy, r);
    if (kind === 'mars') {
      base.addColorStop(0, '#ff9a63');
      base.addColorStop(0.45, '#d95a2f');
      base.addColorStop(0.8, '#8e2c18');
      base.addColorStop(1, '#3d0f0a');
    } else {
      base.addColorStop(0, '#c7b4ff');
      base.addColorStop(0.4, '#7f5cd6');
      base.addColorStop(0.78, '#3c2a86');
      base.addColorStop(1, '#150d38');
    }
    g.fillStyle = base;
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.fill();

    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.clip();

    // bands / continents
    const bandCount = kind === 'mars' ? 34 : 22;
    for (let i = 0; i < bandCount; i += 1) {
      const y = cy - r + rnd() * r * 2;
      const ww = 30 + rnd() * 170;
      const hh = kind === 'mars' ? 3 + rnd() * 9 : 6 + rnd() * 20;
      g.fillStyle =
        kind === 'mars'
          ? `rgba(96,28,18,${0.05 + rnd() * 0.12})`
          : `rgba(210,190,255,${0.06 + rnd() * 0.16})`;
      g.beginPath();
      g.ellipse(cx - 160 + rnd() * 320, y, ww, hh, (rnd() - 0.5) * 0.4, 0, TAU);
      g.fill();
    }

    if (kind === 'mars') {
      // polar cap with a soft edge
      const cap = g.createRadialGradient(cx, cy - r + 20, 2, cx, cy - r + 20, 64);
      cap.addColorStop(0, 'rgba(255,245,240,0.5)');
      cap.addColorStop(0.55, 'rgba(255,235,225,0.22)');
      cap.addColorStop(1, 'rgba(255,225,215,0)');
      g.fillStyle = cap;
      g.beginPath();
      g.ellipse(cx, cy - r + 24, 56, 22, 0, 0, TAU);
      g.fill();

      // small craters
      for (let i = 0; i < 16; i += 1) {
        const a = rnd() * TAU;
        const d = rnd() * r * 0.82;
        const cr = 2.5 + rnd() * 9;
        g.fillStyle = `rgba(72,22,14,${0.12 + rnd() * 0.14})`;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, cr, cr * 0.72, rnd() * TAU, 0, TAU);
        g.fill();
        g.strokeStyle = 'rgba(255,180,140,0.12)';
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * d - 1, cy + Math.sin(a) * d - 1, cr, cr * 0.72, 0, 0, TAU);
        g.stroke();
      }

      // surface grit
      for (let i = 0; i < 90; i += 1) {
        const a = rnd() * TAU;
        const d = Math.sqrt(rnd()) * r;
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,190,150,0.08)' : 'rgba(60,16,10,0.1)';
        g.beginPath();
        g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + rnd() * 3, 0, TAU);
        g.fill();
      }
    } else {
      // ring shadow band
      g.fillStyle = 'rgba(255,240,255,0.12)';
      g.beginPath();
      g.ellipse(cx, cy + 40, r, 26, -0.12, 0, TAU);
      g.fill();
    }

    // terminator shadow
    const shadow = g.createLinearGradient(cx - 40, cy - 140, cx + 190, cy + 160);
    shadow.addColorStop(0, 'rgba(0,0,0,0)');
    shadow.addColorStop(0.55, 'rgba(2,2,10,0.25)');
    shadow.addColorStop(1, 'rgba(2,2,10,0.85)');
    g.fillStyle = shadow;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);

    // rim light
    g.strokeStyle = kind === 'mars' ? 'rgba(255,180,130,0.55)' : 'rgba(200,170,255,0.5)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx, cy, r - 3, Math.PI * 0.75, Math.PI * 1.45);
    g.stroke();
    g.restore();
  });
}

export function drawPlanet(ctx, x, y, radius, kind = 'mars', alpha = 1) {
  const img = planetSprite(kind);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

export function drawNebula(ctx, x, y, size, alpha = 0.4, tint = 0) {
  const img = nebulaSprite(tint);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
  ctx.restore();
}

function nebulaSprite(tint) {
  return sprite(`nebula-${tint}`, 640, 640, (g, w, h) => {
    const rnd = mulberry32(tint * 911 + 5);
    const palettes = [
      ['rgba(120,70,255,', 'rgba(60,120,255,', 'rgba(255,80,180,'],
      ['rgba(60,190,255,', 'rgba(120,80,255,', 'rgba(255,120,90,'],
    ];
    const pal = palettes[tint % palettes.length];
    for (let i = 0; i < 9; i += 1) {
      const cx = 120 + rnd() * 400;
      const cy = 120 + rnd() * 400;
      const r = 60 + rnd() * 190;
      const c = pal[i % pal.length];
      g.fillStyle = radial(g, cx, cy, r, [
        [0, `${c}${0.22 + rnd() * 0.18})`],
        [0.5, `${c}0.08)`],
        [1, `${c}0)`],
      ]);
      g.beginPath();
      g.arc(cx, cy, r, 0, TAU);
      g.fill();
    }
    // stars inside nebula
    g.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 70; i += 1) {
      g.globalAlpha = 0.2 + rnd() * 0.6;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, rnd() * 1.4, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;

    // fade the whole texture to zero at the edges so tiles never show seams
    g.globalCompositeOperation = 'destination-in';
    const mask = g.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.62, 'rgba(255,255,255,0.9)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = mask;
    g.fillRect(0, 0, w, h);
  });
}
