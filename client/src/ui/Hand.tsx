import { useState } from "react";
import { getCard } from "@/core/cards";
import { canPlayCard, getLegalTargetsForSlot, getTargetSlots } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";
import { CardPopover } from "./CardPopover";
import { CardFace } from "./CardFace";

export function Hand() {
  const state = useGameStore((store) => store.state);
  const startSkill = useGameStore((store) => store.startSkill);
  const openBasePanel = useGameStore((store) => store.openBasePanel);
  const message = useGameStore((store) => store.message);
  const active = state.units[state.order[state.activeIndex]];
  const playerTurn = active.kind === "player";
  const canAct = playerTurn && !active.statuses.some((status) => status.id === "stun");
  const [hoveredCard, setHoveredCard] = useState<{ unitId: string; index: number } | null>(null);

  return (
    <section className="hand-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            {playerTurn ? "ВАШИ КАРТЫ" : `РУКА АКТИВНОГО БОЙЦА · ${active.name.toUpperCase()}`}
          </span>
          <h2>{playerTurn ? "Рука" : `Рука · ${active.name}`} <span>{active.hand.length} / 4</span></h2>
        </div>
        <p>
          {playerTurn
            ? "Разыграйте карту или сбросьте её ради базового действия."
            : `Карты бойца ${active.name}; сейчас им управляет бот.`}
        </p>
      </div>
      {message && <div className="game-message" role="status">{message}</div>}
      <div className="hand-cards">
        {active.hand.map((cardId, index) => {
          const card = getCard(cardId);
          const result = canPlayCard(state, active, card);
          const hasTargets = getTargetSlots(card.effects).every(
            (slot) => getLegalTargetsForSlot(state, active, card.effects, slot).length > 0,
          );
          const playable = canAct && result.ok && hasTargets;
          return (
            <CardFace
              className={`hand-card ${!playable ? "unplayable" : ""}`}
              key={`${active.id}-${cardId}-${index}`}
              cardId={cardId}
              onMouseEnter={() => setHoveredCard({ unitId: active.id, index })}
              onMouseLeave={() => setHoveredCard(null)}
            >
              <button
                className="card-play"
                disabled={!playable || card.type !== "skill"}
                onClick={() => startSkill(cardId)}
              >
                {card.type === "skill" ? "Сыграть" : "Базовая карта"}
              </button>
              <button
                className="card-discard"
                disabled={!canAct}
                onClick={() => openBasePanel(cardId)}
              >
                Сбросить → база
              </button>
              {hoveredCard?.unitId === active.id && hoveredCard.index === index && (
                <CardPopover
                  cardId={cardId}
                  playable={playable}
                  reason={!result.ok ? result.reason : !hasTargets ? "нет доступных целей" : undefined}
                />
              )}
            </CardFace>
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
