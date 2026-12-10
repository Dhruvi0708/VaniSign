import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        welcome: resolve(import.meta.dirname, "index.html"),
        learning: resolve(import.meta.dirname, "learning.html"),
      },
    },
  },
});
