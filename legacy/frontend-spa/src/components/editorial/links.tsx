import { Link } from "react-router";
import type { CharacterRender } from "../../lib/characters";

/** The citations: everything that references the document, as a row of cards
 * under the page. Each card carries the kind it comes from and the tint of the
 * item, so the row stays scannable without a second grouping level. */
export function Links({
  groups,
  kindLabels,
  title = "Citazioni",
}: {
  groups: CharacterRender["links"];
  kindLabels: Record<string, string>;
  title?: string;
}) {
  const cards = Object.entries(groups).flatMap(([kind, items]) =>
    items.map((item) => ({ kind, item })),
  );
  if (cards.length === 0) return null;
  return (
    <section className="citations" aria-label={title}>
      <div className="citationsHead">
        <span className="eyebrow">{title}</span>
        <span className="mono muted">{cards.length}</span>
      </div>
      <div className="citationsRow">
        {cards.map(({ kind, item }) => (
          <Link
            key={item.href}
            className="citationCard"
            to={item.href}
            style={{ ["--c" as string]: `var(--${item.tint})` }}
          >
            <span className="citationKind">{kindLabels[kind] ?? kind}</span>
            <span className="citationName">{item.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
