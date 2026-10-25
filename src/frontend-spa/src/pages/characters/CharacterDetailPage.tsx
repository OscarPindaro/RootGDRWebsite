import { useParams } from "react-router";
import { DocumentPage, type MutationApi } from "../../components/editorial/document";
import {
  deleteCharacter,
  getCharacterDetail,
  toggleDocument,
  updateCharacter,
} from "../../lib/characters";

/** The character document (E1–E3): the shared surface with the animal
 * identity. Ported from pages/characters/CharacterDetail. */
export function CharacterDetailPage() {
  const { worldId = "", characterId = "" } = useParams();

  const api: MutationApi = {
    update: (fields, expectedVersion) =>
      updateCharacter(worldId, characterId, fields, expectedVersion),
    toggle: (field, value) => toggleDocument(worldId, characterId, field, value),
    remove: () => deleteCharacter(worldId, characterId),
  };

  return (
    <DocumentPage
      kindLabel="Personaggio"
      groupPath="characters"
      documentKey={["world", worldId, "characters", characterId]}
      load={() => getCharacterDetail(worldId, characterId)}
      api={api}
      identity="animal"
    />
  );
}
