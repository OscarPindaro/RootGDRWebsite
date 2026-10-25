import type { ReactNode } from "react";
import styles from "./pill.module.css";

type Variant =
  | "neutral"
  | "success"
  | "danger"
  | "warning"
  | "info"
  | "accent"
  | "roleAdmin"
  | "roleDev"
  | "roleMember"
  | "master"
  | "player"
  | "vermilion"
  | "cobalt"
  | "ochre"
  | "forest"
  | "plain"
  | "npc"
  | "act1"
  | "act2"
  | "act3"
  | "draft";

export type PillProps = {
  variant?: Variant;
  children?: ReactNode;
};

/** One status pill, atlas skin: a capsule with an ink rule, a flat fill and
 * mono, uppercase type. Ported from common/Pill. */
export function Pill({ variant = "neutral", children }: PillProps) {
  return (
    <span className={`${styles.pill} ${styles[variant]}`}>{children}</span>
  );
}
