import { defineConfig, type UserConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

const isLovable =
  process.env["LOVABLE_SANDBOX"] === "1" ||
  Boolean(process.env["DEV_SERVER__PROJECT_PATH"]) ||
  Boolean(process.env["LOVABLE_NITRO_PRESET"]);

function denyPrivatePathsPlugin() {
  const blocked = [
    /^\/lore-export(\/|$)/i,
    /^\/drizzle(\/|$)/i,
    /^\/src\/data(\/|$)/i,
    /^\/\.env/i,
    /^\/@fs\/.*\/(lore-export|drizzle|src\/data|\.env)/i,
  ];
  const middleware = (
    req: { url?: string },
    res: { statusCode: number; end: (s: string) => void },
    next: () => void,
  ) => {
    const rawPath = (req.url ?? "").split("?")[0] ?? "";
    let pathname = rawPath;
    try {
      pathname = decodeURIComponent(rawPath);
    } catch {
      res.statusCode = 400;
      res.end("Bad Request");
      return;
    }
    if (blocked.some((re) => re.test(pathname))) {
      res.statusCode = 403;
      res.end("Forbidden");
      return;
    }
    next();
  };
  return {
    name: "deny-private-paths",
    configureServer(server: { middlewares: { use: (fn: typeof middleware) => void } }) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server: { middlewares: { use: (fn: typeof middleware) => void } }) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(async (env): Promise<UserConfig> => {
  if (isLovable) {
    const { defineConfig: lovableDefineConfig } = await import("@lovable.dev/vite-tanstack-config");
    const base = (await lovableDefineConfig()(env)) as UserConfig;
    const prevDeny = base.server?.fs?.deny ?? [];
    return {
      ...base,
      plugins: [denyPrivatePathsPlugin(), ...(base.plugins ?? [])],
      server: {
        ...base.server,
        fs: {
          ...base.server?.fs,
          deny: [
            ...prevDeny,
            ".env",
            ".env.*",
            "lore-export",
            "lore-export/**",
            "drizzle/**",
            "src/data/**",
          ],
        },
      },
    };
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
      fs: {
        deny: [".env", ".env.*", "lore-export", "lore-export/**", "drizzle/**", "src/data/**"],
      },
    },
    preview: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
    },
    plugins: [
      denyPrivatePathsPlugin(),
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
