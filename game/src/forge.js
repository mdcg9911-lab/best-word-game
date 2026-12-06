// The forge itself: the rules, the score and the round clock, with no DOM in it,
// so the screenshot autopilot plays the same rules the player does.
import { buildDeck, forgedWord, reversedWord } from './deck.js';

export const ROUNDS = 3;
export const ROUND_SECONDS = 60;
export const START_SPARKS = 3;
export const HINTS_PER_ROUND = 3;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

/** A fresh game: title screen, no score yet. */
export function createGame(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    round: 0,
    score: 0,
    sparks: START_SPARKS,
    streak: 0,
    bestChain: 0,
    chain: 0,
    deck: null,
    left: null,
    right: null,
    hintPair: null,
    hintsLeft: 0,
    timeLeft: ROUND_SECONDS,
    feedback: '',
    feedbackKind: '',
    forged: [],
    attempts: 0,
    hits: 0,
    lastWord: null,
    best: 0,
  };
}

/** Start round `round` (1-based): a fresh deck, a full clock, fresh hints. */
export function startRound(game, round) {
  game.round = round;
  game.deck = buildDeck(game.random, round);
  game.left = null;
  game.right = null;
  game.hintPair = null;
  game.hintsLeft = HINTS_PER_ROUND;
  game.timeLeft = ROUND_SECONDS;
  game.screen = SCREEN_PLAY;
  game.feedback = `Round ${round}: forge ${game.deck.pairsLeft} words before the clock runs out.`;
  game.feedbackKind = 'info';
}

/** Start a whole game from the title screen. */
export function startGame(game) {
  game.score = 0;
  game.sparks = START_SPARKS;
  game.streak = 0;
  game.bestChain = 0;
  game.chain = 0;
  game.forged = [];
  game.attempts = 0;
  game.hits = 0;
  game.lastWord = null;
  startRound(game, 1);
}

/** Points for a forged word: 10 a letter, doubled on a chain, +50% on a spark word. */
export function scoreForge(word, spark, chained) {
  let points = word.length * 10;
  const parts = [];
  if (chained) {
    points *= 2;
    parts.push('CHAIN ×2');
  }
  if (word.includes(spark)) {
    const bonus = Math.round(points / 2);
    points += bonus;
    parts.push(`SPARK +${bonus}`);
  }
  return { points, parts };
}

/**
 * Forge the selected pair. Returns what happened: a hit (with its points and the
 * breakdown to show), a miss (a spark is lost), or a swap hint when the parts
 * forge the other way round. A hit removes both cards from the table.
 */
export function forge(game) {
  const { left, right, deck } = game;
  if (!left || !right || !deck) return { kind: 'none' };
  game.attempts += 1;
  const word = forgedWord(left, right);
  if (word) {
    // A chain links words letter to letter: the new word starts with the last
    // letter of the last word forged (SUNFLOWER -> RAINBOW).
    const chained = game.lastWord !== null && word.charAt(0) === game.lastWord.charAt(game.lastWord.length - 1);
    game.chain = chained ? game.chain + 1 : 1;
    if (game.chain > game.bestChain) game.bestChain = game.chain;
    const { points, parts } = scoreForge(word, deck.spark, chained);
    game.score += points;
    game.streak += 1;
    game.hits += 1;
    game.forged.push({ word, left, right, points });
    game.deck.lefts = deck.lefts.filter((part) => part !== left);
    game.deck.rights = deck.rights.filter((part) => part !== right);
    game.deck.pairsLeft -= 1;
    game.lastWord = word;
    game.left = null;
    game.right = null;
    game.hintPair = null;
    const breakdown = parts.length > 0 ? ` · ${parts.join(' · ')}` : '';
    const nextLink = word.charAt(word.length - 1);
    game.feedback = `✓ ${word} — ${points} pts${breakdown} · Next link: ${nextLink}`;
    game.feedbackKind = 'hit';
    return { kind: 'hit', word, points, parts };
  }
  const swapped = reversedWord(left, right);
  game.streak = 0;
  game.chain = 0;
  game.sparks -= 1;
  game.left = null;
  game.right = null;
  if (swapped) {
    game.feedback = `✗ ${left}${right} is not a word — but ${swapped} is! Try the parts the other way round.`;
  } else {
    game.feedback = `✗ ${left}${right} is not a word. One spark lost — ${game.sparks} left.`;
  }
  game.feedbackKind = 'miss';
  return { kind: 'miss', swapped: swapped ?? null };
}

/** Spend a hint: reveal one unfused pair on the table for a few seconds. */
export function useHint(game) {
  if (!game.deck || game.hintsLeft <= 0) return null;
  for (const [left, right] of game.deck.solutions) {
    if (game.deck.lefts.includes(left) && game.deck.rights.includes(right)) {
      game.hintsLeft -= 1;
      game.hintPair = { left, right };
      game.feedback = `Hint: ${left} + ${right} forge a word. ${game.hintsLeft} hint${game.hintsLeft === 1 ? '' : 's'} left this round.`;
      game.feedbackKind = 'info';
      return game.hintPair;
    }
  }
  return null;
}

/** Advance the round clock; returns 'round-over' when the clock hits zero. */
export function tick(game, seconds) {
  if (game.screen !== SCREEN_PLAY) return null;
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
  if (game.timeLeft <= 0) return endRound(game);
  return null;
}

/** Close the round: time bonus on a cleared table, then the next round or the end. */
export function endRound(game) {
  const cleared = game.deck.pairsLeft === 0;
  if (cleared) {
    const bonus = Math.round(game.timeLeft) * 5;
    game.score += bonus;
    game.feedback = `Round ${game.round} cleared! Time bonus +${bonus}.`;
  } else {
    game.feedback = `Time! ${game.deck.pairsLeft} word${game.deck.pairsLeft === 1 ? '' : 's'} left unforged.`;
  }
  game.feedbackKind = 'info';
  if (game.round >= ROUNDS || game.sparks <= 0) {
    game.screen = SCREEN_OVER;
    return 'over';
  }
  game.screen = SCREEN_ROUND;
  return 'round-over';
}

/** The round is won when every pair on the table is forged. */
export function roundCleared(game) {
  return game.deck !== null && game.deck.pairsLeft === 0;
}

/** Accuracy across the whole game, as a whole percent. */
export function accuracy(game) {
  return game.attempts === 0 ? 100 : Math.round((game.hits / game.attempts) * 100);
}
