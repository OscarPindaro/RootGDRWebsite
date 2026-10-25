import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { CollectionCreate } from "../../components/editorial/collection-create";
import { EntityCard } from "../../components/editorial/entity-card";
import { EmptyState } from "../../components/ui/empty-state";
import { Masthead } from "../../components/editorial/masthead";
import { SectionHead } from "../../components/editorial/section-head";
import { createNpcDraft, getNpcs, type NpcSummary } from "../../lib/npcs";
import { useWorldPayload } from "../../routes/world-scope";
import type { CharacterCard } from "../../lib/characters";

/** The NPC collection: Master-written cards. Same language as the character
 * collection with the NPC badge; the creation entry is Master-only. Ported
 * from pages/npcs/NpcList. */
export function NpcsPage() {
  const { worldId = "" } = useParams();
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const canManage = payload?.context.role === "Master";

  const npcs = useQuery({
    queryKey: ["world", worldId, "npcs"],
    queryFn: () => getNpcs(worldId),
  });
  if (npcs.isPending) return null;
  if (npcs.isError) throw npcs.error;

  const published = npcs.data.filter((n) => !n.isDraft);
  const drafts = npcs.data.filter((n) => n.isDraft);
  const eyebrow = `${published.length} ${published.length === 1 ? "scheda" : "schede"}`;
  const cards = published.map((npc) => cardOf(npc, worldId));

  return (
    <main>
      <Masthead
        title="NPC"
        eyebrow={eyebrow}
        lede="Schede scritte e mantenute dal Master. I giocatori le leggono; qui stanno anche i segreti che non devono ancora sapere."
        crumbs={[
          { label: "Mondi", href: "/worlds" },
          { label: "NPC", href: `/worlds/${worldId}/npcs` },
        ]}
      />
      {cards.length > 0 || canManage ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-card),1fr))] gap-6">
          {cards.map((card) => (
            <EntityCard key={card.href} item={card} npc />
          ))}
          {canManage ? (
            <CollectionCreate
              action={async () => {
                const created = await createNpcDraft(worldId);
                queryClient.removeQueries({ queryKey: ["world", worldId, "npcs"] });
                // The document surface is the JinjaX page while the editor is
                // deferred: full page load, same origin and session.
                window.location.assign(`/worlds/${worldId}/npcs/${created.id}`);
              }}
              label="Nuovo NPC"
              hint={cards.length === 0 ? "Nessun NPC: creane uno per cominciare." : null}
              data_testid="create-npc"
            />
          ) : null}
        </div>
      ) : (
        <EmptyState icon="user" title="Nessun NPC" description="Il Master non ne ha ancora creato nessuno." />
      )}
      {drafts.length > 0 ? (
        <section className="section">
          <SectionHead title="Bozze" eyebrow="Non ancora pubblicate" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-card),1fr))] gap-6">
            {drafts.map((draft) => (
              <EntityCard key={draft.id} item={cardOf(draft, worldId)} npc level={3} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function cardOf(npc: NpcSummary, worldId: string): CharacterCard {
  return {
    name: npc.name,
    href: `/worlds/${worldId}/npcs/${npc.id}`,
    tint: npc.tint,
    title: npc.title,
    animal: npc.animal,
    imageUrl: npc.imageUrl,
    ownerLabel: "NPC del Master",
  };
}
