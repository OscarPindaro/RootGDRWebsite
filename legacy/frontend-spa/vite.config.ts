/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The backend (work stack, harness dev up) serves the API on 8001 and keeps
// serving /static (fonts and legacy assets). In production the FastAPI app
// serves this directory's built bundle itself; see the react plan.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // Document paths: characters/{id} is a client route now, everything
      // deeper is backend JSON; the other kinds' document URLs stay on the
      // JinjaX stack until their slices land. Production needs no rules: one
      // origin, and the views keep precedence over the SPA catch-all.
      // Every document URL is a client route now; only the deeper backend
      // JSON (renders, toggles, images, actions) proxies out.
      "^/worlds/[^/]+/(characters|npcs|places|sessions|stories|pages)/[^/]+/.+":
        "http://localhost:8001",
      // The collection creation posts (the draft triggers of the ledgers),
      // which sit one level under the list URL: JSON routes on the backend.
      "^/worlds/[^/]+/(sessions|stories|pages)/new$": "http://localhost:8001",
      "/api": "http://localhost:8001",
      "/auth": "http://localhost:8001",
      "/static": "http://localhost:8001",
      "/version": "http://localhost:8001",
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/testing/setup.ts",
    include: ["src/**/*.test.{ts,tsx}"],
    css: true,
  },
});
