import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { useState } from "react";
import { Crumbs, type Crumb } from "../../components/editorial/masthead";
import { Docbar } from "../../components/editorial/docbar";
import { Face } from "../../components/editorial/face";
import { Links } from "../../components/editorial/links";
import {
  deleteCharacter,
  getCharacterDetail,
  toggleDocument,
  updateCharacter,
} from "../../lib/characters";
import { useWorldPayload } from "../../routes/world-scope";
import { useSessionStatus } from "../../lib/session";

/** The KIND_LABELS of the backlink groups, ported names from
 * content/constants (only the kinds that can appear as backlinks). */
const KIND_LABELS: Record<string, string> = {
  character: "Personaggio",
  npc: "NPC",
  place: "Luogo",
  session: "Sessione",
  story: "Storia",
  page: "Pagina",
};

/** The character document: docbar, face and identity beside the prose, with
 * the backlinks aside. Name/title/summary edit in place with autosave; the
 * body editing is E2 (CodeMirror); the image editor is E3 — the face renders
 * as the read surface for now. Ported from pages/characters/CharacterDetail. */
export function CharacterDetailPage() {
  const { worldId = "", characterId = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const { user } = useSessionStatus();
  const [editing, setEditing] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const document = useQuery({
    queryKey: ["world", worldId, "characters", characterId],
    queryFn: () => getCharacterDetail(worldId, characterId),
    retry: false,
  });
  if (document.isPending) return null;
  if (document.isError) throw document.error;

  const { detail, render } = document.data as typeof document.data & {
    detail: { ownerId?: string; owner: { name: string; email: string; id?: string } };
  };
  // Master or the document's own author.
  const canManage =
    (detail.owner?.id && user?.id === detail.owner.id) ||
    payload?.context.role === "Master";
  const crumbs: Crumb[] = [
    { label: "Mondi", href: "/worlds" },
    { label: payload?.context.name ?? "", href: `/worlds/${worldId}` },
    { label: "Personaggi", href: `/worlds/${worldId}/characters` },
    { label: detail.name },
  ];

  const save = async (
    fields: { name?: string; title?: string | null; short_description?: string },
  ) => {
    setSaveError(null);
    try {
      const updated = await updateCharacter(worldId, characterId, fields, detail.version);
      queryClient.setQueryData<
        Awaited<ReturnType<typeof getCharacterDetail>>
      >(["world", worldId, "characters", characterId], (current) =>
        current ? { ...current, detail: updated } : current,
      );
      // The rendered prose is stale after a summary write: refresh it quietly.
      await queryClient.invalidateQueries({
        queryKey: ["world", worldId, "characters", characterId],
      });
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Errore inatteso");
    }
  };

  return (
    <main>
      <Crumbs items={crumbs} />
      <Docbar
        eyebrow="Personaggio"
        isDraft={detail.isDraft}
        locked={detail.locked}
        canManage={canManage}
        ownerLabel={`Giocato da ${detail.owner.name}`}
        onLockToggle={async () => {
          await toggleDocument(worldId, characterId, "locked", !detail.locked);
          await queryClient.invalidateQueries({
            queryKey: ["world", worldId, "characters", characterId],
          });
        }}
        onPublishToggle={async () => {
          await toggleDocument(worldId, characterId, "is_draft", !detail.isDraft);
          await queryClient.invalidateQueries({
            queryKey: ["world", worldId, "characters", characterId],
          });
        }}
        onCancelDraft={async () => {
          await deleteCharacter(worldId, characterId);
          navigate(`/worlds/${worldId}/characters`);
        }}
        onDelete={async () => {
          await deleteCharacter(worldId, characterId);
          navigate(`/worlds/${worldId}/characters`);
        }}
      />
      {saveError ? <p className="emptyStateDescription" role="alert">{saveError}</p> : null}

      <div className="documentGrid">
        <div>
          <div className="documentSized">
            <div className="documentHead">
              <div className="documentFace">
                <Face tint={detail.tint} animal={detail.animal} imageUrl={detail.imageUrl} />
              </div>
              <div className="documentId">
                {editing === "name" ? (
                  <input
                    className="display-sm"
                    defaultValue={detail.name}
                    autoFocus
                    onBlur={async (event) => {
                      // Capture synchronously: React detaches the event when
                      // the handler returns; an async continuation reads null.
                      const value = event.currentTarget.value.trim();
                      setEditing(null);
                      if (value && value !== detail.name) await save({ name: value });
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") (event.target as HTMLInputElement).blur();
                      if (event.key === "Escape") setEditing(null);
                    }}
                  />
                ) : (
                  <div>
                    <span className="eyebrow">Nome</span>
                    <h1
                      className="display editableBlock"
                      data-testid="field-name"
                      onClick={() => canManage && !detail.locked && setEditing("name")}
                      style={{ cursor: canManage && !detail.locked ? "text" : "inherit" }}
                    >
                      {detail.name}
                    </h1>
                  </div>
                )}
                {editing === "title" ? (
                  <input
                    defaultValue={detail.title ?? ""}
                    autoFocus
                    onBlur={async (event) => {
                      const value = event.currentTarget.value;
                      setEditing(null);
                      if (value !== (detail.title ?? "")) {
                        await save({ title: value || null });
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") (event.target as HTMLInputElement).blur();
                      if (event.key === "Escape") setEditing(null);
                    }}
                  />
                ) : (
                  <div>
                    <span className="eyebrow">Titolo</span>
                    <p
                      className="display-sm editableBlock"
                      data-testid="field-title"
                      onClick={() => canManage && !detail.locked && setEditing("title")}
                      style={{ cursor: canManage && !detail.locked ? "text" : "inherit" }}
                    >
                      {detail.title || ""}
                    </p>
                  </div>
                )}
                <div>
                  <span className="eyebrow">Sintesi</span>
                  {editing === "summary" ? (
                    <textarea
                      defaultValue={detail.shortDescription}
                      autoFocus
                      onBlur={async (event) => {
                        const value = event.currentTarget.value;
                        setEditing(null);
                        if (value !== detail.shortDescription) {
                          await save({ short_description: value });
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                          (event.target as HTMLTextAreaElement).blur();
                        }
                        if (event.key === "Escape") setEditing(null);
                      }}
                    />
                  ) : (
                    <div
                      className="prose editableBlock"
                      data-testid="field-summary"
                      data-empty-label="Aggiungi una sintesi…"
                      onClick={() => canManage && !detail.locked && setEditing("summary")}
                      style={{ cursor: canManage && !detail.locked ? "text" : "inherit" }}
                      dangerouslySetInnerHTML={
                        render.short_html
                          ? { __html: render.short_html }
                          : undefined
                      }
                    >

                    </div>
                  )}
                </div>
                <div className="documentPage">
                  <span className="eyebrow">Descrizione</span>
                  <div
                    className="prose"
                    dangerouslySetInnerHTML={{ __html: render.body_html }}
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
