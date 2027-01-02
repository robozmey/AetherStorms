import {
  DEFAULT_ENEMY_SPRITE_SCALE,
  ENEMY_SPRITE_SCALE_MAX,
  ENEMY_SPRITE_SCALE_MIN,
  SPRITE_HEIGHT_MAX,
  SPRITE_HEIGHT_MIN,
  useGameStore,
} from "@/store/useGameStore";

interface SettingsPanelProps {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const controlMode = useGameStore((store) => store.controlMode);
  const setControlMode = useGameStore((store) => store.setControlMode);
  const boardView = useGameStore((store) => store.boardView);
  const setBoardView = useGameStore((store) => store.setBoardView);
  const spriteHeight = useGameStore((store) => store.spriteHeight);
  const setSpriteHeight = useGameStore((store) => store.setSpriteHeight);
  const enemySpriteScale = useGameStore((store) => store.enemySpriteScale);
  const setEnemySpriteScale = useGameStore((store) => store.setEnemySpriteScale);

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
        <p>Настройте управление и отображение поля.</p>
        <div className="settings-group">
          <h3>Управление картами</h3>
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
        </div>
        <div className="settings-group">
          <h3>Вид поля</h3>
          <div className="control-mode-options" role="radiogroup" aria-label="Вид поля">
            <label className={`control-mode-option ${boardView === "standard" ? "selected" : ""}`}>
              <input
                type="radio"
                name="board-view"
                value="standard"
                checked={boardView === "standard"}
                onChange={() => setBoardView("standard")}
              />
              <span>
                <strong>Стандартный</strong>
                <small>Карточки бойцов с артом и характеристиками.</small>
              </span>
            </label>
            <label className={`control-mode-option ${boardView === "sprites" ? "selected" : ""}`}>
              <input
                type="radio"
                name="board-view"
                value="sprites"
                checked={boardView === "sprites"}
                onChange={() => setBoardView("sprites")}
              />
              <span>
                <strong>Спрайты</strong>
                <small>Заглушки с артом, полосой здоровья и статусами.</small>
              </span>
            </label>
          </div>
          <label className="sprite-height-setting">
            <span>Высота по умолчанию <strong>{spriteHeight} px</strong></span>
            <input
              type="range"
              min={SPRITE_HEIGHT_MIN}
              max={SPRITE_HEIGHT_MAX}
              step={2}
              value={spriteHeight}
              aria-label="Высота по умолчанию"
              onChange={(event) => setSpriteHeight(Number(event.currentTarget.value))}
            />
            <small>Масштаб 2 у персонажа соответствует этой высоте; ширина сохраняет пропорции арта.</small>
          </label>
          <label className="sprite-height-setting">
            <span>Размер врагов <strong>{enemySpriteScale.toFixed(1)}×</strong></span>
            <input
              type="range"
              min={ENEMY_SPRITE_SCALE_MIN}
              max={ENEMY_SPRITE_SCALE_MAX}
              step="0.1"
              value={enemySpriteScale}
              aria-label="Размер врагов относительно героев"
              onChange={(event) => setEnemySpriteScale(Number(event.currentTarget.value))}
            />
            <small>Множитель размера вражеских спрайтов относительно героев. По умолчанию {DEFAULT_ENEMY_SPRITE_SCALE.toFixed(1)}×.</small>
          </label>
        </div>
        <button className="quiet-button settings-done" onClick={onClose}>Готово</button>
      </section>
    </div>
  );
}
