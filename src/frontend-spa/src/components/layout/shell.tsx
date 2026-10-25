import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Outlet, useMatches } from "react-router";
import type { SymbolStyle } from "../ui/mark";
import { useSessionStatus } from "../../lib/session";
import { Rail } from "./rail";
import { Topbar } from "./topbar";
import styles from "./shell.module.css";

const symbolStyleOf = (user: ReturnType<typeof useSessionStatus>["user"]): SymbolStyle =>
  user?.symbolStyle === "shapes" ? "shapes" : "icons";

/** The authed page shell: dark rail (phone: drawer), topbar, content
 * container. Ported from layout.Page + BlankPage's shell wiring; the command
 * palette and the report panel are c3 scope and their triggers stay inert.
 * The route title comes from handle.title on each matched route. */
export function Shell({ children }: { children?: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user } = useSessionStatus();
  const matches = useMatches();

  // The phone drawer locks the page behind it.
  useEffect(() => {
    document.body.classList.toggle("drawer-open", drawerOpen);
    return () => document.body.classList.remove("drawer-open");
  }, [drawerOpen]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [matches]);

  const handle = matches[matches.length - 1]?.handle as { title?: string } | undefined;

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">
        Salta al contenuto
      </a>
      <Rail
        current_user={user ?? null}
        symbolStyle={symbolStyleOf(user)}
        drawerOpen={drawerOpen}
        onNavigate={() => setDrawerOpen(false)}
      />
      <div
        className={[styles.scrim, drawerOpen ? styles.scrimOpen : ""].filter(Boolean).join(" ")}
        id="scrim"
        onClick={() => setDrawerOpen(false)}
      />
      <div className={styles.main}>
        <Topbar title={handle?.title ?? ""} onDrawerOpen={() => setDrawerOpen(true)} />
        <main id="main">
          <div className="container">{children ?? <Outlet />}</div>
        </main>
      </div>
    </div>
  );
}
