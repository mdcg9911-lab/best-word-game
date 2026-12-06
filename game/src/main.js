// Boot and the one loop: clicks and keys drive the forge, the round clock ticks
// in real time, and the renderer paints what is there. The game moves between
// four screens: title, play, round-clear and game over.
//
// ?seed=N fixes the decks. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { createRandom } from './random.js';
import {
  createGame, startGame, startRound, forge, useHint, tick, endRound,
  roundCleared, SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE,
} from './forge.js';
import { render, renderClock, readBest, saveBest } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const app = document.getElementById('app');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
let best = readBest();
let paused = false;

function announce(message) {
  status.textContent = message;
}

function paint() {
  render(app, game, best);
}

function finishGame() {
  if (game.score > best) {
    best = game.score;
    saveBest(best);
  }
  announce(`Game over. Final score ${game.score}. Best ${best}.`);
}

function afterForge(result) {
  if (result.kind !== 'hit' && game.sparks <= 0) {
    game.screen = SCREEN_OVER;
    finishGame();
  } else if (result.kind === 'hit' && roundCleared(game)) {
    endRound(game);
    if (game.screen === SCREEN_OVER) finishGame();
  }
  paint();
  if (result.kind === 'hit') announce(game.feedback);
  else if (result.kind === 'miss') announce(game.feedback);
}

function pickCard(side, part) {
  if (game.screen !== SCREEN_PLAY || paused) return;
  if (side === 'left') game.left = game.left === part ? null : part;
  else game.right = game.right === part ? null : part;
  game.hintPair = null;
  if (game.left && game.right) afterForge(forge(game));
  else paint();
}

function runShot(name) {
  const staged = stageShot(name, game.random);
  Object.assign(game, staged.game);
  if (staged.screen === SCREEN_OVER && game.score > best) {
    best = game.score;
    saveBest(best);
  }
  let painted = 0;
  function paintShot() {
    render(app, game, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintShot);
}

function runGame() {
  let last = performance.now();

  app.addEventListener('click', (event) => {
    const card = event.target.closest('[data-part]');
    if (card) {
      pickCard(card.dataset.side, card.dataset.part);
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const name = action.dataset.action;
    if (name === 'start') {
      startGame(game);
      paused = false;
      announce('Playing. Forge the words before the clock runs out.');
      paint();
    } else if (name === 'next-round') {
      startRound(game, game.round + 1);
      paused = false;
      paint();
    } else if (name === 'forge') {
      afterForge(forge(game));
    } else if (name === 'hint') {
      useHint(game);
      paint();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && game.screen === SCREEN_PLAY && game.left && game.right) {
      afterForge(forge(game));
    } else if ((event.key === 'h' || event.key === 'H') && game.screen === SCREEN_PLAY) {
      useHint(game);
      paint();
    } else if ((event.key === 'p' || event.key === 'P') && game.screen === SCREEN_PLAY) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Playing.');
    } else if (event.key === 'Enter' && (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER)) {
      startGame(game);
      paused = false;
      paint();
    } else if (event.key === 'Enter' && game.screen === SCREEN_ROUND) {
      startRound(game, game.round + 1);
      paused = false;
      paint();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_PLAY) {
      paused = true;
      announce('Paused.');
    }
  });

  function frame(now) {
    requestAnimationFrame(frame);
    if (game.screen !== SCREEN_PLAY || paused) return;
    const elapsed = Math.min((now - last) / 1000, 0.25);
    last = now;
    const outcome = tick(game, elapsed);
    renderClock(game);
    if (outcome === 'over') {
      finishGame();
      paint();
    } else if (outcome === 'round-over') {
      paint();
    }
  }

  announce('Wordforge. Press Enter or click Start Forging to play.');
  paint();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
