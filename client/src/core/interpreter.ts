import type { Card, CardEffect } from "./cards";
import type { TargetSlot } from "./cards";
import type { GameState, Unit } from "./types";

export function canPlayCard(
  state: GameState,
  unit: Unit,
  card: Card,
): { ok: true } | { ok: false; reason: string } {
  if (
    "companionInSameRow" in card.condition &&
    !Object.values(state.units).some(
      (ally) =>
        ally.id !== unit.id &&
        ally.side === unit.side &&
        ally.hp > 0 &&
        ally.row === unit.row,
    )
  ) {
    return { ok: false, reason: "Нужен живой союзник в той же линии" };
  }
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
  if (
    effect.target === "self" ||
    effect.target === "allies" ||
    effect.target === "all" ||
    effect.target === "allEnemies"
  ) return [];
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
      if (effect.type === "move") return target.side !== source.side;
      if (target.side === source.side) return false;
      if (effect.type === "damage" && effect.requiresStatus === "stun") {
        return target.statuses.some((status) => status.id === "stun");
      }
      if (effect.type === "damage" && effect.targetHpLessThan !== undefined) {
        if (target.hp >= effect.targetHpLessThan) return false;
      }
      if (effect.damageType !== "melee") return true;

      const enemyVanguardOccupied = Object.values(state.units).some(
        (enemy) => enemy.side !== source.side && enemy.hp > 0 && enemy.row === "vanguard",
      );
      return target.row === "vanguard" || (!enemyVanguardOccupied && target.row === "rear");
    })
    .map((target) => target.id);
}

export function getTargetSlots(effects: readonly CardEffect[]): TargetSlot[] {
  const slots: TargetSlot[] = [];
  for (const effect of effects) {
    if (
      effect.target !== "self" &&
      effect.target !== "allies" &&
      effect.target !== "all" &&
      effect.target !== "allEnemies" &&
      !slots.includes(effect.target)
    ) {
      slots.push(effect.target);
    }
  }
  return slots;
}

export function getLegalTargetsForSlot(
  state: GameState,
  source: Unit,
  effects: readonly CardEffect[],
  slot: TargetSlot,
): string[] {
  const slotEffects = effects.filter((effect) => effect.target === slot);
  if (slotEffects.length === 0) return [];

  const [first, ...rest] = slotEffects.map((effect) => getLegalTargets(state, source, effect));
  return first.filter((unitId) => rest.every((targets) => targets.includes(unitId)));
}
