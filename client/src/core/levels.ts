import type { Row } from "./types";

export interface LevelEnemy {
  id: string;
  characterId: string;
  row: Row;
}

export interface LevelStage {
  enemies: LevelEnemy[];
}

export interface LevelDefinition {
  id: string;
  number: number;
  name: string;
  region: string;
  description: string;
  objective: string;
  difficulty: "Лёгкий" | "Средний" | "Сложный";
  stages: LevelStage[];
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
    stages: [{
      enemies: [
        { id: "enemy_brute", characterId: "raider", row: "vanguard" },
        { id: "shooter", characterId: "shooter", row: "rear" },
        { id: "wolf_scavenger", characterId: "wolf_scavenger", row: "vanguard" },
      ],
    }],
  },
  {
    id: "broken-pass",
    number: 2,
    name: "Сломанный перевал",
    region: "Каменный хребет",
    description: "Тяжёлый танк держит проход, пока стрелок прикрывает его с высоты.",
    objective: "Пробиться через засаду",
    difficulty: "Средний",
    stages: [{
      enemies: [
        { id: "tank_guard", characterId: "tank", row: "vanguard" },
        { id: "raider", characterId: "raider", row: "vanguard" },
        { id: "shooter", characterId: "shooter", row: "rear" },
        { id: "goblin_warrior", characterId: "goblin_warrior", row: "vanguard" },
      ],
    }],
  },
  {
    id: "ash-tower",
    number: 3,
    name: "Башня пепла",
    region: "Магическая зона",
    description: "Маг готовит взрывное заклинание под защитой танка и целителя.",
    objective: "Остановить отряд башни",
    difficulty: "Сложный",
    stages: [{
      enemies: [
        { id: "tank_guard", characterId: "tank", row: "vanguard" },
        { id: "megumin", characterId: "megumin", row: "rear" },
        { id: "isabelle", characterId: "isabelle", row: "rear" },
        { id: "orc_tank", characterId: "orc_tank", row: "vanguard" },
      ],
    }],
  },
  {
    id: "wolf-trail",
    number: 4,
    name: "Волчья тропа",
    region: "Дикий лес",
    description: "Стая преследует отряд всё глубже в лес.",
    objective: "Прорваться через волчью стаю",
    difficulty: "Лёгкий",
    stages: [
      {
        enemies: [
          { id: "wolf_stage_1", characterId: "wolf", row: "vanguard" },
          { id: "scavenger_stage_1", characterId: "wolf_scavenger", row: "rear" },
        ],
      },
      {
        enemies: [
          { id: "alpha_stage_2", characterId: "wolf_alpha", row: "vanguard" },
          { id: "wolf_stage_2", characterId: "wolf", row: "vanguard" },
        ],
      },
      {
        enemies: [
          { id: "alpha_stage_3", characterId: "wolf_alpha", row: "vanguard" },
          { id: "scavenger_stage_3", characterId: "wolf_scavenger", row: "rear" },
          { id: "wolf_stage_3", characterId: "wolf", row: "vanguard" },
        ],
      },
    ],
  },
  {
    id: "goblin-camp",
    number: 5,
    name: "Лагерь гоблинов",
    region: "Зелёные холмы",
    description: "Тревога подняла защитников лагеря, и на помощь спешит шаман.",
    objective: "Зачистить лагерь гоблинов",
    difficulty: "Средний",
    stages: [
      {
        enemies: [
          { id: "warrior_stage_1", characterId: "goblin_warrior", row: "vanguard" },
          { id: "archer_stage_1", characterId: "goblin_archer", row: "rear" },
        ],
      },
      {
        enemies: [
          { id: "chief_stage_2", characterId: "goblin_chief", row: "vanguard" },
          { id: "shaman_stage_2", characterId: "goblin_shaman", row: "rear" },
        ],
      },
      {
        enemies: [
          { id: "chief_stage_3", characterId: "goblin_chief", row: "vanguard" },
          { id: "archer_stage_3", characterId: "goblin_archer", row: "rear" },
          { id: "warrior_stage_3", characterId: "goblin_warrior", row: "vanguard" },
        ],
      },
    ],
  },
  {
    id: "rat-nest",
    number: 6,
    name: "Крысиное гнездо",
    region: "Затопленные тоннели",
    description: "Из каждого прохода выходят новые крысы, защищающие своё гнездо.",
    objective: "Выбраться из крысиного гнезда",
    difficulty: "Сложный",
    stages: [
      {
        enemies: [
          { id: "rat_1a", characterId: "rat", row: "vanguard" },
          { id: "rat_1b", characterId: "rat", row: "rear" },
        ],
      },
      {
        enemies: [
          { id: "rat_2a", characterId: "rat", row: "vanguard" },
          { id: "rat_2b", characterId: "rat", row: "vanguard" },
          { id: "rat_2c", characterId: "rat", row: "rear" },
        ],
      },
      {
        enemies: [
          { id: "rat_3a", characterId: "rat", row: "vanguard" },
          { id: "rat_3b", characterId: "rat", row: "vanguard" },
          { id: "rat_3c", characterId: "rat", row: "rear" },
          { id: "rat_3d", characterId: "rat", row: "rear" },
        ],
      },
    ],
  },
  {
    id: "angel-sanctuary",
    number: 7,
    name: "Святилище ангела",
    region: "Небеса",
    description: "Ангел защищает святилище, восстанавливая собственные силы.",
    objective: "Победить ангела",
    difficulty: "Средний",
    stages: [{
      enemies: [
        { id: "angel", characterId: "angel", row: "vanguard" },
      ],
    }],
  },
];

export function getLevel(levelId: string): LevelDefinition {
  const level = levels.find((candidate) => candidate.id === levelId);
  if (!level) {
    throw new Error(`Unknown level id: ${levelId}`);
  }
  return level;
}
