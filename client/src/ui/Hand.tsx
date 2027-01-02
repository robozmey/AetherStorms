import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { getCard } from "@/core/cards";
import { canPlayCard, getLegalTargetsForSlot, getTargetSlots } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";
import type { CardId } from "@/core/types";
import { CardPopover } from "./CardPopover";
import { CardDetailModal } from "./CardDetailModal";
import { CardBack } from "./CardBack";
import { CardFace } from "./CardFace";

interface CardPress {
  pointerId: number;
  cardId: CardId;
  index: number;
  startX: number;
  startY: number;
  timer: number;
  held: boolean;
  moved: boolean;
}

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
          <CardBack className="deck-card-front">
            <span className="deck-count-indicator">{count}</span>
          </CardBack>
        </div>
      ) : kind === "discard" && topCardId ? (
        <CardFace
          key={`${topCardId}-${count}`}
          cardId={topCardId}
          className="hand-pile-card"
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
  const controlMode = useGameStore((store) => store.controlMode);
  const pendingPlay = useGameStore((store) => store.pendingPlay);
  const basePanelDiscard = useGameStore((store) => store.basePanelDiscard);
  const startSkill = useGameStore((store) => store.startSkill);
  const openBasePanel = useGameStore((store) => store.openBasePanel);
  const message = useGameStore((store) => store.message);
  const clearMessage = useGameStore((store) => store.clearMessage);
  const [hoveredCard, setHoveredCard] = useState<{ unitId: string; index: number } | null>(null);
  const [gesturePreview, setGesturePreview] = useState<{ index: number; direction: "up" | "down" } | null>(null);
  const [gestureOffset, setGestureOffset] = useState<{ index: number; y: number } | null>(null);
  const [selectedHandIndex, setSelectedHandIndex] = useState<number | null>(null);
  const [detailCardId, setDetailCardId] = useState<CardId | null>(null);
  const activePress = useRef<CardPress | null>(null);
  const suppressClick = useRef(false);
  const active = state.units[state.order[state.activeIndex]];
  const playerId = state.order.find((unitId) => state.units[unitId].kind === "player");
  if (!playerId) throw new Error("Player unit is missing from game state");
  const player = state.units[playerId];
  const playerTurn = active.kind === "player";
  const canAct = playerTurn && !player.statuses.some((status) => status.id === "stun");
  const mobileViewport = typeof window !== "undefined"
    && window.matchMedia("(max-width: 760px)").matches;

  useEffect(() => () => {
    if (activePress.current) window.clearTimeout(activePress.current.timer);
  }, []);

  const playSkillCard = (cardId: CardId, index: number) => {
    setSelectedHandIndex(index);
    startSkill(cardId);
  };

  const chooseBaseForCard = (cardId: CardId, index: number) => {
    setSelectedHandIndex(index);
    openBasePanel(cardId);
  };

  const beginCardPress = (event: PointerEvent<HTMLElement>, cardId: CardId, index: number) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (activePress.current) window.clearTimeout(activePress.current.timer);

    const press: CardPress = {
      pointerId: event.pointerId,
      cardId,
      index,
      startX: event.clientX,
      startY: event.clientY,
      timer: 0,
      held: false,
      moved: false,
    };
    press.timer = window.setTimeout(() => {
      if (activePress.current !== press) return;
      press.held = true;
      setHoveredCard({ unitId: player.id, index });
    }, 450);
    activePress.current = press;
    if (controlMode === "gestures") event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveCardPress = (event: PointerEvent<HTMLElement>) => {
    const press = activePress.current;
    if (!press || press.pointerId !== event.pointerId) return;
    if (controlMode === "gestures") event.preventDefault();
    const deltaX = event.clientX - press.startX;
    const deltaY = event.clientY - press.startY;
    if (Math.hypot(deltaX, deltaY) > 10) {
      press.moved = true;
      if (!press.held) {
        window.clearTimeout(press.timer);
        setHoveredCard(null);
      }
    }
    if (controlMode === "gestures" && Math.abs(deltaY) > 14 && Math.abs(deltaY) > Math.abs(deltaX)) {
      setGesturePreview({ index: press.index, direction: deltaY < 0 ? "up" : "down" });
      setGestureOffset({ index: press.index, y: Math.max(-64, Math.min(64, deltaY)) });
    } else {
      setGesturePreview(null);
      setGestureOffset(null);
    }
  };

  const finishCardPress = (event: PointerEvent<HTMLElement>) => {
    const press = activePress.current;
    if (!press || press.pointerId !== event.pointerId) return;
    window.clearTimeout(press.timer);

    const deltaX = event.clientX - press.startX;
    const deltaY = event.clientY - press.startY;
    const isSwipe = controlMode === "gestures"
      && canAct
      && Math.abs(deltaY) >= 48
      && Math.abs(deltaY) > Math.abs(deltaX) * 1.2;
    if (press.held || isSwipe || press.moved) {
      suppressClick.current = true;
      window.setTimeout(() => { suppressClick.current = false; }, 0);
    }
    activePress.current = null;
    setGesturePreview(null);
    if (isSwipe) {
      setGestureOffset({ index: press.index, y: deltaY < 0 ? -52 : 52 });
      window.setTimeout(() => setGestureOffset(null), 180);
    } else {
      setGestureOffset(null);
    }
    if (press.held) setHoveredCard(null);

    if (!isSwipe) return;
    const card = getCard(press.cardId);
    if (deltaY < 0 && card.type === "skill") playSkillCard(press.cardId, press.index);
    if (deltaY > 0) chooseBaseForCard(press.cardId, press.index);
  };

  const cancelCardPress = (event: PointerEvent<HTMLElement>) => {
    const press = activePress.current;
    if (!press || press.pointerId !== event.pointerId) return;
    window.clearTimeout(press.timer);
    activePress.current = null;
    setGesturePreview(null);
    setGestureOffset(null);
    if (press.held) setHoveredCard(null);
  };

  const suppressHeldClick = (event: MouseEvent<HTMLElement>) => {
    if (!suppressClick.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick.current = false;
  };

  return (
    <section className={`hand-section controls-${controlMode}`}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">ВАШИ КАРТЫ</span>
          <h2>Рука <span>{player.hand.length} / {player.handSize}</span></h2>
        </div>
        <div className="hand-mobile-counts" aria-label="Сброс и колода">
          <span>Сброс <strong>{player.discard.length}</strong></span>
          <span>Колода <strong>{player.deck.length}</strong></span>
        </div>
        <p>
          {playerTurn
            ? "Разыграйте карту или сбросьте её ради базового действия."
            : "Ваши карты остаются видны, но ходом сейчас управляет другой боец."}
        </p>
      </div>
      {message && typeof document !== "undefined" && createPortal(
        <div className="game-message" role="status">
          <span>{message}</span>
          <button className="notice-close" aria-label="Закрыть сообщение" onClick={clearMessage}>×</button>
        </div>,
        document.body,
      )}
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
            const selectedForPlay = selectedHandIndex === index
              && (
                (pendingPlay?.kind === "skill" && pendingPlay.cardId === cardId)
                || (pendingPlay?.kind === "base" && pendingPlay.discardCardId === cardId)
              );
            const selectedForBase = selectedHandIndex === index && basePanelDiscard === cardId;
            return (
              <CardFace
                className={[
                  "hand-card",
                  gesturePreview?.index === index ? `swiping-${gesturePreview.direction}` : "",
                  selectedForPlay ? "selected-for-play" : "",
                  selectedForBase ? "selected-for-base" : "",
                  !playable ? "unplayable" : "",
                ].filter(Boolean).join(" ")}
                key={`${player.id}-${cardId}-${player.hand.slice(0, index).filter((id) => id === cardId).length}`}
                cardId={cardId}
                onMouseEnter={() => {
                  if (window.matchMedia("(hover: hover)").matches) {
                    setHoveredCard({ unitId: player.id, index });
                  }
                }}
                onMouseLeave={() => setHoveredCard(null)}
                onPointerDown={(event) => beginCardPress(event, cardId, index)}
                onPointerMove={moveCardPress}
                onPointerUp={finishCardPress}
                onPointerCancel={cancelCardPress}
                onClickCapture={suppressHeldClick}
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("button")) return;
                  setDetailCardId(cardId);
                }}
                style={
                  gestureOffset?.index === index
                    ? { transform: `translateY(${gestureOffset.y}px) rotate(${gestureOffset.y * 0.04}deg)`, transition: "transform .08s ease-out" }
                    : undefined
                }
              >
                <button
                  className="card-play"
                  disabled={!playable || card.type !== "skill"}
                  onClick={() => playSkillCard(cardId, index)}
                  tabIndex={controlMode === "gestures" ? -1 : undefined}
                >
                  {card.type === "skill" ? "Играть" : "База"}
                </button>
                <button
                  className="card-discard"
                  disabled={!canAct}
                  onClick={() => chooseBaseForCard(cardId, index)}
                  tabIndex={controlMode === "gestures" ? -1 : undefined}
                  aria-label="Сбросить карту для базового действия"
                >
                  Сброс
                </button>
                <div className="gesture-hints" aria-hidden="true">
                  <span className={gesturePreview?.index === index && gesturePreview.direction === "up" ? "active" : ""}>↑ Сыграть</span>
                  <span className={gesturePreview?.index === index && gesturePreview.direction === "down" ? "active" : ""}>↓ База</span>
                </div>
                {hoveredCard?.unitId === player.id && hoveredCard.index === index && (
                  <CardPopover
                    cardId={cardId}
                    playable={playable}
                    reason={!result.ok ? result.reason : !hasTargets ? "нет доступных целей" : undefined}
                    mobile={mobileViewport}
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
      {detailCardId && (
        <CardDetailModal
          cardId={detailCardId}
          onClose={() => setDetailCardId(null)}
          playableLabel={canAct ? "Карта доступна для розыгрыша" : "Сейчас нельзя разыграть карту"}
        />
      )}
    </section>
  );
}
