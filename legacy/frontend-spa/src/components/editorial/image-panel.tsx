import { useEffect, useRef, useState } from "react";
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
  removeImage,
  restoreImageRevision,
  uploadImage,
  type ImageRevision,
} from "../../lib/characters";
import type { DocumentDetail } from "./document";
import styles from "./image-panel.module.css";

/** The identity image and the panel that changes it. The face is clickable at
 * rest and accepts a dropped file; the panel opens over the page with the
 * upload, the revision history, the emoji search (or the twelve shapes for a
 * place) and the tint strip.
 *
 * In the dialog the arrows walk the two columns: the left one holds the upload
 * and the history, the right one the emoji grid and the tints, so `↓` from a
 * tint stays there and `←` moves between the columns. */
export function FacePanel({
  detail,
  kind,
  canManage,
  worldId,
  selected,
  open,
  onOpenChange,
  onFocus,
  onSelect,
  onChanged,
  onField,
}: {
  detail: DocumentDetail;
  kind: "animal" | "shape";
  canManage: boolean;
  worldId: string;
  selected: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFocus: (element: HTMLElement | null) => void;
  onSelect: () => void;
  onChanged: () => Promise<void> | void;
  onField: (fields: Record<string, unknown>) => Promise<void>;
}) {
  const [revisions, setRevisions] = useState<ImageRevision[] | null>(null);
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const actionsColumn = useRef<HTMLDivElement>(null);
  const choicesColumn = useRef<HTMLDivElement>(null);
  const emojiButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const tintButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const isPlace = kind === "shape";
  // The document routes take the collection name, the revision store takes the
  // owner kind's own name: two different vocabularies on purpose.
  const ownerKind = isPlace ? "places" : "characters";
  const revisionKind = isPlace ? "place" : "character";
  const currentShape = (detail as unknown as { shape?: string }).shape;
  const matches = isPlace ? [] : searchEmoji(query);

  const send = async (file: File) => {
    await uploadImage(worldId, ownerKind, detail.id, file);
    setRevisions(null);
    await onChanged();
  };

  const drop = (event: React.DragEvent) => {
    if (!canManage) return;
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void send(file);
  };

  // The dialog's own arrows. The emoji set is a grid of eight columns, so the
  // arrows walk it like one: ←/→ along a row, ↑/↓ between rows, and ↓ from the
  // last row hands over to the tints. ← from the first emoji, or from the tint
  // strip, moves to the other column.
  const EMOJI_COLUMNS = 8;

  const onDialogKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement;
    const inActions = actionsColumn.current?.contains(target) ?? false;
    const inChoices = choicesColumn.current?.contains(target) ?? false;
    if (event.key === "ArrowRight" && inActions) {
      event.preventDefault();
      emojiButtons.current[0]?.focus() ?? choicesColumn.current?.querySelector<HTMLElement>("button")?.focus();
      return;
    }
    if (event.key === "ArrowLeft" && inActions) {
      event.preventDefault();
      onOpenChange(false);
      return;
    }
    if (!inChoices) return;

    const emojis = emojiButtons.current.filter((button): button is HTMLButtonElement => Boolean(button));
    const tints = tintButtons.current.filter((button): button is HTMLButtonElement => Boolean(button));
    const emojiIndex = emojis.findIndex((button) => button === target);
    const tintIndex = tints.findIndex((button) => button === target);

    if (emojiIndex >= 0) {
      const move = (next: number) => {
        event.preventDefault();
        emojis[Math.max(0, Math.min(next, emojis.length - 1))]?.focus();
      };
      if (event.key === "ArrowRight") move(emojiIndex + 1);
      else if (event.key === "ArrowLeft") {
        if (emojiIndex === 0) {
          event.preventDefault();
          actionsColumn.current?.querySelector<HTMLElement>("button")?.focus();
        } else move(emojiIndex - 1);
      } else if (event.key === "ArrowDown") {
        const next = emojiIndex + EMOJI_COLUMNS;
        if (next >= emojis.length) {
          event.preventDefault();
          tints[0]?.focus();
        } else move(next);
      } else if (event.key === "ArrowUp") move(emojiIndex - EMOJI_COLUMNS);
      return;
    }

    if (tintIndex >= 0) {
      const move = (next: number) => {
        event.preventDefault();
        tints[Math.max(0, Math.min(next, tints.length - 1))]?.focus();
      };
      if (event.key === "ArrowRight") move(tintIndex + 1);
      else if (event.key === "ArrowLeft") {
        if (tintIndex === 0) {
          event.preventDefault();
          actionsColumn.current?.querySelector<HTMLElement>("button")?.focus();
        } else move(tintIndex - 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        emojis[Math.min(emojis.length - 1, emojis.length - EMOJI_COLUMNS + tintIndex)]?.focus();
      }
      // ↓ from the tints stays: the two columns are side by side, not stacked.
    }
  };

  useEffect(() => {
    if (open) {
      window.setTimeout(
        () => actionsColumn.current?.querySelector<HTMLElement>("button")?.focus(),
        60,
      );
    }
  }, [open]);

  return (
    <div className={styles.column}>
      <button
        type="button"
        className={`documentFace ${styles.faceButton} ${selected ? "editableBlockSelected" : ""}`}
        data-testid="document-face"
        aria-label="Immagine e identità (Invio)"
        ref={onFocus}
        data-dragging={dragging ? "true" : undefined}
        onPointerDown={canManage || selected ? onSelect : undefined}
        onClick={() => onOpenChange(true)}
        onDragOver={(event) => {
          if (!canManage) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
      >
        <Face
          tint={detail.tint}
          animal={isPlace ? undefined : detail.animal}
          shape={isPlace ? currentShape : undefined}
          imageUrl={detail.imageUrl ?? null}
        />
        {detail.imageUrl && canManage ? (
          <span
            className={styles.removeImage}
            role="button"
            tabIndex={-1}
            aria-label="Togli l'immagine"
            data-testid="document-face-remove"
            onClick={async (event) => {
              event.stopPropagation();
              await removeImage(worldId, ownerKind, detail.id);
              await onChanged();
            }}
          >
            <X size={14} />
          </span>
        ) : null}
      </button>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (file) await send(file);
        }}
      />

      <Dialog.Root open={open && canManage} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.scrim} />
          <Dialog.Content
            className={styles.dialog}
            aria-describedby={undefined}
            onKeyDown={onDialogKeyDown}
          >
            <div className={styles.dialogHead}>
              <Dialog.Title className={styles.dialogTitle}>Immagine e identità</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className={styles.close} aria-label="Chiudi">
                  <X size={18} />
                </button>
              </Dialog.Close>
            </div>

            <div
              className={styles.dialogBody}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={drop}
              data-dragging={dragging ? "true" : undefined}
            >
              <div className={styles.imageColumn} ref={actionsColumn}>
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
                      setRevisions(await imageRevisions(worldId, revisionKind, detail.id))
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
                              await restoreImageRevision(
                                worldId,
                                revisionKind,
                                detail.id,
                                revision.id,
                              );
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
              </div>

              <div className={styles.choiceColumn} ref={choicesColumn}>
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
                    <div className={styles.emojis} data-testid="emoji-grid">
                      {matches.map((entry, index) => (
                        <button
                          key={entry.glyph}
                          type="button"
                          ref={(element) => {
                            emojiButtons.current[index] = element;
                          }}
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
                  {Object.keys(TINT_LABELS).map((tint, index) => (
                    <button
                      key={tint}
                      type="button"
                      ref={(element) => {
                        tintButtons.current[index] = element;
                      }}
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
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
