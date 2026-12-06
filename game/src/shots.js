// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh game with a fixed seed, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { createGame, startGame, startRound, forge, endRound, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './forge.js';

/** Forge one real pair from the table, through the same call a click makes. */
function forgeOne(game) {
  const deck = game.deck;
  for (const [left, right] of deck.solutions) {
    if (deck.lefts.includes(left) && deck.rights.includes(right)) {
      game.left = left;
      game.right = right;
      forge(game);
      return true;
    }
  }
  return false;
}

/**
 * Stage the named scene (start, play or end; any other name is start) on a fresh
 * game and return the screen to paint. The play scene forges four words and
 * leaves the last one's feedback showing; the end scene plays all three rounds
 * to the end, so its frame is a finished game.
 */
export function stageShot(name, random) {
  const game = createGame(random);
  if (name !== 'play' && name !== 'end') {
    return { game, screen: SCREEN_TITLE };
  }
  startGame(game);
  if (name === 'play') {
    for (let index = 0; index < 4; index += 1) forgeOne(game);
    game.timeLeft = 41;
    return { game, screen: SCREEN_PLAY };
  }
  while (game.screen !== SCREEN_OVER) {
    while (game.deck.pairsLeft > 0 && game.screen === SCREEN_PLAY) forgeOne(game);
    if (game.screen === SCREEN_PLAY) endRound(game);
    if (game.screen === 'round') startRound(game, game.round + 1);
  }
  return { game, screen: SCREEN_OVER };
}
