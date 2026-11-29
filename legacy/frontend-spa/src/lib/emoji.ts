/** The identity faces: the campaign animals first, then the rest of the
 * catalog. The glyph is what the document stores; the keywords are what the
 * search reads, in Italian and English. */

export type EmojiEntry = { glyph: string; keywords: string };

export const EMOJI_CATALOG: EmojiEntry[] = [
  { glyph: "🐈", keywords: "gatto cat felino" },
  { glyph: "🦫", keywords: "castoro beaver" },
  { glyph: "🦌", keywords: "cervo deer daino" },
  { glyph: "🐦‍⬛", keywords: "cornacchia corvo crow raven nero" },
  { glyph: "🦡", keywords: "tasso badger" },
  { glyph: "🦎", keywords: "lucertola lizard ramarro" },
  { glyph: "🐿️", keywords: "scoiattolo squirrel" },
  { glyph: "🦉", keywords: "gufo civetta owl" },
  { glyph: "🐺", keywords: "lupo wolf" },
  { glyph: "🦊", keywords: "volpe fox" },
  { glyph: "🐍", keywords: "serpente snake vipera" },
  { glyph: "🐢", keywords: "tartaruga turtle" },
  { glyph: "🐝", keywords: "ape vespa bee wasp" },
  { glyph: "🦇", keywords: "pipistrello bat" },
  { glyph: "🐸", keywords: "rana rospo frog toad" },
  { glyph: "🐁", keywords: "topo mouse ratto" },
  { glyph: "🦅", keywords: "aquila eagle falco falcon" },
  { glyph: "🦋", keywords: "farfalla butterfly" },
  { glyph: "🕷️", keywords: "ragno spider" },
  { glyph: "🐗", keywords: "cinghiale boar" },
  { glyph: "🐻", keywords: "orso bear" },
  { glyph: "🦁", keywords: "leone lion" },
  { glyph: "🐴", keywords: "cavallo horse" },
  { glyph: "🐂", keywords: "bue toro ox bull" },
  { glyph: "🐐", keywords: "capra goat" },
  { glyph: "🐖", keywords: "maiale pig" },
  { glyph: "🐓", keywords: "gallo hen rooster" },
  { glyph: "🦢", keywords: "cigno swan oca" },
  { glyph: "🐟", keywords: "pesce fish trota" },
  { glyph: "🦀", keywords: "granchio crab" },
  { glyph: "🍄", keywords: "fungo mushroom" },
  { glyph: "🌿", keywords: "erba pianta herb plant" },
  { glyph: "🌳", keywords: "albero tree quercia" },
  { glyph: "🌲", keywords: "pino abete pine fir" },
  { glyph: "🪵", keywords: "legno tronco wood log" },
  { glyph: "🍂", keywords: "foglia leaf autunno" },
  { glyph: "🔥", keywords: "fuoco fire fiamma" },
  { glyph: "💧", keywords: "acqua water goccia" },
  { glyph: "🌙", keywords: "luna moon notte" },
  { glyph: "☀️", keywords: "sole sun giorno" },
  { glyph: "⭐", keywords: "stella star" },
  { glyph: "⚡", keywords: "fulmine lightning tempesta" },
  { glyph: "❄️", keywords: "neve snow ghiaccio" },
  { glyph: "🗡️", keywords: "pugnale dagger lama" },
  { glyph: "⚔️", keywords: "spade swords duello" },
  { glyph: "🏹", keywords: "arco bow freccia balestra" },
  { glyph: "🛡️", keywords: "scudo shield" },
  { glyph: "🪓", keywords: "ascia axe" },
  { glyph: "🔨", keywords: "martello hammer" },
  { glyph: "⚒️", keywords: "incudine forgia forge" },
  { glyph: "🏺", keywords: "anfora vaso pottery" },
  { glyph: "🕯️", keywords: "candela candle luce" },
  { glyph: "📜", keywords: "pergamena scroll scritto" },
  { glyph: "📖", keywords: "libro book tomo" },
  { glyph: "🪶", keywords: "piuma feather penna" },
  { glyph: "🗝️", keywords: "chiave key" },
  { glyph: "🔒", keywords: "lucchetto lock" },
  { glyph: "👑", keywords: "corona crown nobile" },
  { glyph: "💀", keywords: "teschio skull morte" },
  { glyph: "🩸", keywords: "sangue blood ferita" },
  { glyph: "👤", keywords: "figura person silhouette" },
  { glyph: "🧙", keywords: "mago wizard strega" },
  { glyph: "🏚️", keywords: "casa rovina house ruin" },
  { glyph: "⛺", keywords: "tenda campo tent camp" },
  { glyph: "🧭", keywords: "bussola compass" },
  { glyph: "🗺️", keywords: "mappa map" },
  { glyph: "🐾", keywords: "orme tracce paws" },
];

/** The twelve campaign animals, in the manual's order. */
export const CAMPAIGN_ANIMALS: string[] = [
  "🐈", "🦫", "🦌", "🐦‍⬛", "🦡", "🦎", "🐿️", "🦉", "🐺", "🦊", "🐍", "🐢",
];

export function searchEmoji(query: string): EmojiEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    const first = CAMPAIGN_ANIMALS.map(
      (glyph) => EMOJI_CATALOG.find((entry) => entry.glyph === glyph)!,
    );
    return [...first, ...EMOJI_CATALOG.filter((entry) => !CAMPAIGN_ANIMALS.includes(entry.glyph))];
  }
  return EMOJI_CATALOG.filter((entry) => entry.keywords.includes(needle));
}
