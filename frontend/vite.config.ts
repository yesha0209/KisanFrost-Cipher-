import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

// The risk engine, weather client and reference data live in ../backend/shared and are
// used by BOTH the Lambda backend and this site (as an offline/direct fallback).
const shared = fileURLToPath(new URL("../backend/shared", import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@shared": shared } },
  server: { port: 5173, fs: { allow: [".."] } },
  build: { sourcemap: false, chunkSizeWarningLimit: 700 },
});
