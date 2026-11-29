import { Link } from "react-router";
import { MediaFrame } from "../ui/media-frame";
import { Pill } from "../ui/pill";
import styles from "./cover.module.css";
import type { WorldSummary } from "../../lib/worlds";

/** The world cover: a landscape plate, a volume badge and the world's
 * identity. Ported from editorial/Cover; the plate image falls back through
 * the eight atlas plates by volume position, like the Jinja component. */
export function Cover({ world }: { world: WorldSummary }) {
  const cover_src =
    world.imageUrl ?? `/static/img/plate-${(((world.volume - 1) % 8) + 1)}.svg`;
  return (
    <Link
      className={`${styles.cover} collection-surface`}
      to={`/worlds/${world.id}`}
    >
      <MediaFrame ratio="landscape" className={styles.media} src={cover_src} alt="">
        <span className={styles.badge}>Volume {world.volume}</span>
      </MediaFrame>
      <div className={styles.body}>
        <span className="eyebrow">
          Aggiornato <Time value={world.updatedAt} />
        </span>
        <h2 className={styles.title}>{world.name}</h2>
        <p className={styles.desc}>{world.description}</p>
        <div className={styles.foot}>
          {world.role === "master" ? (
            <Pill variant="master">Master</Pill>
          ) : (
            <Pill variant="player">Giocatore</Pill>
          )}
        </div>
      </div>
    </Link>
  );
}

/* The local-time zone formatting, ported from static/js/format-times.js. */
function Time({ value }: { value: string }) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <time>{value}</time>;
  return (
    <time dateTime={value}>
      {date.toLocaleString(undefined, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })}
    </time>
  );
}
