// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";
import { liveVoiceDev } from "./live-vite-plugin";
import { VitePWA } from "vite-plugin-pwa";

// Offline copy of the Hub's page files so Local models reopens with no internet. Registered only by
// src/lib/pwa-register.ts on the published site; nothing from the backend, /api, /mcp or Ollama is cached.
const offlineCache = VitePWA({
  registerType: "autoUpdate",
  injectRegister: null,
  manifest: false,
  filename: "sw.js",
  outDir: "dist/client",
  devOptions: { enabled: false },
  workbox: {
    navigateFallback: null,
    globPatterns: ["**/*.{js,css,ico,svg,woff2,py}"],
    cleanupOutdatedCaches: true,
    runtimeCaching: [
      {
        urlPattern: ({ request, url }) =>
          request.mode === "navigate" &&
          url.origin === self.location.origin &&
          !/^\/(~oauth|api|mcp|game|\.well-known)(\/|$)/.test(url.pathname),
        handler: "NetworkFirst",
        options: {
          // A page never opened before has no stored copy: offline, hand back the stored Local models
          // page frame; the app then routes from the address (and sends the owner to Local models).
          plugins: [
            {
              handlerDidError: async () => (await caches.match("/local-models")) ?? Response.error(),
            },
          ],
        },
      },
    ],
  },
});

export default defineConfig({
  plugins: [mcpPlugin(), liveVoiceDev(), offlineCache],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
