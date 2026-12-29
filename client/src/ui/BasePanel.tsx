import { getCard } from "@/core/cards";
import { canPlayCard, getLegalTargetsForSlot, getTargetSlots } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";
import { CardFace } from "./CardFace";

export function BasePanel() {
  const state = useGameStore((store) => store.state);
  const discardCardId = useGameStore((store) => store.basePanelDiscard);
  const chooseBase = useGameStore((store) => store.chooseBase);
  const cancel = useGameStore((store) => store.cancelSelection);
  const active = state.units[state.order[state.activeIndex]];
  if (!discardCardId) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={cancel}>
      <section className="choice-panel" role="dialog" aria-modal="true" aria-labelledby="base-title" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={cancel} aria-label="Закрыть">×</button>
        <span className="eyebrow">ОБМЕНЯТЬ КАРТУ</span>
        <h2 id="base-title">Выберите базовое действие</h2>
        <p>Карта «{getCard(discardCardId).name}» будет сброшена.</p>
        <div className="base-options">
          {active.base.map((cardId) => {
            const card = getCard(cardId);
            const result = canPlayCard(state, active, card);
            const hasTargets = getTargetSlots(card.effects).every(
              (slot) => getLegalTargetsForSlot(state, active, card.effects, slot).length > 0,
            );
            return (
              <CardFace
                className={`base-option-card ${!result.ok || !hasTargets ? "unplayable" : ""}`}
                key={cardId}
                cardId={cardId}
              >
                <button
                  className="base-select"
                  disabled={!result.ok || !hasTargets}
                  onClick={() => chooseBase(cardId)}
                >
                  Выбрать действие
                </button>
                {!result.ok && <small className="card-disabled-note">{result.reason}</small>}
                {result.ok && !hasTargets && <small className="card-disabled-note">Нет доступных целей</small>}
              </CardFace>
            );
          })}
        </div>
        <button className="quiet-button" onClick={cancel}>Отмена</button>
      </section>
    </div>
  );
}
