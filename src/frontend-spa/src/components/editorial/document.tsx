import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { EditorView } from "@codemirror/view";
import { FacePanel } from "./image-panel";
import { Crumbs, type Crumb } from "./masthead";
import { Docbar } from "./docbar";
import { Links } from "./links";
import { ShortcutsSheet } from "./shortcuts-sheet";
import { TracksPanel, type TracksConfig } from "./Tracks";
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

/** The document page shared by the six kinds: docbar, identity column and its
 * play tracks, the text column with in-place writing, the citations.
 *
 * Two levels per block: *selected* (a frame, the text rendered) and *writing*
 * (the editor open at the caret). `Enter` opens, `Esc` closes and then leaves
 * the mode, arrows walk the page's structure. */

// Any content document detail: name/title/version + owner. The kinds share the
// schema surface (Character|Npc|Place|Session|Story|Page response).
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

/** The blocks the keyboard walks. The text column is a vertical chain; the
 * identity column holds the face and, below it, the tracks. */
type Block = "name" | "title" | "body" | "face" | "tracks";
const TEXT_CHAIN: Block[] = ["name", "title", "body"];

export function DocumentPage(props: DocumentPageProps) {
  const document_ = useQuery({ queryKey: props.documentKey, queryFn: props.load, retry: false });
  if (document_.isPending) return <BootScreen />;
  if (document_.isError) throw document_.error;
  return <DocumentSurface {...props} detail={document_.data.detail} render={document_.data.render} />;
}

