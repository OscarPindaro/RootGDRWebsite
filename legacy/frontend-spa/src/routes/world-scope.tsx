import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { Outlet, useParams } from "react-router";
import { Shell } from "../components/layout/shell";
import { getWorldOverview, type WorldOverviewPayload } from "../lib/worlds";
import { ApiError } from "../lib/api";
import { BootScreen } from "./boot";

/** Everything the world-scoped routes share: the rail identity, the section
 * counts, the rail pages and the rendered description. One query, provided
 * to the shell and the page. */
const WorldPayloadContext = createContext<WorldOverviewPayload | null>(null);

export function useWorldPayload(): WorldOverviewPayload | null {
  return useContext(WorldPayloadContext);
}

export function WorldScope() {
  const { worldId = "" } = useParams();

  const overview = useQuery({
    queryKey: ["world", worldId, "overview"],
    queryFn: () => getWorldOverview(worldId),
    enabled: worldId !== "",
    // A world the user cannot read is a dead end: render the styled error
    // boundary rather than a wrong page.
    retry: false,
  });
  if (overview.isPending) return <BootScreen />;
  if (overview.isError) throw overview.error;

  return (
    <WorldPayloadContext.Provider value={overview.data}>
      <Shell>
        <Outlet />
      </Shell>
    </WorldPayloadContext.Provider>
  );
}

export function useWorldScopeError(): unknown {
  const { worldId = "" } = useParams();
  void ApiError;
  return worldId;
}
