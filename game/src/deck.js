// The draw pile, hand and discard pile for one side of the duel.
// A deck is a plain object: { draw, hand, discard }. Cards are plain objects
// copied from the config pool, each given a unique uid so two copies of one
// card are still different cards in play.
import { shuffle } from './random.js';

let nextUid = 1;

/** Build a fresh deck from a list of card definitions, shuffled. */
export function buildDeck(defs, random) {
  const draw = defs.map((def) => ({ ...def, uid: nextUid++ }));
  shuffle(draw, random);
  return { draw, hand: [], discard: [], random };
}

/** Draw until the hand holds `target` cards, reshuffling the discard pile when the draw pile runs out. */
export function drawUpTo(deck, target) {
  while (deck.hand.length < target) {
    if (deck.draw.length === 0) {
      if (deck.discard.length === 0) return;
      deck.draw = shuffle(deck.discard.splice(0), deck.random);
    }
    deck.hand.push(deck.draw.pop());
  }
}

/** Draw exactly `count` cards (used by surge cards); the hand may grow past its usual size. */
export function drawCards(deck, count) {
  for (let i = 0; i < count; i += 1) {
    if (deck.draw.length === 0) {
      if (deck.discard.length === 0) return;
      deck.draw = shuffle(deck.discard.splice(0), deck.random);
    }
    deck.hand.push(deck.draw.pop());
  }
}

/** Move a card from the hand to the discard pile. */
export function discardCard(deck, uid) {
  const index = deck.hand.findIndex((card) => card.uid === uid);
  if (index < 0) return null;
  const [card] = deck.hand.splice(index, 1);
  deck.discard.push(card);
  return card;
}
