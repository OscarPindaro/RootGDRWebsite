import type { ReactNode } from "react";

/** The head of a page section: rule, title, eyebrow and the section's own
 * commands. Ported from editorial/SectionHead; the classes are global
 * editorial vocabulary (styles/editorial.css). */
export function SectionHead({ title, eyebrow, action }: { title: string; eyebrow?: string; action?: ReactNode }) {
  return (
    <div className="sectionHead">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}
