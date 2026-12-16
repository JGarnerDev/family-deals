import { defineConfig } from "vitest/config";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { VitePWA } from "vite-plugin-pwa";

// React Compiler, in tests too: the preset skips non-browser environments, and
// the specs should run the code the app runs. jeff-ui is a file: link outside
// node_modules, so its source is compiled here as well (hub PREFERENCES.md).
const compiler = reactCompilerPreset();
compiler.rolldown.applyToEnvironmentHook = undefined;

export default defineConfig(({ command }) => ({
  root: "app",
  // GitHub Pages serves the build at /family-deals/ (`npm run deploy`).
  base: command === "build" ? "/family-deals/" : "/",
  plugins: [
    react(),
    babel({ presets: [compiler] }),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Family Deals",
        short_name: "Deals",
        description: "The cheapest diapers near Sherbrooke metro, per diaper",
        display: "standalone",
        background_color: "#111418",
        theme_color: "#111418",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // This week's prices: the network when there is one, the last copy offline.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith("/data/deals.json"),
            handler: "NetworkFirst",
            options: { cacheName: "deals", networkTimeoutSeconds: 5 },
          },
        ],
      },
    }),
  ],
  // jeff-ui is a file: link with its own node_modules; one React only.
  resolve: { dedupe: ["react", "react-dom"] },
  // Fixed port, so a second copy fails instead of moving to the next one. Start it
  // with `npm run app` (it reuses one already running). The hub's AGENTS.md lists the ports.
  server: { port: 5178, strictPort: true },
  build: { outDir: "../dist", emptyOutDir: true },
  test: {
    root: ".",
    include: ["app/**/*.spec.{ts,tsx}", "phone/src/**/*.spec.ts"],
    environment: "node",
  },
}));
