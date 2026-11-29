import { formatScore, formatTime } from './utils.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(onAction, audio) {
    this.onAction = onAction;
    this.audio = audio;
    this.modal = null;
    this.subtitleTimer = null;
    this.toastTimer = null;
    this.lastHUD = {};

    this.el = {
      menu: $('screen-menu'),
      howto: $('screen-howto'),
      settings: $('screen-settings'),
      pause: $('screen-pause'),
      gameover: $('screen-gameover'),
      hud: $('hud'),
      menuBest: $('menu-best'),
      hudScore: $('hud-score'),
      hudDist: $('hud-dist'),
      hudTime: $('hud-time'),
      hudBest: $('hud-best'),
      hullText: $('hull-text'),
      hullSegs: $('hull-segs'),
      shieldText: $('shield-text'),
      shieldFill: $('shield-fill'),
      boostText: $('boost-text'),
      boostFill: $('boost-fill'),
      subtitle: $('subtitle'),
      skip: $('skip-intro'),
      goScore: $('go-score'),
      goDist: $('go-dist'),
      goTime: $('go-time'),
      goBest: $('go-best'),
      newBest: $('new-best'),
      toast: $('toast'),
      btnSound: $('btn-sound'),
      switchSound: $('switch-sound'),
      switchMusic: $('switch-music'),
      switchEffects: $('switch-effects'),
    };

    this.hullSegs = this.el.hullSegs ? [...this.el.hullSegs.children] : [];
    this.bind();
  }

  bind() {
    document.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      if (action) this.onAction(action, target);
    });

    // subtle hover feedback on actionable elements
    document.addEventListener(
      'pointerover',
      (event) => {
        const target = event.target.closest('[data-action], [data-touch]');
        if (!target || target === this._hovered) return;
        this._hovered = target;
        if (this.audio) this.audio.hover();
      },
      { passive: true }
    );

    document.addEventListener('pointerout', (event) => {
      if (!event.relatedTarget) this._hovered = null;
    });
  }

  /* ---------- screens ---------- */

  _hideScreens() {
    for (const key of ['menu', 'howto', 'settings', 'pause', 'gameover']) {
      const node = this.el[key];
      if (node) node.classList.remove('is-active');
    }
    this.modal = null;
  }

  showMenu(best) {
    this._hideScreens();
    this.el.menu.classList.add('is-active');
    this.showHUD(false);
    this.showSkip(false);
    this.hideSubtitle();
    if (best != null) this.setMenuBest(best);
  }

  enterCinematic() {
    this._hideScreens();
    this.showHUD(false);
    this.showSkip(true);
    this.hideSubtitle();
  }

  openModal(name) {
    if (!this.el[name]) return;
    if (this.modal && this.modal !== name) this.el[this.modal].classList.remove('is-active');
    this.modal = name;
    this.el[name].classList.add('is-active');
    const first = this.el[name].querySelector('button');
    if (first) window.setTimeout(() => first.focus({ preventScroll: true }), 60);
  }

  closeModal() {
    if (this.modal) this.el[this.modal].classList.remove('is-active');
    this.modal = null;
  }

  isModalOpen() {
    return !!this.modal;
  }

  showPause(visible) {
    this.el.pause.classList.toggle('is-active', visible);
  }

  showGameOver(stats) {
    this._hideScreens();
    this.el.gameover.classList.add('is-active');
    this.el.goScore.textContent = formatScore(stats.score);
    this.el.goDist.textContent = `${formatScore(stats.distance)} m`;
    this.el.goTime.textContent = formatTime(stats.time);
    this.el.goBest.textContent = formatScore(stats.best);
    this.el.newBest.classList.toggle('show', !!stats.newBest);
    this.showHUD(false);
    this.showSkip(false);
    this.hideSubtitle();
  }

  hideGameOver() {
    this.el.gameover.classList.remove('is-active');
  }

  showHUD(visible) {
    this.el.hud.classList.toggle('is-active', visible);
    this.el.hud.setAttribute('aria-hidden', visible ? 'false' : 'true');
  }

  setMenuBest(best) {
    if (this.el.menuBest) this.el.menuBest.textContent = formatScore(best);
    if (this.el.hudBest) this.el.hudBest.textContent = formatScore(best);
  }

  /* ---------- HUD ---------- */

  updateHUD(data) {
    const prev = this.lastHUD;

    if (data.score !== prev.score) {
      this.el.hudScore.textContent = formatScore(data.score);
      prev.score = data.score;
    }
    if (data.distance !== prev.distance) {
      this.el.hudDist.textContent = `${formatScore(data.distance)} m`;
      prev.distance = data.distance;
    }
    if (data.time !== prev.time) {
      this.el.hudTime.textContent = formatTime(data.time);
      prev.time = data.time;
    }
    if (data.best !== prev.best) {
      this.el.hudBest.textContent = formatScore(data.best);
      prev.best = data.best;
    }
    if (data.hull !== prev.hull) {
      this.el.hullText.textContent = `${data.hull} / 3`;
      this.hullSegs.forEach((seg, i) => {
        seg.classList.toggle('dead', i >= data.hull);
        seg.classList.toggle('low', data.hull === 1 && i < 1);
      });
      prev.hull = data.hull;
    }
    const shieldPct = Math.round((data.shield / 8) * 100);
    if (shieldPct !== prev.shieldPct) {
      this.el.shieldFill.style.width = `${Math.max(0, Math.min(100, shieldPct))}%`;
      this.el.shieldText.textContent = data.shield > 0 ? `${data.shield.toFixed(1)}s` : 'OFF';
      prev.shieldPct = shieldPct;
    }
    const boostPct = Math.round(data.boost);
    if (boostPct !== prev.boostPct) {
      this.el.boostFill.style.width = `${boostPct}%`;
      this.el.boostText.textContent = `${boostPct}%`;
      prev.boostPct = boostPct;
    }
  }

  resetHUDCache() {
    this.lastHUD = {};
  }

  /* ---------- subtitles ---------- */

  setSubtitle(text, tone = '') {
    const node = this.el.subtitle;
    if (!node) return;
    const span = node.querySelector('span');
    if (span) span.textContent = text;
    node.classList.remove('alert', 'cool');
    if (tone) node.classList.add(tone);
    node.classList.add('show');
    if (this.subtitleTimer) window.clearTimeout(this.subtitleTimer);
    this.subtitleTimer = window.setTimeout(() => {
      node.classList.remove('show');
    }, 2600);
  }

  hideSubtitle() {
    if (!this.el.subtitle) return;
    this.el.subtitle.classList.remove('show');
    if (this.subtitleTimer) window.clearTimeout(this.subtitleTimer);
  }

  showSkip(visible) {
    this.el.skip.classList.toggle('show', visible);
  }

  /* ---------- settings ---------- */

  syncSettings(settings) {
    if (this.el.btnSound) this.el.btnSound.textContent = `SOUND: ${settings.sound ? 'ON' : 'OFF'}`;
    const map = [
      [this.el.switchSound, settings.sound],
      [this.el.switchMusic, settings.music],
      [this.el.switchEffects, settings.effects],
    ];
    for (const [node, on] of map) {
      if (node) node.classList.toggle('on', !!on);
    }
    document.querySelectorAll('.toggle-row').forEach((row) => {
      const action = row.dataset.action;
      if (action === 'toggle-sound') row.setAttribute('aria-pressed', String(!!settings.sound));
      if (action === 'toggle-music') row.setAttribute('aria-pressed', String(!!settings.music));
      if (action === 'toggle-effects') row.setAttribute('aria-pressed', String(!!settings.effects));
    });
    document.body.classList.toggle('no-effects', !settings.effects);
  }

  /* ---------- toast ---------- */

  toast(message, duration = 2600) {
    if (!this.el.toast) return;
    this.el.toast.textContent = message;
    this.el.toast.classList.add('show');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.el.toast.classList.remove('show');
    }, duration);
  }
}
