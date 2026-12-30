import { useGameStore } from "@/store/useGameStore";

interface SettingsPanelProps {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const controlMode = useGameStore((store) => store.controlMode);
  const setControlMode = useGameStore((store) => store.setControlMode);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="choice-panel settings-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Закрыть">×</button>
        <span className="eyebrow">ПАРАМЕТРЫ ИГРЫ</span>
        <h2 id="settings-title">Настройки</h2>
        <p>Выберите, как управлять картами на руке.</p>
        <div className="control-mode-options" role="radiogroup" aria-label="Управление картами">
          <label className={`control-mode-option ${controlMode === "buttons" ? "selected" : ""}`}>
            <input
              type="radio"
              name="control-mode"
              value="buttons"
              checked={controlMode === "buttons"}
              onChange={() => setControlMode("buttons")}
            />
            <span>
              <strong>Кнопки</strong>
              <small>Нажмите «Сыграть» или «Сбросить → база».</small>
            </span>
          </label>
          <label className={`control-mode-option ${controlMode === "gestures" ? "selected" : ""}`}>
            <input
              type="radio"
              name="control-mode"
              value="gestures"
              checked={controlMode === "gestures"}
              onChange={() => setControlMode("gestures")}
            />
            <span>
              <strong>Свайпы</strong>
              <small>Вверх — сыграть карту, вниз — выбрать базовое действие.</small>
            </span>
          </label>
        </div>
        <button className="quiet-button settings-done" onClick={onClose}>Готово</button>
      </section>
    </div>
  );
}
