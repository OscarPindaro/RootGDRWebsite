import { ChevronUp, LogOut, Settings } from "lucide-react";
import { postJson } from "../../lib/api";
import type { CurrentUser } from "../../lib/session";
import { Avatar } from "../../components/ui/avatar";
import { Menu, MenuItem } from "../../components/ui/menu";
import styles from "./user-menu.module.css";

/** Identity row at the bottom of the rail: trigger + account menu. Ported
 * from layout/UserMenu; Menu.js's popover mechanics are replaced by Radix.
 * Items: Impostazioni, Esci (destroys the session server-side, clears the
 * client cache and returns to the login). */
export function UserMenu({ user }: { user: CurrentUser }) {
  return (
    <div className={styles.menuRoot} data-testid="user-menu">
      <Menu
        variant="rail"
        labelledby="user-menu-trigger"
        trigger={
          <button
            type="button"
            className={styles.trigger}
            id="user-menu-trigger"
            data-testid="user-menu-trigger"
          >
            <Avatar name={user.name} size={32} avatarUrl={user.avatarUrl} />
            <span className={styles.info}>
              <span className={styles.name}>{user.name}</span>
              <span className={styles.email}>{user.email}</span>
            </span>
            <ChevronUp size={16} className={styles.chevron} />
          </button>
        }
      >
        <MenuItem
          icon={<Settings size={18} />}
          label="Impostazioni"
          href="/settings"
        />
        <MenuItem
          icon={<LogOut size={18} />}
          label="Esci"
          danger
          data-testid="user-menu-logout"
          onSelect={async () => {
            try {
              await postJson("/auth/logout", {});
            } finally {
              window.location.assign("/login");
            }
          }}
        />
      </Menu>
    </div>
  );
}
