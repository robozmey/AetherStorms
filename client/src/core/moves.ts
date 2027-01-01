import { getCard } from "./cards";
import { drawCard, shuffleCards } from "./deck";
import { createStageEnemies } from "./setup";
import { getLevel } from "./levels";
import type { Action, CombatLogEntry, GameState, Result, TargetSelection, Unit } from "./types";
import {
  canPlayCard,
  getLegalTargetsForSlot,
  getTargetSlots,
} from "./interpreter";

export { drawCard, shuffleCards } from "./deck";

export function takeAction(
  state: GameState,
  unitId: string,
  action: Action,
): Result {
  if (state.phase !== "battle") return { ok: false, error: "Бой уже завершён" };
  const activeId = state.order[state.activeIndex];
  if (activeId !== unitId) return { ok: false, error: "Сейчас ход другого бойца" };

  const unit = state.units[unitId];
  if (!unit || unit.hp <= 0) return { ok: false, error: "Боец не может действовать" };
  if (unit.statuses.some((status) => status.id === "stun")) {
    return { ok: false, error: "Боец оглушён и не может действовать" };
  }

  const cardId = action.kind === "skill" ? action.cardId : action.baseCardId;
  const card = getCard(cardId);
  if (action.kind === "skill") {
    if (card.type !== "skill") {
      return { ok: false, error: "Карты навыка нет в руке" };
    }
    if (unit.kind === "unit") {
      if (unit.deck[unit.deck.length - 1] !== card.id) {
        return { ok: false, error: "Карта юнитa ещё не готова" };
      }
    } else if (!unit.hand.includes(card.id)) {
      return { ok: false, error: "Карты навыка нет в руке" };
    }
  } else {
    if (card.type !== "base" || !unit.base.includes(card.id)) {
      return { ok: false, error: "Это базовое действие недоступно" };
    }
    if (unit.kind !== "unit" && (!action.discardCardId || !unit.hand.includes(action.discardCardId))) {
      return { ok: false, error: "Выберите карту из руки для сброса" };
    }
  }

  const playability = canPlayCard(state, unit, card);
  if (!playability.ok) return { ok: false, error: playability.reason };
  const validation = validateTargets(state, unit, card, action.targets);
  if (validation) return { ok: false, error: validation };

  if (action.kind === "skill") {
    if (unit.kind === "unit") {
      unit.deck.pop();
      unit.deckCooldownRemaining = unit.deckCooldown;
      unit.discard.push(card.id);
    } else {
      unit.hand.splice(unit.hand.indexOf(card.id), 1);
      if (card.type === "skill" && card.isUltimate) unit.exile.push(card.id);
      else unit.discard.push(card.id);
      if (card.cost.type === "shuffleDummy") {
        unit.deck.push("dummy");
        unit.deck = shuffleCards(unit.deck);
      }
    }
  } else {
    if (unit.kind !== "unit" && action.discardCardId) {
      unit.hand.splice(unit.hand.indexOf(action.discardCardId), 1);
      unit.discard.push(action.discardCardId);
    }
  }

  const loggedEffects: CombatLogEntry["effects"] = [];
  card.effects.forEach((effect) => {
    if (effect.target === "allEnemies") {
      for (const target of Object.values(state.units)) {
        if (target.side !== unit.side && target.hp > 0 && target.row === "vanguard") {
          loggedEffects.push(applyEffect(state, unit, target.id, effect));
        }
      }
      return;
    }
    if (effect.target === "allies") {
      for (const target of Object.values(state.units)) {
        if (target.side === unit.side && target.hp > 0) {
          loggedEffects.push(applyEffect(state, unit, target.id, effect));
        }
      }
      return;
    }
    if (effect.target === "all") {
      for (const target of Object.values(state.units)) {
        if (target.hp > 0) loggedEffects.push(applyEffect(state, unit, target.id, effect));
      }
      return;
    }
    const targetId = effect.target === "self"
      ? unit.id
      : action.targets.find((selection) => selection.slot === effect.target)?.unitId;
    if (targetId) loggedEffects.push(applyEffect(state, unit, targetId, effect));
  });

  state.log.push({
    turn: state.turn,
    actorId: unit.id,
    cardId: card.id,
    cardName: card.name,
    kind: action.kind,
    ...(action.kind === "base" ? { discardedCardId: action.discardCardId } : {}),
    effects: loggedEffects,
  });
  checkBattleResult(state);
  finishTurn(state, unitId);
  return { ok: true };
}

function validateTargets(
  state: GameState,
  unit: Unit,
  card: ReturnType<typeof getCard>,
  targets: TargetSelection[],
): string | null {
  const required = getTargetSlots(card.effects);
  if (targets.length !== required.length) return "Выберите цель для каждого эффекта";

  const seen = new Set<string>();
  for (const selection of targets) {
    if (!required.includes(selection.slot) || seen.has(selection.slot)) {
      return "Некорректный выбор цели";
    }
    seen.add(selection.slot);
    if (!getLegalTargetsForSlot(state, unit, card.effects, selection.slot).includes(selection.unitId)) {
      return "Эту цель нельзя выбрать";
    }
  }
  return null;
}

