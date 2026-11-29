import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./button.module.css";

type Variant = "primary" | "secondary" | "text" | "danger";
type Size = "xs" | "sm" | "md" | "lg" | "xl";

type BaseProps = {
  variant?: Variant;
  size?: Size;
  /** Full-width command, as the login and dialog actions use. */
  block?: boolean;
  /** A request in flight: the label stays and an ink rule reads at the edge. */
  busy?: boolean;
  icon?: ReactNode;
  /** Fixed square width, for the icon-only command. */
  iconOnly?: boolean;
  /** The selected state of a toggle command (stable geometry). */
  btnSelected?: boolean;
};

const variantClass = {
  primary: styles.primary,
  secondary: styles.secondary,
  text: styles.text,
  danger: styles.danger,
} as const;

const sizeClass = { xs: styles.xs, sm: styles.sm, md: styles.md, lg: styles.lg, xl: styles.xl } as const;

function compose(
  { variant = "primary", size = "md", block, busy, iconOnly, btnSelected }: BaseProps,
  extra: string | undefined,
): string {
  return [
    styles.root,
    variantClass[variant],
    sizeClass[size],
    block ? styles.block : "",
    busy ? styles.busy : "",
    iconOnly ? styles.iconOnly : "",
    btnSelected ? styles.btnSelected : "",
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

export type ButtonProps = BaseProps & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({
  variant,
  size,
  block,
  busy,
  iconOnly,
  btnSelected,
  icon,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button className={compose({ variant, size, block, busy, iconOnly, btnSelected }, className)} {...rest}>
      {icon ? <span className={styles.icon}>{icon}</span> : null}
      {children}
    </button>
  );
}

type ButtonLinkProps = BaseProps & AnchorHTMLAttributes<HTMLAnchorElement>;

/** The anchor shape of the same control (like the Google SSO button in the
 * current login page): identical skin, navigation instead of submission. */
export function ButtonLink({
  variant,
  size,
  block,
  busy,
  icon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <a className={compose({ variant, size, block, busy }, className)} {...rest}>
      {icon ? <span className={styles.icon}>{icon}</span> : null}
      {children}
    </a>
  );
}
