import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    cli: 'src/cli.ts'
  },
  format: ['esm'],
  target: 'node18',
  sourcemap: true,
  clean: true,
  dts: true,
  minify: false,
  treeshake: true,
  splitting: false,
  keepNames: true,
  skipNodeModulesBundle: true,
  outDir: 'dist'
});
