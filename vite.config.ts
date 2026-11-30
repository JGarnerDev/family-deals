import { defineConfig } from "vitest/config";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";

// React Compiler, in tests too: the preset skips non-browser environments, and
// the specs should run the code the app runs. jeff-ui is a file: link outside
// node_modules, so its source is compiled here as well (hub PREFERENCES.md).
const compiler = reactCompilerPreset();
compiler.rolldown.applyToEnvironmentHook = undefined;

export default defineConfig({
  root: "app",
  plugins: [react(), babel({ presets: [compiler] })],
  // jeff-ui is a file: link with its own node_modules; one React only.
  resolve: { dedupe: ["react", "react-dom"] },
  // Fixed port, so a second copy fails instead of moving to the next one. Start it
  // with `npm run app` (it reuses one already running). The hub's AGENTS.md lists the ports.
  server: { port: 5178, strictPort: true },
  build: { outDir: "../dist", emptyOutDir: true },
  test: {
    root: ".",
    include: ["app/**/*.spec.{ts,tsx}"],
    environment: "node",
  },
});
