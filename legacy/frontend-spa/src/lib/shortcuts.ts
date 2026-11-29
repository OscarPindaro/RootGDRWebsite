/** Every command the page answers to, with the key that runs it. The document
 * bar prints the keys, the shortcut sheet lists them, and the handlers read
 * the same table so a key and its label cannot drift apart. */
export type Shortcut = {
  /** The key as the reader presses it: one of `key` for a single character. */
  keys: string;
  /** What the key does, in the interface's voice. */
  label: string;
  /** The command the document bar shows for it, when it has one. */
  command?: "edit" | "publish" | "link" | "delete" | "sheet";
};

export const DOCUMENT_SHORTCUTS: Shortcut[] = [
  { keys: "E", label: "Entra o esci dalla modifica", command: "edit" },
  { keys: "P", label: "Pubblica o riporta a bozza", command: "publish" },
  { keys: "Y", label: "Copia il link del documento", command: "link" },
  { keys: "Shift+Backspace", label: "Elimina il documento", command: "delete" },
  { keys: "?", label: "Mostra questa lista", command: "sheet" },
  { keys: "Invio", label: "Apri il campo o il pannello selezionato" },
  { keys: "Esc", label: "Chiudi l'editor, poi esci dalla modifica" },
  { keys: "← →", label: "Passa all'immagine e torna al testo" },
  { keys: "↑ ↓", label: "Passa al campo successivo o precedente" },
  { keys: "Ctrl+↑ ↓", label: "Lascia l'editor e passa al campo vicino" },
  { keys: "← →", label: "Nei tracciati segna o toglie un segno" },
  { keys: "Shift+← →", label: "Nei tracciati allarga o stringe la traccia" },
];

/** The key printed beside a command in the menu. */
export function shortcutFor(command: Shortcut["command"]): string | null {
  return DOCUMENT_SHORTCUTS.find((entry) => entry.command === command)?.keys ?? null;
}
