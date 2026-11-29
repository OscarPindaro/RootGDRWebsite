import { useParams } from "react-router";
import { deleteNpc, getNpcDetail, getNpcTracks, toggleNpcDocument, updateNpc, updateNpcTracks } from "../../lib/npcs";
import { DocumentPage, type MutationApi } from "../../components/editorial/document";

export function NpcDetailPage() {
  const { worldId = "", npcId = "" } = useParams();

  const api: MutationApi = {
    update: async (fields) => updateNpc(worldId, npcId, fields) as unknown as import("../../components/editorial/document").DocumentDetail,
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
      tracks={{
        rows: [
          { key: "fatigue", label: "Fatica" },
          { key: "wounds", label: "Ferite" },
          { key: "wear", label: "Usura" },
          { key: "morale", label: "Morale" },
        ],
        capacity: 6,
        load: () => getNpcTracks(worldId, npcId),
        save: (tracks) =>
          updateNpcTracks(
            worldId,
            npcId,
            tracks as unknown as import("../../lib/npcs").NpcTracks,
          ),
      }}
    />
  );
}
