import { defineConfig, type UserConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

const isLovable =
  process.env["LOVABLE_SANDBOX"] === "1" ||
  Boolean(process.env["DEV_SERVER__PROJECT_PATH"]) ||
  Boolean(process.env["LOVABLE_NITRO_PRESET"]);

export default defineConfig(async (env): Promise<UserConfig> => {
  if (isLovable) {
    const { defineConfig: lovableDefineConfig } = await import("@lovable.dev/vite-tanstack-config");
    return lovableDefineConfig()(env);
  }

  return {
    resolve: {
      tsconfigPaths: true,
      dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
      hmr: false,
    },
    preview: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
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
      ...(env.command === "build"
        ? [
            nitro({
              preset: "node-server",
              output: {
                dir: "dist",
                serverDir: "dist/server",
                publicDir: "dist/client",
              },
            }),
          ]
        : []),
      viteReact(),
    ],
  };
});
