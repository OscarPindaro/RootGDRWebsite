import type { ReactNode } from "react";
import styles from "./alert.module.css";

type Variant = "info" | "danger" | "warning" | "success";

export type AlertProps = {
  variant?: Variant;
  /** A blocking or destructive error interrupts and is announced assertively;
   * every other variant is ordinary feedback announced politely. A caller with
   * a contextual reason can override the resolved role. */
  role?: "alert" | "status" | "none";
  children?: ReactNode;
};

export function Alert({ variant = "info", role, children }: AlertProps) {
  const resolved = role ?? (variant === "danger" ? "alert" : "status");
  return (
    <div className={`${styles.root} ${styles[variant]}`} role={resolved === "none" ? undefined : resolved}>
      {children}
    </div>
  );
}
