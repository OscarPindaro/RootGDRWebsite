import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { ShapeMark } from "../ui/mark";
import { Button } from "../ui/button";
import { IconButton } from "../ui/icon-button";
import { Face } from "./face";
import { Crumbs, type Crumb } from "./masthead";
import { Docbar } from "./docbar";
import { Links } from "./links";
import {
  ANIMALS,
  TINT_LABELS,
  SHAPES,
  imageUrl,
  imageRevisions,
  restoreImageRevision,
  uploadImage,
  previewText,
  type CharacterDetail,
  type ImageRevision,
} from "../../lib/characters";
import type { CharacterRender } from "../../lib/characters";

export type { CharacterRender };
import { useWorldPayload } from "../../routes/world-scope";
import { useSessionStatus } from "../../lib/session";
import { BootScreen } from "../../routes/boot";
import styles from "./document.module.css";

export const KIND_LABELS: Record<string, string> = {
  character: "Personaggio",
  npc: "NPC",
  place: "Luogo",
  session: "Sessione",
  story: "Storia",
  page: "Pagina",
};

/** The document page shared by characters, NPC and places (E1–E3): docbar,
 * face column and identity column with in-place editing, the body editor,
 * the backlinks aside. The three pages pass their mutation APIs; the layout
 * and behavior live here once. */

// Any content document detail: name/title/summary/version + owner. The kinds
// share the schema surface (Character|Npc|Place|Session|Story|Page response).
export type DocumentDetail = Omit<CharacterDetail, "owner"> & {
  shape?: string;
  /** The kinds that are not player-owned carry their author instead. */
  owner?: CharacterDetail["owner"] | null;
  createdBy?: CharacterDetail["owner"] | null;
  inWorldDate?: string | null;
  realDate?: string | null;
  slug?: string;
  menuPosition?: number;
};

export type MutationApi = {
  update: (fields: Record<string, unknown>, expectedVersion: number) => Promise<Detail>;
  toggle: (field: "locked" | "is_draft", value: boolean) => Promise<void>;
  remove: () => Promise<void>;
  markCurrentPlace?: () => Promise<void>;
  clearCurrentPlace?: () => Promise<void>;
  isCurrentPlace?: boolean;
};

type Detail = DocumentDetail;

export type DocumentPageProps = {
  kindLabel: string;
  groupPath: string;
  documentKey: unknown[];
  load: () => Promise<{ detail: DocumentDetail; render: CharacterRender }>;
  api: MutationApi;
  identity: "animal" | "shape" | "none";
};

