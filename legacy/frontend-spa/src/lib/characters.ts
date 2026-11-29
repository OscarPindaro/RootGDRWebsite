import { getJson, postJson } from "./api";

/** The character as a list card summary (CharacterSummary, camelCase).
 * Kept in sync with src/backend/characters/schemas.py. */
export type CharacterSummary = {
  id: string;
  name: string;
  title: string | null;
  shortDescription: string;
  tint: string;
  animal: string;
  imageUrl: string | null;
  owner: { id: string; name: string; email: string };
  locked: boolean;
  isDraft: boolean;
  version: number;
};

/** Every character of a world, visibility-filtered server-side; the page
 * splits published from drafts. */
export async function getCharacters(worldId: string): Promise<CharacterSummary[]> {
  const response = await getJson<{ data: CharacterSummary[] }>(
    `/api/worlds/${worldId}/characters/`,
  );
  return response.data;
}

/** A character as a card; the detail URL belongs to the document surface,
 * which stays on the JinjaX stack until the editor is taken up: the card
 * navigates with a full page load on purpose (same origin, same session). */
export type CharacterCard = {
  name: string;
  href: string;
  tint: string;
  title: string | null;
  animal: string;
  imageUrl: string | null;
  ownerLabel: string;
};

export function toCard(character: CharacterSummary, worldId: string): CharacterCard {
  return {
    name: character.name,
    href: `/worlds/${worldId}/characters/${character.id}`,
    tint: character.tint,
    title: character.title,
    animal: character.animal,
    imageUrl: character.imageUrl,
    ownerLabel: character.owner?.name
      ? `Giocato da ${character.owner.name}`
      : "Giocato dal Master",
  };
}

/** The create-card action: the JSON twin of the HTML card post — one
 * author-owned draft, then open its document surface. */
