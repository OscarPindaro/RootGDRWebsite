import { getJson } from "./api";

/** The world as shown on a cover card. The API returns the full world
 * payload with the viewer's role resolved server-side (worlds/routes,
 * viewer_role); volume is the viewer's list position, computed client-side
 * like the HTML view did. Kept in sync with
 * src/backend/worlds/schemas.py until one stack retires. */
export type WorldSummary = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  role: "master" | "player";
  volume: number;
  updatedAt: string;
};

export type PagedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
};

type RawWorldResponse = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  viewerRole: string | null;
  updatedAt: string;
};

function toSummary(raw: RawWorldResponse, page: number, pageSize: number, index: number): WorldSummary {
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description,
    imageUrl: raw.imageUrl,
    role: raw.viewerRole === "master" ? "master" : "player",
    volume: (page - 1) * pageSize + index + 1,
    updatedAt: raw.updatedAt,
  };
}

/** A paginated slice of the worlds readable by the current user. */
export async function getWorlds(page = 1, pageSize = 12): Promise<PagedResponse<WorldSummary>> {
  const response = await getJson<PagedResponse<RawWorldResponse>>(
    `/api/worlds/?page=${page}&page_size=${pageSize}`,
  );
  return {
    ...response,
    data: response.data.map((raw, index) => toSummary(raw, page, pageSize, index)),
  };
}
/** The overview aggregates, ported from worlds/overview.py + navigation.py
 * (QuickEntry, Teaser, TimelineEntry shapes). */
export type QuickEntry = { label: string; href: string; mark: string; foot: string; count: number; accent: string };
export type Teaser = { kind: string; title: string; href: string; description: string; tint: string | null; meta: string | null };
export type TimelineEntryData = { when: string; title: string; href: string; text: string; tint: string | null };
export type WorldOverviewPayload = {
  overview: {
    counts: Record<string, number>;
    diary: TimelineEntryData[];
    open_story: Teaser | null;
    current_place: Teaser | null;
  };
  context: { id: string; name: string; role: string };
  pages: { label: string; href: string }[];
  description_html: string | null;
  currentPlaceId: string | null;
};

export function getWorldOverview(worldId: string): Promise<WorldOverviewPayload> {
  return getJson<WorldOverviewPayload>(`/api/worlds/${worldId}/overview`);
}

/** The strip of entry points to the content sections; the composition mirrors
 * the backend's QUICK_SECTIONS + build_quicks (same labels, marks, foots,
 * accents). */
export function buildQuicks(worldId: string, counts: Record<string, number>): QuickEntry[] {
  const entries: [string, string, string, string, string, string][] = [
    ["personaggi", "Personaggi", "personaggi", "Schede", "vermilion", "characters"],
    ["npc", "NPC", "npc", "Solo Master", "plum", "npcs"],
    ["luoghi", "Luoghi", "luoghi", "Atlante", "forest", "places"],
    ["sessioni", "Sessioni", "sessioni", "Registro", "cobalt", "sessions"],
    ["storie", "Storie", "storie", "Archi", "ochre", "stories"],
  ];
  return entries.map(([sectionId, label, mark, foot, accent, path]) => ({
    label,
    mark,
    foot,
    accent,
    href: `/worlds/${worldId}/${path}`,
    count: counts[sectionId] ?? 0,
  }));
}
