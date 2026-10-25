import { useEffect, useState, type ReactNode } from "react";

/** The literal creation affordance for a collection grid: one grid cell
 * shaped like editorial.EntityCard, dashed and transparent, so it reads as
 * the card that is not there yet. Below 700px it renders as the compact
 * action row above the grid (the Jinja version moved the node with a script;
 * the React component re-renders instead). Ported from
 * editorial/CollectionCreate. */
export function CollectionCreate({
  action,
  label,
  hint,
  disabled,
  data_testid,
}: {
  action: () => Promise<void>;
  label: string;
  hint?: string | null;
  disabled?: boolean;
  data_testid?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ReactNode>(null);
  const [isPhone, setIsPhone] = useState(
    typeof window !== "undefined" ? window.matchMedia("(max-width: 700px)").matches : false,
  );

  useEffect(() => {
    const query = window.matchMedia("(max-width: 700px)");
    const update = () => setIsPhone(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const run = async () => {
    if (disabled || busy) return;
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Errore inatteso");
      setBusy(false);
    }
  };

  const className = [
    "collectionCreate",
    "collection-surface",
    isPhone ? "isActionRow" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <>
      {error ? (
        <p className="emptyStateDescription" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className={className}
        aria-label={label}
        disabled={disabled || busy}
        data-collection-action={isPhone ? "true" : undefined}
        data-testid={data_testid}
        onClick={run}
      >
        <span className="collectionCreateMedia" aria-hidden="true">
          <span className="collectionCreatePlus">+</span>
        </span>
        <span className="collectionCreateBody">
          <span className="collectionCreateLabel">{label}</span>
          {hint ? <span className="collectionCreateHint">{hint}</span> : null}
        </span>
      </button>
    </>
  );
}
