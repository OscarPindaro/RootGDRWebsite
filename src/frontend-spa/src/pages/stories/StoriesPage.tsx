import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { EmptyState } from "../../components/ui/empty-state";
import { IconButton } from "../../components/ui/icon-button";
import { Icon } from "../../components/ui/icon";
import { Masthead } from "../../components/editorial/masthead";
import { SectionHead } from "../../components/editorial/section-head";
import { StoryCard } from "../../components/editorial/story-card";
import { createStoryDraft, getStories } from "../../lib/content";
import { useWorldPayload } from "../../routes/world-scope";

/** The stories area: the narrative arcs as story cards. Ported from
 * pages/stories/StoryList. */
export function StoriesPage() {
  const { worldId = "" } = useParams();
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const canManage = payload?.context.role === "Master";

  const stories = useQuery({
    queryKey: ["world", worldId, "stories"],
    queryFn: () => getStories(worldId),
  });
  if (stories.isPending) return null;
  if (stories.isError) throw stories.error;

  const published = stories.data.filter((s) => !s.isDraft);
  const drafts = stories.data.filter((s) => s.isDraft);

  return (
    <main>
      <Masthead
        title="Storie"
        eyebrow={`${published.length} ${published.length === 1 ? "arco" : "archi"}`}
        lede="Archi narrativi che riassumono la campagna a un livello più alto delle singole partite."
        crumbs={[
          { label: "Mondi", href: "/worlds" },
          { label: "Storie", href: `/worlds/${worldId}/stories` },
        ]}
        aside={
          canManage ? (
            <IconButton
              icon={<Icon name="plus" size={20} />}
              label="Nuova storia"
              variant="primary"
              size="sm"
              onClick={async () => {
                await createStoryDraft(worldId);
                queryClient.removeQueries({ queryKey: ["world", worldId, "stories"] });
              }}
              data-testid="create-story"
            />
          ) : null
        }
      />
      {published.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-story),1fr))] gap-6">
          {published.map((story) => (
            <StoryCard
              key={story.id}
              href={`/worlds/${worldId}/stories/${story.id}`}
              tint={story.tint}
              title={story.title}
              summary={story.shortDescription}
              statusLabel="Storia"
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="book-open"
          title="Nessuna storia"
          description="Il filo della campagna comincia qui."
        />
      )}
      {drafts.length > 0 ? (
        <section className="section">
          <SectionHead title="Bozze" eyebrow="Non ancora pubblicate" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-card),1fr))] gap-6">
            {drafts.map((draft) => (
              <Link
                key={draft.id}
                to={`/worlds/${worldId}/stories/${draft.id}`}
                className="entityCard collection-surface"
              >
                <div className="entityCardMedia">
                  <span className="face" style={{ ["--c" as string]: `var(--${draft.tint})` }}>
                    <SectionHeadInline />
                  </span>
                </div>
                <div className="entityCardBody">
                  <h3 className="entityCardName">{draft.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function SectionHeadInline() {
  return <span className="eyebrow">Bozza</span>;
}
