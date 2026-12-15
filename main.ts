// When the Mountain Calls — entry packager.
//
// The game itself lives as plain static files under game/ and opens in a
// browser with no network access. This script is the only build step: it
// stages game/ and screenshots/ into an output directory, asks the vendored
// kit library to describe that staging area, and writes the resulting
// dossier.json next to the staged files.
//
// Usage:
//   node main.ts            package in place (dossier.json beside game/)
//   node main.ts <outdir>   stage into <outdir> first, then package there
//
// The caps below are this bounty's own limits, so a local run refuses the
// same oversized entry the scorer would refuse later.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
} as const;

const here = dirname(fileURLToPath(import.meta.url));
const requested = process.argv[2];
const outDir = requested ? resolve(requested) : here;

function fail(message: string): never {
  console.error(`mountain packager: ${message}`);
  process.exit(1);
}

function requireDir(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    fail(`missing ${label} directory at ${path}`);
  }
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

function checkScreenshots(dir: string): string[] {
  const shots = readdirSync(dir)
    .filter((name) => /\.(jpe?g|png)$/i.test(name))
    .sort();
  if (shots.length === 0) fail('screenshots/ holds no images');
  if (shots.length > CAPS.screenshots.max) {
    fail(`${shots.length} screenshots, cap is ${CAPS.screenshots.max}`);
  }
  for (const name of shots) {
    const size = statSync(join(dir, name)).size;
    if (size > CAPS.screenshots.max_bytes) {
      fail(`${name} is ${size} bytes, cap is ${CAPS.screenshots.max_bytes}`);
    }
  }
  return shots;
}

function stage(from: string, to: string): void {
  if (resolve(from) === resolve(to)) return;
  mkdirSync(to, { recursive: true });
  for (const part of ['game', 'screenshots']) {
    cpSync(join(from, part), join(to, part), { recursive: true });
  }
}

function main(): void {
  requireDir(join(here, 'game'), 'game');
  requireDir(join(here, 'screenshots'), 'screenshots');

  const files = countFiles(join(here, 'game'));
  if (files > CAPS.game_max_files) {
    fail(`game/ holds ${files} files, cap is ${CAPS.game_max_files}`);
  }
  const shots = checkScreenshots(join(here, 'screenshots'));

  stage(here, outDir);

  const dossier = buildDossier(outDir, { ...CAPS });
  const target = join(outDir, 'dossier.json');
  writeFileSync(target, dossier);

  console.log(`staged ${files} game files and ${shots.length} screenshots`);
  console.log(`wrote ${target} (${Buffer.byteLength(dossier)} bytes)`);
}

main();
