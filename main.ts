// STARFALL SURVEYOR hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into the output directory
// and writes dossier.json there with buildDossier from the vendored kit library,
// exactly as the best-space-exploration-game gate rebuilds it.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

/** Every file under a directory, counted recursively: the copy kept what the repo held. */
function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) n += countFiles(join(dir, entry.name));
    else if (entry.isFile()) n++;
  }
  return n;
}

try {
  // Validation before anything is handed in: the copy must hold every game and
  // screenshot file the repo holds, and buildDossier must be byte-stable, the
  // same bytes on a second build, because the grader runs this program twice
  // and the gate rebuilds the dossier a third time.
  const gameFiles = countFiles(join(out, 'game'));
  const repoGameFiles = countFiles(join(here, 'game'));
  if (gameFiles !== repoGameFiles) {
    throw new Error(`main.ts: validation failed: copied ${gameFiles} game files, the repo holds ${repoGameFiles}`);
  }
  const shotFiles = countFiles(join(out, 'screenshots'));
  if (shotFiles < 3 || shotFiles > 4) {
    throw new Error(`main.ts: validation failed: screenshots/ holds ${shotFiles} files, the gate wants 3 or 4`);
  }
  const first = buildDossier(out, caps);
  const second = buildDossier(out, caps);
  if (!Buffer.from(first).equals(Buffer.from(second))) {
    throw new Error('main.ts: validation failed: buildDossier is not byte-stable across two builds');
  }
  writeFileSync(join(out, 'dossier.json'), first);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
