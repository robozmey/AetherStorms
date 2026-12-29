import type { MouseEventHandler, ReactNode } from "react";
import { getCard } from "@/core/cards";
import type { CardCategory } from "@/core/cards";

const categoryVisuals: Record<CardCategory, { label: string; icon: string }> = {
  attack: { label: "Атака", icon: "⚔" },
  defense: { label: "Защита", icon: "⬡" },
  heal: { label: "Хилл", icon: "+" },
  control: { label: "Контроль", icon: "◉" },
  utility: { label: "Утилита", icon: "◇" },
  dummy: { label: "Пустышка", icon: "—" },
};

interface Props {
  cardId: string;
  className?: string;
  children: ReactNode;
  onMouseEnter?: MouseEventHandler<HTMLElement>;
  onMouseLeave?: MouseEventHandler<HTMLElement>;
}

export function CardFace({ cardId, className = "", children, onMouseEnter, onMouseLeave }: Props) {
  const card = getCard(cardId);
  const visual = categoryVisuals[card.category];
  const effectSummary = card.effects.length === 0
    ? "Сбросьте, чтобы сыграть базовую карту"
    : card.effects.map((effect) => {
        if (effect.type === "damage") return `${effect.amount} урона`;
        if (effect.type === "ram") return `${effect.amount} урона · отбрасывание в тыл`;
        if (effect.type === "heal") {
          return effect.target === "allies"
            ? `Лечение ${effect.amount} всей команде`
            : `Лечение ${effect.amount}`;
        }
        if (effect.type === "armor") return `+${effect.amount} брони цели`;
        return "Смена линии или обмен местами со спутником";
      }).join(" · ");

  return (
    <article
      className={`game-card category-${card.category} ${className}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="game-card-art" role="img" aria-label={`Место для арта · ${visual.label}`}>
        <span className="game-card-category-icon" aria-hidden="true">{visual.icon}</span>
      </div>
      <div className="game-card-info">
        <h3>{card.name}</h3>
        <p>{effectSummary}</p>
      </div>
      <div className="game-card-actions">{children}</div>
    </article>
  );
}
