import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { EmptyState } from "../../components/ui/empty-state";
import { IconButton } from "../../components/ui/icon-button";
import { Icon } from "../../components/ui/icon";
import { Masthead } from "../../components/editorial/masthead";
import { SectionHead } from "../../components/editorial/section-head";
import { ShapeMark } from "../../components/ui/mark";
import { Pill } from "../../components/ui/pill";
import { Face } from "../../components/editorial/face";
import { createSessionDraft, getSessions } from "../../lib/content";
import { useWorldPayload } from "../../routes/world-scope";

/** The sessions ledger: the register of the played evenings, newest first.
 * Ported from pages/sessions/SessionList + editorial/Ledger. */
export function SessionsPage() {
  const { worldId = "" } = useParams();
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const canManage = payload?.context.role === "Master";

  const sessions = useQuery({
    queryKey: ["world", worldId, "sessions"],
    queryFn: () => getSessions(worldId),
  });
  if (sessions.isPending) return null;
  if (sessions.isError) throw sessions.error;

  const published = sessions.data.filter((s) => !s.isDraft);
  const drafts = sessions.data.filter((s) => s.isDraft);

  return (
    <main>
      <Masthead
        title="Registro delle sessioni"
        eyebrow={`${published.length} ${published.length === 1 ? "sessione" : "sessioni"}`}
        lede="Dalla più recente. Ogni sessione ha un colore che la segue anche nelle timeline e nelle schede dei personaggi."
        crumbs={[
          { label: "Mondi", href: "/worlds" },
          { label: "Sessioni", href: `/worlds/${worldId}/sessions` },
        ]}
        aside={
          canManage ? (
            <IconButton
              icon={<Icon name="plus" size={20} />}
              label="Nuova sessione"
              variant="primary"
              size="sm"
              onClick={async () => {
                await createSessionDraft(worldId);
                queryClient.removeQueries({ queryKey: ["world", worldId, "sessions"] });
              }}
              data-testid="create-session"
            />
          ) : null
        }
      />
      {published.length > 0 ? (
        <Ledger
          columns={["N°", "Data", "Sessione", ""]}
          rows={published.map((session, index) => ({
            href: `/worlds/${worldId}/sessions/${session.id}`,
            tint: session.tint,
            number: String(published.length - index).padStart(2, "0"),
            meta: session.inWorldDate ?? session.realDate,
            title: session.title,
            summary: session.shortDescription,
          }))}
        />
      ) : (
        <EmptyState
          icon="calendar"
          title="Nessuna sessione"
          description="Il registro è vuoto: la prima registrazione apre il diario."
        />
      )}
      {drafts.length > 0 ? (
        <section className="section">
          <SectionHead title="Bozze" eyebrow="Non ancora pubblicate" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-card),1fr))] gap-6">
            {drafts.map((draft) => (
              <a
                key={draft.id}
                className="entityCard collection-surface"
                href={`/worlds/${worldId}/sessions/${draft.id}`}
              >
                <div className="entityCardMedia">
                  <Face tint={draft.tint} shape="semicerchio" />
                </div>
                <div className="entityCardBody">
                  <h3 className="entityCardName">{draft.title}</h3>
                  <span className="entityCardOwner collection-meta">
                    <Pill variant="draft">Bozza</Pill>
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : null}
      {canManage ? <ShapeMark shape="cerchio" className="hidden" /> : null}
    </main>
  );
}

function Ledger({
  columns,
  rows,
}: {
  columns: string[];
  rows: { href: string; tint: string; number: string; meta: string; title: string; summary: string }[];
}) {
  return (
    <div className="ledger">
      <div className="ledgerHead">
        {columns.map((column) => (
          <span className="eyebrow" key={column}>
            {column}
          </span>
        ))}
      </div>
      {rows.map((row) => (
        <a
          key={row.href}
          className="ledgerRow"
          href={row.href}
          style={{ ["--c" as string]: `var(--${row.tint})` }}
        >
          <span className="ledgerNum">{row.number}</span>
          <span className="ledgerDate">{row.meta}</span>
          <span>
            <span className="ledgerTitle">{row.title}</span>
            {row.summary ? <span className="ledgerSum">{row.summary}</span> : null}
          </span>
          <span />
        </a>
      ))}
    </div>
  );
}