function DocumentSurface({
  kindLabel,
  groupPath,
  documentKey,
  api,
  identity,
  tracks,
  detail,
  render,
}: DocumentPageProps & { detail: DocumentDetail; render: CharacterRender }) {
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const { user } = useSessionStatus();
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState<Block | null>(null);
  const [writing, setWriting] = useState<Block | null>(null);
  const [faceOpen, setFaceOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<"remove" | null>(null);

  const refs = useRef<Partial<Record<Block, HTMLElement | null>>>({});
  const lastTextBlock = useRef<Block>("body");

  const canManage =
    (detail.owner?.id && user?.id === detail.owner.id) ||
    payload?.context.role === "Master";
  const interactive = Boolean(canManage) && !detail.locked;
  const world = payload?.context;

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

  const copyLink = () => {
    const url = window.location.href;
    void navigator.clipboard
      ?.writeText(url)
      .then(() => setNotice("Link copiato"))
      .catch(() => setNotice(url));
    window.setTimeout(() => setNotice(null), 2200);
  };

  const enterEdit = useCallback(() => {
    setEditMode(true);
    setSelected("name");
    setWriting(null);
  }, []);

  const leaveEdit = useCallback(() => {
    setEditMode(false);
    setSelected(null);
    setWriting(null);
  }, []);

  const toggleEdit = useCallback(() => {
    if (editMode) leaveEdit();
    else enterEdit();
  }, [editMode, enterEdit, leaveEdit]);

  // The selected block takes the focus, so the next key reaches the page's
  // handler instead of the browser's default.
  useEffect(() => {
    if (editMode && selected && !writing) refs.current[selected]?.focus();
  }, [editMode, selected, writing]);

  useEffect(() => {
    if (!editMode) {
      setSelected(null);
      setWriting(null);
    }
  }, [editMode]);

  // Closing the panel returns the keyboard to the face it came from.
  const faceWasOpen = useRef(false);
  useEffect(() => {
    if (faceOpen) faceWasOpen.current = true;
    else if (faceWasOpen.current) {
      faceWasOpen.current = false;
      refs.current.face?.focus();
    }
  }, [faceOpen]);

  const select = (block: Block) => {
    setWriting(null);
    setSelected(block);
  };

  const startWriting = (block: Block) => {
    setSelected(block);
    setWriting(block);
  };

  // The page's shape as two chains: the text column downwards, and the
  // identity column beside it. The handler uses the same two steps.
  const neighbourOf = (current: Block | null, delta: 1 | -1): Block | null => {
    if (!current) return current;
    if (TEXT_CHAIN.includes(current)) {
      const index = TEXT_CHAIN.indexOf(current);
      return TEXT_CHAIN[Math.min(Math.max(index + delta, 0), TEXT_CHAIN.length - 1)];
    }
    if (current === "face" && delta === 1) return tracks ? "tracks" : "face";
    if (current === "tracks" && delta === -1) return "face";
    return current;
  };

  const acrossColumns = (current: Block | null, delta: 1 | -1): Block | null => {
    if (!current) return current;
    if (TEXT_CHAIN.includes(current)) {
      if (delta === -1 && identity !== "none") {
        lastTextBlock.current = current;
        return "face";
      }
      return current;
    }
    if (current === "face" && delta === 1) return lastTextBlock.current;
    return current;
  };

  // Every key the page answers to lives here, on the window: an editor, a
  // button or the page itself can hold the focus and the contract is the same.
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      // A panel owns the keyboard while it is open: the page behind must not
      // move under the reader's arrows.
      if (faceOpen || sheetOpen) return;
      if (confirm) {
        if (event.key === "Escape") {
          event.preventDefault();
          setConfirm(null);
        }
        return;
      }
      const target = event.target as HTMLElement | null;
      const typing = Boolean(
        target?.closest("input, textarea, select, [contenteditable='true'], .cm-content"),
      );
      const arrow = event.key === "ArrowDown" || event.key === "ArrowUp";

      if (typing) {
        if (event.key === "Escape") {
          event.preventDefault();
          if (writing) setWriting(null);
          else if (editMode) leaveEdit();
        } else if (arrow && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          setWriting(null);
          setSelected((current) => neighbourOf(current, event.key === "ArrowDown" ? 1 : -1));
        } else if (event.key === "Tab" && writing) {
          event.preventDefault();
          setWriting(null);
          setSelected((current) => neighbourOf(current, event.shiftKey ? -1 : 1));
        }
        return;
      }

      if (event.key === "?") {
        event.preventDefault();
        setSheetOpen(true);
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "e" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        toggleEdit();
        return;
      }
      if (key === "p" && canManage) {
        event.preventDefault();
        void publish();
        return;
      }
      if (key === "y") {
        event.preventDefault();
        copyLink();
        return;
      }
      if (event.key === "Backspace" && event.shiftKey && canManage) {
        event.preventDefault();
        setConfirm("remove");
        return;
      }

      if (!editMode || !selected) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setSelected((current) => neighbourOf(current, event.key === "ArrowDown" ? 1 : -1));
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        setSelected((current) => acrossColumns(current, event.key === "ArrowLeft" ? -1 : 1));
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (selected === "face") setFaceOpen(true);
        else if (selected !== "tracks") setWriting(selected);
      } else if (event.key === "Escape") {
        event.preventDefault();
        leaveEdit();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  if (!world) return <BootScreen />;

  const crumbs: Crumb[] = [
    { label: "Mondi", href: "/worlds" },
    { label: world.name, href: `/worlds/${world.id}` },
    { label: `${kindLabel}s`, href: `/worlds/${world.id}/${groupPath}` },
    { label: detail.name },
  ];

  const attach = (block: Block) => (element: HTMLElement | null) => {
    refs.current[block] = element;
  };

  return (
    <main data-editing={editMode ? "true" : undefined} data-testid="document-page">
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
        onEditToggle={toggleEdit}
        onPublishToggle={publish}
        onCopyLink={copyLink}
        onShortcuts={() => setSheetOpen(true)}
        onCancelDraft={async () => setConfirm("remove")}
        onDelete={async () => setConfirm("remove")}
        extraCommand={
          identity === "shape" && api.markCurrentPlace && api.isCurrentPlace !== undefined ? (
            <button
              type="button"
              className="docbarCommand"
              onClick={async () => {
                if (api.isCurrentPlace) await api.clearCurrentPlace?.();
                else await api.markCurrentPlace?.();
                await queryClient.invalidateQueries({ queryKey: ["world", world.id, "overview"] });
              }}
            >
              ◎ {api.isCurrentPlace ? "Rimuovi da scena" : "Imposta scena corrente"}
            </button>
          ) : undefined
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
      {notice ? (
        <p className="eyebrow" role="status" data-testid="document-notice">
          {notice}
        </p>
      ) : null}

      <div className="documentSized" data-editing={editMode ? "true" : undefined}>
        <div className="documentLayout">
          {identity !== "none" || tracks ? (
            <div className="documentFaceColumn">
              {identity !== "none" ? (
                <FacePanel
                  detail={detail}
                  kind={identity}
                  canManage={interactive}
                  worldId={world.id}
                  selected={editMode && selected === "face"}
                  open={faceOpen}
                  onOpenChange={setFaceOpen}
                  onFocus={attach("face")}
                  onSelect={() => select("face")}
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
                  canManage={interactive}
                  editable={editMode && interactive}
                  selected={editMode && selected === "tracks"}
                  onFocus={attach("tracks")}
                  onSelect={() => select("tracks")}
                  onLeave={(direction) => {
                    if (direction === -1) select("face");
                  }}
                />
              ) : null}
            </div>
          ) : null}
          <div className="documentId">
            <IdentityField
              label="Nome"
              displayClass="display"
              value={detail.name}
              writing={writing === "name"}
              selected={editMode && selected === "name"}
              interactive={editMode && interactive}
              onFocus={attach("name")}
              onSelect={() => select("name")}
              onStartWriting={() => startWriting("name")}
              onClose={() => setWriting(null)}
              onSave={(value) => save({ name: value.trim() })}
              typography="display"
            />
            <IdentityField
              label="Titolo"
              displayClass="display-sm"
              value={detail.title ?? ""}
              writing={writing === "title"}
              selected={editMode && selected === "title"}
              interactive={editMode && interactive}
              onFocus={attach("title")}
              onSelect={() => select("title")}
              onStartWriting={() => startWriting("title")}
              onClose={() => setWriting(null)}
              onSave={(value) => save({ title: value || null })}
              typography="subtitle"
            />
            <div className="documentPage">
              <BodyEditor
                value={detail.body}
                html={render.bodyHtml}
                writing={writing === "body"}
                selected={editMode && selected === "body"}
                interactive={editMode && interactive}
                onFocus={attach("body")}
                onSelect={() => select("body")}
                onStartWriting={() => startWriting("body")}
                onClose={() => setWriting(null)}
                onSave={async (text) => {
                  // The body autosaves: no explicit save anywhere.
                  await save({ body: text });
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <Links groups={render.links} kindLabels={KIND_LABELS} />
      <ShortcutsSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </main>
  );
}

/** One identity field: rendered at rest, an editor in place while writing. The
 * editor keeps the role's typography and the block's geometry, so the text
 * does not move when it opens. */
export function IdentityField({
  label,
  displayClass,
  value,
  writing,
  selected,
  interactive,
  onFocus,
  onSelect,
  onStartWriting,
  onClose,
  onSave,
  typography,
}: {
  label: string;
  displayClass: string;
  value: string;
  writing: boolean;
  selected: boolean;
  interactive: boolean;
  onFocus: (element: HTMLElement | null) => void;
  onSelect: () => void;
  onStartWriting: () => void;
  onClose: () => void;
  onSave: (value: string) => Promise<void>;
  typography?: "display" | "subtitle";
}) {
  return (
    <div>
      <span className="eyebrow">{label}</span>
      {writing ? (
        <input
          className={`editableBlock editableBlockActive ${displayClass} ${
            typography === "subtitle" ? "docSubtitle" : ""
          }`}
          defaultValue={value}
          data-testid={`${label}-input`}
          ref={onFocus}
          autoFocus
          onBlur={async (event) => {
            const next = event.currentTarget.value;
            onClose();
            if (next !== value) await onSave(next);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") (event.target as HTMLInputElement).blur();
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              onClose();
            }
          }}
        />
      ) : (
        <div
          data-testid={`field-${label.toLowerCase()}`}
          className={`editableBlock ${selected ? "editableBlockSelected" : ""} ${displayClass} ${
            typography === "subtitle" ? "docSubtitle" : ""
          }`}
          data-empty-label={value ? undefined : "—"}
          tabIndex={-1}
          ref={onFocus}
          onPointerDown={
            interactive
              ? (event) => {
                  event.preventDefault();
                  if (selected) onStartWriting();
                  else onSelect();
                }
              : undefined
          }
          style={{ cursor: interactive ? "text" : "inherit" }}
        >
          {value || ""}
        </div>
      )}
    </div>
  );
}

/** The body block: the rendered prose at rest, the editor while writing. */
function BodyEditor({
  value,
  html,
  writing,
  selected,
  interactive,
  onFocus,
  onSelect,
  onStartWriting,
  onClose,
  onSave,
}: {
  value: string;
  html: string;
  writing: boolean;
  selected: boolean;
  interactive: boolean;
  onFocus: (element: HTMLElement | null) => void;
  onSelect: () => void;
  onStartWriting: () => void;
  onClose: () => void;
  onSave: (text: string) => Promise<void>;
}) {
  return (
    <div>
      <span className="eyebrow">Descrizione</span>
      {writing ? (
        <BodyEditorPanel initial={value} onSave={onSave} onCancel={onClose} />
      ) : (
        <div
          className={`prose editableBlock ${selected ? "editableBlockSelected" : ""}`}
          data-testid="field-descrizione"
          data-empty-label={interactive ? "Aggiungi una descrizione…" : undefined}
          tabIndex={-1}
          ref={onFocus}
          onPointerDown={
            interactive
              ? (event) => {
                  event.preventDefault();
                  if (selected) onStartWriting();
                  else onSelect();
                }
              : undefined
          }
          style={{ cursor: interactive ? "text" : "inherit" }}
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
    "&": { backgroundColor: "transparent", color: "var(--ink)", width: "100%" },
    ".cm-scroller": { fontFamily: "var(--serif)", lineHeight: "1.68", width: "100%" },
    ".cm-content": {
      fontFamily: "var(--serif)",
      fontSize: "1.16rem",
      padding: "0",
      width: "100%",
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
        if (wrapperEvent.key === "Escape") {
          wrapperEvent.preventDefault();
          wrapperEvent.stopPropagation();
          onCancel();
        }
      }}
    >
      <CodeMirror
        value={text}
        autoFocus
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
      <span className="eyebrow" style={{ position: "absolute", right: "0.2rem", top: "-1.1rem" }}>
        {busy ? "salvataggio…" : ""}
      </span>
    </div>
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
          className="docbarConfirm"
          onClick={() => void onConfirm()}
          data-testid="confirm-delete"
          autoFocus
        >
          {confirmLabel}
        </button>
        <button type="button" className="docbarCancel" onClick={onCancel}>
          Annulla
        </button>
      </div>
    </div>
  );
}
