import type {
  CSSProperties,
  KeyboardEvent,
  MouseEventHandler,
  PointerEventHandler,
  ReactNode,
} from "react";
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
  onPointerDown?: PointerEventHandler<HTMLElement>;
  onPointerMove?: PointerEventHandler<HTMLElement>;
  onPointerUp?: PointerEventHandler<HTMLElement>;
  onPointerCancel?: PointerEventHandler<HTMLElement>;
  onClickCapture?: MouseEventHandler<HTMLElement>;
  onClick?: MouseEventHandler<HTMLElement>;
  style?: CSSProperties;
  interactive?: boolean;
  badge?: string;
}

export function CardFace({
  cardId,
  className = "",
  children,
  onMouseEnter,
  onMouseLeave,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClickCapture,
  onClick,
  style,
  interactive = false,
  badge,
}: Props) {
  const card = getCard(cardId);
  const visual = categoryVisuals[card.category];
  const typeSummary = card.type === "skill" ? "Навык" : "Базовое действие";
  const effectSummary = card.effects.length === 0
    ? "Сбросьте, чтобы сыграть базовую карту"
    : card.effects.map((effect) => {
        if (effect.type === "damage") {
          if (effect.target === "all") return `${effect.amount} урона всем бойцам`;
          if (effect.target === "allEnemies") return `${effect.amount} урона всем врагам в авангарде`;
          if (effect.ignoreArmor) return `${effect.amount} урона, игнорирует броню`;
          if (effect.targetHpLessThan !== undefined) return `${effect.amount} урона цели с HP ниже ${effect.targetHpLessThan}`;
          const status = effect.status ? ` · оглушение на ${effect.status.duration} ход` : "";
          const requirement = effect.requiresStatus ? " по оглушённой цели" : "";
          return `${effect.amount} урона${status}${requirement}`;
        }
        if (effect.type === "move") {
          return effect.target === "self"
            ? effect.row === "toggle" ? "Перейти в другую линию" : `Переход в ${effect.row === "vanguard" ? "авангард" : "тыл"}`
            : `Перемещение цели в ${effect.row === "vanguard" ? "авангард" : "тыл"}`;
        }
        if (effect.type === "heal") {
          return effect.target === "allies"
            ? `Лечение ${effect.amount} всей команде`
            : `Лечение ${effect.amount}`;
        }
        if (effect.type === "armor") return `+${effect.amount} брони цели`;
        if (effect.type === "buffMaxHp") return `+${effect.amount} к максимальному HP`;
        return "Смена линии или обмен местами со спутником";
      }).join(" · ");
  const costSummary = card.cost.type === "shuffleDummy"
    ? "Цена: замешать пустышку в колоду"
    : "Без стоимости";
  const activateWithKeyboard = interactive
    ? (event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.currentTarget.click();
      }
    : undefined;

  return (
    <article
      className={`game-card category-${card.category} ${className}`}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Открыть карту ${card.name}` : undefined}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClickCapture={onClickCapture}
      onClick={onClick}
      onKeyDown={activateWithKeyboard}
      style={style}
    >
      <div className="game-card-frame">
        <div
          className="game-card-art"
          role={card.art ? undefined : "img"}
          aria-label={card.art ? undefined : `Место для арта · ${visual.label}`}
        >
          {card.art && (
            <img
              src={card.art}
              alt={`${card.name} — иллюстрация`}
              draggable={false}
              onDragStart={(event) => event.preventDefault()}
            />
          )}
          <span className="game-card-category-icon" aria-hidden="true">{visual.icon}</span>
          {badge && <span className="game-card-badge">{badge}</span>}
        </div>
        <div className="game-card-info">
          <h3>{card.name}</h3>
          <p>{typeSummary} · {effectSummary} · {costSummary}</p>
        </div>
        <div className="game-card-actions">{children}</div>
      </div>
    </article>
  );
}
