import guardian from "./guardian.json";
import angel from "./angel.json";
import isabelle from "./isabelle.json";
import megumin from "./megumin.json";
import medic from "./medic.json";
import raider from "./raider.json";
import shooter from "./shooter.json";
import strelok from "./strelok.json";
import tank from "./tank.json";
import goblinArcher from "./units/goblin_archer.json";
import goblinChief from "./units/goblin_chief.json";
import goblinWarrior from "./units/goblin_warrior.json";
import orcTank from "./units/orc_tank.json";
import rat from "./units/rat.json";
import goblinShaman from "./units/shaman_healer.json";
import wolf from "./units/wolf.json";
import wolfAlpha from "./units/wolf_alpha.json";
import wolfScavenger from "./units/wolf_scavenger.json";
import { getCard } from "../cards";
import type { CardId, UnitClass } from "../types";

export interface Character {
  id: string;
  name: string;
  class: UnitClass;
  maxHp: number;
  art: string | null;
  spriteHeight: number;
  deck: CardId[];
  base: CardId[];
  handSize: number;
  kind: "character" | "unit";
  deckCooldown: number;
  startArmor: number;
  tags: string[];
}

const unitClasses: readonly UnitClass[] = [
  "tank",
  "warrior",
  "healer",
  "shooter",
  "rogue",
  "support",
  "mage",
];
const characterData: unknown[] = [
  guardian,
  isabelle,
  megumin,
  medic,
  raider,
  shooter,
  strelok,
  tank,
  angel,
];
const unitData: unknown[] = [
  goblinArcher,
  goblinChief,
  goblinWarrior,
  orcTank,
  rat,
  goblinShaman,
  wolf,
  wolfAlpha,
  wolfScavenger,
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isCharacter(value: unknown): value is Character {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    unitClasses.some((unitClass) => unitClass === value.class) &&
    typeof value.maxHp === "number" &&
    value.maxHp > 0 &&
    (value.art === undefined || value.art === null || typeof value.art === "string") &&
    (value.spriteHeight === undefined || (
      typeof value.spriteHeight === "number" &&
      Number.isFinite(value.spriteHeight) &&
      value.spriteHeight > 0
    )) &&
    isStringArray(value.deck) &&
    value.deck.length <= 15 &&
    isStringArray(value.base)
  );
}

const charactersById = new Map<string, Character>();
const unitsById = new Map<string, Character>();

for (const data of characterData) {
  if (!isCharacter(data)) {
    throw new Error("Invalid character data");
  }
  data.kind = "character";
  data.spriteHeight = typeof data.spriteHeight === "number" ? data.spriteHeight : 2;
  data.handSize = typeof data.handSize === "number" ? data.handSize : 4;
  data.deckCooldown = 0;
  data.startArmor = 0;
  data.tags = [];
  if (charactersById.has(data.id)) {
    throw new Error(`Duplicate character id: ${data.id}`);
  }
  for (const cardId of data.deck) {
    if (getCard(cardId).type !== "skill") {
      throw new Error(`Character deck contains a non-skill card: ${cardId}`);
    }
  }
  for (const cardId of data.base) {
    if (getCard(cardId).type !== "base") {
      throw new Error(`Character base contains a non-base card: ${cardId}`);
    }
  }
  charactersById.set(data.id, data);
}

for (const data of unitData) {
  if (!isCharacter(data)) {
    throw new Error("Invalid unit data");
  }
  data.kind = "unit";
  data.spriteHeight = typeof data.spriteHeight === "number" ? data.spriteHeight : 2;
  data.art = typeof data.art === "string" ? data.art : null;
  data.handSize = typeof data.handSize === "number" ? data.handSize : 0;
  data.deckCooldown = typeof data.deckCooldown === "number" ? data.deckCooldown : 0;
  data.startArmor = typeof data.startArmor === "number" ? data.startArmor : 0;
  data.tags = Array.isArray(data.tags) ? data.tags.filter((tag): tag is string => typeof tag === "string") : [];
  for (const cardId of data.deck) {
    if (getCard(cardId).type !== "skill") {
      throw new Error(`Unit deck contains a non-skill card: ${cardId}`);
    }
  }
  for (const cardId of data.base) {
    if (getCard(cardId).type !== "base") {
      throw new Error(`Unit base contains a non-base card: ${cardId}`);
    }
  }
  unitsById.set(data.id, data);
}

export function getCharacter(characterId: string): Character {
  const character = charactersById.get(characterId) ?? unitsById.get(characterId);
  if (!character) {
    throw new Error(`Unknown character id: ${characterId}`);
  }
  return character;
}

export function getAllCharacters(): Character[] {
  return [...charactersById.values()];
}

export function getUnit(unitId: string): Character {
  const unit = unitsById.get(unitId);
  if (!unit) throw new Error(`Unknown unit id: ${unitId}`);
  return unit;
}

export function getAllUnits(): Character[] {
  return [...unitsById.values()];
}
