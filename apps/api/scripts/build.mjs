#!/usr/bin/env node
// Build de production de l'API : bundle ESM autonome dans dist/server.js.
// Les packages workspace (@visago/*) sont inlinés ; les dépendances npm restent
// externes et sont résolues depuis node_modules à l'exécution.
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(packageDir, 'dist');

await rm(outDir, { recursive: true, force: true });

await build({
  entryPoints: [path.join(packageDir, 'src/server.ts')],
  outfile: path.join(outDir, 'server.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: false,
  logLevel: 'info',
  plugins: [
    {
      name: 'externalize-npm-packages',
      setup(pluginBuild) {
        pluginBuild.onResolve({ filter: /^[^./]/ }, (args) => {
          if (args.kind === 'entry-point') return null;
          if (path.isAbsolute(args.path)) return null;
          if (args.path.startsWith('@visago/')) return null;
          return { path: args.path, external: true };
        });
      },
    },
  ],
});
