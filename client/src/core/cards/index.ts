import angryStrike from "./angry_strike.json";
import beatTheFallen from "./beat_the_fallen.json";
import block from "./block.json";
import cleave from "./cleave.json";
import cover from "./cover.json";
import dash from "./dash.json";
import doubleShot from "./double_shot.json";
import dummy from "./dummy.json";
import finisher from "./finisher.json";
import heal from "./heal.json";
import healSkill from "./heal_skill.json";
import ekusuPuroooJon from "./ekusu_purooo_jon.json";
import jointStrike from "./joint_strike.json";
import magicArmor from "./magic_armor.json";
import massHeal from "./mass_heal.json";
import meleeStrike from "./melee_strike.json";
import packHowl from "./pack_howl.json";
import piercingShot from "./piercing_shot.json";
import ram from "./ram.json";
import rangedShot from "./ranged_shot.json";
import reposition from "./reposition.json";
import savageBite from "./savage_bite.json";
import smallBite from "./small_bite.json";
import sniperShot from "./sniper_shot.json";
import steelSkin from "./steel_skin.json";
import stunningBlow from "./stunning_blow.json";
import stunningStrike from "./stunning_strike.json";
import vitality from "./vitality.json";

export type CardCondition =
  | { none: true }
  | { position: { row: "vanguard" | "rear" } }
  | { companionInSameRow: true };

export const cardCategories = [
  "attack",
  "defense",
  "heal",
  "control",
  "utility",
  "dummy",
] as const;
export type CardCategory = (typeof cardCategories)[number];
export type TargetSlot = "chosen1" | "chosen2";

export type CardEffect =
  | {
      type: "damage";
      amount: number;
      damageType?: "melee" | "ranged";
      target: TargetSlot | "all" | "allEnemies";
      ignoreArmor?: boolean;
      targetHpLessThan?: number;
      status?: { id: "stun"; duration: number };
      requiresStatus?: "stun";
    }
  | { type: "move"; row: "vanguard" | "rear" | "toggle"; target: TargetSlot | "self" }
  | { type: "heal"; amount: number; target: TargetSlot | "allies" | "self" }
  | { type: "armor"; amount: number; target: TargetSlot | "self" }
  | { type: "buffMaxHp"; amount: number; target: "self" }
  | { type: "reposition"; target: TargetSlot };

export interface Card {
  id: string;
  name: string;
  art?: string | null;
  type: "base" | "skill";
  category: CardCategory;
  isUltimate?: boolean;
  condition: CardCondition;
  cost: { type: "none" } | { type: "shuffleDummy" };
  effects: CardEffect[];
}

const cardData: unknown[] = [
  angryStrike,
  beatTheFallen,
  block,
  cleave,
  cover,
  dash,
  doubleShot,
  dummy,
  finisher,
  heal,
  healSkill,
  ekusuPuroooJon,
  jointStrike,
  magicArmor,
  massHeal,
  meleeStrike,
  packHowl,
  piercingShot,
  ram,
  rangedShot,
  reposition,
  savageBite,
  smallBite,
  sniperShot,
  steelSkin,
  stunningBlow,
  stunningStrike,
  vitality,
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCardCondition(value: unknown): value is CardCondition {
  if (!isRecord(value)) return false;
  if (value.none === true) return true;

  if (value.companionInSameRow === true) return true;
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
  if (value.type === "reposition") return isTargetSlot(value.target);
  if (value.type === "move") {
    return (value.target === "self" || isTargetSlot(value.target)) &&
      (value.row === "vanguard" || value.row === "rear" || value.row === "toggle");
  }
  if (value.type === "buffMaxHp") {
    return value.target === "self" && typeof value.amount === "number" && value.amount > 0;
  }
  if (value.type === "heal" && (value.target === "allies" || value.target === "self")) {
    return typeof value.amount === "number" && value.amount > 0;
  }
  if (value.type === "armor" &&
      (value.target === "self" || isTargetSlot(value.target))) {
    return typeof value.amount === "number" && value.amount > 0;
  }
  if (value.type === "damage") {
    if (value.target === "all") {
      return typeof value.amount === "number" &&
        value.amount > 0 &&
        value.damageType === undefined &&
        value.status === undefined &&
        value.requiresStatus === undefined;
    }
    if (value.target === "allEnemies") {
      return typeof value.amount === "number" &&
        value.amount > 0 &&
        (value.damageType === "melee" || value.damageType === "ranged");
    }
    if (!isTargetSlot(value.target) || typeof value.amount !== "number" || value.amount <= 0) {
      return false;
    }
    const validStatus = value.status === undefined ||
      (isRecord(value.status) &&
        value.status.id === "stun" &&
        typeof value.status.duration === "number" &&
        Number.isInteger(value.status.duration) &&
        value.status.duration > 0);
    return validStatus &&
      (value.requiresStatus === undefined || value.requiresStatus === "stun") &&
      (value.ignoreArmor === undefined || typeof value.ignoreArmor === "boolean") &&
      (value.targetHpLessThan === undefined || (
        typeof value.targetHpLessThan === "number" &&
        value.targetHpLessThan > 0
      )) &&
      (value.damageType === "melee" || value.damageType === "ranged");
  }
  if (!isTargetSlot(value.target) || typeof value.amount !== "number" || value.amount <= 0) {
    return false;
  }
  if (value.type === "heal" || value.type === "armor") return true;
  return false;
}

function isTargetSlot(value: unknown): value is TargetSlot {
  return value === "chosen1" || value === "chosen2";
}

function isCard(value: unknown): value is Card {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    (value.art === undefined || value.art === null || typeof value.art === "string") &&
    (value.type === "base" || value.type === "skill") &&
    isCardCategory(value.category) &&
    (value.isUltimate === undefined || typeof value.isUltimate === "boolean") &&
    isCardCondition(value.condition) &&
    isRecord(value.cost) &&
    (value.cost.type === "none" || value.cost.type === "shuffleDummy") &&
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

export function getAllCards(): Card[] {
  return [...cardsById.values()];
}

export function getCard(cardId: string): Card {
  const card = cardsById.get(cardId);
  if (!card) {
    throw new Error(`Unknown card id: ${cardId}`);
  }
  return card;
}
