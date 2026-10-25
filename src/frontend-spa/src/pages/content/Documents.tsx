
import { useParams } from "react-router";
import { DocumentPage, type MutationApi } from "../../components/editorial/document";
import {
  deleteDocument,
  getSessionDetail,
  getStoryDetail,
  getPageDetail,
  toggleInUrl,
  updateDocument,
} from "../../lib/content";
import type { CharacterRender, DocumentDetail } from "../../components/editorial/document";

/** The session/story/page documents: the shared document surface, with
 * identity "none" (no face column) and the same in-place editing contract. */
export function SessionDocumentPage() {
  const { worldId = "", sessionId = "" } = useParams();
  const api: MutationApi = {
    update: async (fields, expectedVersion) =>
      updateDocument(
        `/api/worlds/${worldId}/sessions/${sessionId}`,
        fields,
        expectedVersion,
      ),
    toggle: (field, value) => toggleInUrl(`/worlds/${worldId}/sessions/${sessionId}`, field, value),
    remove: () => deleteDocument(`/api/worlds/${worldId}/sessions/${sessionId}`),
  };
  return (
    <DocumentPage
      kindLabel="Sessione"
      groupPath="sessions"
      documentKey={["world", worldId, "sessions", sessionId]}
      load={async () => ({
        detail: (await getSessionDetail(worldId, sessionId)) as unknown as DocumentDetail,
        render: (await (await fetch(`/api/worlds/${worldId}/sessions/${sessionId}/render`)).json()) as CharacterRender,
      })}
      api={api}
      identity="none"
    />
  );
}

export function StoryDocumentPage() {
  const { worldId = "", storyId = "" } = useParams();
  const api: MutationApi = {
    update: async (fields, expectedVersion) =>
      updateDocument(`/api/worlds/${worldId}/stories/${storyId}`, fields, expectedVersion),
    toggle: (field, value) => toggleInUrl(`/worlds/${worldId}/stories/${storyId}`, field, value),
    remove: () => deleteDocument(`/api/worlds/${worldId}/stories/${storyId}`),
  };
  return (
    <DocumentPage
      kindLabel="Storia"
      groupPath="stories"
      documentKey={["world", worldId, "stories", storyId]}
      load={async () => ({
        detail: (await getStoryDetail(worldId, storyId)) as unknown as DocumentDetail,
        render: (await (await fetch(`/api/worlds/${worldId}/stories/${storyId}/render`)).json()) as CharacterRender,
      })}
      api={api}
      identity="none"
    />
  );
}

export function PageDocumentPage() {
  const { worldId = "", slug = "" } = useParams();
  const api: MutationApi = {
    update: async (fields, expectedVersion) =>
      updateDocument(`/api/worlds/${worldId}/pages/by-slug/${slug}`, fields, expectedVersion),
    toggle: (field, value) => toggleInUrl(`/worlds/${worldId}/pages/by-slug/${slug}`, field, value),
    remove: () => deleteDocument(`/api/worlds/${worldId}/pages/by-slug/${slug}`),
  };
  return (
    <DocumentPage
      kindLabel="Pagina"
      groupPath="pages"
      documentKey={["world", worldId, "pages", slug]}
      load={async () => ({
        detail: (await getPageDetail(worldId, slug)) as unknown as DocumentDetail,
        render: (await (await fetch(`/api/worlds/${worldId}/pages/by-slug/${slug}/render`)).json()) as CharacterRender,
      })}
      api={api}
      identity="none"
    />
  );
}
