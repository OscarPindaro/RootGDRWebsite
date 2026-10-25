import { createBrowserRouter } from "react-router";
import { LoginPage } from "./pages/LoginPage";
import { WorldsPage } from "./pages/WorldsPage";

// Phase A scaffold. Routes for later areas are added as they migrate; all
// paths must stay identical to the current application (see the react plan).
export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/worlds", element: <WorldsPage /> },
]);
