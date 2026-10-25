import { useParams } from "react-router";
import { DocumentPage, type MutationApi } from "../../components/editorial/document";
import { clearCurrentPlace, deletePlace, getPlaceDetail, setCurrentPlace, togglePlaceDocument, updatePlace, } from "../../lib/places";
import type { DocumentDetail } from "../../components/editorial/document";
import type { CharacterRender } from "../../lib/characters";

export function PlaceDetailPage() {
  const { worldId = "", placeId = "" } = useParams();

  const api: MutationApi = {
    update: async (fields, expectedVersion) => (await updatePlace(worldId, placeId, fields, expectedVersion)) as unknown as DocumentDetail,
    toggle: (field, value) => togglePlaceDocument(worldId, placeId, field, value),
    remove: () => deletePlace(worldId, placeId),
    markCurrentPlace: () => setCurrentPlace(worldId, placeId),
    clearCurrentPlace: () => clearCurrentPlace(worldId),
    isCurrentPlace: undefined,
  };
  void api.isCurrentPlace;

  return (
    <DocumentPage
      kindLabel="Luogo"
      groupPath="places"
      documentKey={["world", worldId, "places", placeId]}
      load={async () => ({
        detail: (await getPlaceDetail(worldId, placeId)) as unknown as DocumentDetail,
        render: (await (await fetch(`/api/worlds/${worldId}/places/${placeId}/render`)).json()) as CharacterRender,
      })}
      api={api}
      identity="shape"
    />
  );
}
