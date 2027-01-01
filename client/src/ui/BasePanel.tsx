import { useEffect, useRef, useState, type MouseEvent } from "react";
import { getCard } from "@/core/cards";
import { canPlayCard, getLegalTargetsForSlot, getTargetSlots } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";
import type { CardId } from "@/core/types";
import { CardPopover } from "./CardPopover";
import { CardDetailModal } from "./CardDetailModal";
import { CardFace } from "./CardFace";

interface BaseCardPress {
  pointerId: number;
  cardId: CardId;
  startX: number;
  startY: number;
  timer: number;
  held: boolean;
}

export function BasePanel() {
  const state = useGameStore((store) => store.state);
  const discardCardId = useGameStore((store) => store.basePanelDiscard);
  const chooseBase = useGameStore((store) => store.chooseBase);
  const cancel = useGameStore((store) => store.cancelSelection);
  const [previewCardId, setPreviewCardId] = useState<CardId | null>(null);
  const [detailCardId, setDetailCardId] = useState<CardId | null>(null);
  const activePress = useRef<BaseCardPress | null>(null);
  const suppressClick = useRef<CardId | null>(null);
  const active = state.units[state.order[state.activeIndex]];
  const mobileViewport = typeof window !== "undefined"
    && window.matchMedia("(max-width: 760px)").matches;

  useEffect(() => () => {
    if (activePress.current) window.clearTimeout(activePress.current.timer);
  }, []);

  if (!discardCardId) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={cancel}>
      <section className="choice-panel base-choice-panel" role="dialog" aria-modal="true" aria-labelledby="base-title" onClick={(event) => event.stopPropagation()}>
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
                onMouseEnter={() => {
                  if (window.matchMedia("(hover: hover)").matches) setPreviewCardId(cardId);
                }}
                onMouseLeave={() => setPreviewCardId(null)}
                onPointerDown={(event) => {
                  if (event.pointerType === "mouse" && event.button !== 0) return;
                  if (activePress.current) window.clearTimeout(activePress.current.timer);
                  const press: BaseCardPress = {
                    pointerId: event.pointerId,
                    cardId,
                    startX: event.clientX,
                    startY: event.clientY,
                    timer: 0,
                    held: false,
                  };
                  press.timer = window.setTimeout(() => {
                    if (activePress.current !== press) return;
                    press.held = true;
                    setPreviewCardId(cardId);
                  }, 450);
                  activePress.current = press;
                }}
                onPointerMove={(event) => {
                  const press = activePress.current;
                  if (!press || press.pointerId !== event.pointerId) return;
                  if (Math.hypot(event.clientX - press.startX, event.clientY - press.startY) > 10 && !press.held) {
                    window.clearTimeout(press.timer);
                    activePress.current = null;
                  }
                }}
                onPointerUp={(event) => {
                  const press = activePress.current;
                  if (!press || press.pointerId !== event.pointerId) return;
                  window.clearTimeout(press.timer);
                  activePress.current = null;
                  if (press.held) {
                    suppressClick.current = cardId;
                    window.setTimeout(() => {
                      if (suppressClick.current === cardId) suppressClick.current = null;
                      setPreviewCardId((current) => current === cardId ? null : current);
                    }, 1200);
                  }
                }}
                onPointerCancel={(event) => {
                  const press = activePress.current;
                  if (!press || press.pointerId !== event.pointerId) return;
                  window.clearTimeout(press.timer);
                  activePress.current = null;
                  if (press.held) setPreviewCardId(null);
                }}
                onClickCapture={(event: MouseEvent<HTMLElement>) => {
                  if (suppressClick.current !== cardId) return;
                  event.preventDefault();
                  event.stopPropagation();
                  suppressClick.current = null;
                }}
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("button")) return;
                  setDetailCardId(cardId);
                }}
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
                {previewCardId === cardId && (
                  <CardPopover
                    cardId={cardId}
                    playable={result.ok && hasTargets}
                    reason={!result.ok ? result.reason : !hasTargets ? "нет доступных целей" : undefined}
                    mobile={mobileViewport}
                  />
                )}
              </CardFace>
            );
          })}
        </div>
        <button className="quiet-button" onClick={cancel}>Отмена</button>
      </section>
      {detailCardId && (
        <CardDetailModal
          cardId={detailCardId}
          onClose={() => setDetailCardId(null)}
          playableLabel={canPlayCard(state, active, getCard(detailCardId)).ok
            ? "Базовое действие доступно"
            : "Базовое действие недоступно"}
        />
      )}
    </div>
  );
}
