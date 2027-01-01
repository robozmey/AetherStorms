export type UnitId = string;
export type CardId = string;
export type Side = "team" | "enemy";
export type UnitKind = "player" | "companion" | "enemy" | "unit";
export type UnitClass = "tank" | "warrior" | "healer" | "shooter" | "rogue" | "support" | "mage";
export type Row = "vanguard" | "rear";

export interface Status {
  id: string;
  duration: number | "untilEndOfBattle";
}

export interface Unit {
  id: UnitId;
  characterId: string;
  name: string;
  side: Side;
  kind: UnitKind;
  class: UnitClass;
  hp: number;
  maxHp: number;
  armor: number;
  row: Row;
  hand: CardId[];
  deck: CardId[];
  discard: CardId[];
  exile: CardId[];
  base: CardId[];
  statuses: Status[];
  handSize: number;
  deckCooldown: number;
  deckCooldownRemaining: number;
  tags: string[];
}

export interface GameState {
  levelId: string;
  stageIndex: number;
  phase: "battle" | "result";
  turn: number;
  order: UnitId[];
  activeIndex: number;
  units: Record<UnitId, Unit>;
  log: CombatLogEntry[];
  rngSeed: number;
  timer: { deadline: number; activeUnit: UnitId } | null;
  winner: Side | null;
}

export interface CombatLogEntry {
  turn: number;
  actorId: UnitId;
  cardId: CardId | null;
  cardName: string;
  kind: "skill" | "base" | "pass";
  reason?: "stun";
  discardedCardId?: CardId;
  effects: {
    targetId: UnitId;
    type: "damage" | "heal" | "armor" | "reposition";
    amount: number;
    hpChange: number;
    armorChange: number;
    statusApplied?: "stun";
    movement?: { unitId: UnitId; from: Row; to: Row }[];
  }[];
}

export interface TargetSelection {
  slot: "chosen1" | "chosen2";
  unitId: UnitId;
}

export type Action =
  | { kind: "skill"; cardId: CardId; targets: TargetSelection[] }
  | {
      kind: "base";
      discardCardId?: CardId;
      baseCardId: CardId;
      targets: TargetSelection[];
    };

export type Result =
  | { ok: true }
  | { ok: false; error: string };
