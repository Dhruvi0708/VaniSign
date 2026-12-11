import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { localLessonPlugin } from "./server/localLesson.mjs";

export default defineConfig({
  plugins: [react(), localLessonPlugin()],
  build: {
    rollupOptions: {
      input: {
        welcome: resolve(import.meta.dirname, "index.html"),
        learning: resolve(import.meta.dirname, "learning.html"),
      },
    },
  },
});
