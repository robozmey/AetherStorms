import type { GameState, Unit } from "./types";
import { getCharacter } from "./characters";
import { getLevel } from "./levels";
import { drawCard, shuffleCards } from "./deck";

function createUnit(
  id: string,
  characterId: string,
  side: Unit["side"],
  kind: Unit["kind"],
  row: Unit["row"],
): Unit {
  const character = getCharacter(characterId);
  const deck = shuffleCards([...character.deck]);
  return {
    id,
    characterId: character.id,
    name: character.name,
    side,
    kind: character.kind === "unit" ? "unit" : kind,
    class: character.class,
    hp: character.maxHp,
    maxHp: character.maxHp,
    armor: character.startArmor,
    row,
    hand: [],
    deck,
    discard: [],
    exile: [],
    base: [...character.base],
    statuses: [],
    handSize: character.handSize,
    deckCooldown: character.deckCooldown,
    deckCooldownRemaining: character.deckCooldown,
    tags: [...character.tags],
  };
}

export function createInitialGame(levelId: string): GameState {
  const level = getLevel(levelId);
  const team: Unit[] = [
    createUnit("player", "strelok", "team", "player", "rear"),
    createUnit("companion", "medic", "team", "companion", "rear"),
    createUnit("scout", "guardian", "team", "companion", "vanguard"),
  ];
  const enemies = createStageEnemies(levelId, 1);
  const units = [...team, ...enemies];
  const state: GameState = {
    levelId: level.id,
    stageIndex: 1,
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
    for (let i = 0; i < unit.handSize; i += 1) drawCard(unit);
  }
  return state;
}

export function createStageEnemies(levelId: string, stageNumber: number): Unit[] {
  const stage = getLevel(levelId).stages[stageNumber - 1];
  if (!stage) {
    throw new Error(`Unknown stage ${stageNumber} for level ${levelId}`);
  }
  return stage.enemies.map(({ id, characterId, row }) =>
    createUnit(id, characterId, "enemy", "enemy", row),
  );
}
