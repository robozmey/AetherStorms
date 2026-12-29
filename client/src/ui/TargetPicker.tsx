import { getCard } from "@/core/cards";
import { useGameStore } from "@/store/useGameStore";

export function TargetPicker() {
  const pendingPlay = useGameStore((store) => store.pendingPlay);
  const selectingTargetFor = useGameStore((store) => store.selectingTargetFor);
  const pendingTargets = useGameStore((store) => store.pendingTargets);
  const cancel = useGameStore((store) => store.cancelSelection);
  if (!pendingPlay || selectingTargetFor === null) return null;

  const card = getCard(pendingPlay.cardId);
  const effect = card.effects[selectingTargetFor];
  return (
    <div className="target-banner" role="status">
      <span className="target-icon">◎</span>
      <span>
        <strong>Выберите цель</strong>
        <small>{card.name} · {effect.type === "damage" ? "нанести урон" : "восстановить здоровье"}
          {pendingTargets.length > 0 ? ` · цель ${pendingTargets.length + 1} из ${card.effects.filter((item) => item.target === "chosen").length}` : ""}
        </small>
      </span>
      <button className="quiet-button" onClick={cancel}>Отмена</button>
    </div>
  );
}
