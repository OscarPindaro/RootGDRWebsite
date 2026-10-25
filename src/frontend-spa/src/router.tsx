import { createBrowserRouter, Navigate } from "react-router";
import { LoginPage } from "./pages/login/LoginPage";
import { RequireGuest } from "./routes/guards";
import { RequireAuth } from "./routes/guards";
import { Shell } from "./components/layout/shell";
import { WorldsPage } from "./pages/WorldsPage";

// Routes for later areas are added as they migrate; all paths must stay
// identical to the current application (see the react plan). Login carries
// its own inverse guard; authed pages live under the RequireAuth layout.
export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/worlds" replace /> },
  {
    path: "/login",
    element: (
      <RequireGuest>
        <LoginPage />
      </RequireGuest>
    ),
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <Shell />,
        children: [
          {
            path: "/worlds",
            element: <WorldsPage />,
            handle: { title: "I miei mondi" },
          },
        ],
      },
    ],
  },
]);
