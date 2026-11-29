import { Face, type FaceProps } from "./face";
import type { CharacterCard } from "../../lib/characters";

/** The portrait card for a character, NPC or draft place. The root is
 * entity-card, the editorial surface distinct from common.Card. The href is
 * navigated with a full page load while document pages stay on the JinjaX
 * stack. Ported from editorial/EntityCard. */
export function EntityCard({
  item,
  npc = false,
  level = 2,
}: {
  item: CharacterCard;
  npc?: boolean;
  level?: 2 | 3;
} & Pick<FaceProps, "tag">) {
  const Name = level === 3 ? "h3" : "h2";
  return (
    <a
      className={`entityCard collection-surface${npc ? " entityCardNpc" : ""}`}
      href={item.href}
    >
      <div className="entityCardMedia">
        <Face
          tint={item.tint}
          animal={item.animal}
          imageUrl={item.imageUrl}
        />
      </div>
      <div className="entityCardBody">
        <Name className="entityCardName">{item.name}</Name>
        {item.title ? <p className="entityCardTitle">{item.title}</p> : null}
        {item.ownerLabel ? (
          <span className="entityCardOwner collection-meta">{item.ownerLabel}</span>
        ) : null}
      </div>
    </a>
  );
}
