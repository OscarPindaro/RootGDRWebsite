import { Link } from "react-router";
import type { CharacterRender } from "../../lib/characters";

/** The backlinks panel: what references the document, grouped by kind. Ported
 * from editorial/Links; the kind labels arrive as the group keys. */
export function Links({ groups, kindLabels }: { groups: CharacterRender["links"]; kindLabels: Record<string, string> }) {
  const entries = Object.entries(groups);
  const total = entries.reduce((sum, [, items]) => sum + items.length, 0);
  if (total === 0) return null;
  return (
    <div className="links">
      <div className="linksHead">
        <span className="eyebrow">Collegamenti</span>
        <span className="mono muted">{total}</span>
      </div>
      {entries.map(([kind, items]) => (
        <div className="linksGroup" key={kind}>
          <span className="linksLabel">{kindLabels[kind] ?? kind}</span>
          {items.map((item) => (
            <Link
              key={item.href}
              className="linksItem"
              to={item.href}
              style={{ ["--c" as string]: `var(--${item.tint})` }}
            >
              <span className="linksDot" /> {item.name}
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}
