import guardian from "./guardian.json";
import isabelle from "./isabelle.json";
import megumin from "./megumin.json";
import medic from "./medic.json";
import raider from "./raider.json";
import shooter from "./shooter.json";
import strelok from "./strelok.json";
import tank from "./tank.json";
import { getCard } from "../cards";
import type { CardId, UnitClass } from "../types";

export interface Character {
  id: string;
  name: string;
  class: UnitClass;
  maxHp: number;
  art: string | null;
  deck: CardId[];
  base: CardId[];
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
    (value.art === null || typeof value.art === "string") &&
    isStringArray(value.deck) &&
    value.deck.length >= 10 &&
    value.deck.length <= 15 &&
    isStringArray(value.base)
  );
}

const charactersById = new Map<string, Character>();

for (const data of characterData) {
  if (!isCharacter(data)) {
    throw new Error("Invalid character data");
  }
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

export function getCharacter(characterId: string): Character {
  const character = charactersById.get(characterId);
  if (!character) {
    throw new Error(`Unknown character id: ${characterId}`);
  }
  return character;
}

export function getAllCharacters(): Character[] {
  return [...charactersById.values()];
}
