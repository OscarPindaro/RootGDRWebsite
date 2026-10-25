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
      // Document pages stay on the JinjaX stack while the editor is
      // deferred: anything one path level deeper than a SPA list goes to the
      // backend, which owns those URLs (production needs no rule: one origin).
      "^/worlds/[^/]+/(characters|npcs|places|pages|sessions|stories)/[^/]+":
        "http://localhost:8001",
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
