import type { CSSProperties, ReactNode } from "react";

interface Props {
  className?: string;
  children?: ReactNode;
  style?: CSSProperties;
  ariaLabel?: string;
}

export function CardBack({ className = "", children, style, ariaLabel }: Props) {
  return (
    <div
      className={`card-back ${className}`}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      style={style}
    >
      <span className="card-back-pattern" aria-hidden="true">
        <img className="card-back-symbol" src={`${import.meta.env.BASE_URL}Aetherlogo.svg`} alt="" draggable={false} />
      </span>
      {children}
    </div>
  );
}
