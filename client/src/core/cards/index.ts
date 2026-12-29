import doubleShot from "./double_shot.json";
import dummy from "./dummy.json";
import heal from "./heal.json";
import healSkill from "./heal_skill.json";
import magicArmor from "./magic_armor.json";
import massHeal from "./mass_heal.json";
import meleeStrike from "./melee_strike.json";
import ram from "./ram.json";
import rangedShot from "./ranged_shot.json";
import reposition from "./reposition.json";
import sniperShot from "./sniper_shot.json";

export type CardCondition =
  | { none: true }
  | { position: { row: "vanguard" | "rear" } };

export const cardCategories = [
  "attack",
  "defense",
  "heal",
  "control",
  "utility",
  "dummy",
] as const;
export type CardCategory = (typeof cardCategories)[number];

export type CardEffect =
  | {
      type: "damage";
      amount: number;
      damageType: "melee" | "ranged";
      target: "chosen";
    }
  | { type: "heal"; amount: number; target: "chosen" | "allies" }
  | { type: "armor"; amount: number; target: "chosen" }
  | { type: "reposition"; target: "chosen" }
  | { type: "ram"; amount: number; target: "chosen" };

export interface Card {
  id: string;
  name: string;
  type: "base" | "skill";
  category: CardCategory;
  isUltimate?: boolean;
  condition: CardCondition;
  cost: { type: "none" };
  effects: CardEffect[];
}

const cardData: unknown[] = [
  doubleShot,
  dummy,
  heal,
  healSkill,
  magicArmor,
  massHeal,
  meleeStrike,
  ram,
  rangedShot,
  reposition,
  sniperShot,
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCardCondition(value: unknown): value is CardCondition {
  if (!isRecord(value)) return false;
  if (value.none === true) return true;

  return (
    isRecord(value.position) &&
    (value.position.row === "vanguard" || value.position.row === "rear")
  );
}

function isCardCategory(value: unknown): value is CardCategory {
  return cardCategories.some((category) => category === value);
}

function isCardEffect(value: unknown): value is CardEffect {
  if (!isRecord(value)) return false;
  if (value.type === "reposition") return value.target === "chosen";
  if (value.type === "heal" && value.target === "allies") {
    return typeof value.amount === "number" && value.amount > 0;
  }
  if (value.target !== "chosen" || typeof value.amount !== "number" || value.amount <= 0) {
    return false;
  }
  if (value.type === "heal" || value.type === "armor" || value.type === "ram") return true;
  return value.type === "damage" &&
    (value.damageType === "melee" || value.damageType === "ranged");
}

function isCard(value: unknown): value is Card {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    (value.type === "base" || value.type === "skill") &&
    isCardCategory(value.category) &&
    (value.isUltimate === undefined || typeof value.isUltimate === "boolean") &&
    isCardCondition(value.condition) &&
    isRecord(value.cost) &&
    value.cost.type === "none" &&
    Array.isArray(value.effects) &&
    value.effects.every(isCardEffect)
  );
}

const cardsById = new Map<string, Card>();

for (const data of cardData) {
  if (!isCard(data)) {
    throw new Error("Invalid card data");
  }
  if (cardsById.has(data.id)) {
    throw new Error(`Duplicate card id: ${data.id}`);
  }
  cardsById.set(data.id, data);
}

export function getCard(cardId: string): Card {
  const card = cardsById.get(cardId);
  if (!card) {
    throw new Error(`Unknown card id: ${cardId}`);
  }
  return card;
}
