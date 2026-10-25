import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Upload, X } from "lucide-react";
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
 * picture; clicking it opens the panel over the page, with the upload, the
 * revision history, the emoji search (or the twelve shapes for a place) and the
 * tint strip. */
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
  const matches = isPlace ? [] : searchEmoji(query);

  return (
    <div className={styles.column}>
      <button
        type="button"
        className={`documentFace ${styles.faceButton}`}
        data-testid="document-face"
        aria-label="Immagine e identità"
        onClick={() => canManage && setOpen(true)}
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

      <Dialog.Root open={open && canManage} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.scrim} />
          <Dialog.Content className={styles.dialog} aria-describedby={undefined}>
            <div className={styles.dialogHead}>
              <Dialog.Title className={styles.dialogTitle}>Immagine e identità</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className={styles.close} aria-label="Chiudi">
                  <X size={18} />
                </button>
              </Dialog.Close>
            </div>

            <div className={styles.dialogBody}>
              <section className={styles.imageColumn}>
                <div className={`documentFace ${styles.preview}`}>
                  <Face
                    tint={detail.tint}
                    animal={isPlace ? undefined : detail.animal}
                    shape={isPlace ? currentShape : undefined}
                    imageUrl={detail.imageUrl ?? null}
                  />
                </div>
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

              <section className={styles.choiceColumn}>
                {isPlace ? (
                  <>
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
                  </>
                ) : (
                  <>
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
                      {matches.map((entry) => (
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
                    {matches.length === 0 ? <span className="eyebrow">Nessun risultato</span> : null}
                  </>
                )}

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
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
