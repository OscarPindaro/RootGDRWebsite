import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Icon } from "../../components/ui/icon";
import { Pill } from "../../components/ui/pill";
import { meQuery, useSessionStatus } from "../../lib/session";
import { Crumbs } from "../../components/editorial/masthead";

/** The settings page: the symbol-style preference (icons or shapes). Ported
 * from pages/settings/Settings; the save posts the form the settings view
 * accepts and refreshes the identity query. */
export function SettingsPage() {
  const { user } = useSessionStatus();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const style = user?.symbolStyle === "shapes" ? "shapes" : "icons";

  const save = async (next: string) => {
    setError(null);
    try {
      // Plain form post (the settings view contract); the fragment answer is
      // ignored, the identity query refresh shows the choice everywhere.
      const response = await fetch("/settings", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `symbol_style=${next}`,
      });
      if (!response.ok) throw new Error(`Errore ${response.status}`);
      await queryClient.refetchQueries({ queryKey: meQuery.queryKey });
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Errore inatteso");
    }
  };

  return (
    <main>
      <Crumbs items={[{ label: "Impostazioni" }]} />
      <div className="sectionHead">
        <div>
          <span className="eyebrow">Preferenze</span>
          <h2>Simboli della navigazione</h2>
        </div>
      </div>
      <p className="lede" style={{ marginBottom: "1rem" }}>
        I segni delle sezioni: icone lineari o forme geometriche, nella barra di
        navigazione e nei titoli.
      </p>
      {user ? (
        <div className="docbarCommands">
          <SymbolOption
            active={style === "icons"}
            label="Icone"
            icon={<Icon name="star" size={18} />}
            onClick={() => void save("icons")}
          />
          <SymbolOption
            active={style === "shapes"}
            label="Forme"
            icon={<Pill variant="neutral">●</Pill>}
            onClick={() => void save("shapes")}
          />
        </div>
      ) : null}
      {saved ? <p className="eyebrow" role="status">Salvato</p> : null}
      {error ? <p className="emptyStateDescription" role="alert">{error}</p> : null}
    </main>
  );
}

function SymbolOption({
  active,
  label,
  icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex",
        gap: "0.5rem",
        alignItems: "center",
        padding: "0.4rem 0.8rem",
        border: "var(--rule-ink)",
        borderRadius: "var(--radius)",
        background: active ? "var(--paper-deep)" : "var(--surface)",
        cursor: "pointer",
        font: "inherit",
      }}
    >
      {icon}
      {label}
    </button>
  );
}
