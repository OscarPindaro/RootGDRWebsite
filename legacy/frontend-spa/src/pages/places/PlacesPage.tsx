import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { EntityCard } from "../../components/editorial/entity-card";
import { EmptyState } from "../../components/ui/empty-state";
import { Masthead } from "../../components/editorial/masthead";
import { SectionHead } from "../../components/editorial/section-head";
import { ShapeMark } from "../../components/ui/mark";
import { Icon } from "../../components/ui/icon";
import { IconButton } from "../../components/ui/icon-button";
import { getPlaces, createPlaceDraft, type PlaceSummary } from "../../lib/places";
import { useWorldPayload } from "../../routes/world-scope";

/** The atlas of places: the featured place beside its body, the rows of all
 * the others, the drafts. The creation command lives in the masthead aside,
 * Master-only. Ported from pages/places/PlaceList. */
export function PlacesPage() {
  const { worldId = "" } = useParams();
  const queryClient = useQueryClient();
  const payload = useWorldPayload();
  const canManage = payload?.context.role === "Master";
  const currentPlaceId = payload?.currentPlaceId ?? null;

  const places = useQuery({
    queryKey: ["world", worldId, "places"],
    queryFn: () => getPlaces(worldId),
  });
  if (places.isPending) return null;
  if (places.isError) throw places.error;

  const published = places.data.filter((p) => !p.isDraft);
  const drafts = places.data.filter((p) => p.isDraft);
  const [featured, ...rest] = published;

  return (
    <main>
      <Masthead
        title="Atlante dei luoghi"
        eyebrow={`${published.length} ${published.length === 1 ? "luogo" : "luoghi"}`}
        lede="Ogni radura ha un simbolo e un colore, così si riconosce a colpo d'occhio in una mappa, in una sessione o in un elenco."
        crumbs={[
          { label: "Mondi", href: "/worlds" },
          { label: "Luoghi", href: `/worlds/${worldId}/places` },
        ]}
        aside={
          canManage ? (
            <IconButton
              icon={<Icon name="plus" size={20} />}
              label="Nuovo luogo"
              variant="primary"
              size="sm"
              onClick={async () => {
                const created = await createPlaceDraft(worldId);
                queryClient.removeQueries({ queryKey: ["world", worldId, "places"] });
                window.location.assign(`/worlds/${worldId}/places/${created.id}`);
              }}
              data-testid="create-place"
            />
          ) : null
        }
      />
      {published.length > 0 ? (
        featured ? (
          <>
            <a
              className={`feature collection-surface`}
              href={`/worlds/${worldId}/places/${featured.id}`}
              style={{ marginBottom: "2.5rem" }}
            >
              <div className="featureMedia">
                {featured.imageUrl ? (
                  <img src={featured.imageUrl} alt="" />
                ) : (
                  <span
                    className="plogo plogoLg"
                    style={{ ["--c" as string]: `var(--${featured.tint})` }}
                  >
                    <ShapeMark shape={featured.shape} />
                  </span>
                )}
              </div>
              <div className="featureBody">
                <span className="eyebrow">
                  {featured.id === currentPlaceId ? "Scena corrente" : "In evidenza"}
                </span>
                <h2 className="featureTitle">{featured.name}</h2>
                <p className="lede">{featured.shortDescription}</p>
              </div>
            </a>
            {rest.length > 0 ? (
              <>
                <SectionHead title="Le altre radure" eyebrow="Resto dell'atlante" />
                <div className="rowList">
                  {rest.map((place) => (
                    <a
                      key={place.id}
                      className="row collection-surface"
                      href={`/worlds/${worldId}/places/${place.id}`}
                      style={{ ["--c" as string]: `var(--${place.tint})` }}
                    >
                      <ShapeMark shape={place.shape} />
                      <span>
                        <span className="rowName">{place.name}</span>
                        {place.shortDescription ? (
                          <>
                            <br />
                            <span className="rowDesc">{place.shortDescription}</span>
                          </>
                        ) : null}
                      </span>
                      <span className="rowMeta collection-meta">
                        {place.id === currentPlaceId ? "Scena corrente" : ""}
                      </span>
                    </a>
                  ))}
                </div>
              </>
            ) : null}
          </>
        ) : null
      ) : (
        <EmptyState icon="map-pin" title="Nessun luogo" description="L'atlante è vuoto." />
      )}
      {drafts.length > 0 ? (
        <section className="section">
          <SectionHead title="Bozze" eyebrow="Non ancora pubblicate" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-card),1fr))] gap-6">
            {drafts.map((draft) => (
              <EntityCard key={draft.id} item={cardOf(draft, worldId)} level={3} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function cardOf(place: PlaceSummary, worldId: string): { name: string; href: string; tint: string; title: string | null; animal: string; imageUrl: string | null; ownerLabel: string } {
  return {
    name: place.name,
    href: `/worlds/${worldId}/places/${place.id}`,
    tint: place.tint,
    title: null,
    animal: "",
    imageUrl: place.imageUrl,
    ownerLabel: "Luogo del Master",
  };
}
