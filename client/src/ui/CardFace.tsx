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
    : card.effects.map((effect) => effect.type === "damage"
      ? `${effect.amount} урона`
      : `Лечение ${effect.amount}`).join(" · ");

  return (
    <article
      className={`game-card category-${card.category} ${className}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <header className="game-card-header">
        <span className="game-card-category">
          <span aria-hidden="true">{visual.icon}</span>
          {visual.label}
        </span>
      </header>
      <div className="game-card-art" aria-hidden="true">
        <span>{visual.icon}</span>
      </div>
      <div className="game-card-info">
        <h3>{card.name}</h3>
        <p>{effectSummary}</p>
      </div>
      <div className="game-card-actions">{children}</div>
    </article>
  );
}
