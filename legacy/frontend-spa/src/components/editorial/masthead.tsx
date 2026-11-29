import type { ReactNode } from "react";
import styles from "./masthead.module.css";

export type Crumb = { label: string; href?: string };

/** The path back to the parent pages, mono and muted, above a title. Ported
 * from editorial/Crumbs. */
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className={styles.crumbs} aria-label="Percorso">
      {items.flatMap((crumb, index) => {
        const piece = crumb.href ? (
          <a href={crumb.href} key={crumb.label}>
            {crumb.label}
          </a>
        ) : (
          <span key={crumb.label}>{crumb.label}</span>
        );
        return index === 0
          ? [piece]
          : [(
              <span className={styles.sep} key={`${crumb.label}-sep`} aria-hidden="true">
                /
              </span>
            ), piece];
      })}
    </nav>
  );
}

export type MastheadProps = {
  title: string;
  eyebrow?: string | null;
  lede?: string | null;
  /** The standfirst as already-rendered HTML: prose comes from the one server
   * renderer. */
  ledeHtml?: string | null;
  crumbs?: Crumb[] | null;
  /** The page's commands, in the aside cell. */
  aside?: ReactNode;
};

/** The page title block: eyebrow, display title, accent rule, lede, and an
 * optional aside holding the page's commands. Ported from editorial/Masthead. */
export function Masthead({ title, eyebrow, lede, ledeHtml, crumbs, aside }: MastheadProps) {
  return (
    <div className={styles.masthead}>
      <div className={styles.body}>
        {crumbs ? <Crumbs items={crumbs} /> : null}
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1 className="display">{title}</h1>
        <div className="rule-accent" />
        {ledeHtml ? (
          <div className="lede" dangerouslySetInnerHTML={{ __html: ledeHtml }} />
        ) : lede ? (
          <p className="lede">{lede}</p>
        ) : null}
      </div>
      {aside ? <div className={styles.aside}>{aside}</div> : null}
    </div>
  );
}
