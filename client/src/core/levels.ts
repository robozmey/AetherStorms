import type { Row } from "./types";

export interface LevelEnemy {
  id: string;
  characterId: string;
  row: Row;
}

export interface LevelDefinition {
  id: string;
  number: number;
  name: string;
  region: string;
  description: string;
  objective: string;
  difficulty: "Лёгкий" | "Средний" | "Сложный";
  enemies: LevelEnemy[];
}

export const levels: LevelDefinition[] = [
  {
    id: "outpost",
    number: 1,
    name: "Зачистка заставы",
    region: "Приграничье",
    description: "Небольшой отряд захватил заставу у старой дороги.",
    objective: "Устранить всех врагов",
    difficulty: "Лёгкий",
    enemies: [
      { id: "enemy_brute", characterId: "raider", row: "vanguard" },
      { id: "shooter", characterId: "shooter", row: "rear" },
      { id: "wolf_scavenger", characterId: "wolf_scavenger", row: "vanguard" },
    ],
  },
  {
    id: "broken-pass",
    number: 2,
    name: "Сломанный перевал",
    region: "Каменный хребет",
    description: "Тяжёлый танк держит проход, пока стрелок прикрывает его с высоты.",
    objective: "Пробиться через засаду",
    difficulty: "Средний",
    enemies: [
      { id: "tank_guard", characterId: "tank", row: "vanguard" },
      { id: "raider", characterId: "raider", row: "vanguard" },
      { id: "shooter", characterId: "shooter", row: "rear" },
      { id: "goblin_warrior", characterId: "goblin_warrior", row: "vanguard" },
    ],
  },
  {
    id: "ash-tower",
    number: 3,
    name: "Башня пепла",
    region: "Магическая зона",
    description: "Маг готовит взрывное заклинание под защитой танка и целителя.",
    objective: "Остановить отряд башни",
    difficulty: "Сложный",
    enemies: [
      { id: "tank_guard", characterId: "tank", row: "vanguard" },
      { id: "megumin", characterId: "megumin", row: "rear" },
      { id: "isabelle", characterId: "isabelle", row: "rear" },
      { id: "orc_tank", characterId: "orc_tank", row: "vanguard" },
    ],
  },
];

export function getLevel(levelId: string): LevelDefinition {
  const level = levels.find((candidate) => candidate.id === levelId);
  if (!level) {
    throw new Error(`Unknown level id: ${levelId}`);
  }
  return level;
}
