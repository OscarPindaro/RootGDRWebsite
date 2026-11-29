import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { DOCUMENT_SHORTCUTS } from "../../lib/shortcuts";
import styles from "./shortcuts-sheet.module.css";

/** The list of keys the page answers to, opened by `?` or by the document
 * bar's menu. It reads the same table the handlers do. */
export function ShortcutsSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.scrim} />
        <Dialog.Content className={styles.dialog} aria-describedby={undefined}>
          <div className={styles.head}>
            <Dialog.Title className={styles.title}>Scorciatoie</Dialog.Title>
            <Dialog.Close asChild>
              <button type="button" className={styles.close} aria-label="Chiudi">
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>
          <dl className={styles.list} data-testid="shortcuts-sheet">
            {DOCUMENT_SHORTCUTS.map((entry, index) => (
              <div className={styles.row} key={`${entry.keys}-${index}`}>
                <dt className={styles.keys}>{entry.keys}</dt>
                <dd className={styles.label}>{entry.label}</dd>
              </div>
            ))}
          </dl>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
