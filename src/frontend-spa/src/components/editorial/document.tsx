import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { EditorView } from "@codemirror/view";
import { TracksPanel, type TracksConfig } from "./Tracks";
import { IconButton } from "../ui/icon-button";
import { FacePanel } from "./image-panel";
import { Crumbs, type Crumb } from "./masthead";
import { Docbar } from "./docbar";
import { Links } from "./links";
import { type CharacterDetail } from "../../lib/characters";
import type { CharacterRender } from "../../lib/characters";

export type { CharacterRender };
import { useWorldPayload } from "../../routes/world-scope";
import { useSessionStatus } from "../../lib/session";
import { BootScreen } from "../../routes/boot";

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
  /** Last write wins: the document is patched with the fields the writer
   * touched, without an optimistic precondition. */
  update: (fields: Record<string, unknown>) => Promise<Detail>;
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
  /** The kind's play tracks: the rows and their API. Characters show three,
   * NPC four; the panel is the same control. */
  tracks?: TracksConfig;
};

export function DocumentPage({
  kindLabel,
  groupPath,
  documentKey,
  load,
  api,
  identity,
  tracks,
}: DocumentPageProps) {
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const { user } = useSessionStatus();
  const [editing, setEditing] = useState<string | null>(null);
  // The document's edit mode: readonly at rest, the pencil opens it. The
  // active block carries the red bar; every change autosaves.
  const [editMode, setEditMode] = useState(false);
  const [bodyEditing, setBodyEditing] = useState(false);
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
      const updated = await api.update(fields);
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

  const publish = async () => {
    await api.toggle("is_draft", !detail.isDraft);
    await queryClient.invalidateQueries({ queryKey: documentKey });
  };

  const crumbs: Crumb[] = [
    { label: "Mondi", href: "/worlds" },
    { label: world.name, href: `/worlds/${world.id}` },
    { label: `${kindLabel}s`, href: `/worlds/${world.id}/${groupPath}` },
    { label: detail.name },
  ];

  return (
    <main data-editing={editMode ? "true" : undefined}>
      <Crumbs items={crumbs} />
      <Docbar
        eyebrow={kindLabel}
        isDraft={detail.isDraft}
        canManage={Boolean(canManage)}
        ownerLabel={
          identity === "shape"
            ? "Luogo del Master"
            : kindLabel === "NPC"
              ? "NPC del Master"
              : `Giocato da ${detail.owner?.name ?? "il Master"}`
        }
        badge={api.isCurrentPlace ? "Scena corrente" : null}
        editMode={editMode}
        onEditToggle={() => {
          // The pencil is a mode, not a focus: which block is written is
          // decided by clicking it.
          setEditMode((was) => !was);
          setEditing(null);
        }}
        onPublishToggle={publish}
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

      <div className="documentSized">
        <div className="documentLayout">
          {identity !== "none" || tracks ? (
            <div className="documentFaceColumn">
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
              {tracks ? (
                <TracksPanel
                  config={tracks}
                  documentKey={documentKey}
                  canManage={Boolean(canManage) && !detail.locked}
                  editable={editMode && Boolean(canManage) && !detail.locked}
                />
              ) : null}
            </div>
          ) : null}
          <div className="documentId">
            <IdentityField
              label="Nome"
              displayClass="display"
              value={detail.name}
              editing={editing === "name"}
              onEdit={() => setEditing("name")}
              onClose={() => setEditing(null)}
              onSave={(value) => save({ name: value.trim() })}
              canManage={editMode && Boolean(canManage) && !detail.locked}
              typography="display"
            />
            <IdentityField
              label="Titolo"
              displayClass="display-sm"
              value={detail.title ?? ""}
              editing={editing === "title"}
              onEdit={() => setEditing("title")}
              onClose={() => setEditing(null)}
              onSave={(value) => save({ title: value || null })}
              canManage={editMode && Boolean(canManage) && !detail.locked}
              typography="subtitle"
            />
              <div className="documentPage">
              <BodyEditor
                value={detail.body}
                html={render.bodyHtml}
                editing={bodyEditing}
                canManage={Boolean(canManage) && !detail.locked}
                onEdit={() => setBodyEditing(true)}
                onSave={async (text) => {
                  // The body autosaves: no explicit save anywhere.
                  await save({ body: text });
                }}
                onCancel={() => setBodyEditing(false)}
              />
            </div>
          </div>
        </div>
      </div>
      <Links groups={render.links} kindLabels={KIND_LABELS} />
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
  typography,
}: {
  label: string;
  displayClass: string;
  value: string;
  editing: boolean;
  onEdit: () => void;
  onClose: () => void;
  onSave: (value: string) => Promise<void>;
  canManage: boolean;
  typography?: "display" | "subtitle";
}) {
  return (
    <div>
      <span className="eyebrow">{label}</span>
      {editing ? (
        <input
          className={`editableBlock editableBlockActive ${displayClass}`}
          defaultValue={value}
          data-testid={`${label}-input`}
          autoFocus
          onBlur={async (event) => {
            const next = event.currentTarget.value;
            onClose();
            if (next !== value) await onSave(next);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") (event.target as HTMLInputElement).blur();
            if (event.key === "Escape") onClose();
          }}
        />
      ) : (
        <div
          data-testid={`field-${label.toLowerCase()}`}
          className={`editableBlock ${displayClass} ${typography === "subtitle" ? "docSubtitle" : ""}`}
          data-empty-label={value ? undefined : "—"}
          onPointerDown={
            canManage && !editing
              ? (event) => {
                  event.preventDefault();
                  onEdit();
                }
              : undefined
          }
          style={{ cursor: canManage && !editing ? "text" : "inherit" }}
        >
          {value || ""}
        </div>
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
  onSave,
  onCancel,
}: {
  value: string;
  html: string;
  editing: boolean;
  canManage: boolean;
  onEdit: () => void;
  onSave: (text: string) => Promise<void>;
  onCancel: () => void;
}) {
  return (
    <div>
      <span className="eyebrow">Descrizione</span>
      {editing ? (
        <BodyEditorPanel initial={value} onSave={onSave} onCancel={onCancel} />
      ) : (
        <div
          className="prose editableBlock"
          data-empty-label="Aggiungi una descrizione…"
          onPointerDown={
            canManage
              ? (event) => {
                  event.preventDefault();
                  onEdit();
                }
              : undefined
          }
          style={{ cursor: canManage ? "text" : "inherit" }}
          dangerouslySetInnerHTML={html ? { __html: html } : undefined}
        />
      )}
    </div>
  );
}

/** The editor is the page: paper, the prose face and the prose rhythm, with no
 * gutter, no active-line tint and no box. Only the caret and the red rule mark
 * that it is being written. */
const paperTheme = EditorView.theme(
  {
    "&": { backgroundColor: "transparent", color: "var(--ink)" },
    ".cm-scroller": { fontFamily: "var(--serif)", lineHeight: "1.68" },
    ".cm-content": {
      fontFamily: "var(--serif)",
      fontSize: "1.16rem",
      padding: "0",
      caretColor: "var(--ink)",
    },
    ".cm-line": { padding: "0" },
    ".cm-activeLine": { backgroundColor: "transparent" },
    ".cm-cursor": { borderLeftColor: "var(--ink)" },
    "&.cm-focused": { outline: "none" },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection":
      { backgroundColor: "color-mix(in srgb, var(--vermilion) 18%, transparent)" },
  },
  { dark: false },
);

function BodyEditorPanel({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (text: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  const autosave = (next: string) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      setBusy(true);
      try {
        await onSave(next);
      } finally {
        setBusy(false);
      }
    }, 700);
  };

  return (
    <div
      className="editableBlock editableBlockActive prose"
      data-busy={busy ? "true" : undefined}
      style={{ position: "relative" }}
      onKeyDown={(wrapperEvent) => {
        if (wrapperEvent.key === "Escape") onCancel();
      }}
    >
      <CodeMirror
        value={text}
        minHeight="12rem"
        extensions={[markdown()]}
        theme={paperTheme}
        basicSetup={{
          lineNumbers: false,
          foldGutter: false,
          highlightActiveLine: false,
          highlightActiveLineGutter: false,
          highlightSelectionMatches: false,
          drawSelection: false,
          bracketMatching: false,
          autocompletion: false,
        }}
        onChange={(next) => {
          setText(next);
          autosave(next);
        }}
      />
      {/* The write needs no buttons: the block keeps its red rule while it is
          the one being written, and Esc leaves the writing. */}
      <span className="eyebrow" style={{ position: "absolute", right: "0.2rem", top: "-1.1rem" }}>
        {busy ? "salvataggio…" : ""}
      </span>
    </div>
  );
}
