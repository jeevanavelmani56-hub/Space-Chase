# SPACE CHASE

> **ESCAPE MARS. SURVIVE SPACE.**

A cinematic 2D arcade survival game built with plain HTML5 Canvas, CSS3 and modern ES modules. You are the last astronaut on a Mars outpost. Purple aliens emerge from the dunes, you sprint to the rocket, launch into orbit, and then outrun an endless debris field while the alien fleet hunts you through deep space.

Everything — characters, planets, nebulae, asteroids, UI, and sound — is generated procedurally at runtime. There are no external image or audio assets, so the game has no missing-asset or CORS problems and deploys anywhere static files are served.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Controls](#controls)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [How the game works](#how-the-game-works)
- [Deploy to GitHub](#deploy-to-github)
- [Deploy to Vercel](#deploy-to-vercel)
- [Customization](#customization)
- [Browser support](#browser-support)
- [License](#license)

---

## Features

- **Cinematic intro** — a three-act Mars sequence: exploration, alien arrival, and a rocket launch with camera shake, dust, ignition smoke and a parallax starfield.
- **Endless chase gameplay** — free 2D movement inside a scrolling space corridor, with delta-time physics and soft bounds.
- **Alien UFO fleet** — three saucers trail you, telegraph their lunges, and strike if you get careless.
- **Readable obstacle patterns** — single asteroids, debris clusters, drifting diagonal lines, meteor streaks, and asteroid "gates" with a single clear opening.
- **Power-ups** — Energy (score + boost), Shield (8 seconds of collision immunity) and Boost (refill the tank).
- **Hull system** — three hull points, brief invulnerability after a hit, screen flash and shake feedback.
- **Progressive difficulty** — scroll speed, spawn rate and alien aggression ramp up over 90 seconds.
- **Persistent progress** — best score, settings, and whether the intro has been seen are stored in `localStorage`.
- **Synthesized audio** — engine, pickups, impacts, launch and an ambient deep-space pad, all generated with the Web Audio API. Independent sound / music / effects toggles.
- **Responsive controls** — keyboard on desktop, on-screen D-pad + boost on touch, plus drag-anywhere steering. Safe-area aware layout for notched phones.
- **Accessible UI** — focus-visible outlines, ARIA labels on dialogs and controls, reduced-motion support, and a high-contrast-safe palette.
- **No frameworks** — ~70 kB of game code, zero runtime dependencies.

---

## Tech stack

| Layer      | Choice                                                        |
| ---------- | ------------------------------------------------------------- |
| Rendering  | HTML5 Canvas 2D (`requestAnimationFrame`, devicePixelRatio aware) |
| Logic      | Vanilla ES modules (ES2020)                                   |
| Styling    | Hand-written CSS3 (custom properties, grid, backdrop-filter)  |
| Audio      | Web Audio API synthesis (no audio files)                      |
| Build tool | [Vite](https://vitejs.dev/) 6                                 |
| Storage    | `localStorage`                                                |
| Deploy     | Any static host — configured for Vercel                       |

No React, no game engine, no heavy dependencies.

---

## Controls

### Desktop

| Input                | Action                          |
| -------------------- | ------------------------------- |
| `W` `A` `S` `D`      | Steer the rocket                |
| `↑` `←` `↓` `→`      | Steer the rocket                |
| `Space` (hold)       | Boost — drains the boost meter  |
| `P` or `Esc`         | Pause / resume                  |
| `Enter`              | Launch / restart / resume       |
| `M`                  | Toggle sound                    |

### Touch / mobile

- **D-pad** (bottom left) to steer.
- **BOOST** button (bottom right) to boost.
- **Drag anywhere** on the play field to steer toward your finger.
- Tap **PAUSE** in the top-right corner.

Landscape gives you the widest view, but the layout is fully playable in portrait.

### Game rules

- You have **3 hull points**. A collision costs one hull and grants ~2 seconds of invulnerability.
- The **shield** power-up absorbs collisions for 8 seconds and destroys obstacles you touch.
- Grazing past an asteroid awards bonus points; every cleared obstacle adds to your score.
- Score also accumulates with distance and time, so survival is always rewarded.
- The run ends at zero hull. Your best score is saved automatically.

---

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) **18 or newer** (includes npm)
- A modern browser (Chrome, Edge, Firefox or Safari)

### Install

```bash
# from the project folder
npm install
```

### Run in development

```bash
npm run dev
```

Vite starts a dev server (default `http://localhost:5173`) with hot module replacement. Open the printed URL in your browser.

### Build for production

```bash
npm run build
```

The optimized static site is written to `dist/`. JS and CSS are minified and hashed.

### Preview the production build

```bash
npm run preview
```

Serves `dist/` locally (default `http://localhost:4173`) so you can verify the exact production output.

---

## Project structure

```text
Space Chase/
├── index.html            # Screens, HUD, touch controls, dialogs
├── package.json          # Scripts + Vite dev dependency
├── vite.config.js        # Relative base path, build + server config
├── vercel.json           # Vercel framework/build/output settings
├── .gitignore
├── public/               # Empty by design (all art is procedural)
└── src/
    ├── main.js           # Bootstraps audio, UI and the game
    ├── game.js           # State machine, intro timeline, gameplay, rendering
    ├── background.js     # Parallax stars, nebulae, planets, shooting stars
    ├── player.js         # Rocket movement, hull, shield, boost, drawing
    ├── enemy.js          # UFO fleet chase / telegraph / lunge AI
    ├── obstacle.js       # Asteroid, debris and meteor spawn patterns
    ├── powerups.js       # Energy / shield / boost collectibles
    ├── particles.js      # Pooled particles + floating score text
    ├── sprites.js        # Procedural astronaut, alien, rocket, UFO, planets
    ├── audio.js          # Web Audio SFX and ambient music
    ├── ui.js             # Screens, HUD, subtitles, toasts, settings sync
    ├── utils.js          # Math, easing, seeded RNG, formatting, storage
    └── style.css         # Full arcade UI, responsive + touch layout
```

### Game states

`MENU → INTRO → LAUNCH → PLAYING ⇄ PAUSED → GAMEOVER`

Modals (`HOW TO PLAY`, `SETTINGS`) sit above the menu; the HUD is only visible while playing or paused.

---

## How the game works

- **Fixed-timestep-safe loop.** A single `requestAnimationFrame` loop clamps `dt` to 50 ms so tab switches and slow frames never teleport the player or obstacles.
- **Coordinate scaling.** A scale factor derived from the smaller viewport dimension keeps rockets, aliens, and obstacles proportional from phones to ultrawide monitors. The canvas is sized in device pixels and drawn in CSS pixels.
- **Procedural art.** Sprites are rendered once into offscreen canvases and cached (see `sprite()` in `src/sprites.js`). Asteroids use a seeded PRNG so each variant is stable across frames.
- **Particle pooling.** `ParticleSystem` caps the live particle count and reuses a flat array, keeping effects cheap on mobile.
- **Audio unlocking.** Browsers block audio until a user gesture; the engine resumes its `AudioContext` on the first pointer or key event and respects the saved sound settings from the very first frame.
- **Persistence keys.**
  - `spacechase-best` — best score
  - `spacechase-settings` — `{ sound, music, effects }`
  - `spacechase-seen-intro` — set after the cinematic completes

---

## Deploy to GitHub

1. Create a new empty repository on GitHub (do **not** initialize it with a README if you already have one here).
2. From the project folder:

   ```bash
   git init
   git add .
   git commit -m "SPACE CHASE: cinematic 2D arcade survival game"
   git branch -M main
   git remote add origin https://github.com/<your-user>/<your-repo>.git
   git push -u origin main
   ```

3. `node_modules/` and `dist/` are already ignored by `.gitignore`.

---

## Deploy to Vercel

### Option A — Vercel dashboard (recommended)

1. Push the project to GitHub (see above).
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel detects Vite automatically. Confirm:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
4. Click **Deploy**. Every push to `main` redeploys automatically.

`vercel.json` already pins these values, so the defaults will match.

### Option B — Vercel CLI

```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

### Other static hosts

Run `npm run build` and upload the contents of `dist/` to Netlify, GitHub Pages, Cloudflare Pages, or any static file server. Because `vite.config.js` sets `base: './'`, the build works from a subdirectory as well as a domain root.

---

## Customization

| What                      | Where                                                        |
| ------------------------- | ------------------------------------------------------------ |
| Colors / theme            | CSS custom properties in `:root` (`src/style.css`)           |
| Player speed, boost drain | `Player.update()` in `src/player.js`                         |
| Difficulty ramp           | `diff = clamp(this.elapsed / 90, 0, 1)` in `src/game.js`     |
| Spawn patterns & gaps     | `ObstacleManager.spawnPattern()` in `src/obstacle.js`        |
| Alien behaviour           | `AlienFleet.update()` in `src/enemy.js`                      |
| Intro timings & subtitles | `INTRO_CUES` in `src/game.js`                                |
| Power-up drop rates       | `PowerUpManager.spawn()` in `src/powerups.js`                |
| Sound design              | `AudioEngine` methods in `src/audio.js`                      |

---

## Browser support

Tested in current Chrome, Edge, and Firefox, and in mobile Chrome/Safari layouts.

- Requires Canvas 2D, ES modules and `requestAnimationFrame`.
- Audio requires Web Audio; if unavailable the game stays fully playable and silent.
- `localStorage` failures (private mode, blocked storage) are caught and ignored.
- Honors `prefers-reduced-motion` and works with OS high-contrast themes.

---

## License

Released for personal and educational use. The code and procedural artwork were created for this project. Do not redistribute third-party fonts; Orbitron and Rajdhani are loaded from Google Fonts under the SIL Open Font License.
