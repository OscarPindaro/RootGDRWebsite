import { Link } from "react-router";
import type { QuickEntry as QuickEntryData } from "../../lib/worlds";
import { Mark, type SymbolStyle } from "../ui/mark";

/** The entry-point tile of the world overview: a mark, a label and a count,
 * one tint per content type, flush in the strip. Ported from editorial/Quick. */
export function Quick({ entry, style }: { entry: QuickEntryData; style: SymbolStyle }) {
  return (
    <Link
      className={`quick ${stylesName(entry.accent)}`}
      to={entry.href}
    >
      <Mark role={entry.mark} style={style} className="quickMark" />
      <span className="quickTitle">{entry.label}</span>
      <span className="quickCount">{entry.count}</span>
      <span className="quickFoot">
        <span>{entry.foot}</span>
        <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}

function stylesName(accent: string): string {
  const accents: Record<string, string> = {
    vermilion: "quickVermilion",
    cobalt: "quickCobalt",
    ochre: "quickOchre",
    forest: "quickForest",
    plum: "quickPlum",
  };
  return accents[accent] ?? "";
}
