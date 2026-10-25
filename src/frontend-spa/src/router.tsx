import { createBrowserRouter, Navigate } from "react-router";
import { Shell } from "./components/layout/shell";
import { WorldsNewPage } from "./pages/worlds/WorldsNewPage";
import { WorldOverviewPage } from "./pages/worlds/WorldOverviewPage";
import { WorldScope } from "./routes/world-scope";
import { WorldsPage } from "./pages/worlds/WorldsPage";
import { CharacterDetailPage } from "./pages/characters/CharacterDetailPage";
import { NpcDetailPage } from "./pages/npcs/NpcDetailPage";
import { PlaceDetailPage } from "./pages/places/PlaceDetailPage";
import { SessionsPage } from "./pages/sessions/SessionsPage";
import { StoriesPage } from "./pages/stories/StoriesPage";
import { PagesPage } from "./pages/pages/PagesPage";
import { SessionDocumentPage, StoryDocumentPage, PageDocumentPage } from "./pages/content/Documents";
import { SettingsPage } from "./pages/settings/SettingsPage";
import { AdminPage } from "./pages/admin/AdminPage";
import { CharactersPage } from "./pages/characters/CharactersPage";
import { NpcsPage } from "./pages/npcs/NpcsPage";
import { PlacesPage } from "./pages/places/PlacesPage";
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
          { path: "/settings", element: <SettingsPage />, handle: { title: "Impostazioni" } },
          { path: "/admin/users", element: <AdminPage />, handle: { title: "Utenti" } },
        ],
      },
      {
        // World scope: Shell inside the world payload provider, so the rail
        // shows the world identity, counts and pages.
        path: "/worlds/:worldId",
        element: <WorldScope />,
        children: [
          {
            index: true,
            element: <WorldOverviewPage />,
          },
          {
            path: "characters",
            element: <CharactersPage />,
            handle: { title: "Personaggi" },
          },
          {
            path: "characters/:characterId",
            element: <CharacterDetailPage />,
            handle: { title: "Personaggio" },
          },
          {
            path: "npcs",
            element: <NpcsPage />,
            handle: { title: "NPC" },
          },
          {
            path: "npcs/:npcId",
            element: <NpcDetailPage />,
            handle: { title: "NPC" },
          },
          {
            path: "places/:placeId",
            element: <PlaceDetailPage />,
            handle: { title: "Luogo" },
          },
          {
            path: "sessions",
            element: <SessionsPage />,
            handle: { title: "Sessioni" },
          },
          {
            path: "sessions/:sessionId",
            element: <SessionDocumentPage />,
            handle: { title: "Sessione" },
          },
          {
            path: "stories",
            element: <StoriesPage />,
            handle: { title: "Storie" },
          },
          {
            path: "stories/:storyId",
            element: <StoryDocumentPage />,
            handle: { title: "Storia" },
          },
          {
            path: "pages",
            element: <PagesPage />,
            handle: { title: "Pagine" },
          },
          {
            path: "pages/:slug",
            element: <PageDocumentPage />,
            handle: { title: "Pagina" },
          },
          {
            path: "places",
            element: <PlacesPage />,
            handle: { title: "Atlante dei luoghi" },
          },
        ],
      },
    ],
  },
  // An address nothing owns: the styled boundary, not the framework payload.
  { path: "*", element: <ErrorPage /> },
]);
