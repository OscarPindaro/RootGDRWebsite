import { Link } from "react-router";
import type { TimelineEntryData } from "../../lib/worlds";

/** The campaign diary: dated entries on a vertical rule, the newest
 * accented; the entry's tint arrives from the caller. Ported from
 * editorial/Timeline. */
export function Timeline({ entries }: { entries: TimelineEntryData[] }) {
  return (
    <div className="timeline">
      {entries.map((entry, index) => (
        <div
          key={entry.href}
          className={`tl${index === 0 ? " tlAccent" : ""}`}
          style={entry.tint ? { ["--c" as string]: `var(--${entry.tint})` } : undefined}
        >
          <span className="tlWhen">{entry.when}</span>
          <p className="tlWhat">
            <Link className="tlLink" to={entry.href}>
              {entry.title}
            </Link>
            {entry.text ? ` — ${entry.text}` : ""}
          </p>
        </div>
      ))}
    </div>
  );
}
