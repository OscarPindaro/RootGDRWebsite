import { getJson, postJson } from "./api";

/** The NPC as a list card summary (NpcSummary, camelCase). Kept in sync with
 * src/backend/npcs/schemas.py. */
export type NpcSummary = {
  id: string;
  name: string;
  title: string | null;
  tint: string;
  animal: string;
  imageUrl: string | null;
  locked: boolean;
  isDraft: boolean;
};

export async function getNpcs(worldId: string): Promise<NpcSummary[]> {
  const response = await getJson<{ data: NpcSummary[] }>(`/api/worlds/${worldId}/npcs/`);
  return response.data;
}

/** The create-card action: one Master-owned draft, then its document
 * surface. The role check happens server-side; the Master-only gating in the
 * page mirrors it with the viewer's role from the overview payload. */
export async function createNpcDraft(worldId: string): Promise<NpcSummary> {
  const response = await fetch(`/api/worlds/${worldId}/npcs/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Nuovo NPC", isDraft: true }),
  });
  if (!response.ok) {
    let detail = `Errore ${response.status}`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // keep the status fallback
    }
    throw new Error(detail);
  }
  return (await response.json()) as NpcSummary;
}
export type NpcDetail = NpcSummary & { body: string };

export async function getNpcDetail(worldId: string, npcId: string): Promise<NpcDetail> {
  return getJson<NpcDetail>(`/api/worlds/${worldId}/npcs/${npcId}`);
}

export async function updateNpc(
  worldId: string,
  npcId: string,
  fields: { name?: string; title?: string | null; short_description?: string; body?: string },
): Promise<NpcDetail> {
  // Last write wins for now (owner note): no optimistic precondition. The
  // return of the precondition is a recorded later ticket.
  return postJson<NpcDetail>(`/api/worlds/${worldId}/npcs/${npcId}`, fields, "PATCH");
}

export async function toggleNpcDocument(
  worldId: string,
  npcId: string,
  field: "locked" | "is_draft",
  value: boolean,
): Promise<void> {
  const response = await fetch(
    `/worlds/${worldId}/npcs/${npcId}/toggle/${field}?value=${value}`,
    { method: "POST" },
  );
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

export async function deleteNpc(worldId: string, npcId: string): Promise<void> {
  const response = await fetch(`/api/worlds/${worldId}/npcs/${npcId}`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

/** The play tracks of an NPC (the four rows: fatigue, wounds, wear, morale). */
export type NpcTrack = { capacity: number; marked: number };
export type NpcTracks = { fatigue: NpcTrack; wounds: NpcTrack; wear: NpcTrack; morale: NpcTrack };

export async function getNpcTracks(worldId: string, npcId: string): Promise<{ version: number; tracks: NpcTracks }> {
  return getJson<{ version: number; tracks: NpcTracks }>(`/api/worlds/${worldId}/npcs/${npcId}/tracks`);
}

/** Replace the whole tracks state (the server validates marked<=capacity).
 * Last write wins for now: no optimistic precondition. */
export async function updateNpcTracks(
  worldId: string,
  npcId: string,
  tracks: NpcTracks,
): Promise<{ version: number; tracks: NpcTracks }> {
  return postJson<{ version: number; tracks: NpcTracks }>(
    `/api/worlds/${worldId}/npcs/${npcId}/tracks`,
    { tracks },
    "PATCH",
  );
}
