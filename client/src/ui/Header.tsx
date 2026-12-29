import { useGameStore } from "@/store/useGameStore";

export function Header() {
  const { turn, phase } = useGameStore((s) => s.state);
  const screen = useGameStore((s) => s.screen);
  const showLevelSelect = useGameStore((s) => s.showLevelSelect);
  const active = useGameStore((s) => {
    const st = s.state;
    return st.units[st.order[st.activeIndex]];
  });

  return (
    <header className="header">
      <a className="brand" href="#" aria-label="Aether Storms">
        <span className="brand-mark">A</span>
        <span>AETHER <b>STORMS</b><small>Пошаговая тактика</small></span>
      </a>
      {screen === "battle" && (
        <>
          <div className="turn-status">
            <span className={`turn-dot ${active.side}`} />
            <span>{phase === "result" ? "БОЙ ЗАВЕРШЁН" : active.kind === "player" ? "ВАШ ХОД" : `ХОД: ${active.name.toUpperCase()}`}</span>
            <span className="round-number">РАУНД {turn}</span>
          </div>
          <button className="quiet-button" onClick={showLevelSelect}>Выбор уровня</button>
        </>
      )}
    </header>
  );
}