import { createPortal } from "react-dom";
import { getCard } from "../core/cards";
import type { CardCategory, CardEffect } from "../core/cards";

const categoryLabels: Record<CardCategory, string> = {
    attack: "Атака",
    defense: "Защита",
    heal: "Лечение",
    control: "Контроль",
    utility: "Утилита",
    dummy: "Пустышка",
};

function describeCardEffect(effect: CardEffect) {
    if (effect.type === "damage") {
        if (effect.target === "all") return `${effect.amount} урона всем бойцам`;
        if (effect.target === "allEnemies") return `${effect.amount} урона всем врагам в авангарде`;
        if (effect.ignoreArmor) return `Игнорирует броню: ${effect.amount} урона`;
        if (effect.targetHpLessThan !== undefined) return `Добивающий удар: ${effect.amount} урона цели с HP ниже ${effect.targetHpLessThan}`;
        const status = effect.status ? ` · оглушение на ${effect.status.duration} ход` : "";
        const requirement = effect.requiresStatus ? " по оглушённой цели" : "";
        return `${effect.damageType === "melee" ? "Ближний удар" : "Дальний выстрел"}: ${effect.amount} урона${status}${requirement}`;
    }
    if (effect.type === "move") {
        return effect.target === "self"
            ? effect.row === "toggle"
              ? "Перейти в другую линию"
              : `Переход в ${effect.row === "vanguard" ? "авангард" : "тыл"}`
            : `Перемещение цели в ${effect.row === "vanguard" ? "авангард" : "тыл"}`;
    }
    if (effect.type === "heal") {
        return effect.target === "allies"
            ? `Лечение всей команды: ${effect.amount}`
            : `Лечение: ${effect.amount} ед.`;
    }
    if (effect.type === "armor") return `Даёт цели ${effect.amount} брони`;
    if (effect.type === "buffMaxHp") return `Повышает максимальное HP на ${effect.amount}`;
    return "Меняет линию или меняется местами со спутником";
}

interface Props {
    cardId: string;
    playable: boolean;
    reason?: string;
    mobile?: boolean;
}

export function CardPopover({ cardId, playable, reason, mobile = false }: Props) {
    const card = getCard(cardId);

    const content = (
        <div className={`card-popover ${mobile ? "card-popover-mobile" : ""}`}>
        <div className="popover-header">
            <span className="popover-name">{card.name}</span>
            <span className={`popover-type popover-category-${card.category}`}>
                {categoryLabels[card.category]}
            </span>
        </div>

        <div className="popover-section">
            <div className="popover-label">Условие</div>
            <div>
                {"position" in card.condition
                    ? `Требуется линия: ${card.condition.position.row === "vanguard" ? "авангард" : "арьергард"}`
                    : "companionInSameRow" in card.condition
                      ? "Нужен спутник в той же линии"
                      : "Без ограничений"}
            </div>
        </div>

        <div className="popover-section">
            <div className="popover-label">Цена</div>
            <div>
              {card.isUltimate
                ? "Ульта — удаляется до конца боя"
                : card.cost.type === "shuffleDummy"
                  ? "Замешать пустышку в колоду"
                  : "Без стоимости"}
            </div>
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

    return mobile && typeof document !== "undefined"
        ? createPortal(content, document.body)
        : content;
}