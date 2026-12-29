import { getCard } from "@/core/cards";
import { getLegalTargets } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";

const rowNames = { vanguard: "Авангард", rear: "Арьергард" };

export function Board() {
  const state = useGameStore((store) => store.state);
  const selectingTargetFor = useGameStore((store) => store.selectingTargetFor);
  const pendingPlay = useGameStore((store) => store.pendingPlay);
  const selectTarget = useGameStore((store) => store.selectTarget);
  const active = state.units[state.order[state.activeIndex]];
  const card = pendingPlay ? getCard(pendingPlay.cardId) : null;
  const effect = selectingTargetFor === null ? null : card?.effects[selectingTargetFor];
  const legalTargets = effect ? getLegalTargets(state, active, effect) : [];

  return (
    <section className="battlefield" aria-label="Поле боя">
      {(["vanguard", "rear"] as const).map((row) => (
        <div className="battle-row" key={row}>
          <h2>{rowNames[row]}</h2>
          <div className="unit-grid">
            {Object.values(state.units)
              .filter((unit) => unit.row === row)
              .sort((a, b) => a.side.localeCompare(b.side))
              .map((unit) => {
                const isTarget = legalTargets.includes(unit.id);
                return (
                  <button
                    className={`unit-card ${unit.side} ${unit.hp <= 0 ? "defeated" : ""} ${isTarget ? "valid-target" : ""}`}
                    key={unit.id}
                    disabled={!isTarget}
                    onClick={() => selectTarget(unit.id)}
                  >
                    <span className="unit-role">{unit.side === "team" ? "СОЮЗНИК" : "ПРОТИВНИК"}</span>
                    <strong>{unit.name}</strong>
                    <span className="unit-class">{unit.class}</span>
                    <span className="health-track">
                      <span style={{ width: `${Math.max(0, (unit.hp / unit.maxHp) * 100)}%` }} />
                    </span>
                    <span className="unit-stats">
                      <span>♥ {unit.hp}/{unit.maxHp}</span>
                      <span>⬟ {unit.armor} броня</span>
                    </span>
                    {isTarget && <span className="target-hint">Выбрать цель</span>}
                  </button>
                );
              })}
          </div>
        </div>
      ))}
    </section>
  );
}