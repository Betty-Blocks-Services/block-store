/* global Bun */
// Pre-bundles a fixed list of approved npm packages into browser-ready ESM
// under public/runtime-modules/{pkg}/{version}/index.js, plus a manifest.json
// the runtime resolver consults to decide local-vs-remote.
//
// Why pre-bundle (vs serving node_modules raw):
//   - npm packages routinely contain CommonJS, Node built-ins, conditional
//     exports, unresolved bare imports. Browsers can't consume them directly.
//   - Bundling produces a single browser-ready ESM file per package, with
//     react/react-dom externalized so they share window.React via the bridge.
//
// Run:  bun scripts/build-runtime-modules.js

import { mkdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

// Resolve "autonumeric/src/main.js" through node module resolution so Bun's
// bundler gets an absolute filesystem path. Bare specifiers given to
// Bun.build's entrypoints aren't resolved via node_modules the same way as
// import() — they're treated as a path. Using createRequire().resolve avoids
// that footgun and works for any subpath we want to target.
const resolveEntry = (specifier) => require.resolve(specifier);

// Single source of truth for what we host locally. Add a row, re-run, done.
//
// `entry` notes:
//   - Prefer the package's ESM entrypoint when one exists; with target:
//     'browser' Bun otherwise prefers a package's `browser` field which is
//     often a UMD bundle, and we lose named exports / get a re-wrapped shape.
//   - autonumeric's package.json declares `module: "src/main.js"` (a clean
//     `export default AutoNumeric`), so we point straight at it.
const DEPENDENCIES = [
  {
    package: 'autonumeric',
    version: '4.10.10',
    entry: 'autonumeric/src/main.js',
  },
];

const PUBLIC_DIR = path.resolve('public');
const ROOT = path.join(PUBLIC_DIR, 'runtime-modules');

const buildOne = async ({ package: pkg, version, entry }) => {
  const outdir = path.join(ROOT, pkg, version);
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });

  const result = await Bun.build({
    entrypoints: [resolveEntry(entry)],
    outdir,
    format: 'esm',
    target: 'browser',
    minify: true,
    sourcemap: 'external',
    // react/react-dom are provided by the host page (window.React via the
    // import map bridge). External keeps each runtime module from inlining
    // its own React copy.
    external: ['react', 'react-dom', 'react/jsx-runtime'],
    naming: { entry: 'index.js' },
  });

  if (!result.success) {
    for (const log of result.logs) console.error(log);
    throw new Error(`Failed to bundle ${pkg}@${version}`);
  }

  const bytes = result.outputs[0]?.size ?? 0;
  console.log(
    `✓ ${pkg}@${version} → ${path.relative('.', outdir)}/index.js (${(bytes / 1024).toFixed(1)} KB)`,
  );

  return {
    key: `${pkg}@${version}`,
    url: `/runtime-modules/${pkg}/${version}/index.js`,
  };
};

const main = async () => {
  console.log(`Building ${DEPENDENCIES.length} runtime module(s)…`);
  const entries = await Promise.all(DEPENDENCIES.map(buildOne));

  const manifest = Object.fromEntries(
    entries.map(({ key, url }) => [key, { url }]),
  );
  const manifestPath = path.join(ROOT, 'manifest.json');
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`✓ manifest → ${path.relative('.', manifestPath)}`);
};

await main();
