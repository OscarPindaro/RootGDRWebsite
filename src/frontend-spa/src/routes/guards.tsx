import { Navigate, Outlet } from "react-router";
import { useSessionStatus } from "../lib/session";

/** The signed-out boot screen: paper, ink-free, nothing clickable. */
function BootScreen() {
  return <div style={{ minHeight: "100vh", background: "var(--paper)" }} />;
}

/** Auth guard for client-rendered pages: the session identity comes from
 * `GET /auth/me`; a 401 routes to the login, mirroring the JinjaX redirect.
 * The `me` query must also be invalidated (not just navigated around) when
 * the session changes — the login and the user menu do that. */
export function RequireAuth() {
  const { user, isPending, isUnauthenticated } = useSessionStatus();
  if (isPending) return <BootScreen />;
  if (isUnauthenticated || !user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

/** Inverse guard on the login page: already signed-in users skip the form,
 * like the redirect the JinjaX login applies. */
export function RequireGuest({ children }: { children: React.ReactNode }) {
  const { user, isPending } = useSessionStatus();
  if (isPending) return <BootScreen />;
  if (user) return <Navigate to="/worlds" replace />;
  return children;
}
