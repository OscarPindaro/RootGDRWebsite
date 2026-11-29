/* Ported from src/backend/navigation.py: the feature registrations and the
   world sections, with the same ids, hrefs and marks. Keep in sync with the
   backend until one of the two stacks retires. */

import type { SymbolStyle } from "../components/ui/mark";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  mark: string;
  count?: number;
};

type FeatureRegistration = NavItem & {
  adminOnly: boolean;
  devOnly: boolean;
};

const GLOBAL_FEATURES: FeatureRegistration[] = [
  { id: "worlds", label: "Mondi", href: "/worlds", mark: "mondi", adminOnly: false, devOnly: false },
  { id: "drawings", label: "Disegni", href: "/drawings", mark: "disegni", adminOnly: true, devOnly: false },
  { id: "admin-users", label: "Utenti", href: "/admin/users", mark: "profilo", adminOnly: true, devOnly: false },
  // dev-only showcase of the JinjaX components: not part of the SPA.
];

/** Navigation outside a world. Ported from navigation.visible_features; the
 * dev-only showcase stays out of the SPA's navigation. */
export function globalNav(isAdmin: boolean, env: string): NavItem[] {
  return GLOBAL_FEATURES.filter(
    (feature) =>
      (!feature.adminOnly || isAdmin) && (!feature.devOnly || env === "dev"),
  ).map((feature) => ({
    id: feature.id,
    label: feature.label,
    href: feature.href,
    mark: feature.mark,
  }));
}

/* Section id, label, mark, URL path. The path is always English while the
   section id stays Italian; the two are separate so no href can be derived
   from the id. */
const WORLD_SECTIONS: [string, string, string, string | null][] = [
  ["mondo", "Panoramica", "mondo", null],
  ["personaggi", "Personaggi", "personaggi", "characters"],
  ["npc", "NPC", "npc", "npcs"],
  ["luoghi", "Luoghi", "luoghi", "places"],
  ["sessioni", "Sessioni", "sessioni", "sessions"],
  ["storie", "Storie", "storie", "stories"],
  ["pagine", "Pagine", "pagine", "pages"],
];

/** Navigation inside a world, with per-section counts when known. */
export function worldNav(
  worldId: string,
  /** The active section id, resolved by the consumer against the route. */
  active: string | null,
  counts: Record<string, number> | null = null,
): NavItem[] {
  void active;
  const safeCounts = counts ?? {};
  return WORLD_SECTIONS.map(([sectionId, label, mark, path]) => ({
    id: sectionId,
    label,
    mark,
    href: path === null ? `/worlds/${worldId}` : `/worlds/${worldId}/${path}`,
    count: safeCounts[sectionId],
  }));
}

export type PageLink = { label: string; href: string };

export type WorldContextValue = {
  id: string;
  name: string;
  /** "Master" or "Giocatore", as the backend's role label. */
  role: string;
};

export type { SymbolStyle };
