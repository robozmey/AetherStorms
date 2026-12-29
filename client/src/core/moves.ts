import { getCard } from "./cards";
import type { Action, CombatLogEntry, GameState, Result, TargetSelection, Unit } from "./types";
import { canPlayCard, getLegalTargets } from "./interpreter";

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

  const cardId = action.kind === "skill" ? action.cardId : action.baseCardId;
  const card = getCard(cardId);
  if (action.kind === "skill") {
    if (card.type !== "skill" || !unit.hand.includes(card.id)) {
      return { ok: false, error: "Карты навыка нет в руке" };
    }
  } else {
    if (card.type !== "base" || !unit.base.includes(card.id)) {
      return { ok: false, error: "Это базовое действие недоступно" };
    }
    if (!unit.hand.includes(action.discardCardId)) {
      return { ok: false, error: "Выберите карту из руки для сброса" };
    }
  }

  const playability = canPlayCard(state, unit, card);
  if (!playability.ok) return { ok: false, error: playability.reason };
  const validation = validateTargets(state, unit, card, action.targets);
  if (validation) return { ok: false, error: validation };

  if (action.kind === "skill") {
    unit.hand.splice(unit.hand.indexOf(card.id), 1);
    if (card.type === "skill" && card.isUltimate) unit.exile.push(card.id);
    else unit.discard.push(card.id);
  } else {
    unit.hand.splice(unit.hand.indexOf(action.discardCardId), 1);
    unit.discard.push(action.discardCardId);
  }

  const loggedEffects: CombatLogEntry["effects"] = [];
  card.effects.forEach((effect, effectIndex) => {
    if (effect.target === "allies") {
      for (const target of Object.values(state.units)) {
        if (target.side === unit.side && target.hp > 0) {
          loggedEffects.push(applyEffect(state, unit, target.id, effect));
        }
      }
      return;
    }
    const target = action.targets.find((selection) => selection.effectIndex === effectIndex);
    if (target) loggedEffects.push(applyEffect(state, unit, target.unitId, effect));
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
  finishTurn(state, unitId);
  return { ok: true };
}

function validateTargets(
  state: GameState,
  unit: Unit,
  card: ReturnType<typeof getCard>,
  targets: TargetSelection[],
): string | null {
  const required = card.effects.flatMap((effect, effectIndex) =>
    effect.target === "chosen" ? [effectIndex] : [],
  );
  if (targets.length !== required.length) return "Выберите цель для каждого эффекта";

  const seen = new Set<number>();
  for (const selection of targets) {
    if (!required.includes(selection.effectIndex) || seen.has(selection.effectIndex)) {
      return "Некорректный выбор цели";
    }
    seen.add(selection.effectIndex);
    if (!getLegalTargets(state, unit, card.effects[selection.effectIndex]).includes(selection.unitId)) {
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
  if (effect.type === "damage" || effect.type === "ram") {
    const absorbed = Math.min(target.armor, effect.amount);
    target.armor -= absorbed;
    const hpDamage = Math.min(target.hp, effect.amount - absorbed);
    target.hp -= hpDamage;
    const movement = effect.type === "ram" && target.row !== "rear"
      ? [{ unitId: target.id, from: target.row, to: "rear" as const }]
      : undefined;
    if (movement) target.row = "rear";
    checkBattleResult(state);
    return {
      targetId,
      type: "damage",
      amount: effect.amount,
      hpChange: hpDamage,
      armorChange: absorbed,
      ...(movement ? { movement } : {}),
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
  const enemiesAlive = Object.values(state.units).some((unit) => unit.side === "enemy" && unit.hp > 0);
  if (!teamAlive || !enemiesAlive) {
    state.winner = teamAlive ? "team" : "enemy";
    state.phase = "result";
  }
}

function finishTurn(state: GameState, currentId: string) {
  if (state.phase === "result") return;
  let nextIndex = state.activeIndex;
  for (let checked = 0; checked < state.order.length; checked += 1) {
    nextIndex = (nextIndex + 1) % state.order.length;
    const next = state.units[state.order[nextIndex]];
    if (next?.hp > 0) break;
  }
  if (nextIndex <= state.activeIndex) state.turn += 1;
  state.activeIndex = nextIndex;
  const next = state.units[state.order[nextIndex]];
  if (next && next.id !== currentId) drawCard(next);
}

export function passTurn(state: GameState) {
  if (state.phase !== "battle") return;
  const activeId = state.order[state.activeIndex];
  if (!activeId) return;
  state.log.push({
    turn: state.turn,
    actorId: activeId,
    cardId: null,
    cardName: "Пропуск хода",
    kind: "pass",
    effects: [],
  });
  finishTurn(state, activeId);
}

export function drawCard(unit: Unit) {
  if (unit.hand.length >= 4) return;
  if (unit.deck.length === 0 && unit.discard.length > 0) {
    unit.deck = shuffle(unit.discard);
    unit.discard = [];
  }
  const card = unit.deck.pop();
  if (card) unit.hand.push(card);
}

function shuffle(cards: string[]) {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
