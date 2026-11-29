export type World = {
  id: string;
  name: string;
  description: string;
  access: string;
  role: "master" | "player";
  cover: CoverStyle;
  newWorld?: boolean;
};

export type CoverStyle = { colors: number[]; variant: number; image?: string };

export const palette = [
  { name: "Vermiglio", color: 1 }, { name: "Ocra", color: 3 },
  { name: "Blu", color: 8 }, { name: "Verde", color: 5 },
  { name: "Petrolio", color: 6 }, { name: "Terra", color: 12 },
];

export const defaultCover: CoverStyle = { colors: [1, 3, 8], variant: 0 };

const archiveNames = [
  "Il Boschetto di Smeraldo", "Le Isole di Vetro", "La Città delle Maree",
  "Il Passo del Corvo", "La Corona di Sale", "Le Terre del Nord",
  "La Valle delle Ceneri", "Il Porto Sommerso", "I Bastioni Rossi",
  "Il Sentiero d’Inverno", "Il Regno delle Radici", "Le Chiavi di Ottone",
  "La Costa degli Aironi", "La Luna di Rame", "L’Oltreponte",
  "Le Colline del Vento", "Riva Oscura", "Il Nido d’Ambra",
  "La Torre Franta", "Vento del Sud", "Le Porte di Neve",
  "La Via del Gesso", "La Rada dei Fari", "La Cava del Sole",
  "Il Bosco dei Nomi", "L’Ultimo Guado",
];

const combinations = [
  [1, 3, 8], [7, 8, 3], [9, 6, 3], [9, 2, 7], [3, 8, 2], [7, 5, 9],
  [2, 12, 6], [5, 8, 7], [1, 12, 4], [8, 6, 11], [4, 5, 3], [12, 3, 1],
];

export const demoWorlds: World[] = archiveNames.map((name, index) => ({
  id: `world-${index + 1}`, name,
  description: index === 0 ? "Un bosco di frontiera conteso da quattro fazioni." : "",
  access: ["Oggi", "Ieri", "24/11/2026", "22/11/2026", "19/11/2026", "16/11/2026", "12/11/2026",
    "09/11/2026", "04/11/2026", "01/11/2026", "28/10/2026", "23/10/2026"][index] ?? "20/10/2026",
  role: index % 2 === 1 ? "player" : "master",
  cover: { colors: combinations[index % combinations.length], variant: index === 1 || index === 2 ? index : 0 },
}));

export function normalize(value: string) {
  return value.trim().toLocaleLowerCase("it").normalize("NFD").replace(/\p{M}/gu, "");
}
