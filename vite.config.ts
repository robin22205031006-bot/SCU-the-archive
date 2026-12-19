import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";

const srcDir = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig(({ command }) => ({
  css: {
    transformer: "lightningcss",
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      "@": srcDir,
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ],
    ignoreOutdatedRequests: true,
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
    hmr: {
      overlay: false,
    },
    watch: {
      ignored: [
        "**/node_modules/**",
        "**/dist/**",
        "**/.output/**",
        "**/android/**",
        "**/lore-export/**",
        "**/public/lore-export/**",
        "**/drizzle/**",
        "**/.agents/**",
        "**/.lovable/**",
        "**/codex/**",
        "**/src/test/**",
      ],
    },
  },
  preview: {
    host: "0.0.0.0",
    port: 3000,
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      importProtection: {
        behavior: "error",
        client: {
          files: ["**/server/**"],
          specifiers: ["server-only"],
        },
      },
    }),
    ...(command === "build"
      ? [
          nitro({
            preset: "node-server",
            output: {
              dir: "dist",
              serverDir: "dist/server",
              publicDir: "dist/public",
            },
          }),
        ]
      : []),
    viteReact(),
  ],
}));
