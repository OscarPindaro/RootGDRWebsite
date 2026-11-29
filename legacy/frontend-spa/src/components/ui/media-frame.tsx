import type { CSSProperties, ReactNode } from "react";
import styles from "./media-frame.module.css";

type Ratio = "portrait" | "landscape" | "square";

export type MediaFrameProps = {
  ratio?: Ratio;
  fit?: CSSProperties["objectFit"];
  src?: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

/** A frame owns the aspect ratio and the crop, so the same image cannot be
 * landscape in a list and portrait somewhere else. Ported from
 * common/MediaFrame. */
export function MediaFrame({
  ratio = "portrait",
  fit = "cover",
  src,
  alt = "",
  className,
  style,
  children,
}: MediaFrameProps) {
  return (
    <div
      className={[styles.mediaFrame, styles[ratio], className].filter(Boolean).join(" ")}
      style={{ ...style, ["--media-fit" as string]: fit }}
    >
      {src ? <img className={styles.image} src={src} alt={alt} /> : null}
      {children}
    </div>
  );
}
