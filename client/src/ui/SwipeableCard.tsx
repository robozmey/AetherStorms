import { useSpring, animated } from "@react-spring/web";
import { useDrag } from "@use-gesture/react";
import { getCard } from "@/core/cards";

interface Props {
  cardId: string;
  disabled: boolean;
  onSwipeUp: () => void;
  onSwipeDown: () => void;
  onHover: (hovering: boolean) => void;
}

const THRESHOLD = 50;

export function SwipeableCard({ cardId, disabled, onSwipeUp, onSwipeDown, onHover }: Props) {
  const card = getCard(cardId);
  const [{ y }, api] = useSpring(() => ({ y: 0 }));

  const bind = useDrag(
    ({ down, movement: [, my], cancel }) => {
      if (disabled) {
        cancel();
        return;
      }

      // горизонтальный скролл руки — не наш жест
      if (Math.abs(my) < 10) return;

      if (down) {
        api.start({ y: my, immediate: true });
      } else {
        if (my < -THRESHOLD) onSwipeUp();
        else if (my > THRESHOLD) onSwipeDown();
        api.start({ y: 0 });
      }
    },
    { axis: "y", filterTaps: true, pointer: { touch: true } }
  );

  return (
    <animated.div
      {...bind()}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      style={{
        y,
        opacity: disabled ? 0.5 : 1,
        touchAction: "none", // отключить браузерный скролл на карте
      }}
      className="card"
    >
      <div className="card-name">{card.name}</div>
      <div className="card-cost">{card.cost.type === "none" ? "—" : "цена"}</div>
    </animated.div>
  );
}