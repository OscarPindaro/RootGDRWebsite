import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { CollectionCreate } from "../../components/editorial/collection-create";
import { EntityCard } from "../../components/editorial/entity-card";
import { Masthead } from "../../components/editorial/masthead";
import { SectionHead } from "../../components/editorial/section-head";
import {
  createCharacterDraft,
  getCharacters,
  toCard,
  type CharacterCard,
} from "../../lib/characters";

/** The characters collection: the entity-card grid with the creation card,
 * then the drafts section. Cards navigate by full page load onto the
 * document surface (still JinjaX until the editor migrates). Ported from
 * pages/characters/CharacterList. */
export function CharactersPage() {
  const { worldId = "" } = useParams();
  const queryClient = useQueryClient();

  const characters = useQuery({
    queryKey: ["world", worldId, "characters"],
    queryFn: () => getCharacters(worldId),
  });
  if (characters.isPending) return null;
  if (characters.isError) throw characters.error;

  const published = characters.data.filter((c) => !c.isDraft);
  const drafts = characters.data.filter((c) => c.isDraft);
  const eyebrow = `${published.length} ${published.length === 1 ? "scheda" : "schede"}`;

  return (
    <main>
      <Masthead
        title="Personaggi"
        eyebrow={eyebrow}
        lede="I giocatori gestiscono le proprie schede; il Master vede e modifica tutto."
        crumbs={[
          { label: "Mondi", href: "/worlds" },
          { label: "Personaggi", href: `/worlds/${worldId}/characters` },
        ]}
      />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-card),1fr))] gap-6">
        {published.map((character) => (
          <EntityCard key={character.id} item={toCard(character, worldId)} />
        ))}
        <CollectionCreate
          action={async () => {
            const created = await createCharacterDraft(worldId);
            queryClient.removeQueries({ queryKey: ["world", worldId, "characters"] });
            // The document surface is the JinjaX page while the editor is
            // deferred: a full page load, same origin and session. The wait
            // matters: FastAPI commits the transaction after the response is
            // sent, and aborting the connection by navigating immediately
            // would roll the creation back. (A backend change — commit before
            // send — is a recorded possible follow-up; then this beat goes.)
            await new Promise((resolve) => setTimeout(resolve, 250));
            window.location.assign(`/worlds/${worldId}/characters/${created.id}`);
          }}
          label="Nuovo personaggio"
          hint={
            published.length === 0
              ? "Nessun personaggio: creane uno per cominciare."
              : null
          }
          data_testid="create-character"
        />
      </div>
      {drafts.length > 0 ? (
        <section className="section">
          <SectionHead title="Bozze" eyebrow="Non ancora pubblicate" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-card),1fr))] gap-6">
            {drafts.map((draft) => (
              <EntityCard key={draft.id} item={toCard(draft, worldId)} level={3} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

export type { CharacterCard };
