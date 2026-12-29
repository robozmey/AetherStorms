import type { Card, CardEffect } from "./cards";
import type { GameState, Unit } from "./types";

export function canPlayCard(
  _state: GameState,
  unit: Unit,
  card: Card,
): { ok: true } | { ok: false; reason: string } {
  if ("position" in card.condition && unit.row !== card.condition.position.row) {
    return {
      ok: false,
      reason: `Нужно находиться в линии: ${card.condition.position.row === "vanguard" ? "авангард" : "арьергард"}`,
    };
  }
  return { ok: true };
}

export function getLegalTargets(
  state: GameState,
  source: Unit,
  effect: CardEffect,
): string[] {
  if (effect.target !== "chosen") return [];
  return Object.values(state.units)
    .filter((target) => target.hp > 0)
    .filter((target) => {
      if (effect.type === "heal") {
        return target.side === source.side && target.hp < target.maxHp;
      }
      if (effect.type === "armor") return target.side === source.side;
      if (effect.type === "reposition") {
        return target.id === source.id ||
          (target.side === source.side && target.kind === "companion" && target.row !== source.row);
      }
      if (effect.type === "ram") return target.side !== source.side && target.row === "vanguard";
      if (target.side === source.side) return false;
      return effect.damageType !== "melee" || target.row === "vanguard";
    })
    .map((target) => target.id);
}
