import { useGameStore } from "../store/useGameStore";

interface Props {
  winner: "team" | "enemy";
}

export function Result({ winner }: Props) {
  const reset = useGameStore((s) => s.reset);

  return (
    <section className="result-panel">
      <span className="eyebrow">БОЙ ЗАВЕРШЁН</span>
      <h1>{winner === "team" ? "Победа" : "Поражение"}</h1>
      <p>{winner === "team" ? "Противники повержены. Отряд может передохнуть." : "Ваш отряд пал. Попробуйте изменить тактику."}</p>
      <button className="primary-button" onClick={reset}>Начать новый бой</button>
    </section>
  );
}