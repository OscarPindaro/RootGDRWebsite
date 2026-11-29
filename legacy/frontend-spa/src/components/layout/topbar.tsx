import { FileText, Menu as MenuIcon } from "lucide-react";
import { IconButton } from "../ui/icon-button";
import { Button } from "../ui/button";
import styles from "./topbar.module.css";

/** Phone hierarchy: drawer trigger, title, search, report. Ported from
 * layout/Topbar; the palette and the report panel are c3 scope, so their
 * triggers render but are inert for now. */
export function Topbar({
  title,
  onDrawerOpen,
}: {
  title: string;
  onDrawerOpen: () => void;
}) {
  return (
    <header className={styles.topbar}>
      <IconButton
        icon={<MenuIcon />}
        label="Apri la navigazione"
        variant="secondary"
        onClick={onDrawerOpen}
        aria-expanded={false}
      />
      <span className={styles.title}>{title}</span>
      <div className={styles.actions}>
        <Button
          variant="text"
          size="sm"
          data-open-palette
          aria-keyshortcuts="Alt+Space Control+K Meta+K"
          disabled
        >
          <span className={styles.label}>
            <span className="mono">Cerca</span>
            <span className={`mono ${styles.hint}`}>Ctrl K</span>
          </span>
        </Button>
        <IconButton
          icon={<FileText />}
          label="Segnala un problema"
          variant="secondary"
          disabled
        />
      </div>
    </header>
  );
}
