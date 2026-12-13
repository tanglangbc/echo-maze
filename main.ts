// ECHO MAZE hand-in: copies game/ and screenshots/ into the output
// directory and writes dossier.json there.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//   (Node 22+ strips the types; no build step.)
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR || join(ROOT, 'out'));
const SCREENSHOT_MAX_BYTES = 256 * 1024;

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: SCREENSHOT_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function main(): void {
  mkdirSync(join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
  const shots = join(ROOT, 'screenshots');
  if (existsSync(shots)) {
    for (const f of readdirSync(shots)) {
      const p = join(shots, f);
      if (!statSync(p).isFile()) continue;
      const size = statSync(p).size;
      if (size > SCREENSHOT_MAX_BYTES) fail(`screenshot ${f} is ${size} bytes, over the 256 KiB cap`);
      cpSync(p, join(OUT, 'screenshots', f));
    }
  }
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUT, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('dossier refused: ' + err.message);
      const limit = (err as unknown as { limit?: string }).limit;
      if (limit) console.error('limit: ' + limit);
      const gameFiles = readdirSync(join(OUT, 'game'), { recursive: true }).length;
      console.error(`game tree: ${gameFiles} entries; screenshots: ${readdirSync(join(OUT, 'screenshots')).join(', ') || '(none)'}`);
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  console.log(`wrote ${join(OUT, 'dossier.json')} (${dossier.length} bytes)`);
}

main();
