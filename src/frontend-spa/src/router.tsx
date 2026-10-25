import { createBrowserRouter, Navigate } from "react-router";
import { Shell } from "./components/layout/shell";
import { WorldsNewPage } from "./pages/worlds/WorldsNewPage";
import { WorldOverviewPlaceholder } from "./pages/worlds/WorldOverviewPlaceholder";
import { WorldsPage } from "./pages/worlds/WorldsPage";
import { ErrorPage } from "./pages/errors/ErrorPage";
import { RequireGuest } from "./routes/guards";
import { RequireAuth } from "./routes/guards";
import { LoginPage } from "./pages/login/LoginPage";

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
    errorElement: <ErrorPage />,
  },
  {
    element: <RequireAuth />,
    errorElement: <ErrorPage />,
    children: [
      {
        element: <Shell />,
        children: [
          { path: "/worlds", element: <WorldsPage />, handle: { title: "I tuoi mondi" } },
          { path: "/worlds/new", element: <WorldsNewPage />, handle: { title: "Nuovo mondo" } },
          {
            path: "/worlds/:worldId",
            element: <WorldOverviewPlaceholder />,
            handle: { title: "Mondo" },
          },
        ],
      },
    ],
  },
  // An address nothing owns: the styled boundary, not the framework payload.
  { path: "*", element: <ErrorPage /> },
]);
