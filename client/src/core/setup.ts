import type { GameState, Unit } from "./types";
import { getCharacter } from "./characters";
import { drawCard } from "./moves";

function createUnit(
  id: string,
  characterId: string,
  side: Unit["side"],
  kind: Unit["kind"],
  row: Unit["row"],
): Unit {
  const character = getCharacter(characterId);
  return {
    id,
    characterId: character.id,
    name: character.name,
    side,
    kind,
    class: character.class,
    hp: character.maxHp,
    maxHp: character.maxHp,
    armor: 0,
    row,
    hand: [],
    deck: [...character.deck].reverse(),
    discard: [],
    exile: [],
    base: [...character.base],
    statuses: [],
  };
}

export function createInitialGame(): GameState {
  const units: Unit[] = [
    createUnit("player", "player_shooter", "team", "player", "rear"),
    createUnit("companion", "medic", "team", "companion", "rear"),
    createUnit("scout", "guardian", "team", "companion", "vanguard"),
    createUnit("enemy_brute", "raider", "enemy", "enemy", "vanguard"),
    createUnit("enemy_shooter", "enemy_shooter", "enemy", "enemy", "rear"),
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
