import { useGameStore } from "../store/useGameStore";

interface Props {
  winner: "team" | "enemy";
}

export function Result({ winner }: Props) {
  const restartLevel = useGameStore((s) => s.restartLevel);
  const showLevelSelect = useGameStore((s) => s.showLevelSelect);

  return (
    <section className="result-panel">
      <span className="eyebrow">БОЙ ЗАВЕРШЁН</span>
      <h1>{winner === "team" ? "Победа" : "Поражение"}</h1>
      <p>{winner === "team" ? "Противники повержены. Отряд может передохнуть." : "Ваш отряд пал. Попробуйте изменить тактику."}</p>
      <div className="result-actions">
        <button className="primary-button" onClick={restartLevel}>Повторить уровень</button>
        <button className="quiet-button" onClick={showLevelSelect}>Выбрать другой</button>
      </div>
    </section>
  );
}