function applyEffect(
  state: GameState,
  source: Unit,
  targetId: string,
  effect: ReturnType<typeof getCard>["effects"][number],
): CombatLogEntry["effects"][number] {
  const target = state.units[targetId];
  if (effect.type === "move") {
    const nextRow = effect.row === "toggle"
      ? (target.row === "vanguard" ? "rear" : "vanguard")
      : effect.row;
    const movement = target.row === nextRow
      ? []
      : [{ unitId: target.id, from: target.row, to: nextRow }];
    target.row = nextRow;
    return {
      targetId,
      type: "reposition",
      amount: 0,
      hpChange: 0,
      armorChange: 0,
      movement,
    };
  }
  if (effect.type === "reposition") {
    const movements = targetId === source.id
      ? [{
          unitId: source.id,
          from: source.row,
          to: source.row === "vanguard" ? "rear" as const : "vanguard" as const,
        }]
      : [
          { unitId: source.id, from: source.row, to: target.row },
          { unitId: target.id, from: target.row, to: source.row },
        ];
    for (const movement of movements) state.units[movement.unitId].row = movement.to;
    return {
      targetId,
      type: "reposition",
      amount: 0,
      hpChange: 0,
      armorChange: 0,
      movement: movements,
    };
  }
  if (effect.type === "armor") {
    target.armor += effect.amount;
    return {
      targetId,
      type: "armor",
      amount: effect.amount,
      hpChange: 0,
      armorChange: effect.amount,
    };
  }
  if (effect.type === "buffMaxHp") {
    target.maxHp += effect.amount;
    target.hp += effect.amount;
    return {
      targetId,
      type: "heal",
      amount: effect.amount,
      hpChange: effect.amount,
      armorChange: 0,
    };
  }
  if (effect.type === "damage") {
    const absorbed = effect.ignoreArmor
      ? 0
      : Math.min(target.armor, effect.amount);
    if (!effect.ignoreArmor) target.armor -= absorbed;
    const hpDamage = Math.min(target.hp, effect.amount - absorbed);
    target.hp -= hpDamage;
    const statusApplied = effect.type === "damage" && effect.status && target.hp > 0
      ? effect.status.id
      : undefined;
    if (statusApplied && effect.type === "damage" && effect.status) {
      target.statuses = target.statuses.filter((status) => status.id !== effect.status?.id);
      target.statuses.push({ id: effect.status.id, duration: effect.status.duration });
    }
    return {
      targetId,
      type: "damage",
      amount: effect.amount,
      hpChange: hpDamage,
      armorChange: absorbed,
      ...(statusApplied ? { statusApplied } : {}),
    };
  }
  if (effect.type === "heal") {
    const restored = Math.min(effect.amount, target.maxHp - target.hp);
    target.hp += restored;
    return {
      targetId,
      type: "heal",
      amount: effect.amount,
      hpChange: restored,
      armorChange: 0,
    };
  }
  throw new Error("Unsupported card effect");
}

function checkBattleResult(state: GameState) {
  const teamAlive = Object.values(state.units).some((unit) => unit.side === "team" && unit.hp > 0);
  if (!teamAlive) {
    state.winner = "enemy";
    state.phase = "result";
    return;
  }
  const enemiesAlive = state.order.some((unitId) => {
    const unit = state.units[unitId];
    return unit?.side === "enemy" && unit.hp > 0;
  });
  if (enemiesAlive) return;

  const level = getLevel(state.levelId);
  if (state.stageIndex < level.stages.length) {
    const nextStageIndex = state.stageIndex + 1;
    const enemies = createStageEnemies(state.levelId, nextStageIndex);
    Object.assign(state.units, Object.fromEntries(enemies.map((unit) => [unit.id, unit])));
    state.order = [
      ...state.order.filter((unitId) => state.units[unitId]?.side === "team"),
      ...enemies.map((unit) => unit.id),
    ];
    state.stageIndex = nextStageIndex;
    return;
  }

  state.winner = "team";
  state.phase = "result";
}

function finishTurn(state: GameState, currentId: string) {
  if (state.phase === "result") return;
  let nextIndex = state.activeIndex;
  for (let checked = 0; checked < state.order.length; checked += 1) {
    const previousIndex = nextIndex;
    nextIndex = (nextIndex + 1) % state.order.length;
    if (nextIndex <= previousIndex) state.turn += 1;
    state.activeIndex = nextIndex;
    const next = state.units[state.order[nextIndex]];
    if (!next || next.hp <= 0) continue;
    if (next.kind === "unit") {
      if (next.deckCooldownRemaining > 0) next.deckCooldownRemaining -= 1;
      if (next.deckCooldownRemaining <= 0 && next.deck.length === 0 && next.discard.length > 0) {
        next.deck = shuffleCards(next.discard);
        next.discard = [];
      }
    } else if (next.id !== currentId) {
      drawCard(next);
    }
    if (next.statuses.some((status) => status.id === "stun")) {
      state.log.push({
        turn: state.turn,
        actorId: next.id,
        cardId: null,
        cardName: "Пропуск хода",
        kind: "pass",
        reason: "stun",
        effects: [],
      });
      consumeTurnStatuses(next);
      continue;
    }
    return;
  }
}

function consumeTurnStatuses(unit: Unit) {
  unit.statuses = unit.statuses.flatMap((status) => {
    if (status.duration === "untilEndOfBattle") return [status];
    if (status.duration <= 1) return [];
    return [{ ...status, duration: status.duration - 1 }];
  });
}

export function passTurn(state: GameState) {
  if (state.phase !== "battle") return;
  const activeId = state.order[state.activeIndex];
  if (!activeId) return;
  const active = state.units[activeId];
  const stunned = active?.statuses.some((status) => status.id === "stun") ?? false;
  state.log.push({
    turn: state.turn,
    actorId: activeId,
    cardId: null,
    cardName: "Пропуск хода",
    kind: "pass",
    ...(stunned ? { reason: "stun" as const } : {}),
    effects: [],
  });
  if (stunned && active) consumeTurnStatuses(active);
  finishTurn(state, activeId);
}
