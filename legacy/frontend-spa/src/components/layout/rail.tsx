import { Link, useLocation } from "react-router";
import type { CurrentUser } from "../../lib/session";
import type { NavItem, PageLink, WorldContextValue, SymbolStyle } from "../../lib/navigation";
import { Button } from "../ui/button";
import { Mark } from "../ui/mark";
import { UserMenu } from "./user-menu";
import { globalNav } from "../../lib/navigation";
import styles from "./rail.module.css";

function RailItem({
  item,
  active,
  sub,
  symbolStyle,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  sub?: boolean;
  symbolStyle: SymbolStyle;
  onNavigate?: () => void;
}) {
  return (
    <Link
      className={styles.navitem}
      to={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
    >
      <Mark
        role={item.mark}
        style={symbolStyle}
        className={[styles.navItemMark, sub ? styles.navItemMarkSub : ""].filter(Boolean).join(" ")}
      />
      <span className={styles.navitemText}>{item.label}</span>
      {item.count !== undefined && item.count !== null ? (
        <span className={styles.navitemCount}>{item.count}</span>
      ) : null}
    </Link>
  );
}

/** Platform-level navigation outside a world (nav without world context). */
function GlobalRailBody({
  current_user,
  symbolStyle,
  onNavigate,
}: {
  current_user: CurrentUser | null;
  symbolStyle: SymbolStyle;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const isAdmin = current_user?.role === "admin";
  // globalNav mirrors navigation.visible_features; the SPA has no component
  // showcase page, and the env check stays in the backend's hands.
  const items: NavItem[] = globalNav(isAdmin, "dev");
  return (
    <>
      <div className={styles.top}>
        <Link className={styles.back} to="/">
          Root GDR
        </Link>
      </div>
      <div className={styles.identity}>
        <span className={styles.swatch} aria-hidden="true" />
        <div>
          <Link className={styles.world} to="/">
            Archivio
          </Link>
          <div className={styles.role}>Root GDR</div>
        </div>
      </div>
      <nav className={styles.nav} aria-label="Navigazione principale">
        {items.map((item) => (
          <RailItem
            key={item.id}
            item={item}
            active={location.pathname === item.href}
            symbolStyle={symbolStyle}
            onNavigate={onNavigate}
          />
        ))}
      </nav>
    </>
  );
}

/** World-level navigation block: identity cell and the world sections. */
export function WorldRailBody({
  world,
  items,
  pageLinks,
  symbolStyle,
  activeId,
  onNavigate,
}: {
  world: WorldContextValue;
  items: NavItem[];
  pageLinks: PageLink[];
  symbolStyle: SymbolStyle;
  activeId: string | null;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className={styles.top}>
        <Link className={styles.back} to="/worlds">
          ← Tutti i mondi
        </Link>
      </div>
      <div className={styles.identity}>
        <span className={styles.swatch} aria-hidden="true" />
        <div>
          <Link className={styles.world} to={`/worlds/${world.id}`}>
            {world.name}
          </Link>
          <div className={styles.role}>{world.role}</div>
        </div>
      </div>
      <nav className={styles.nav} aria-label="Navigazione del mondo">
        {items.map((item) => (
          <RailItem
            key={item.id}
            item={item}
            active={activeId === item.id}
            symbolStyle={symbolStyle}
            onNavigate={onNavigate}
          />
        ))}
      </nav>
      {pageLinks.length > 0 ? (
        <>
          <div className={styles.sectionLabel}>Pagine</div>
          <nav className={styles.nav} aria-label="Pagine statiche">
            {pageLinks.map((page) => (
              <Link className={styles.navitem} to={page.href} key={page.href} onClick={onNavigate}>
                <Mark
                  role="pagina"
                  style={symbolStyle}
                  className={[styles.navItemMark, styles.navItemMarkSub].join(" ")}
                />
                <span className={styles.navitemText}>{page.label}</span>
              </Link>
            ))}
          </nav>
        </>
      ) : null}
    </>
  );
}

/** The dark navigation column. Ported from layout/Rail: platform variant when
 * no world context (that context arrives with the overview slice), foot with
 * the two text commands and the identity row. Search and report are c3
 * scope; until then they render disabled. */
export function Rail({
  current_user,
  symbolStyle,
  drawerOpen,
  onNavigate,
  world = null,
  worldNavItems = null,
  worldActiveId = null,
  worldPages = [],
}: {
  current_user: CurrentUser | null;
  symbolStyle: SymbolStyle;
  drawerOpen: boolean;
  onNavigate: () => void;
  world?: WorldContextValue | null;
  worldNavItems?: NavItem[] | null;
  worldActiveId?: string | null;
  worldPages?: PageLink[];
}) {
  return (
    <aside
      className={[styles.rail, drawerOpen ? styles.isOpen : ""].filter(Boolean).join(" ")}
      id="rail"
      aria-label="Navigazione laterale"
    >
      <div className={styles.inner}>
        {world && worldNavItems ? (
          <WorldRailBody
            world={world}
            items={worldNavItems}
            pageLinks={worldPages}
            symbolStyle={symbolStyle}
            activeId={worldActiveId}
            onNavigate={onNavigate}
          />
        ) : (
          <GlobalRailBody
            current_user={current_user}
            symbolStyle={symbolStyle}
            onNavigate={onNavigate}
          />
        )}
        <div className={styles.foot}>
          <Button
            variant="text"
            size="sm"
            className={styles.railButton}
            disabled
            aria-keyshortcuts="Alt+Space Control+K Meta+K"
          >
            <span className="mono">Cerca</span>
            <span className="mono muted">Alt+Spazio · Ctrl K</span>
          </Button>
          <Button
            variant="text"
            size="sm"
            className={styles.railButton}
            disabled
            icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={styles.btnIcon}>
                <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
                <path d="M14 2v5a1 1 0 0 0 1 1h5" />
              </svg>
            }
          >
            <span className={styles.btnRight}>Segnala un problema</span>
          </Button>
          <div className={styles.footerRule} />
          {current_user ? <UserMenu user={current_user} /> : null}
        </div>
      </div>
    </aside>
  );
}
