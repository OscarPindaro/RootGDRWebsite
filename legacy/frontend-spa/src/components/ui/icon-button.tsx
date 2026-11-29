import type { ReactNode } from "react";
import { Button, type ButtonProps } from "./button";

/** The icon-only command of the same button: identical skin, a fixed square
 * width, aria-label carrying the name. Ported from common/IconButton +
 * Button.css `.btn-icon-only`; the shape prop of the Jinja component is not
 * ported because the atlas skin gives every button the same low radius. */
export type IconButtonProps = Omit<
  ButtonProps,
  "icon" | "children" | "block" | "iconOnly"
> & {
  icon: ReactNode;
  label: string;
  /** The selected treatment of a toggle command. */
  selected?: boolean;
};

export function IconButton({
  icon,
  label,
  variant = "secondary",
  size = "md",
  className,
  selected,
  ...rest
}: IconButtonProps) {
  return (
    <Button
      iconOnly
      btnSelected={selected}
      icon={icon}
      variant={variant}
      size={size}
      aria-label={label}
      title={label}
      className={className}
      {...rest}
    />
  );
}
