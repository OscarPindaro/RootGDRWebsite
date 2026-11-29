/** The publication fact as a compact stamp: draft is ochre, published is
 * forest; the word always carries the state. Ported from
 * editorial/PublicationStatus. */
export function PublicationStatus({ isDraft }: { isDraft: boolean }) {
  return (
    <span
      className="publicationStatus"
      data-state={isDraft ? "draft" : "published"}
    >
      <span className="publicationStatusMarker" aria-hidden="true" />
      {isDraft ? "Bozza" : "Pubblicato"}
    </span>
  );
}
