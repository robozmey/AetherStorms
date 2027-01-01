import { createPortal } from "react-dom";
import { getCard } from "@/core/cards";
import type { CardEffect } from "@/core/cards";

function describeEffect(effect: CardEffect) {
  if (effect.type === "damage") {
    if (effect.target === "all") return `${effect.amount} урона всем живым бойцам`;
    if (effect.target === "allEnemies") return `${effect.amount} урона всем врагам в авангарде`;
    if (effect.ignoreArmor) return `${effect.amount} урона с игнорированием брони`;
    if (effect.targetHpLessThan !== undefined) {
      return `Добивающий удар: ${effect.amount} урона цели с HP ниже ${effect.targetHpLessThan}`;
    }
    const status = effect.status ? `, оглушение на ${effect.status.duration} ход` : "";
    const requirement = effect.requiresStatus ? " по оглушённой цели" : "";
    return `${effect.amount} урона${status}${requirement}`;
  }
  if (effect.type === "move") {
    if (effect.target === "self") {
      return effect.row === "toggle"
        ? "Перемещение в другую линию"
        : `Переход в ${effect.row === "vanguard" ? "авангард" : "тыл"}`;
    }
    return `Перемещение цели в ${effect.row === "vanguard" ? "авангард" : "тыл"}`;
  }
  if (effect.type === "heal") {
    return effect.target === "allies"
      ? `Лечение всей команды: ${effect.amount} HP`
      : `Лечение: ${effect.amount} HP`;
  }
  if (effect.type === "armor") return `Даёт ${effect.amount} брони`;
  if (effect.type === "buffMaxHp") return `Повышает максимальное HP на ${effect.amount}`;
  return "Меняет линию или меняется местами со спутником";
}

interface Props {
  cardId: string;
  onClose: () => void;
  playableLabel?: string;
}

export function CardDetailModal({ cardId, onClose, playableLabel }: Props) {
  const card = getCard(cardId);
  const content = (
    <div className="card-detail-backdrop" role="presentation" onClick={onClose}>
      <section
        className={`card-detail-modal category-${card.category}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Закрыть">×</button>
        <div className="card-detail-layout">
          <article className={`card-detail-face game-card category-${card.category}`}>
            <div className="game-card-art">
              {card.art
                ? <img src={card.art} alt={`${card.name} — иллюстрация`} />
                : <span className="card-detail-placeholder">◇</span>}
            </div>
            <div className="game-card-info">
              <h3>{card.name}</h3>
              <p>{card.type === "skill" ? "Навык" : "Базовое действие"}</p>
            </div>
          </article>
          <div className="card-detail-info">
            <span className="eyebrow">{card.category === "dummy" ? "Пустышка" : "Карта"}</span>
            <h2 id="card-detail-title">{card.name}</h2>
            <div className="card-detail-description">
              <span>Условие</span>
              <p>
                {"position" in card.condition
                  ? `Требуется линия: ${card.condition.position.row === "vanguard" ? "авангард" : "арьергард"}`
                  : "companionInSameRow" in card.condition
                    ? "Нужен живой союзник в той же линии"
                    : "Без ограничений"}
              </p>
            </div>
            <div className="card-detail-description">
              <span>Цена</span>
              <p>
                {card.isUltimate
                  ? "Ульта — карта удаляется до конца боя"
                  : card.cost.type === "shuffleDummy"
                    ? "Замешать пустышку в колоду"
                    : "Без стоимости"}
              </p>
            </div>
            <div className="card-detail-description">
              <span>Эффекты</span>
              {card.effects.length > 0 ? (
                <ul>
                  {card.effects.map((effect, index) => (
                    <li key={index}>{describeEffect(effect)}</li>
                  ))}
                </ul>
              ) : (
                <p>Эффектов нет. Карта сбрасывается как пустышка или используется для базового действия.</p>
              )}
            </div>
            {playableLabel && <strong className="card-detail-status">{playableLabel}</strong>}
          </div>
        </div>
      </section>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(content, document.body)
    : content;
}
