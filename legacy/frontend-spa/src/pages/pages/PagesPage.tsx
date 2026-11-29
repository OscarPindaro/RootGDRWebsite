import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { EmptyState } from "../../components/ui/empty-state";
import { IconButton } from "../../components/ui/icon-button";
import { Icon } from "../../components/ui/icon";
import { Masthead } from "../../components/editorial/masthead";
import { createPageDraft, getPages, type PageSummary } from "../../lib/content";
import { useWorldPayload } from "../../routes/world-scope";

/** The static pages: the reference material, as a ledger of rows. Ported
 * from pages/pages/PageList. */
export function PagesPage() {
  const { worldId = "" } = useParams();
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const canManage = payload?.context.role === "Master";

  const pages = useQuery({
    queryKey: ["world", worldId, "pages"],
    queryFn: () => getPages(worldId),
  });
  if (pages.isPending) return null;
  if (pages.isError) throw pages.error;

  const published = pages.data.filter((p) => !p.isDraft);
  const drafts = pages.data.filter((p) => p.isDraft);

  return (
    <main>
      <Masthead
        title="Pagine di riferimento"
        eyebrow={`${published.length} ${published.length === 1 ? "pagina" : "pagine"}`}
        lede="Materiale statico: regole di casa, fazioni, calendario e storia. L'ordine è quello con cui compaiono nella navigazione."
        crumbs={[
          { label: "Mondi", href: "/worlds" },
          { label: "Pagine", href: `/worlds/${worldId}/pages` },
        ]}
        aside={
          canManage ? (
            <IconButton
              icon={<Icon name="plus" size={20} />}
              label="Nuova pagina"
              variant="primary"
              size="sm"
              onClick={async () => {
                await createPageDraft(worldId);
                queryClient.removeQueries({ queryKey: ["world", worldId, "pages"] });
              }}
              data-testid="create-page"
            />
          ) : null
        }
      />
      {published.length > 0 ? (
        <Ledger worldId={worldId} pages={published} />
      ) : (
        <EmptyState icon="file-text" title="Nessuna pagina" description="La prima pagina crea la sezione." />
      )}
      {drafts.length > 0 ? (
        <section className="section">
          <SectionHeadInline />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-card),1fr))] gap-6">
            {drafts.map((draft) => (
              <a
                key={draft.id}
                className="entityCard collection-surface"
                href={`/worlds/${worldId}/pages/${draft.slug}`}
              >
                <div className="entityCardMedia">
                  <span className="face" style={{ ["--c" as string]: `var(--${draft.tint})` }}>
                    <span className="faceEmoji">📄</span>
                  </span>
                </div>
                <div className="entityCardBody">
                  <h3 className="entityCardName">{draft.title}</h3>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function SectionHeadInline() {
  return (
    <div className="sectionHead">
      <div>
        <span className="eyebrow">Non ancora pubblicate</span>
        <h2>Bozze</h2>
      </div>
    </div>
  );
}

function Ledger({ worldId, pages }: { worldId: string; pages: PageSummary[] }) {
  return (
    <div className="ledger">
      <div className="ledgerHead">
        <span className="eyebrow">Pos.</span>
        <span className="eyebrow">Slug</span>
        <span className="eyebrow">Titolo</span>
        <span className="eyebrow">Aggiornata</span>
      </div>
      {pages.map((page) => (
        <a
          key={page.id}
          className="ledgerRow"
          href={`/worlds/${worldId}/pages/${page.slug}`}
          style={{ ["--c" as string]: `var(--${page.tint})` }}
        >
          <span className="ledgerNum">{String(page.menuPosition).padStart(2, "0")}</span>
          <span className="ledgerDate">{page.slug}</span>
          <span>
            <span className="ledgerTitle">{page.title}</span>
            {page.shortDescription ? <span className="ledgerSum">{page.shortDescription}</span> : null}
          </span>
          <span className="ledgerDate">{page.updatedAt.slice(0, 10)}</span>
        </a>
      ))}
    </div>
  );
}
