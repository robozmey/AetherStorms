import { useState } from "react";
import { useGameStore } from "@/store/useGameStore";
import { SettingsPanel } from "./SettingsPanel";

export function Header() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { turn, phase } = useGameStore((s) => s.state);
  const screen = useGameStore((s) => s.screen);
  const showLevelSelect = useGameStore((s) => s.showLevelSelect);
  const showGallery = useGameStore((s) => s.showGallery);
  const active = useGameStore((s) => {
    const st = s.state;
    return st.units[st.order[st.activeIndex]];
  });

  return (
    <header className="header">
      <a className="brand" href="#" aria-label="Aether Storms">
        <span className="brand-mark">
          <img src={`${import.meta.env.BASE_URL}Aetherlogo-brand.svg`} alt="" aria-hidden="true" draggable={false} />
        </span>
        <span>AETHER <b>STORMS</b><small>Пошаговая тактика</small></span>
      </a>
      {screen === "battle" && (
        <>
          <div className={`turn-status ${active.side}`}>
            <span className={`turn-dot ${active.side}`} />
            <span>{phase === "result" ? "БОЙ ЗАВЕРШЁН" : active.kind === "player" ? "ВАШ ХОД" : `ХОД: ${active.name.toUpperCase()}`}</span>
            <span className="round-number">РАУНД {turn}</span>
          </div>
        </>
      )}
      <div className="header-actions">
        {screen === "level-select" && (
          <button className="quiet-button" onClick={showGallery}>Галерея</button>
        )}
        {screen === "battle" && (
          <button className="quiet-button" onClick={showLevelSelect}>Выбор уровня</button>
        )}
        <button
          className="quiet-button settings-trigger"
          onClick={() => setSettingsOpen(true)}
          aria-label="Настройки"
          title="Настройки"
        >
          ⚙
        </button>
      </div>
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </header>
  );
}