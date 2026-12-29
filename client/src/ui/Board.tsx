import { getCard } from "@/core/cards";
import { getCharacter } from "@/core/characters";
import { getLegalTargetsForSlot } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";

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

export function Board() {
  const state = useGameStore((store) => store.state);
  const selectingTargetFor = useGameStore((store) => store.selectingTargetFor);
  const pendingPlay = useGameStore((store) => store.pendingPlay);
  const pendingTargets = useGameStore((store) => store.pendingTargets);
  const selectTarget = useGameStore((store) => store.selectTarget);
  const activeId = state.order[state.activeIndex];
  const active = state.units[activeId];
  const lastAction = state.log.at(-1);
  const card = pendingPlay ? getCard(pendingPlay.cardId) : null;
  const legalTargets = selectingTargetFor && card
    ? getLegalTargetsForSlot(state, active, card.effects, selectingTargetFor)
    : [];

  return (
    <section className="battlefield" aria-label="Поле боя">
      {lanes.map((lane) => (
        <div className={`battle-lane ${lane.side}`} key={`${lane.side}-${lane.row}`}>
          <h2>{lane.label}</h2>
          <div className="unit-grid">
            {Object.values(state.units)
              .filter((unit) => unit.side === lane.side && unit.row === lane.row)
              .map((unit) => {
                const character = getCharacter(unit.characterId);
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
                const wasAffected = lastAction?.effects.some((result) => result.targetId === unit.id) ?? false;
                return (
                  <button
                    aria-current={isActive ? "true" : undefined}
                    className={[
                      "unit-card",
                      unit.side,
                      isPlayer ? "player-unit" : "",
                      isActive ? "active-unit" : "",
                      isStunned ? "stunned-unit" : "",
                      wasAffected ? "impact-target" : "",
                      selectedTargetNumbers.length > 0 ? "selected-target" : "",
                      unit.hp <= 0 ? "defeated" : "",
                      isTarget ? "valid-target" : "",
                    ].filter(Boolean).join(" ")}
                    disabled={!isTarget}
                    key={unit.id}
                    onClick={() => selectTarget(unit.id)}
                  >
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
                      {isStunned && <span className="unit-status"> · ОГЛУШЁН</span>}
                    </span>
                    <span className="health-track">
                      <span style={{ width: `${Math.max(0, (unit.hp / unit.maxHp) * 100)}%` }} />
                    </span>
                    <span className="unit-stats">
                      <span>♥ {unit.hp}/{unit.maxHp}</span>
                      <span>⬟ {unit.armor} броня</span>
                    </span>
                    {targetLabel && <span className="target-hint">{targetLabel}</span>}
                  </button>
                );
              })}
          </div>
        </div>
      ))}
    </section>
  );
}
