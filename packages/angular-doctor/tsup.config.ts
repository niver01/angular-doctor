import { defineConfig, type Options } from "tsup";

const sharedConfig: Options = {
  format: ["esm"] as const,
  target: "node18" as const,
  sourcemap: true,
  dts: true,
  minify: false,
  treeshake: true,
  splitting: false,
  keepNames: true,
  skipNodeModulesBundle: true,
  outDir: "dist",
} as const;

export default defineConfig([
  // Library entry — no shebang
  {
    ...sharedConfig,
    entry: { index: "src/index.ts" },
    clean: true,
  },
  // CLI entry — inject shebang banner and mark the output executable
  {
    ...sharedConfig,
    entry: { cli: "src/cli.ts" },
    clean: false, // do not wipe the index output already written above
    banner: { js: "#!/usr/bin/env node" },
    async onSuccess() {
      const { chmod } = await import("node:fs/promises");
      await chmod("dist/cli.js", 0o755).catch(() => {
        // chmod is a no-op on Windows; ignore the error
      });
    },
  },
]);
