import { Masthead } from "../../components/editorial/masthead";
import { Quick } from "../../components/editorial/quick";
import { SectionHead } from "../../components/editorial/section-head";
import { ShapeMark } from "../../components/ui/mark";
import { StoryCard } from "../../components/editorial/story-card";
import { Timeline } from "../../components/editorial/timeline";
import { EmptyState } from "../../components/ui/empty-state";
import type { SymbolStyle } from "../../components/ui/mark";
import { useSessionStatus } from "../../lib/session";
import { buildQuicks } from "../../lib/worlds";
import { useWorldPayload } from "../../routes/world-scope";

/** The world overview: masthead with the rendered description, the strip of
 * quick tiles, the diary beside the open story arc, the current scene. Ported
 * from pages/worlds/WorldOverview. The create-session and settings commands
 * arrive with their areas; section-head links render only where a route
 * exists today. */
export function WorldOverviewPage() {
  const payload = useWorldPayload();
  const { user } = useSessionStatus();
  const symbolStyle: SymbolStyle = user?.symbolStyle === "shapes" ? "shapes" : "icons";

  if (!payload || !payload.context) return null;
  const { context, overview, description_html } = payload;

  return (
    <main>
      <Masthead
        title={context.name}
        eyebrow={context.role}
        ledeHtml={description_html ?? null}
        crumbs={[{ label: "Mondi", href: "/worlds" }, { label: context.name }]}
      />

      <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-quick),1fr))] gap-0">
        {buildQuicks(context.id, overview.counts).map((entry) => (
          <Quick key={entry.label} entry={entry} style={symbolStyle} />
        ))}
      </div>

      <section className="section grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-start gap-10 max-[1100px]:grid-cols-1">
        <div>
          <SectionHead title="Come è cambiato il mondo" eyebrow="Diario · ultime 4 sessioni" />
          {overview.diary.length > 0 ? (
            <Timeline entries={overview.diary} />
          ) : (
            <EmptyState
              compact
              icon="calendar"
              title="Ancora nessuna sessione"
              description="Il diario comparirà qui."
            />
          )}
        </div>
        <div>
          <SectionHead title="Storia in corso" eyebrow="Arco aperto" />
          {overview.open_story ? (
            <StoryCard
              href={overview.open_story.href}
              tint={overview.open_story.tint ?? "cobalt"}
              title={overview.open_story.title}
              summary={overview.open_story.description}
              statusLabel={overview.open_story.kind}
              level={3}
            />
          ) : (
            <EmptyState compact icon="book-open" title="Nessun arco narrativo aperto" />
          )}
        </div>
      </section>

      <section className="section">
        <SectionHead title="Dove sono adesso" eyebrow="Scena corrente" />
        {overview.current_place ? (
          <a
            className="wherenow collection-surface"
            href={overview.current_place.href}
            style={{ ["--c" as string]: `var(--${overview.current_place.tint ?? "p9"})` }}
          >
            <span className="plogo plogoLg" aria-hidden="true">
              <ShapeMark shape="rombo" />
            </span>
            <span className="wherenowName">{overview.current_place.title}</span>
            <span className="wherenowDesc">{overview.current_place.description}</span>
            {overview.current_place.meta ? (
              <span className="wherenowMeta">
                <span>{overview.current_place.meta}</span>
              </span>
            ) : null}
          </a>
        ) : (
          <EmptyState compact icon="map-pin" title="Nessuna scena corrente impostata" />
        )}
      </section>
    </main>
  );
}
