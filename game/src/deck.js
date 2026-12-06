// Deals one round's cards: real pairs plus decoys.
// A round shows PAIRS first-parts on the left and second-parts on the right. Every
// first-part has exactly one matching second-part in the deck, and the decoys pair
// with nothing on the table, so every forge the player finds is a real word.
import { COMPOUNDS, buildForgeTable, difficultyOf } from './words.js';

export const PAIRS_PER_ROUND = 8;
export const DECOYS_PER_SIDE = 2;

const FORGE_TABLE = buildForgeTable();

/** The compounds of one difficulty band, shuffled by the round's random source. */
function bandPool(random, band) {
  const pool = COMPOUNDS.filter(([word]) => difficultyOf(word) === band);
  return random.shuffle(pool.length >= PAIRS_PER_ROUND ? pool : COMPOUNDS);
}

/**
 * Pick PAIRS_PER_ROUND compounds whose first parts are all different and whose
 * second parts are all different, so no card is ambiguous — and with no
 * cross-forge: no first part of one pair forges with the second part of another
 * (DOWN from DOWNTOWN must never meet STAIRS from UPSTAIRS, or the table would
 * hold a ninth word and strand two cards). The same text never appears on both
 * sides either.
 */
function pickPairs(random, band) {
  const pool = bandPool(random, band);
  const chosen = [];
  const lefts = new Set();
  const rights = new Set();
  for (const entry of pool) {
    if (chosen.length >= PAIRS_PER_ROUND) break;
    const [, left, right] = entry;
    if (lefts.has(left) || rights.has(right) || lefts.has(right) || rights.has(left)) continue;
    let crossForges = false;
    for (const [, otherLeft, otherRight] of chosen) {
      if (FORGE_TABLE.has(`${left}|${otherRight}`) || FORGE_TABLE.has(`${otherLeft}|${right}`)) {
        crossForges = true;
        break;
      }
    }
    if (crossForges) continue;
    lefts.add(left);
    rights.add(right);
    chosen.push(entry);
  }
  return chosen;
}

/** A part that forges with nothing on the table: no compound starts/ends with it against the deck's other side. `extraOthers` are parts already dealt on the other side (decoys picked earlier), which count too. */
function pickDecoys(random, band, takenLefts, takenRights, side, extraOthers = []) {
  const pool = bandPool(random, band);
  const decoys = [];
  for (const [, left, right] of pool) {
    if (decoys.length >= DECOYS_PER_SIDE) break;
    const part = side === 'left' ? left : right;
    const others = [...(side === 'left' ? takenRights : takenLefts), ...extraOthers];
    if (takenLefts.has(part) || takenRights.has(part) || extraOthers.includes(part) || decoys.includes(part)) continue;
    let pairsWithSomething = false;
    for (const other of others) {
      if (side === 'left' ? FORGE_TABLE.has(`${part}|${other}`) : FORGE_TABLE.has(`${other}|${part}`)) {
        pairsWithSomething = true;
        break;
      }
    }
    if (!pairsWithSomething) decoys.push(part);
  }
  return decoys;
}

/**
 * The letter that appears in the most of this round's words: the round's spark
 * letter, so a spark bonus is always within reach.
 */
function sparkLetter(random, pairs) {
  const counts = new Map();
  for (const [word] of pairs) {
    for (const letter of new Set(word)) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  }
  let best = 0;
  let letters = [];
  for (const [letter, count] of counts) {
    if (count > best) {
      best = count;
      letters = [letter];
    } else if (count === best) letters.push(letter);
  }
  return letters[random.int(letters.length)];
}

/**
 * Build a round's deck: { lefts, rights, solutions, spark }.
 * lefts/rights are shuffled card texts; solutions maps a left part to its right
 * part; spark is the round's bonus letter.
 */
export function buildDeck(random, band) {
  const pairs = pickPairs(random, band);
  const lefts = new Set(pairs.map(([, left]) => left));
  const rights = new Set(pairs.map(([, , right]) => right));
  const decoyLefts = pickDecoys(random, band, lefts, rights, 'left');
  const decoyRights = pickDecoys(random, band, lefts, rights, 'right', decoyLefts);
  const solutions = new Map(pairs.map(([, left, right]) => [left, right]));
  return {
    lefts: random.shuffle([...lefts, ...decoyLefts]),
    rights: random.shuffle([...rights, ...decoyRights]),
    solutions,
    spark: sparkLetter(random, pairs),
    pairsLeft: pairs.length,
  };
}

/** The word a pair forges, or null when the two parts make no word. */
export function forgedWord(left, right) {
  return FORGE_TABLE.get(`${left}|${right}`) ?? null;
}

/** The word the parts forge the other way round, or null. */
export function reversedWord(left, right) {
  return FORGE_TABLE.get(`${right}|${left}`) ?? null;
}