export function DocumentPage({
  kindLabel,
  groupPath,
  documentKey,
  load,
  api,
  identity,
}: DocumentPageProps) {
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const { user } = useSessionStatus();
  const [editing, setEditing] = useState<string | null>(null);
  const [bodyEditing, setBodyEditing] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<"remove" | null>(null);

  const document_ = useQuery({ queryKey: documentKey, queryFn: load, retry: false });
  if (document_.isPending) return <BootScreen />;
  if (document_.isError) throw document_.error;
  const { detail, render } = document_.data;

  const canManage =
    (detail.owner?.id && user?.id === detail.owner.id) ||
    payload?.context.role === "Master";
  const world = payload?.context;

  if (!world) return <BootScreen />;

  const save = async (fields: Record<string, unknown>) => {
    setSaveError(null);
    setSaving(true);
    try {
      const updated = await api.update(fields, detail.version);
      queryClient.setQueryData(documentKey, (current: { detail: Detail } | null) =>
        current ? { ...current, detail: updated } : current,
      );
      await queryClient.invalidateQueries({ queryKey: documentKey });
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Errore inatteso");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (field: "locked" | "is_draft") => {
    const current = field === "locked" ? detail.locked : detail.isDraft;
    await api.toggle(field, !current);
    await queryClient.invalidateQueries({ queryKey: documentKey });
  };

  const crumbs: Crumb[] = [
    { label: "Mondi", href: "/worlds" },
    { label: world.name, href: `/worlds/${world.id}` },
    { label: `${kindLabel}s`, href: `/worlds/${world.id}/${groupPath}` },
    { label: detail.name },
  ];

  return (
    <main>
      <Crumbs items={crumbs} />
      <Docbar
        eyebrow={kindLabel}
        isDraft={detail.isDraft}
        locked={detail.locked}
        canManage={Boolean(canManage)}
        ownerLabel={
          identity === "shape"
            ? "Luogo del Master"
            : kindLabel === "NPC"
              ? "NPC del Master"
              : `Giocato da ${detail.owner?.name ?? "il Master"}`
        }
        badge={api.isCurrentPlace ? "Scena corrente" : null}
        onLockToggle={() => toggle("locked")}
        onPublishToggle={() => toggle("is_draft")}
        onCancelDraft={async () => setConfirm("remove")}
        onDelete={async () => setConfirm("remove")}
        extraCommand={
          identity === "shape" && api.markCurrentPlace && api.isCurrentPlace !== undefined ? (
            <IconButton
              icon={<span style={{ fontSize: 15 }}>◎</span>}
              label={api.isCurrentPlace ? "Rimuovi da scena corrente" : "Imposta scena corrente"}
              variant="secondary"
              onClick={async () => {
                if (api.isCurrentPlace) await api.clearCurrentPlace?.();
                else await api.markCurrentPlace?.();
                await queryClient.invalidateQueries({ queryKey: ["world", world.id, "overview"] });
              }}
            />
          ) : null
        }
      />
      {confirm ? (
        <ConfirmBar
          label={detail.isDraft ? "Annullare la bozza?" : "Eliminare il documento?"}
          description={
            detail.isDraft
              ? "La bozza e il suo testo verranno eliminati."
              : "Il documento verrà eliminato dall'archivio."
          }
          confirmLabel={detail.isDraft ? "Annulla bozza" : "Elimina"}
          onConfirm={async () => {
            setConfirm(null);
            await api.remove();
            queryClient.removeQueries({ queryKey: documentKey });
            window.location.assign(`/worlds/${world.id}/${groupPath}`);
          }}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
      {saveError ? (
        <p className="emptyStateDescription" role="alert">
          {saveError}
        </p>
      ) : null}
      {saving ? (
        <p className="eyebrow" role="status">
          Salvataggio…
        </p>
      ) : null}

      <div className="documentGrid">
        <div>
          <div className="documentSized">
            <div className={identity === "none" ? "documentHead documentHeadPlain" : "documentHead"}>
              {identity !== "none" ? (
                <FacePanel
                  detail={detail}
                  kind={identity}
                  canManage={Boolean(canManage) && !detail.locked}
                  worldId={world.id}
                  onChanged={async () => {
                    await queryClient.invalidateQueries({ queryKey: documentKey });
                  }}
                  onField={save}
                />
              ) : null}
              <div className="documentId">
                <IdentityField
                  label="Nome"
                  displayClass="display"
                  value={detail.name}
                  editing={editing === "name"}
                  onEdit={() => setEditing("name")}
                  onClose={() => setEditing(null)}
                  onSave={async (value) => save({ name: value.trim() })}
                  canManage={Boolean(canManage) && !detail.locked}
                />
                <IdentityField
                  label="Titolo"
                  displayClass="display-sm"
                  value={detail.title ?? ""}
                  editing={editing === "title"}
                  onEdit={() => setEditing("title")}
                  onClose={() => setEditing(null)}
                  onSave={(value) => save({ title: value || null })}
                  canManage={Boolean(canManage) && !detail.locked}
                />
                <EditableProse
                  label="Sintesi"
                  html={render.shortHtml}
                  emptyLabel="Aggiungi una sintesi…"
                  editing={editing === "summary"}
                  onEdit={() => setEditing("summary")}
                  onClose={() => setEditing(null)}
                  onSave={(value) => save({ short_description: value })}
                  canManage={Boolean(canManage) && !detail.locked}
                />
                <div className="documentPage">
                  <BodyEditor
                    value={detail.body}
                    html={previewHtml ?? render.bodyHtml}
                    editing={bodyEditing}
                    canManage={Boolean(canManage) && !detail.locked}
                    onEdit={() => {
                      setBodyEditing(true);
                      setPreviewHtml(null);
                    }}
                    onResult={() => {
                      setBodyEditing(false);
                      setPreviewHtml(null);
                      void queryClient.invalidateQueries({ queryKey: documentKey });
                    }}
                    onPreview={async (text) => setPreviewHtml(await previewText(world.id, text))}
                    onSave={async (text) => {
                      // Autosave keeps the editor open; closing is the
                      // explicit Ctrl+Enter/Esc/"Mostra il risultato".
                      await save({ body: text });
                    }}
                    onCancel={() => {
                      setBodyEditing(false);
                      setPreviewHtml(null);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
        {Object.keys(render.links).length > 0 ? (
          <aside aria-label="Materiale collegato">
            <Links groups={render.links} kindLabels={KIND_LABELS} />
          </aside>
        ) : null}
      </div>
    </main>
  );
}

function ConfirmBar({
  label,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  label: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}) {
  return (
    <div
      className="docbar"
      style={{ borderBottomColor: "var(--status-danger)" }}
      role="alertdialog"
      aria-label={label}
    >
      <div className="docbarStatus">
        <strong>{label}</strong>
        <span className="emptyStateDescription">{description}</span>
      </div>
      <div className="docbarCommands">
        <button
          type="button"
          onClick={() => void onConfirm()}
          style={{
            border: "var(--rule-ink)",
            borderRadius: "var(--radius)",
            background: "var(--clr-accent)",
            color: "var(--clr-text-on-accent)",
            padding: "0 var(--sp-3)",
            height: "2.25rem",
            cursor: "pointer",
            font: "inherit",
            fontWeight: "var(--weight-medium)",
          }}
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          style={{
            border: "var(--rule)",
            borderRadius: "var(--radius)",
            background: "transparent",
            color: "var(--clr-text)",
            padding: "0 var(--sp-3)",
            height: "2.25rem",
            cursor: "pointer",
            font: "inherit",
          }}
        >
          Annulla
        </button>
      </div>
    </div>
  );
}

/** One identity field edited in place. */
export function IdentityField({
  label,
  displayClass,
  value,
  editing,
  onEdit,
  onClose,
  onSave,
  canManage,
}: {
  label: string;
  displayClass: string;
  value: string;
  editing: boolean;
  onEdit: () => void;
  onClose: () => void;
  onSave: (value: string) => Promise<void>;
  canManage: boolean;
}) {
  return (
    <div>
      <span className="eyebrow">{label}</span>
      {editing ? (
        <input
          className="editableBlock"
          defaultValue={value}
          autoFocus
          onBlur={async (event) => {
            const next = event.currentTarget.value;
            onClose();
            if (next !== value) await onSave(next);
          }}
          onKeyDown={async (event) => {
            if (event.key === "Enter") (event.target as HTMLInputElement).blur();
            if (event.key === "Escape") onClose();
          }}
        />
      ) : (
        <div
          className={`editableBlock ${displayClass}`}
          data-empty-label={value ? undefined : "—"}
          onClick={canManage && !editing ? onEdit : undefined}
          style={{ cursor: canManage && !editing ? "text" : "inherit" }}
        >
          {value}
        </div>
      )}
    </div>
  );
}

/** A prose block that opens a plain editor in place; the empty block keeps
 * its click target with the drawn copy. */
export function EditableProse({
  label,
  html,
  emptyLabel,
  editing,
  onEdit,
  onClose,
  onSave,
  canManage,
}: {
  label: string;
  html: string;
  emptyLabel: string;
  editing: boolean;
  onEdit: () => void;
  onClose: () => void;
  onSave: (value: string) => Promise<void>;
  canManage: boolean;
}) {
  return (
    <div>
      <span className="eyebrow">{label}</span>
      {editing ? (
        <textarea
          className="editableBlock"
          autoFocus
          rows={3}
          onBlur={async (event) => {
            const value = event.currentTarget.value;
            onClose();
            await onSave(value);
          }}
          onKeyDown={async (event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              (event.target as HTMLTextAreaElement).blur();
            }
            if (event.key === "Escape") onClose();
          }}
        />
      ) : (
        <div
          className="prose editableBlock"
          data-empty-label={emptyLabel}
          onClick={canManage ? onEdit : undefined}
          style={{ cursor: canManage ? "text" : "inherit" }}
          dangerouslySetInnerHTML={html ? { __html: html } : undefined}
        />
      )}
    </div>
  );
}

/** The body block: read view and the editor with the debounced autosave and
 * the local recovery copy. */
function BodyEditor({
  value,
  html,
  editing,
  canManage,
  onEdit,
  onResult,
  onPreview,
  onSave,
  onCancel,
}: {
  value: string;
  html: string;
  editing: boolean;
  canManage: boolean;
  onEdit: () => void;
  onResult: () => void;
  onPreview: (text: string) => Promise<void>;
  onSave: (text: string) => Promise<void>;
  onCancel: () => void;
}) {
  onResult;
  return (
    <div>
      <span className="eyebrow">Descrizione</span>
      {editing ? (
        <BodyEditorPanel
          initial={value}
          onSave={onSave}
          onCancel={onCancel}
          onPreview={onPreview}
          onResult={onResult}
        />
      ) : (
        <div
          className="prose editableBlock"
          data-empty-label="Aggiungi una descrizione…"
          onClick={canManage ? onEdit : undefined}
          style={{ cursor: canManage ? "text" : "inherit" }}
          dangerouslySetInnerHTML={html ? { __html: html } : undefined}
        />
      )}
    </div>
  );
}

function BodyEditorPanel({
  initial,
  onSave,
  onCancel,
  onPreview,
  onResult,
}: {
  initial: string;
  onSave: (text: string) => Promise<void>;
  onCancel: () => void;
  onPreview: (text: string) => Promise<void>;
  onResult: () => void;
}) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);

  const saveAndClose = async () => {
    setBusy(true);
    try {
      await onSave(text);
      onResult();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="body-editor"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <CodeMirror
        value={text}
        height="18rem"
        extensions={[markdown()]
        }
        basicSetup={{ lineNumbers: false }}
        theme="light"
        onChange={(next) => setText(next)}
      />
      <div className="docbarCommands" style={{ marginTop: "0.5rem" }}>
        <Button variant="secondary" size="sm" busy={busy} onClick={() => void saveAndClose()}>
          Salva e chiudi
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={async () => {
            await onPreview(text);
          }}
        >
          Mostra il risultato
        </Button>
        <span className="eyebrow">Ctrl/⌘+Invio: salva e chiudi · Esc: esci senza salvare</span>
      </div>
    </div>
  );
}

/** The face column: identity image, its upload, the animal/shape grid, the
 * tint strip, the revision history. */
function FacePanel({
  detail,
  kind,
  canManage,
  worldId,
  onChanged,
  onField,
}: {
  detail: Detail;
  kind: "animal" | "shape";
  canManage: boolean;
  worldId: string;
  onChanged: () => Promise<void> | void;
  onField: (fields: Record<string, unknown>) => Promise<void>;
}) {
  const [revisions, setRevisions] = useState<ImageRevision[] | null>(null);
  const [open, setOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const isPlace = kind === "shape";
  const ownerKind = isPlace ? "places" : "characters";
  const currentImage = imageUrl(worldId, ownerKind, detail.id);

  return (
    <div style={{ minWidth: 0 }}>
      <div
        className="documentFace"
        data-testid="document-face"
        onClick={() => canManage && fileInput.current?.click()}
        style={{ cursor: canManage ? "pointer" : "inherit", marginBottom: "0.6rem" }}
      >
        <Face
          tint={detail.tint}
          animal={isPlace ? undefined : detail.animal}
          shape={isPlace ? (detail as unknown as { shape: string }).shape : undefined}
          imageUrl={detail.imageUrl ?? currentImage}
        />
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          await uploadImage(worldId, ownerKind, detail.id, file);
          await onChanged();
        }}
      />
      {canManage ? (
        <>
          {isPlace ? (
            <div>
              <span className="eyebrow" style={{ display: "block", margin: "0.4rem 0 0.3rem" }}>
                Forma
              </span>
              <div className="grid grid-cols-6 gap-1">
                {SHAPES.map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    className={styles.faceOption}
                    style={
                      shape === (detail as unknown as { shape: string }).shape
                        ? { borderColor: "var(--ink)", background: "var(--paper-deep)" }
                        : undefined
                    }
                    onClick={async () => {
                      await onField({ shape });
                      await onChanged();
                    }}
                  >
                    <ShapeMark shape={shape} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <span className="eyebrow" style={{ display: "block", margin: "0.4rem 0 0.3rem" }}>
                Animale
              </span>
              <div className="grid grid-cols-4 gap-1">
                {ANIMALS.map((animal) => (
                  <button
                    key={animal}
                    type="button"
                    className={styles.faceOption}
                    style={
                      animal === detail.animal
                        ? { borderColor: "var(--ink)", background: "var(--paper-deep)" }
                        : undefined
                    }
                    onClick={async () => {
                      await onField({ animal });
                      await onChanged();
                    }}
                  >
                    {animal}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <span className="eyebrow" style={{ display: "block", margin: "0.4rem 0 0.3rem" }}>
              Tinta della scheda
            </span>
            <div className="grid grid-cols-4 gap-1">
              {Object.keys(TINT_LABELS).map((tint) => (
                <button
                  key={tint}
                  type="button"
                  className={styles.faceSwatch}
                  aria-label={TINT_LABELS[tint]}
                  aria-pressed={tint === detail.tint}
                  style={{
                    background: `var(--${tint})`,
                    outline: tint === detail.tint ? "2px solid var(--ink)" : undefined,
                  }}
                  onClick={async () => {
                    await onField({ tint });
                    await onChanged();
                  }}
                />
              ))}
            </div>
          </div>
          <div className="docbarCommands" style={{ marginTop: "0.6rem" }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                if (!revisions) setRevisions(await imageRevisions(worldId, ownerKind, detail.id));
                setOpen((was) => !was);
              }}
            >
              Cronologia immagini
            </Button>
          </div>
          {open && revisions ? (
            <div>
              {revisions.length === 0 ? (
                <span className="eyebrow">Nessuna revisione</span>
              ) : (
                revisions.map((revision) => (
                  <button
                    key={revision.id}
                    type="button"
                    className="linksItem"
                    onClick={async () => {
                      await restoreImageRevision(worldId, ownerKind, detail.id, revision.id);
                      await onChanged();
                    }}
                  >
                    <span className="linksDot" /> {revision.filename}
                  </button>
                ))
              )}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
