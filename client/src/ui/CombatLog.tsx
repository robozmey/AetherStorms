import { getCard } from "@/core/cards";
import { useGameStore } from "@/store/useGameStore";
import type { CombatLogEntry, Unit } from "@/core/types";

function displayName(unitId: string, units: Record<string, Unit>) {
  const unit = units[unitId];
  if (!unit) return "Неизвестный боец";
  if (unit.kind === "player") return `${unit.name} (вы)`;
  return unit.side === "enemy" ? `${unit.name} (враг)` : unit.name;
}

function describeEntry(entry: CombatLogEntry, units: Record<string, Unit>) {
  const actor = displayName(entry.actorId, units);
  if (entry.kind === "pass") {
    return entry.reason === "stun"
      ? `${actor} пропускает ход: оглушён`
      : `${actor} пропускает ход`;
  }

  const cardName = entry.cardId ? getCard(entry.cardId).name : entry.cardName;
  if (entry.kind === "base" && entry.discardedCardId) {
    return `${actor} сбрасывает «${getCard(entry.discardedCardId).name}» и играет «${cardName}»`;
  }
  return `${actor} играет «${cardName}»`;
}

function describeEffect(effect: CombatLogEntry["effects"][number], units: Record<string, Unit>) {
  const targetName = displayName(effect.targetId, units);
  if (effect.type === "armor") return `${targetName}: +${effect.armorChange} брони`;
  if (effect.type === "reposition") {
    return effect.movement
      ?.map(({ unitId, from, to }) => `${displayName(unitId, units)}: ${rowName(from)} → ${rowName(to)}`)
      .join(" · ") ?? `${targetName}: перестроение`;
  }
  if (effect.type === "heal") {
    return effect.hpChange > 0
      ? `${targetName}: +${effect.hpChange} HP`
      : `${targetName}: здоровье уже полное`;
  }
  const changes = [
    effect.armorChange > 0 ? `−${effect.armorChange} брони` : "",
    effect.hpChange > 0 ? `−${effect.hpChange} HP` : "",
    effect.statusApplied === "stun" ? "оглушён на 1 ход" : "",
  ].filter(Boolean);
  const movement = effect.movement?.map(({ unitId, from, to }) =>
    unitId === effect.targetId && to === "rear"
      ? "вытолкнут в тыл"
      : `${displayName(unitId, units)}: ${rowName(from)} → ${rowName(to)}`,
  ) ?? [];
  const summary = changes.length > 0 ? changes.join(", ") : "урон не прошёл";
  return `${targetName}: ${[summary, ...movement].join(" · ")}`;
}

function rowName(row: Unit["row"]) {
  return row === "vanguard" ? "авангард" : "тыл";
}

interface CombatLogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CombatLog({ isOpen, onClose }: CombatLogProps) {
  const log = useGameStore((store) => store.state.log);
  const units = useGameStore((store) => store.state.units);

  return (
    <aside
      className={`combat-log combat-log-overlay ${isOpen ? "open" : ""}`}
      id="combat-log"
      aria-label="Журнал боя"
    >
      <header className="log-header">
        <div>
          <span className="eyebrow">ХРОНИКА СРАЖЕНИЯ</span>
          <h2>Журнал боя</h2>
        </div>
        <div className="log-header-actions">
          <span className="log-count">{log.length}</span>
          <button className="log-close" aria-label="Закрыть журнал боя" onClick={onClose}>×</button>
        </div>
      </header>
      {log.length === 0 ? (
        <p className="log-empty">Здесь появятся сыгранные карты и результаты действий.</p>
      ) : (
        <ol className="log-list" aria-live="polite">
          {[...log].reverse().map((entry, index) => (
            <li className={`log-entry ${index === 0 ? "latest" : ""}`} key={`${entry.turn}-${entry.actorId}-${index}`}>
              <span className="log-turn">РАУНД {entry.turn}</span>
              <strong>{describeEntry(entry, units)}</strong>
              {entry.effects.length > 0 ? (
                <ul>
                  {entry.effects.map((effect, effectIndex) => (
                    <li key={`${effect.targetId}-${effectIndex}`}>{describeEffect(effect, units)}</li>
                  ))}
                </ul>
              ) : entry.kind !== "pass" ? (
                <small>Целевых эффектов нет</small>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
