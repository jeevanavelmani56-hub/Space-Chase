import './style.css';
import { AudioEngine } from './audio.js';
import { UI } from './ui.js';
import { Game } from './game.js';

const canvas = document.getElementById('game-canvas');
const audio = new AudioEngine();

let game;
const ui = new UI((action) => game.action(action), audio);
game = new Game(canvas, ui, audio);

// Handy for debugging and automated smoke tests.
window.__SPACE_CHASE__ = game;

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('error', (event) => {
  console.error('[SPACE CHASE] runtime error:', event.error || event.message);
});
