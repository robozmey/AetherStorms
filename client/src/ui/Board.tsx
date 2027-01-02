import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { getCard } from "@/core/cards";
import { getCharacter } from "@/core/characters";
import { getLegalTargetsForSlot } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";
import { UnitDetailModal } from "./UnitDetailModal";
import { describeStatus, formatStatusDuration, getStatusInfo } from "./unitStatus";
import type { Status } from "@/core/types";

const lanes = [
  { side: "enemy", row: "rear", label: "Тыл врага" },
  { side: "enemy", row: "vanguard", label: "Авангард врага" },
  { side: "team", row: "vanguard", label: "Наш авангард" },
  { side: "team", row: "rear", label: "Наш тыл" },
] as const;

const classNames = {
  tank: "Танк",
  warrior: "Воин",
  healer: "Целитель",
  shooter: "Стрелок",
  rogue: "Плут",
  support: "Поддержка",
  mage: "Маг",
};

const classSymbols = {
  tank: "◈",
  warrior: "⛨",
  healer: "+",
  shooter: "⌖",
  rogue: "♠",
  support: "✚",
  mage: "✧",
};

interface AttackBeam {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface BoardProps {
  combatLogOpen: boolean;
  onToggleCombatLog: () => void;
}

function UnitStatusIcon({ status, className }: { status: Status; className: string }) {
  const statusInfo = getStatusInfo(status.id);
  const description = describeStatus(status);
  return (
    <span aria-label={description} className={className} role="img" title={description}>
      {statusInfo.icon}
    </span>
  );
}

export function Board({ combatLogOpen, onToggleCombatLog }: BoardProps) {
  const state = useGameStore((store) => store.state);
  const boardView = useGameStore((store) => store.boardView);
  const defaultSpriteHeight = useGameStore((store) => store.spriteHeight);
  const enemySpriteScale = useGameStore((store) => store.enemySpriteScale);
  const selectingTargetFor = useGameStore((store) => store.selectingTargetFor);
  const pendingPlay = useGameStore((store) => store.pendingPlay);
  const pendingTargets = useGameStore((store) => store.pendingTargets);
  const selectTarget = useGameStore((store) => store.selectTarget);
  const activeId = state.order[state.activeIndex];
  const activeUnitIds = new Set(state.order);
  const active = state.units[activeId];
  const lastAction = state.log.at(-1);
  const battlefieldRef = useRef<HTMLElement>(null);
  const [attackBeams, setAttackBeams] = useState<{ width: number; height: number; beams: AttackBeam[] } | null>(null);
  const [detailUnitId, setDetailUnitId] = useState<string | null>(null);
  const card = pendingPlay ? getCard(pendingPlay.cardId) : null;
  const detailUnit = detailUnitId ? state.units[detailUnitId] ?? null : null;
  const legalTargets = selectingTargetFor && card
    ? getLegalTargetsForSlot(state, active, card.effects, selectingTargetFor)
    : [];

  useLayoutEffect(() => {
    const field = battlefieldRef.current;
    if (!field || !lastAction || lastAction.kind === "pass") {
      setAttackBeams(null);
      return;
    }

    const damageTargets = lastAction.effects.filter(
      (effect) => effect.type === "damage" && effect.targetId !== lastAction.actorId,
    );
    const source = field.querySelector<HTMLElement>(`[data-unit-id="${lastAction.actorId}"]`);
    if (!source || damageTargets.length === 0) {
      setAttackBeams(null);
      return;
    }

    const fieldRect = field.getBoundingClientRect();
    const sourceRect = source.getBoundingClientRect();
    const beams = damageTargets.flatMap(({ targetId }, index) => {
      const target = field.querySelector<HTMLElement>(`[data-unit-id="${targetId}"]`);
      if (!target) return [];
      const targetRect = target.getBoundingClientRect();
      return [{
        id: `${state.log.length}-${targetId}-${index}`,
        x1: sourceRect.left + sourceRect.width / 2 - fieldRect.left,
        y1: sourceRect.top + sourceRect.height / 2 - fieldRect.top,
        x2: targetRect.left + targetRect.width / 2 - fieldRect.left,
        y2: targetRect.top + targetRect.height / 2 - fieldRect.top,
      }];
    });

    setAttackBeams({ width: fieldRect.width, height: fieldRect.height, beams });
    const timeout = window.setTimeout(() => setAttackBeams(null), 600);
    return () => window.clearTimeout(timeout);
  }, [lastAction, state.log.length, boardView]);

  return (
    <section
      className={`battlefield ${boardView === "sprites" ? "sprite-battlefield" : ""}`}
      aria-label="Поле боя"
      ref={battlefieldRef}
    >
      <button
        aria-controls={combatLogOpen ? "combat-log" : undefined}
        aria-expanded={combatLogOpen}
        aria-label={`Журнал боя: ${state.log.length} записей`}
        className="combat-log-toggle"
        onClick={onToggleCombatLog}
        type="button"
      >
        <span aria-hidden="true">☷</span>
        <span>{state.log.length}</span>
      </button>
      {boardView === "sprites" && <div className="sprite-top-spacer" aria-hidden="true" />}
      {lanes.map((lane, index) => (
        <Fragment key={`${lane.side}-${lane.row}`}>
          {boardView === "sprites" && index === 2 && (
            <div className="sprite-team-spacer" aria-hidden="true" />
          )}
          <div className={`battle-lane ${lane.side} ${boardView === "sprites" ? "sprite-lane" : ""}`}>
            <h2>{lane.label}</h2>
            <div className="unit-grid">
              {Object.values(state.units)
                .filter((unit) => activeUnitIds.has(unit.id) && unit.side === lane.side && unit.row === lane.row)
                .map((unit) => {
                  const character = getCharacter(unit.characterId);
                  const spriteHeight = (defaultSpriteHeight * character.spriteHeight) / 2;
                  const spriteTransform = unit.side === "enemy"
                    ? `scale(${enemySpriteScale})`
                    : undefined;
                  const isTarget = legalTargets.includes(unit.id);
                  const isActive = unit.id === activeId;
                  const isPlayer = unit.kind === "player";
                  const isStunned = unit.statuses.some((status) => status.id === "stun");
                  const selectedTargetNumbers = pendingTargets.flatMap((selection) =>
                    selection.unitId === unit.id
                      ? [selection.slot === "chosen1" ? 1 : 2]
                      : [],
                  );
                  const targetLabel = selectedTargetNumbers.length > 0
                    ? `ЦЕЛЬ ${selectedTargetNumbers.join(", ")} ✓${isTarget ? " · ЕЩЁ" : ""}`
                    : isTarget ? "ВЫБРАТЬ ЦЕЛЬ" : null;
                  const healthPercent = Math.min(100, Math.max(0, (unit.hp / unit.maxHp) * 100));
                  const armorPercent = Math.min(100, Math.max(0, (unit.armor / unit.maxHp) * 100));
                  const spriteAccessibilityLabel = boardView === "sprites"
                    ? [
                        unit.name,
                        `${unit.hp} из ${unit.maxHp} здоровья`,
                        `${unit.armor} брони`,
                        ...unit.statuses.map((status) => {
                          const statusInfo = getStatusInfo(status.id);
                          return `${statusInfo.name}, ${formatStatusDuration(status)}`;
                        }),
                      ].join(", ")
                    : undefined;
                  return (
                    <button
                    aria-current={isActive ? "true" : undefined}
                    aria-label={spriteAccessibilityLabel}
                    aria-haspopup="dialog"
                    data-unit-id={unit.id}
                    title={unit.name}
                    className={[
                      "unit-card",
                      unit.side,
                      isPlayer ? "player-unit" : "",
                      boardView === "sprites" ? "sprite-unit" : "",
                      isActive ? "active-unit" : "",
                      isStunned ? "stunned-unit" : "",
                      selectedTargetNumbers.length > 0 ? "selected-target" : "",
                      unit.hp <= 0 ? "defeated" : "",
                      isTarget ? "valid-target" : "",
                    ].filter(Boolean).join(" ")}
                    key={unit.id}
                    onClick={() => {
                      if (selectingTargetFor) {
                        if (isTarget) selectTarget(unit.id);
                        return;
                      }
                      setDetailUnitId(unit.id);
                    }}
                  >
                    {boardView === "sprites" ? (
                      <>
                        {character.art
                          ? <img
                              className="sprite-art-placeholder"
                              src={character.art}
                              alt=""
                              aria-hidden="true"
                              style={{
                                height: spriteHeight,
                                transform: spriteTransform,
                                transformOrigin: "center bottom",
                              }}
                            />
                          : <span
                              className="sprite-fallback-art"
                              aria-hidden="true"
                              style={{
                                height: spriteHeight,
                                width: spriteHeight / 2,
                                transform: spriteTransform,
                                transformOrigin: "center bottom",
                              }}
                            >
                              {classSymbols[unit.class]}
                            </span>}
                        <span className="sprite-health-row">
                          <span className="sprite-status-icons" aria-label="Статус-эффекты">
                            {unit.statuses.map((status, index) => (
                              <UnitStatusIcon
                                className="sprite-status-icon"
                                key={`${status.id}-${index}`}
                                status={status}
                              />
                            ))}
                          </span>
                          <span className="sprite-health-track" aria-label={`Здоровье: ${unit.hp} из ${unit.maxHp}`}>
                            <span
                              className="sprite-health-fill"
                              style={{ width: `${healthPercent}%` }}
                            />
                            <span className="sprite-health-value">{unit.hp}/{unit.maxHp}</span>
                          </span>
                          {unit.armor > 0 && (
                            <span className="sprite-armor-track" aria-label={`Броня: ${unit.armor} из ${unit.maxHp}`}>
                              <span className="armor-fill" style={{ width: `${armorPercent}%` }} />
                              <span className="sprite-armor-value">{unit.armor}/{unit.maxHp}</span>
                            </span>
                          )}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="unit-art" aria-hidden="true">
                          {character.art
                            ? <img src={character.art} alt="" />
                            : <span>{classSymbols[unit.class]}</span>}
                        </span>
                        <span className="unit-role">
                          {isPlayer ? "ВАШ ПЕРСОНАЖ" : unit.side === "team" ? "СОЮЗНИК" : "ПРОТИВНИК"}
                        </span>
                        <strong>{unit.name}{isPlayer && <span className="you-marker">ВЫ</span>}</strong>
                        <span className="unit-class">
                          {classNames[unit.class]}
                          {unit.statuses.length > 0 && (
                            <span className="unit-statuses-inline" aria-label="Статус-эффекты">
                              {unit.statuses.map((status, index) => (
                                <UnitStatusIcon
                                  className="sprite-status-icon"
                                  key={`${status.id}-${index}`}
                                  status={status}
                                />
                              ))}
                            </span>
                          )}
                        </span>
                        <span className="unit-vitals">
                          <span className="health-track">
                            <span className="health-fill" style={{ width: `${healthPercent}%` }} />
                          </span>
                          {unit.armor > 0 && (
                            <span className="armor-track" aria-label={`Броня: ${unit.armor}`}>
                              <span className="armor-fill" style={{ width: `${armorPercent}%` }} />
                            </span>
                          )}
                        </span>
                        <span className="unit-stats">
                          <span>♥ {unit.hp}/{unit.maxHp}</span>
                          <span>⬟ {unit.armor} броня</span>
                        </span>
                      </>
                    )}
                    {targetLabel && <span className="target-hint">{targetLabel}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </Fragment>
      ))}
      {attackBeams && (
        <svg
          aria-hidden="true"
          className="attack-overlay"
          viewBox={`0 0 ${attackBeams.width} ${attackBeams.height}`}
          preserveAspectRatio="none"
        >
          {attackBeams.beams.map((beam) => (
            <line
              className="attack-beam"
              key={beam.id}
              pathLength="1"
              x1={beam.x1}
              y1={beam.y1}
              x2={beam.x2}
              y2={beam.y2}
            />
          ))}
        </svg>
      )}
      {detailUnit && (
        <UnitDetailModal unit={detailUnit} onClose={() => setDetailUnitId(null)} />
      )}
    </section>
  );
}
