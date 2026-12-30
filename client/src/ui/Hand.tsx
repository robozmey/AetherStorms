import { useState } from "react";
import { getCard } from "@/core/cards";
import { canPlayCard, getLegalTargetsForSlot, getTargetSlots } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";
import { CardPopover } from "./CardPopover";
import { CardFace } from "./CardFace";

interface HandPileProps {
  label: string;
  count: number;
  kind: "deck" | "discard";
  topCardId?: string;
}

function HandPile({ label, count, kind, topCardId }: HandPileProps) {
  const visibleBacks = Math.min(Math.max(count - 1, 0), 4);

  return (
    <aside className={`hand-pile ${kind}`} aria-label={`${label}: ${count} карт`}>
      {kind === "deck" && count > 0 ? (
        <div className="hand-pile-card deck-pile-card" aria-hidden="true">
          {Array.from({ length: visibleBacks }, (_, index) => {
            const layer = visibleBacks - index;
            return <i className={`deck-card-layer deck-card-layer-${layer}`} key={layer} />;
          })}
          <div className="deck-card-front">
            <div className="deck-pile-pattern"><span>AS</span></div>
            <span className="deck-count-indicator">{count}</span>
          </div>
        </div>
      ) : kind === "discard" && topCardId ? (
        <CardFace
          key={`${topCardId}-${count}`}
          cardId={topCardId}
          className="hand-pile-card discard-enter"
        >
          {null}
        </CardFace>
      ) : kind === "discard" ? (
        <div className="hand-pile-card empty-discard-slot" aria-hidden="true">
          <span>Пусто</span>
        </div>
      ) : (
        <div
          className={[
            "game-card",
            "hand-pile-card",
            "category-utility",
            "empty-pile",
          ].join(" ")}
          aria-hidden="true"
        >
          <div className="game-card-art">
            <span>—</span>
          </div>
          <div className="game-card-info">
            <h3>{label}</h3>
            <p>{count > 0 ? "Карты в запасе" : "Пусто"}</p>
          </div>
          <div className="game-card-actions" />
        </div>
      )}
    </aside>
  );
}

export function Hand() {
  const state = useGameStore((store) => store.state);
  const startSkill = useGameStore((store) => store.startSkill);
  const openBasePanel = useGameStore((store) => store.openBasePanel);
  const message = useGameStore((store) => store.message);
  const [hoveredCard, setHoveredCard] = useState<{ unitId: string; index: number } | null>(null);
  const active = state.units[state.order[state.activeIndex]];
  const playerId = state.order.find((unitId) => state.units[unitId].kind === "player");
  if (!playerId) throw new Error("Player unit is missing from game state");
  const player = state.units[playerId];
  const playerTurn = active.kind === "player";
  const canAct = playerTurn && !player.statuses.some((status) => status.id === "stun");

  return (
    <section className="hand-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">ВАШИ КАРТЫ</span>
          <h2>Рука <span>{player.hand.length} / 4</span></h2>
        </div>
        <p>
          {playerTurn
            ? "Разыграйте карту или сбросьте её ради базового действия."
            : "Ваши карты остаются видны, но ходом сейчас управляет другой боец."}
        </p>
      </div>
      {message && <div className="game-message" role="status">{message}</div>}
      <div className="hand-row">
        <HandPile label="Сброс" count={player.discard.length} kind="discard" topCardId={player.discard.at(-1)} />
        <div className="hand-cards">
          {player.hand.map((cardId, index) => {
            const card = getCard(cardId);
            const result = canPlayCard(state, player, card);
            const hasTargets = getTargetSlots(card.effects).every(
              (slot) => getLegalTargetsForSlot(state, player, card.effects, slot).length > 0,
            );
            const playable = canAct && result.ok && hasTargets;
            return (
              <CardFace
                className={`hand-card card-draw ${!playable ? "unplayable" : ""}`}
                key={`${player.id}-${cardId}-${player.hand.slice(0, index).filter((id) => id === cardId).length}`}
                cardId={cardId}
                onMouseEnter={() => setHoveredCard({ unitId: player.id, index })}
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
                {hoveredCard?.unitId === player.id && hoveredCard.index === index && (
                  <CardPopover
                    cardId={cardId}
                    playable={playable}
                    reason={!result.ok ? result.reason : !hasTargets ? "нет доступных целей" : undefined}
                  />
                )}
              </CardFace>
            );
          })}
          {player.hand.length === 0 && <p className="empty-hand">На руке нет карт.</p>}
        </div>
        <HandPile label="Колода" count={player.deck.length} kind="deck" />
      </div>
      <div className="hand-footer">
        <span className="hand-footer-note">Сыгранные карты попадут в сброс и вернутся после перемешивания колоды.</span>
      </div>
    </section>
  );
}
