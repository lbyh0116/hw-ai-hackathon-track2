import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "trace-dev-bootstrap",
      apply: "serve",
      transformIndexHtml(html) {
        return html.replace(
          "script-src 'self'",
          "script-src 'self' 'unsafe-inline'",
        );
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: { math: ["katex"], animation: ["motion/react"] },
      },
    },
  },
});
