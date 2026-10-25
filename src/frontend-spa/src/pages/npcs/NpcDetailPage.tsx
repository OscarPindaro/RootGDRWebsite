import { useParams } from "react-router";
import { deleteNpc, getNpcDetail, toggleNpcDocument, updateNpc, } from "../../lib/npcs";
import { DocumentPage, type MutationApi } from "../../components/editorial/document";

export function NpcDetailPage() {
  const { worldId = "", npcId = "" } = useParams();

  const api: MutationApi = {
    update: async (fields, expectedVersion) => updateNpc(worldId, npcId, fields, expectedVersion) as unknown as import("../../components/editorial/document").DocumentDetail,
    toggle: (field, value) => toggleNpcDocument(worldId, npcId, field, value),
    remove: () => deleteNpc(worldId, npcId),
  };

  return (
    <DocumentPage
      kindLabel="NPC"
      groupPath="npcs"
      documentKey={["world", worldId, "npcs", npcId]}
      load={async () => ({
        detail: (await getNpcDetail(worldId, npcId)) as unknown as import("../../components/editorial/document").DocumentDetail,
        render: (await (await fetch(`/api/worlds/${worldId}/npcs/${npcId}/render`)).json()) as import("../../lib/characters").CharacterRender,
      })}
      api={api}
      identity="animal"
    />
  );
}