export async function createCharacterDraft(
  worldId: string,
): Promise<CharacterSummary> {
  const response = await fetch(`/api/worlds/${worldId}/characters/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Nuovo personaggio", isDraft: true }),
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
  return (await response.json()) as CharacterSummary;
}
/** The full character payload (CharacterResponse) plus the server-rendered
 * prose and backlinks (the render endpoint). Kept in sync with
 * src/backend/characters/schemas.py + routes. */
export type CharacterDetail = CharacterSummary & { body: string };

export type CharacterRender = {
  shortHtml: string;
  bodyHtml: string;
  links: Record<string, { kind: string; name: string; href: string; tint: string }[]>;
};

export async function getCharacterDetail(
  worldId: string,
  characterId: string,
): Promise<{ detail: CharacterDetail; render: CharacterRender }> {
  const [detail, render] = await Promise.all([
    getJson<CharacterDetail>(`/api/worlds/${worldId}/characters/${characterId}`),
    getJson<CharacterRender>(
      `/api/worlds/${worldId}/characters/${characterId}/render`,
    ),
  ]);
  return { detail, render };
}

/** One in-place field write, with the optimistic version as precondition.
 * Returns the fresh payload (the new version included). */
export async function updateCharacter(
  worldId: string,
  characterId: string,
  fields: { name?: string; title?: string | null; short_description?: string },
): Promise<CharacterDetail> {
  return postJson<CharacterDetail>(
    `/api/worlds/${worldId}/characters/${characterId}`,
    fields,
    "PATCH",
  );
}

/** Lock/unlock and publish/draft as the document bar's toggles (the shared
 * content-action route; it answers a redirect, which fetch follows). */
export async function toggleDocument(
  worldId: string,
  characterId: string,
  field: "locked" | "is_draft",
  value: boolean,
): Promise<void> {
  // The content-actions router carries no /api prefix; it owns paths shaped
  // like the HTML hierarchy (the docbar posts the same shape).
  const response = await fetch(
    `/worlds/${worldId}/characters/${characterId}/toggle/${field}?value=${value}`,
    { method: "POST" },
  );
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
}

export async function deleteCharacter(worldId: string, characterId: string): Promise<void> {
  const response = await fetch(`/api/worlds/${worldId}/characters/${characterId}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

/** Preview rendered markdown for the body being written (the SPA posts the
 * draft text; the single renderer answers html). */
export async function previewText(worldId: string, text: string): Promise<string> {
  const response = await fetch(`/worlds/${worldId}/preview`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
  const payload = (await response.json()) as { html: string };
  return payload.html;
}

/** The image history of any image owner (character/npc/place). */
export type ImageRevision = {
  id: string;
  filename: string;
  createdAt: string;
};

export async function imageRevisions(
  worldId: string,
  ownerKind: string,
  ownerId: string,
): Promise<ImageRevision[]> {
  return getJson<ImageRevision[]>(
    `/api/worlds/${worldId}/images/${ownerKind}/${ownerId}/revisions/`,
  );
}

export async function uploadImage(
  worldId: string,
  ownerKind: string,
  ownerId: string,
  file: File,
): Promise<void> {
  const formData = new FormData();
  formData.append("image", file);
  const response = await fetch(`/api/worlds/${worldId}/${ownerKind}/${ownerId}/image`, {
    method: "PUT",
    body: formData,
  });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

export async function restoreImageRevision(
  worldId: string,
  ownerKind: string,
  ownerId: string,
  revisionId: string,
): Promise<void> {
  const response = await fetch(
    `/api/worlds/${worldId}/images/${ownerKind}/${ownerId}/revisions/${revisionId}/restore`,
    { method: "POST" },
  );
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

/** Drop the current image: the document goes back to its emoji or shape and
 * its tint, and the revisions stay in the history. */
export async function removeImage(
  worldId: string,
  ownerKind: string,
  ownerId: string,
): Promise<void> {
  const response = await fetch(`/api/worlds/${worldId}/${ownerKind}/${ownerId}/image`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error(`Errore ${response.status}`);
}

/** The identity image URL, wherever the SPA knows it. */
export function imageUrl(worldId: string, ownerKind: string, ownerId: string): string {
  return `/api/worlds/${worldId}/${ownerKind}/${ownerId}/image`;
}

/** The identity vocabularies, ported from content/constants (single source
 * until one stack retires). */
export const ANIMALS: string[] = [
  "🐈", "🦫", "🦌", "🐦‍⬛", "🦡", "🦎", "🐿️", "🦉", "🐺", "🦊", "🐍", "🐢",
  "🐝", "🦇", "🐸", "🐁",
];

export const SHAPES: string[] = [
  "cerchio", "quadrato", "triangolo", "rombo", "esagono", "pentagono",
  "stella", "croce", "ottagono", "semicerchio", "goccia", "anello",
];

export const TINT_LABELS: Record<string, string> = {
  p1: "Vermiglio", p2: "Arancio", p3: "Ocra", p4: "Oliva", p5: "Bosco",
  p6: "Turchese", p7: "Cielo", p8: "Cobalto", p9: "Indaco", p10: "Prugna",
  p11: "Rosa", p12: "Argilla",
};

/** A play track: the boxes' number is the capacity, the marked ones are the
 * played state. */
export type CharacterTrack = { capacity: number; marked: number };

/** The three tracks the manual prints on a character sheet. */
export type CharacterTracks = {
  wounds: CharacterTrack;
  fatigue: CharacterTrack;
  wear: CharacterTrack;
};

export async function getCharacterTracks(
  worldId: string,
  characterId: string,
): Promise<{ version: number; tracks: CharacterTracks }> {
  return getJson<{ version: number; tracks: CharacterTracks }>(
    `/api/worlds/${worldId}/characters/${characterId}/tracks`,
  );
}

/** Replace the whole tracks state; the owner of the sheet or the master writes
 * it, last write wins. */
export async function updateCharacterTracks(
  worldId: string,
  characterId: string,
  tracks: CharacterTracks,
): Promise<{ version: number; tracks: CharacterTracks }> {
  return postJson<{ version: number; tracks: CharacterTracks }>(
    `/api/worlds/${worldId}/characters/${characterId}/tracks`,
    { tracks },
    "PATCH",
  );
}
