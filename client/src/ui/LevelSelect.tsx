import { getCharacter } from "@/core/characters";
import { levels } from "@/core/levels";
import { useGameStore } from "@/store/useGameStore";

export function LevelSelect() {
  const startLevel = useGameStore((store) => store.startLevel);
  const showGallery = useGameStore((store) => store.showGallery);
  const difficultyClass = {
    "Лёгкий": "easy",
    "Средний": "medium",
    "Сложный": "hard",
  } as const;

  return (
    <main className="level-select">
      <div className="level-intro">
        <div>
          <span className="eyebrow">КАМПАНИЯ · ПРИГРАНИЧЬЕ</span>
          <h1>Выберите уровень</h1>
          <p>Подготовьте отряд и выберите, куда отправиться дальше.</p>
        </div>
        <button className="quiet-button" onClick={showGallery}>Галерея персонажей</button>
      </div>
      <div className="level-grid">
        {levels.map((level) => (
          <button
            className="level-card"
            key={level.id}
            onClick={() => startLevel(level.id)}
            type="button"
          >
            <span className="level-card-top">
              <span>ЗАДАНИЕ {String(level.number).padStart(2, "0")} · {level.region.toUpperCase()}</span>
              <span className={`level-difficulty difficulty-${difficultyClass[level.difficulty]}`}>{level.difficulty}</span>
            </span>
            <span className="level-card-title">{level.name}</span>
            <span className="level-card-description">{level.description}</span>
            <span className="level-objective">
              <span>ЦЕЛЬ</span>
              <strong>{level.objective}</strong>
            </span>
            <span className="level-enemies">Стадии: {level.stages.length}</span>
            <span className="level-enemies">
              Противники: {[...new Set(level.stages.flatMap((stage) =>
                stage.enemies.map(({ characterId }) => getCharacter(characterId).name),
              ))].join(", ")}
            </span>
            <span className="level-start">Начать уровень <span aria-hidden="true">→</span></span>
          </button>
        ))}
      </div>
    </main>
  );
}
