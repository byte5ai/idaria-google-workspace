#!/usr/bin/env node
/**
 * build-zip.mjs — builds an uploadable Google Workspace integration package.
 *
 * This integration has NO non-host runtime dependencies: it reaches the Google
 * APIs exclusively through the host-provided `ctx.http` client, and signs its
 * service-account JWT with the built-in `node:crypto`. We esbuild-bundle
 * `src/plugin.ts` → `dist/plugin.js` (ESM, single file) so the uploaded ZIP
 * carries one self-contained entry with no relative `./*.js` import resolution
 * to worry about. The only `external` is the host-provided `@idaria/plugin-api`
 * peer.
 *
 * Steps:
 *   1) esbuild bundle  → dist/plugin.js
 *   2) verify dist/plugin.js exists
 *   3) copy runtime artefacts into out/<id>-<version>-package/
 *   4) zip into out/<id>-<version>.zip
 *
 * Run `npm run typecheck` separately for the tsc gate (types come from the
 * @idaria/plugin-api devDependency).
 */

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, '..');

function readJson(p) {
  return JSON.parse(readFileSync(p, 'utf8'));
}

const pkg = readJson(join(pkgRoot, 'package.json'));
if (!pkg.name || !pkg.version) {
  throw new Error('package.json: name + version required');
}

// --- SDK version = compat.core floor (ADR 0405) ----------------------------
const manifestText = readFileSync(join(pkgRoot, 'manifest.yaml'), 'utf8');
const sdkVersion = pkg.devDependencies?.['@idaria/plugin-api'];
if (!/^\d+\.\d+\.\d+$/.test(sdkVersion ?? '')) {
  throw new Error(`package.json: devDependencies["@idaria/plugin-api"] must be an exact x.y.z version, got ${JSON.stringify(sdkVersion)}`);
}
const coreRange = manifestText.match(/^compat:[ \t]*(?:#[^\r\n]*)?\r?\n(?:[ \t]*(?:#[^\r\n]*)?\r?\n|[ \t]+[^\r\n]*\r?\n)*?[ \t]+core:[ \t]*["']?([^"'\r\n]+)/m)?.[1];
if (coreRange === undefined) throw new Error('manifest.yaml: compat.core not found (expected a `core:` line inside the top-level `compat:` block)');
const floor = coreRange.match(/^>=\s*(\d+)\.(\d+)(?:\.(\d+))?(?:\s|$)/);
if (!floor) throw new Error(`manifest.yaml: compat.core must start with ">=x.y.z", got ${JSON.stringify(coreRange)}`);
const floorVersion = `${floor[1]}.${floor[2]}.${floor[3] ?? '0'}`;
if (floorVersion !== sdkVersion) {
  throw new Error(`SDK drift: the build uses @idaria/plugin-api ${sdkVersion}, but compat.core promises hosts from ${floorVersion}. Make them equal (ADR 0405 §8): raise both to use a newer API.`);
}

// --- 1) esbuild bundle ---------------------------------------------------
console.log('▶ esbuild bundle');
await build({
  entryPoints: [join(pkgRoot, 'src/index.ts')],
  outfile: join(pkgRoot, 'dist/index.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  sourcemap: false,
  legalComments: 'none',
  logLevel: 'info',
  external: [
    // Host-provided peer — must NOT be inlined (resolves from host node_modules).
    '@idaria/plugin-api',
  ],
});

// --- 1b) emit declarations (dist/index.d.ts) for service_types resolution -
// The agent-builder resolves the `googleworkspace.client` service type
// (`GoogleWorkspaceClient`) from the package's `types` entry, so we must ship
// .d.ts alongside the bundle. esbuild does not emit declarations — tsc does.
console.log('▶ tsc --emitDeclarationOnly');
const tscBin = join(pkgRoot, 'node_modules', 'typescript', 'bin', 'tsc');
const tscRes = spawnSync(
  process.execPath,
  [tscBin, '--emitDeclarationOnly', '--declaration', '--outDir', join(pkgRoot, 'dist')],
  { cwd: pkgRoot, stdio: 'inherit' },
);
if (tscRes.status !== 0) {
  throw new Error('tsc --emitDeclarationOnly failed');
}

// --- 2) verify entry -----------------------------------------------------
const entryRel = pkg.main ?? 'dist/plugin.js';
const entryAbs = join(pkgRoot, entryRel);
if (!existsSync(entryAbs) || !statSync(entryAbs).isFile()) {
  throw new Error(`entry not found after bundle: ${entryRel}`);
}

// --- 3) stage runtime artefacts -----------------------------------------
const safeName = pkg.name.replace(/^@/, '').replace(/\//g, '-');
const stageName = `${safeName}-${pkg.version}-package`;
const stageDir = join(pkgRoot, 'out', stageName);
rmSync(stageDir, { recursive: true, force: true });
mkdirSync(stageDir, { recursive: true });

const INCLUDE = ['manifest.yaml', 'package.json', 'dist', 'assets', 'README.md', 'LICENSE', 'NOTICE'];
for (const entry of INCLUDE) {
  const src = join(pkgRoot, entry);
  if (!existsSync(src)) continue;
  cpSync(src, join(stageDir, entry), { recursive: true });
}

// --- package.json for the ZIP: runtime fields only (ADR 0405 §7) ------------
// Nothing installs from a plugin ZIP; devDependencies and the repo's build/test
// scripts stay out of the artefact.
const { devDependencies: _dev, scripts: _scripts, ...runtimePkg } = pkg;
writeFileSync(join(stageDir, 'package.json'), `${JSON.stringify(runtimePkg, null, 2)}\n`);

// --- 4) zip --------------------------------------------------------------
const zipPath = join(pkgRoot, 'out', `${safeName}-${pkg.version}.zip`);
rmSync(zipPath, { force: true });

const zipRes = spawnSync('zip', ['-r', '-q', zipPath, stageName], {
  cwd: join(pkgRoot, 'out'),
  stdio: 'inherit',
});
if (zipRes.status !== 0) {
  throw new Error('zip CLI failed — on Windows use 7z a or Compress-Archive');
}

console.log(`✓ built ${zipPath}`);
