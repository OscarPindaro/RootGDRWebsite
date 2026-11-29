import { getJson } from "./api";

/** The session/story/page summaries + list/detail/mutations over the JSON
 * API (kind-generic: the response shapes share the document surface fields).
 * Kept in sync with the backend schemas. */
export type SessionSummary = {
  id: string;
  title: string;
  shortDescription: string;
  inWorldDate: string | null;
  realDate: string;
  tint: string;
  isDraft: boolean;
  version: number;
};

export async function getSessions(worldId: string): Promise<SessionSummary[]> {
  return (await getJson<{ data: SessionSummary[] }>(`/api/worlds/${worldId}/sessions/`)).data;
}

export async function createSessionDraft(worldId: string): Promise<void> {
  // The sessions page's draft trigger (SessionNewRequest): the browser sends
  // its own calendar date, never a UTC conversion.
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, "0");
  const localIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const response = await fetch(`/worlds/${worldId}/sessions/new`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ realDate: localIso }),
  });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
  window.location.reload();
}

export type StorySummary = {
  id: string;
  title: string;
  shortDescription: string;
  tint: string;
  isDraft: boolean;
  version: number;
};

export async function getStories(worldId: string): Promise<StorySummary[]> {
  return (await getJson<{ data: StorySummary[] }>(`/api/worlds/${worldId}/stories/`)).data;
}

export async function createStoryDraft(worldId: string): Promise<void> {
  const response = await fetch(`/worlds/${worldId}/stories/new`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
  window.location.reload();
}

export type PageSummary = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  tint: string;
  menuPosition: number;
  updatedAt: string;
  isDraft: boolean;
  version: number;
  body: string;
};

export async function getPages(worldId: string): Promise<PageSummary[]> {
  return (await getJson<{ data: PageSummary[] }>(`/api/worlds/${worldId}/pages/`)).data;
}

export async function createPageDraft(worldId: string): Promise<void> {
  const response = await fetch(`/worlds/${worldId}/pages/new`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
  window.location.reload();
}

export async function getPageDetail(worldId: string, slug: string): Promise<PageSummary> {
  return getJson<PageSummary>(`/api/worlds/${worldId}/pages/by-slug/${slug}`);
}

export async function getSessionDetail(worldId: string, sessionId: string): Promise<SessionSummary & { body: string }> {
  return getJson<SessionSummary & { body: string }>(`/api/worlds/${worldId}/sessions/${sessionId}`);
}

export async function getStoryDetail(worldId: string, storyId: string): Promise<StorySummary & { body: string }> {
  return getJson<StorySummary & { body: string }>(`/api/worlds/${worldId}/stories/${storyId}`);
}

export async function updateDocument<T>(
  url: string,
  fields: Record<string, unknown>,
): Promise<T> {
  return (await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  }).then(async (r) => {
    if (!r.ok) throw new Error(`Errore ${r.status}`);
    return (await r.json()) as T;
  }));
}

export async function toggleInUrl(url: string, field: string, value: boolean): Promise<void> {
  const response = await fetch(`${url}/toggle/${field}?value=${value}`, { method: "POST" });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

export async function deleteDocument(url: string): Promise<void> {
  const response = await fetch(url, { method: "DELETE" });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}
