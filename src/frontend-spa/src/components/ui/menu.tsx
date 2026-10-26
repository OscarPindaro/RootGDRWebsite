import * as MenuPrimitive from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";
import styles from "./menu.module.css";

/** The menu behavior comes from Radix (focus, keyboard, escape, highlight),
 * the skin is the project's. Ported from common/Menu. Only the pieces the
 * interface uses today are exposed; add slots as needed rather than
 * wrapping every Radix part preemptively. */
export function Menu({
  trigger,
  labelledby,
  variant = "surface",
  children,
}: {
  trigger: ReactNode;
  labelledby?: string;
  /** "rail" when the menu opens from the dark rail (its palette applies). */
  variant?: "surface" | "rail";
  children: ReactNode;
}) {
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger asChild aria-labelledby={labelledby}>
        {trigger}
      </MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          className={[styles.surface, variant === "rail" ? styles.railSurface : ""]
            .filter(Boolean)
            .join(" ")}
          sideOffset={-6}
          align="end"
          side="top"
        >
          {children}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}

export type MenuItemProps = {
  icon?: ReactNode;
  label: string;
  onSelect?: () => void;
  /** Rendering as a link keeps the middle-click behavior for menu entries
   * that navigate. */
  href?: string;
  danger?: boolean;
  /** The key that runs this command, printed at the right edge. */
  shortcut?: string | null;
} & Record<string, unknown>;

export function MenuItem({
  icon,
  label,
  onSelect,
  href,
  danger,
  shortcut,
  ...rest
}: MenuItemProps) {
  const className = [styles.item, danger ? styles.danger : ""].filter(Boolean).join(" ");
  const body = (
    <>
      {icon}
      <span className={styles.label}>{label}</span>
      {shortcut ? <span className={styles.shortcut}>{shortcut}</span> : null}
    </>
  );
  if (href && !onSelect) {
    return (
      <MenuPrimitive.Item asChild className={className} onSelect={onSelect} {...rest}>
        <a href={href}>{body}</a>
      </MenuPrimitive.Item>
    );
  }
  return (
    <MenuPrimitive.Item className={className} onSelect={onSelect} {...rest}>
      {body}
    </MenuPrimitive.Item>
  );
}
