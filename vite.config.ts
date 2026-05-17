import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { crx } from "@crxjs/vite-plugin";
import manifest from "./extension/manifest.json";
import path from "path";

export default defineConfig({
  root: path.resolve(__dirname, "extension"),
  plugins: [react(), crx({ manifest })],
  resolve: {
    alias: {
      "@/ai": path.resolve(__dirname, "ai"),
      "@/parsers": path.resolve(__dirname, "parsers"),
      "@/types": path.resolve(__dirname, "types"),
      "@/utils": path.resolve(__dirname, "utils"),
      "@/data": path.resolve(__dirname, "data"),
    },
  },
  define: {
    global: "globalThis",
  },
  build: {
    outDir: path.resolve(__dirname, "dist"),
    emptyOutDir: true,
  },
});
