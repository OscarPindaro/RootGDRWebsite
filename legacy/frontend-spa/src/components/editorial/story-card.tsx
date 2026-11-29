import { Link } from "react-router";

/** A story arc as a band: the tinted strip, the title and summary, and a
 * foot with the session count and the draft state. Ported from
 * editorial/StoryCard + StoryBand. */
export function StoryCard({
  href,
  tint,
  title,
  summary,
  statusLabel,
  level = 2,
}: {
  href: string;
  tint?: string | null;
  title: string;
  summary: string;
  statusLabel: string;
  level?: 2 | 3;
}) {
  const Title = level === 3 ? "h3" : "h2";
  return (
    <Link className="storyCard collection-surface" to={href}>
      <span
        className="storyBand"
        style={
          tint
            ? { background: `var(--${tint})`, color: "var(--surface)" }
            : undefined
        }
      >
        <span>{statusLabel}</span>
      </span>
      <div className="storyCardBody">
        <Title className="storyCardTitle">{title}</Title>
        <p className="storyCardSum">{summary}</p>
      </div>
    </Link>
  );
}
