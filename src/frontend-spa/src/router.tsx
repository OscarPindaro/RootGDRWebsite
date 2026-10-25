import { createBrowserRouter, Navigate } from "react-router";
import { LoginPage } from "./pages/login/LoginPage";
import { WorldsPage } from "./pages/WorldsPage";

// Phase A/B scaffold. Routes for later areas are added as they migrate; all
// paths must stay identical to the current application (see the react plan).
// Route protection arrives with the shell slice.
export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/worlds" replace /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/worlds", element: <WorldsPage /> },
]);
