import { getCard } from "../core/cards";
import type { CardEffect } from "../core/cards";

function describeCardEffect(effect: CardEffect) {
    if (effect.type === "damage") {
        return `${effect.damageType === "melee" ? "Ближний удар" : "Дальний выстрел"}: ${effect.amount} урона`;
    }
    if (effect.type === "ram") return `${effect.amount} урона, отбрасывает цель в тыл`;
    if (effect.type === "heal") {
        return effect.target === "allies"
            ? `Лечение всей команды: ${effect.amount}`
            : `Лечение: ${effect.amount} ед.`;
    }
    if (effect.type === "armor") return `Даёт цели ${effect.amount} брони`;
    return "Меняет линию или меняется местами со спутником";
}

interface Props {
    cardId: string;
    playable: boolean;
    reason?: string;
}

export function CardPopover({ cardId, playable, reason }: Props) {
    const card = getCard(cardId);

    return (
        <div className="card-popover">
        <div className="popover-header">
            <span className="popover-name">{card.name}</span>
            <span className="popover-type">{card.type === "skill" ? "навык" : "база"}</span>
        </div>

        <div className="popover-section">
            <div className="popover-label">Условие</div>
            <div>{"position" in card.condition
                ? `Требуется линия: ${card.condition.position.row === "vanguard" ? "авангард" : "арьергард"}`
                : "Без ограничений"}</div>
        </div>

        <div className="popover-section">
            <div className="popover-label">Цена</div>
            <div>{card.isUltimate ? "Ульта — удаляется до конца боя" : "Без стоимости"}</div>
        </div>

        <div className="popover-section">
            <div className="popover-label">Эффекты</div>
            <ul>
            {card.effects.map((e, i) => (
                <li key={i}>{describeCardEffect(e)}</li>
            ))}
            </ul>
        </div>

        <div className={`popover-status ${playable ? "ok" : "bad"}`}>
            {playable ? "✓ Можно разыграть" : `✗ Нельзя: ${reason ?? "условие не выполнено"}`}
        </div>
        </div>
    );
}