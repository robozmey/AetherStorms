import { useState } from "react";
import { getCard } from "@/core/cards";
import { canPlayCard, getLegalTargets } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";
import { CardPopover } from "./CardPopover";

export function Hand() {
  const state = useGameStore((store) => store.state);
  const startSkill = useGameStore((store) => store.startSkill);
  const openBasePanel = useGameStore((store) => store.openBasePanel);
  const message = useGameStore((store) => store.message);
  const active = state.units[state.order[state.activeIndex]];
  const playerTurn = active.kind === "player";
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  return (
    <section className="hand-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">ВАШИ КАРТЫ</span>
          <h2>Рука <span>{active.hand.length} / 4</span></h2>
        </div>
        <p>Разыграйте навык или сбросьте карту ради базового действия.</p>
      </div>
      {message && <div className="game-message" role="status">{message}</div>}
      <div className="hand-cards">
        {active.hand.map((cardId, index) => {
          const card = getCard(cardId);
          const result = canPlayCard(state, active, card);
          const hasTargets = card.effects.every(
            (effect) => effect.target !== "chosen" || getLegalTargets(state, active, effect).length > 0,
          );
          const playable = playerTurn && result.ok && hasTargets;
          return (
            <article
              className={`hand-card ${card.type} ${!playable ? "unplayable" : ""}`}
              key={`${cardId}-${index}`}
              onMouseEnter={() => setHoveredCard(cardId)}
              onMouseLeave={() => setHoveredCard(null)}
            >
              <span className="card-kind">{card.type === "skill" ? "НАВЫК" : "БАЗА"}</span>
              <strong>{card.name}</strong>
              <span className="card-description">
                {card.effects.length === 0
                  ? "Пустышка · сбросьте, чтобы сыграть базовую карту"
                  : card.effects.map((effect) => effect.type === "damage"
                    ? `${effect.amount} урона`
                    : `Лечение ${effect.amount}`).join(" · ")}
              </span>
              <button
                className="card-play"
                disabled={!playable || card.type !== "skill"}
                onClick={() => startSkill(cardId)}
              >
                {card.type === "skill" ? "Сыграть навык" : "Базовая карта"}
              </button>
              <button
                className="card-discard"
                disabled={!playerTurn}
                onClick={() => openBasePanel(cardId)}
              >
                Сбросить → база
              </button>
              {hoveredCard === cardId && (
                <CardPopover
                  cardId={cardId}
                  playable={playable}
                  reason={!result.ok ? result.reason : !hasTargets ? "нет доступных целей" : undefined}
                />
              )}
            </article>
          );
        })}
        {active.hand.length === 0 && <p className="empty-hand">На руке нет карт.</p>}
      </div>
      <div className="hand-footer">
        <span>Сыгранные карты попадут в сброс и вернутся после перемешивания колоды.</span>
        <span>КОЛОДА {active.deck.length} <i /> СБРОС {active.discard.length}</span>
      </div>
    </section>
  );
}
