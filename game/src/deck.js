import { shuffle } from './random.js';
export function createPiles(cards, rng) {
  return { draw: shuffle(cards.map(card => ({ ...card })), rng), hand: [], discard: [], exhaust: [] };
}
export function drawCards(piles, count, rng) {
  for (let i = 0; i < count && piles.hand.length < 9; i++) {
    if (!piles.draw.length) {
      piles.draw = shuffle(piles.discard, rng);
      piles.discard = [];
    }
    if (!piles.draw.length) break;
    piles.hand.push(piles.draw.pop());
  }
}
export function discardHand(piles) {
  piles.discard.push(...piles.hand);
  piles.hand = [];
}
export function deckCounts(cards) {
  const counts = new Map();
  for (const card of cards) {
    const key = card.id + ':' + (card.upgrade || '');
    if (!counts.has(key)) counts.set(key, { card, count: 0 });
    counts.get(key).count++;
  }
  return [...counts.values()];
}
