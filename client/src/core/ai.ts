import { getCard } from "./cards";
import { canPlayCard, getLegalTargetsForSlot, getTargetSlots } from "./interpreter";
import type { Action, GameState, TargetSelection, Unit } from "./types";

export function chooseMove(state: GameState, unit: Unit): Action | null {
  if (unit.statuses.some((status) => status.id === "stun")) return null;

  if (unit.kind === "unit") {
    if (unit.deckCooldownRemaining <= 0 && unit.deck.length > 0) {
      const cardId = unit.deck[unit.deck.length - 1];
      const card = getCard(cardId);
      if (card.type === "skill" && card.effects.length > 0 && canPlayCard(state, unit, card).ok) {
        const targets = chooseTargets(state, unit, card.effects);
        if (targets) return { kind: "skill", cardId, targets };
      }
    }
    const discardCardId = unit.hand[0];
    for (const baseCardId of unit.base) {
      const card = getCard(baseCardId);
      if (!canPlayCard(state, unit, card).ok) continue;
      const targets = chooseTargets(state, unit, card.effects);
      if (targets) return {
        kind: "base",
        ...(discardCardId ? { discardCardId } : {}),
        baseCardId,
        targets,
      };
    }
    return null;
  }

  for (const cardId of unit.hand) {
    const card = getCard(cardId);
    if (card.type !== "skill" || card.effects.length === 0 || !canPlayCard(state, unit, card).ok) continue;

    const targets = chooseTargets(state, unit, card.effects);
    if (targets) return { kind: "skill", cardId, targets };
  }

  const discardCardId = unit.hand[0];
  if (!discardCardId) return null;
  for (const baseCardId of unit.base) {
    const card = getCard(baseCardId);
    if (!canPlayCard(state, unit, card).ok) continue;
    const targets = chooseTargets(state, unit, card.effects);
    if (targets) return { kind: "base", discardCardId, baseCardId, targets };
  }
  return null;
}

function chooseTargets(
  state: GameState,
  unit: Unit,
  effects: ReturnType<typeof getCard>["effects"],
): TargetSelection[] | null {
  const targets: TargetSelection[] = [];
  for (const effect of effects) {
    if (effect.target === "allies") {
      const needsHealing = Object.values(state.units).some(
        (ally) => ally.side === unit.side && ally.hp > 0 && ally.hp < ally.maxHp,
      );
      if (!needsHealing) return null;
    }
  }

  for (const slot of getTargetSlots(effects)) {
    const legal = getLegalTargetsForSlot(state, unit, effects, slot);
    if (legal.length === 0) return null;
    const available = legal.filter((targetId) => !targets.some((target) => target.unitId === targetId));
    const candidates = available.length > 0 ? available : legal;
    const effect = effects.find((candidate) => candidate.target === slot && candidate.type !== "move") ??
      effects.find((candidate) => candidate.target === slot);
    if (!effect) return null;
    const sorted = candidates.sort((a, b) => {
      const first = state.units[a];
      const second = state.units[b];
      if (effect.type === "heal") {
        return first.hp / first.maxHp - second.hp / second.maxHp;
      }
      if (effect.type === "armor") return first.armor - second.armor;
      if (effect.type === "reposition") {
        return Number(a !== unit.id) - Number(b !== unit.id);
      }
      return first.hp + first.armor - (second.hp + second.armor);
    });
    targets.push({ slot, unitId: sorted[0] });
  }
  return targets;
}
