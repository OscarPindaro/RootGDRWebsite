import { ShapeMark } from "../ui/mark";

export type FaceProps = {
  /** The tint name: a CSS custom property on paper tokens. */
  tint: string;
  animal?: string | null;
  shape?: string | null;
  imageUrl?: string | null;
  tag?: string | null;
};

/** The identity surface of a character, NPC or place: a tint plus an animal,
 * a shape, or an uploaded image. Ported from editorial/Face. */
export function Face({ tint, animal, shape, imageUrl, tag }: FaceProps) {
  const style = {
    ["--c" as string]: `var(--${tint})`,
    ...(imageUrl ? { backgroundImage: `url('${imageUrl}')` } : {}),
  };
  return (
    <span className={`face${imageUrl ? " facePhoto" : ""}`} style={style}>
      {imageUrl ? null : shape ? (
        <span className="faceShape" aria-hidden="true">
          <ShapeMark shape={shape} />
        </span>
      ) : animal ? (
        <span className="faceEmoji" role="img" aria-label={animal}>
          {animal}
        </span>
      ) : null}
      {tag ? <span className="faceTag">{tag}</span> : null}
    </span>
  );
}
