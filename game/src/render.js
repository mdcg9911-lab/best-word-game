// Paints the game into the page: one screen at a time, all text readable at a
// glance, so the screenshots carry the rules, the play and the result.
import { ROUNDS, ROUND_SECONDS, accuracy } from './forge.js';

const BEST_KEY = 'wordforge-best';

export function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function sparks(game) {
  return '🔥'.repeat(Math.max(0, game.sparks)) + '·'.repeat(Math.max(0, 3 - game.sparks));
}

function header(game) {
  const seconds = Math.ceil(game.timeLeft);
  const pct = Math.round((game.timeLeft / ROUND_SECONDS) * 100);
  return `<header class="topbar">
    <div class="brand">⚒️ WORDFORGE</div>
    <div class="stats">
      <span>Round <b>${game.round}/${ROUNDS}</b></span>
      <span>Score <b>${game.score}</b></span>
      <span class="sparks" title="Sparks left">${sparks(game)}</span>
      <span>Streak <b>×${game.streak}</b></span>
    </div>
    <div class="clock"><div class="clock-fill" style="width:${pct}%"></div><span>${seconds}s</span></div>
  </header>`;
}

function card(side, part, game) {
  const selected = (side === 'left' ? game.left : game.right) === part;
  const hinted = game.hintPair && game.hintPair[side] === part;
  const cls = ['card', selected ? 'selected' : '', hinted ? 'hinted' : ''].join(' ').trim();
  return `<button class="${cls}" data-side="${side}" data-part="${part}">${part}</button>`;
}

function playScreen(game) {
  const deck = game.deck;
  const canForge = game.left !== null && game.right !== null;
  const forgedList = game.forged
    .slice(-6)
    .map((entry) => `<li><b>${entry.word}</b> <span>+${entry.points}</span></li>`)
    .join('');
  return `${header(game)}
  <main class="play">
    <div class="spark-banner">✦ SPARK LETTER <b>${deck.spark}</b> — any word with ${deck.spark} earns +50% ✦ &nbsp;·&nbsp; Chain: start a word with the last letter of your last word for ×2</div>
    <div class="table">
      <section class="column">
        <h2>First part</h2>
        <div class="cards">${deck.lefts.map((part) => card('left', part, game)).join('')}</div>
      </section>
      <section class="forge-panel">
        <div class="anvil">⚒️</div>
        <div class="selection">
          <span class="slot">${game.left ?? '— pick —'}</span>
          <span class="plus">+</span>
          <span class="slot">${game.right ?? '— pick —'}</span>
        </div>
        <button class="forge-btn" data-action="forge" ${canForge ? '' : 'disabled'}>FORGE!</button>
        <button class="hint-btn" data-action="hint" ${game.hintsLeft > 0 ? '' : 'disabled'}>💡 Hint (${game.hintsLeft} left)</button>
        <p class="feedback ${game.feedbackKind}">${game.feedback}</p>
        <div class="forged-log"><h3>Forged this game</h3><ul>${forgedList || '<li class="empty">Nothing forged yet — pick two parts.</li>'}</ul></div>
      </section>
      <section class="column">
        <h2>Second part</h2>
        <div class="cards">${deck.rights.map((part) => card('right', part, game)).join('')}</div>
      </section>
    </div>
    <p class="controls">Click a first part, then a second part — they forge at once. <b>Enter</b> forges a picked pair · <b>H</b> hint · <b>P</b> pause</p>
  </main>`;
}

function titleScreen(game, best) {
  return `<main class="title">
    <h1>⚒️ WORDFORGE</h1>
    <p class="tagline">Fuse two everyday words into one real word — before the clock runs out.</p>
    <div class="twist"><b>THE TWIST</b> Every word you make must be a real compound word: <b>SUN + FLOWER = SUNFLOWER</b>.
    Then link your words letter to letter: a word that starts with the last letter of your last word — <b>SUNFLOWER → RAINBOW</b> — pays double (<b>CHAIN ×2</b>). Each round hides a <b>SPARK LETTER</b> worth +50%.</div>
    <div class="howto">
      <div><b>1 · PICK</b><span>Click one card from each side.</span></div>
      <div><b>2 · FORGE</b><span>If the two parts make a real word, it fuses and scores 10 points a letter.</span></div>
      <div><b>3 · SURVIVE</b><span>A wrong pair costs a spark. Lose all 3 sparks, or let the clock run out, and the forge cools.</span></div>
    </div>
    <p class="controls">Mouse: click cards to pick, click again to forge · Keyboard: <b>Enter</b> forge · <b>H</b> hint · <b>P</b> pause · 3 rounds × 60 seconds</p>
    <button class="start-btn" data-action="start">START FORGING</button>
    ${best > 0 ? `<p class="best">Best score: <b>${best}</b></p>` : '<p class="best">No score yet — be the first to light the forge.</p>'}
  </main>`;
}

function roundScreen(game) {
  return `${header(game)}
  <main class="interstitial">
    <h1>Round ${game.round} cleared! 🎉</h1>
    <p class="feedback info">${game.feedback}</p>
    <p class="big-score">Score: <b>${game.score}</b></p>
    <p>Next round: longer words, same 60 seconds. Sparks carry over — you have ${game.sparks} left.</p>
    <button class="start-btn" data-action="next-round">START ROUND ${game.round + 1}</button>
  </main>`;
}

function overScreen(game, best) {
  const longest = game.forged.reduce((long, entry) => (entry.word.length > long.length ? entry.word : long), '');
  const words = game.forged.map((entry) => entry.word).join(', ') || '—';
  const title = game.sparks <= 0 ? 'The forge went cold…' : 'Forge complete!';
  return `${header(game)}
  <main class="over">
    <h1>${title}</h1>
    <p class="final-score">Final score: <b>${game.score}</b></p>
    ${game.score >= best && game.score > 0 ? '<p class="new-best">★ New best score! ★</p>' : `<p class="best">Best score: <b>${best}</b></p>`}
    <div class="stats-grid">
      <div><b>${game.forged.length}</b><span>words forged</span></div>
      <div><b>${longest || '—'}</b><span>longest word</span></div>
      <div><b>×${game.bestChain}</b><span>best chain</span></div>
      <div><b>${accuracy(game)}%</b><span>accuracy</span></div>
    </div>
    <p class="word-list">Your words: ${words}</p>
    <button class="start-btn" data-action="start">PLAY AGAIN</button>
    <p class="controls">Tip: chain a word onto the last letter of your last word for ×2, and hunt the spark letter for +50%.</p>
  </main>`;
}

/** Paint the whole page for the game's current screen. */
export function render(app, game, best) {
  if (game.screen === 'title') app.innerHTML = titleScreen(game, best);
  else if (game.screen === 'play') app.innerHTML = playScreen(game);
  else if (game.screen === 'round') app.innerHTML = roundScreen(game);
  else app.innerHTML = overScreen(game, best);
}

/** Refresh only the clock (called every animation frame while playing). */
export function renderClock(game) {
  const fill = document.querySelector('.clock-fill');
  const label = document.querySelector('.clock span');
  if (!fill || !label) return;
  const seconds = Math.ceil(game.timeLeft);
  fill.style.width = `${Math.round((game.timeLeft / ROUND_SECONDS) * 100)}%`;
  label.textContent = `${seconds}s`;
}
