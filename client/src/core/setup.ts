import type { GameState, Unit } from "./types";
import { drawCard } from "./moves";

function createUnit(
  id: string,
  name: string,
  side: Unit["side"],
  kind: Unit["kind"],
  unitClass: Unit["class"],
  hp: number,
  row: Unit["row"],
  deck: string[],
  base: string[],
): Unit {
  return {
    id,
    name,
    side,
    kind,
    class: unitClass,
    hp,
    maxHp: hp,
    armor: 0,
    row,
    hand: [],
    deck: [...deck].reverse(),
    discard: [],
    exile: [],
    base,
    statuses: [],
  };
}

export function createInitialGame(): GameState {
  const units: Unit[] = [
    createUnit("player", "Стрелок", "team", "player", "shooter", 10, "rear",
      ["double_shot", "dummy", "double_shot", "dummy", "double_shot", "dummy", "double_shot", "dummy"],
      ["melee_strike", "ranged_shot", "heal"]),
    createUnit("companion", "Медик", "team", "companion", "healer", 15, "rear",
      ["heal", "dummy", "heal", "dummy"], ["melee_strike", "ranged_shot", "heal"]),
    createUnit("scout", "Защитник", "team", "companion", "warrior", 20, "vanguard",
      ["dummy", "dummy", "dummy", "dummy"], ["melee_strike", "ranged_shot"]),
    createUnit("enemy_brute", "Налётчик", "enemy", "enemy", "tank", 20, "vanguard",
      ["double_shot", "dummy", "double_shot", "dummy"], ["melee_strike", "ranged_shot"]),
    createUnit("enemy_shooter", "Стрелок", "enemy", "enemy", "shooter", 12, "rear",
      ["double_shot", "dummy", "double_shot", "dummy"], ["melee_strike", "ranged_shot"]),
  ];
  const state: GameState = {
    phase: "battle",
    turn: 1,
    order: units.map((unit) => unit.id),
    activeIndex: 0,
    units: Object.fromEntries(units.map((unit) => [unit.id, unit])),
    log: [],
    rngSeed: 1,
    timer: null,
    winner: null,
  };

  for (const unit of units) {
    for (let i = 0; i < 4; i += 1) drawCard(unit);
  }
  return state;
}
