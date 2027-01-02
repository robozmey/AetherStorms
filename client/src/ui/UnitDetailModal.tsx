import { createPortal } from "react-dom";
import { getCard } from "@/core/cards";
import { getCharacter } from "@/core/characters";
import type { Unit } from "@/core/types";
import { formatStatusDuration, formatTurns, getStatusInfo } from "./unitStatus";

const classNames = {
  tank: "Танк",
  warrior: "Воин",
  healer: "Целитель",
  shooter: "Стрелок",
  rogue: "Плут",
  support: "Поддержка",
  mage: "Маг",
};

function countCards(cardIds: string[]) {
  const counts = new Map<string, number>();
  for (const cardId of cardIds) counts.set(cardId, (counts.get(cardId) ?? 0) + 1);
  return [...counts.entries()];
}

function CardList({ title, cardIds }: { title: string; cardIds: string[] }) {
  const cards = countCards(cardIds);
  return (
    <section className="unit-detail-roster">
      <h3>{title}<span>{cardIds.length}</span></h3>
      {cards.length > 0 ? (
        <ul>
          {cards.map(([cardId, count]) => (
            <li key={cardId}>
              <span>{getCard(cardId).name}</span>
              {count > 1 && <strong>×{count}</strong>}
            </li>
          ))}
        </ul>
      ) : (
        <p>Нет карт</p>
      )}
    </section>
  );
}

interface UnitDetailModalProps {
  unit: Unit;
  onClose: () => void;
}

export function UnitDetailModal({ unit, onClose }: UnitDetailModalProps) {
  const character = getCharacter(unit.characterId);
  const cooldown = character.deckCooldown > 0
    ? `${formatTurns(character.deckCooldown)} · осталось ${formatTurns(unit.deckCooldownRemaining)}`
    : "Нет";

  const content = (
    <div className="unit-detail-backdrop" role="presentation" onClick={onClose}>
      <section
        className="unit-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unit-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Закрыть">×</button>
        <header className="unit-detail-header">
          <div className="unit-detail-portrait" aria-hidden="true">
            {character.art
              ? <img src={character.art} alt="" />
              : <span>{character.name.slice(0, 1)}</span>}
          </div>
          <div>
            <span className="eyebrow">{classNames[character.class]}</span>
            <h2 id="unit-detail-title">{unit.name}</h2>
            <div className="unit-detail-vitals">
              <span>♥ {unit.hp}/{unit.maxHp} HP</span>
              <span>⬟ {unit.armor} брони</span>
            </div>
          </div>
        </header>

        <section className="unit-detail-description">
          <h3>Описание</h3>
          <p>Текст описания персонажа пока не добавлен.</p>
        </section>

        <dl className="unit-detail-facts">
          <div>
            <dt>Класс</dt>
            <dd>{classNames[character.class]}</dd>
          </div>
          <div>
            <dt>Юнит</dt>
            <dd>{character.kind === "unit" ? "Да" : "Нет"}</dd>
          </div>
          <div>
            <dt>Теги</dt>
            <dd>{unit.tags.length > 0 ? unit.tags.join(", ") : "Нет"}</dd>
          </div>
          <div>
            <dt>Перезарядка</dt>
            <dd>{cooldown}</dd>
          </div>
        </dl>

        <section className="unit-detail-effects">
          <h3>Активные эффекты</h3>
          {unit.statuses.length > 0 ? (
            <ul>
              {unit.statuses.map((status, index) => {
                const info = getStatusInfo(status.id);
                return (
                  <li key={`${status.id}-${index}`}>
                    <strong>{info.name} · {formatStatusDuration(status)}</strong>
                    <p>{info.description}</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p>Нет активных эффектов.</p>
          )}
        </section>

        <div className="unit-detail-rosters">
          <CardList title="Колода" cardIds={character.deck} />
          <CardList title="База" cardIds={character.base} />
        </div>
      </section>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
