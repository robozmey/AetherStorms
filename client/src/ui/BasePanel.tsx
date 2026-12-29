import { getCard } from "@/core/cards";
import { canPlayCard, getLegalTargets } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";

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
            const hasTargets = card.effects.every(
              (effect) => effect.target !== "chosen" || getLegalTargets(state, active, effect).length > 0,
            );
            return (
              <button
                className="base-option"
                disabled={!result.ok || !hasTargets}
                key={cardId}
                onClick={() => chooseBase(cardId)}
              >
                <strong>{card.name}</strong>
                <span>{card.effects.map((effect) => effect.type === "damage"
                  ? `${effect.amount} урона`
                  : `Лечение ${effect.amount}`).join(" · ") || "Без эффекта"}</span>
                {!result.ok && <small>{result.reason}</small>}
                {result.ok && !hasTargets && <small>Нет доступных целей</small>}
              </button>
            );
          })}
        </div>
        <button className="quiet-button" onClick={cancel}>Отмена</button>
      </section>
    </div>
  );
}
