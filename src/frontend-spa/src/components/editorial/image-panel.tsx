import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Face } from "./face";
import { ShapeMark } from "../ui/mark";
import { Button } from "../ui/button";
import { searchEmoji } from "../../lib/emoji";
import {
  SHAPES,
  TINT_LABELS,
  imageRevisions,
  restoreImageRevision,
  uploadImage,
  type ImageRevision,
} from "../../lib/characters";
import type { DocumentDetail } from "./document";
import styles from "./image-panel.module.css";

/** The identity image and the panel that changes it. At rest the face is a
 * picture; clicking it opens the panel: the upload, the revision history, the
 * emoji search (or the twelve shapes for a place) and the tint strip. */
export function FacePanel({
  detail,
  kind,
  canManage,
  worldId,
  onChanged,
  onField,
}: {
  detail: DocumentDetail;
  kind: "animal" | "shape";
  canManage: boolean;
  worldId: string;
  onChanged: () => Promise<void> | void;
  onField: (fields: Record<string, unknown>) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [revisions, setRevisions] = useState<ImageRevision[] | null>(null);
  const [query, setQuery] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const isPlace = kind === "shape";
  const ownerKind = isPlace ? "places" : "characters";
  const currentShape = (detail as unknown as { shape?: string }).shape;

  return (
    <div className={styles.column}>
      <button
        type="button"
        className={`documentFace ${styles.faceButton}`}
        data-testid="document-face"
        aria-expanded={open}
        aria-label="Immagine e identità"
        onClick={() => canManage && setOpen((was) => !was)}
      >
        <Face
          tint={detail.tint}
          animal={isPlace ? undefined : detail.animal}
          shape={isPlace ? currentShape : undefined}
          imageUrl={detail.imageUrl ?? null}
        />
      </button>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          await uploadImage(worldId, ownerKind, detail.id, file);
          setRevisions(null);
          await onChanged();
        }}
      />

      {open && canManage ? (
        <div className={styles.panel} data-testid="image-panel">
          <section>
            <span className="eyebrow">Immagine</span>
            <div className={styles.panelRow}>
              <Button variant="secondary" size="sm" onClick={() => fileInput.current?.click()}>
                <Upload size={15} /> Carica
              </Button>
              <Button
                variant="text"
                size="sm"
                onClick={async () =>
                  setRevisions(await imageRevisions(worldId, ownerKind, detail.id))
                }
              >
                Cronologia
              </Button>
            </div>
            {revisions ? (
              revisions.length === 0 ? (
                <span className="eyebrow">Nessuna revisione</span>
              ) : (
                <ul className={styles.revisions}>
                  {revisions.map((revision) => (
                    <li key={revision.id}>
                      <button
                        type="button"
                        className={styles.revision}
                        onClick={async () => {
                          await restoreImageRevision(worldId, ownerKind, detail.id, revision.id);
                          await onChanged();
                        }}
                      >
                        {revision.filename}
                      </button>
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </section>

          {isPlace ? (
            <section>
              <span className="eyebrow">Forma</span>
              <div className={styles.shapes}>
                {SHAPES.map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    className={styles.option}
                    data-selected={shape === currentShape ? "true" : undefined}
                    aria-label={shape}
                    onClick={async () => {
                      await onField({ shape });
                      await onChanged();
                    }}
                  >
                    <ShapeMark shape={shape} />
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section>
              <span className="eyebrow">Emoji</span>
              <input
                className={styles.search}
                type="search"
                value={query}
                placeholder="Cerca: volpe, lupo, spada…"
                aria-label="Cerca un'emoji"
                data-testid="emoji-search"
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className={styles.emojis}>
                {searchEmoji(query).map((entry) => (
                  <button
                    key={entry.glyph}
                    type="button"
                    className={styles.option}
                    data-selected={entry.glyph === detail.animal ? "true" : undefined}
                    aria-label={entry.keywords}
                    onClick={async () => {
                      await onField({ animal: entry.glyph });
                      await onChanged();
                    }}
                  >
                    {entry.glyph}
                  </button>
                ))}
              </div>
              {searchEmoji(query).length === 0 ? (
                <span className="eyebrow">Nessun risultato</span>
              ) : null}
            </section>
          )}

          <section>
            <span className="eyebrow">Tinta</span>
            <div className={styles.tints}>
              {Object.keys(TINT_LABELS).map((tint) => (
                <button
                  key={tint}
                  type="button"
                  className={styles.swatch}
                  aria-label={TINT_LABELS[tint]}
                  aria-pressed={tint === detail.tint}
                  data-selected={tint === detail.tint ? "true" : undefined}
                  style={{ background: `var(--${tint})` }}
                  onClick={async () => {
                    await onField({ tint });
                    await onChanged();
                  }}
                />
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
