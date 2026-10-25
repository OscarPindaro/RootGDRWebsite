import type { CSSProperties, ReactNode } from "react";
import styles from "./card.module.css";

type Variant = "elevated" | "outlined" | "filled";

export type CardProps = {
  variant?: Variant;
  max_width?: number;
  className?: string;
  children?: ReactNode;
};

export function Card({ variant = "elevated", max_width, className, children }: CardProps) {
  return (
    <div
      className={[styles.card, styles[variant], className].filter(Boolean).join(" ")}
      style={max_width ? ({ maxWidth: max_width } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
