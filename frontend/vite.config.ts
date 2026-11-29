import { defineConfig } from "vite";

export default defineConfig({
  server: {
    fs: { allow: [".."] },
    proxy: Object.fromEntries(
      ["/api", "/auth"].map(path => [path, process.env.ROOTGDR_API_ORIGIN ?? "http://127.0.0.1:8001"]),
    ),
  },
});
