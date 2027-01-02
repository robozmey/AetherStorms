import { createPortal } from "react-dom";
import { getCard } from "@/core/cards";
import { getTargetSlots } from "@/core/interpreter";
import { useGameStore } from "@/store/useGameStore";

export function TargetPicker() {
  const pendingPlay = useGameStore((store) => store.pendingPlay);
  const selectingTargetFor = useGameStore((store) => store.selectingTargetFor);
  const pendingTargets = useGameStore((store) => store.pendingTargets);
  const cancel = useGameStore((store) => store.cancelSelection);
  if (!pendingPlay || selectingTargetFor === null || typeof document === "undefined") return null;

  const card = getCard(pendingPlay.cardId);
  const effect = card.effects.find((candidate) => candidate.target === selectingTargetFor);
  if (!effect) return null;
  const actionDescription = effect.type === "move"
    ? `переместить цель в ${effect.row === "vanguard" ? "авангард" : "тыл"}`
    : effect.type === "damage"
      ? "нанести урон"
      : effect.type === "armor"
        ? "дать броню"
        : effect.type === "reposition"
          ? "сменить линию или поменяться местами со спутником"
          : "восстановить здоровье";
  const targetCount = getTargetSlots(card.effects).length;
  return createPortal(
    <div className="target-banner" role="status">
      <span className="target-icon">◎</span>
      <span>
        <strong>Выберите цель</strong>
        <small>{card.name} · {actionDescription}
          {targetCount > 1 ? ` · цель ${pendingTargets.length + 1} из ${targetCount}` : ""}
        </small>
      </span>
      <button className="notice-close" aria-label="Закрыть выбор цели" onClick={cancel}>×</button>
    </div>,
    document.body,
  );
}
