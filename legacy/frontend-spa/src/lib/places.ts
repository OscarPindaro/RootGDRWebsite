import { getJson, postJson } from "./api";

/** The place as a list summary (PlaceSummary, camelCase). Kept in sync with
 * src/backend/places/schemas.py. */
export type PlaceSummary = {
  id: string;
  name: string;
  shortDescription: string;
  tint: string;
  shape: string;
  imageUrl: string | null;
  locked: boolean;
  isDraft: boolean;
};

export async function getPlaces(worldId: string): Promise<PlaceSummary[]> {
  const response = await getJson<{ data: PlaceSummary[] }>(`/api/worlds/${worldId}/places/`);
  return response.data;
}

/** The atlas's in-masthead creation command: one Master-owned draft. */
export async function createPlaceDraft(worldId: string): Promise<PlaceSummary> {
  const response = await fetch(`/api/worlds/${worldId}/places/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Nuovo luogo", isDraft: true }),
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
  return (await response.json()) as PlaceSummary;
}
export type PlaceDetail = PlaceSummary & { body: string };

export async function getPlaceDetail(worldId: string, placeId: string): Promise<PlaceDetail> {
  return getJson<PlaceDetail>(`/api/worlds/${worldId}/places/${placeId}`);
}

export async function updatePlace(
  worldId: string,
  placeId: string,
  fields: { name?: string; short_description?: string; tint?: string; shape?: string; body?: string },
): Promise<PlaceDetail> {
  return postJson<PlaceDetail>(`/api/worlds/${worldId}/places/${placeId}`, fields, "PATCH");
}

export async function togglePlaceDocument(
  worldId: string,
  placeId: string,
  field: "locked" | "is_draft",
  value: boolean,
): Promise<void> {
  const response = await fetch(
    `/worlds/${worldId}/places/${placeId}/toggle/${field}?value=${value}`,
    { method: "POST" },
  );
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

/** The place's current-scene marking: the master sets or clears it. */
export async function setCurrentPlace(worldId: string, placeId: string): Promise<void> {
  const response = await fetch(`/worlds/${worldId}/places/${placeId}/current`, { method: "POST" });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

export async function clearCurrentPlace(worldId: string): Promise<void> {
  const response = await fetch(`/worlds/${worldId}/places/current/clear`, { method: "POST" });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

export async function deletePlace(worldId: string, placeId: string): Promise<void> {
  const response = await fetch(`/api/worlds/${worldId}/places/${placeId}`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}
