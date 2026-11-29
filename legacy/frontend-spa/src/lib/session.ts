import { useQuery } from "@tanstack/react-query";
import { getJson } from "./api";

/** The backend serializes AppBaseModel schemas with camelCase aliases. */
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  symbolStyle: string;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

/** The session identity: one query, refreshed on login/logout. The server
 * self-heals expired cookies inside get_current_user, so no client-side
 * refresh logic exists or is needed. No retry: a 401 is an answer, not a
 * failure to repeat. */
export const meQuery = {
  queryKey: ["me"],
  queryFn: (): Promise<CurrentUser> => getJson<CurrentUser>("/auth/me"),
  retry: false,
};

export function useCurrentUser() {
  return useQuery(meQuery);
}

export function useSessionStatus() {
  const query = useQuery(meQuery);
  return {
    user: query.data,
    isPending: query.isPending,
    isUnauthenticated: query.isError,
  };
}
