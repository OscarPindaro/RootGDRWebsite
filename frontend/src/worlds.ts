export type Account = { id: string; name: string; email: string; role: "admin" | "member" };

export type World = {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
  createdAt: string;
  imageUrl: string | null;
  viewerRole: "master" | "player" | null;
  createdBy: Account;
  members: { user: Account; role: "master" | "player" }[] | null;
};

export type WorldPage = { data: World[]; total: number; page: number; pageSize: number };

export type WorldOverview = {
  context: { id: string; name: string; role: string };
  overview: {
    counts: Record<string, number>;
    diary: { title: string; href: string; when: string | null }[];
    open_story: { title: string; href: string } | null;
    current_place: { title: string; href: string } | null;
  };
  description_html: string | null;
};

export type CoverStyle = { colors: number[]; variant: number; image?: string };

export const palette = [
  { name: "Vermiglio", color: 1 }, { name: "Ocra", color: 3 },
  { name: "Blu", color: 8 }, { name: "Verde", color: 5 },
  { name: "Petrolio", color: 6 }, { name: "Terra", color: 12 },
];

export const defaultCover: CoverStyle = { colors: [1, 3, 8], variant: 0 };

export function worldCover(world: World): CoverStyle {
  if (world.imageUrl) return { ...defaultCover, image: world.imageUrl };
  const seed = Number.parseInt(world.id.slice(-5), 16) || 0;
  return {
    colors: [seed % 12 + 1, (seed + 4) % 12 + 1, (seed + 7) % 12 + 1],
    variant: seed % 3,
  };
}

export function normalize(value: string) {
  return value.trim().toLocaleLowerCase("it");
}
