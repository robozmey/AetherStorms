import type { Unit } from "./types";

export function drawCard(unit: Unit) {
  if (unit.kind === "unit" || unit.hand.length >= unit.handSize) return;
  if (unit.deck.length === 0 && unit.discard.length > 0) {
    unit.deck = shuffleCards(unit.discard);
    unit.discard = [];
  }
  const card = unit.deck.pop();
  if (card) unit.hand.push(card);
}

export function shuffleCards(cards: string[]) {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
