// Wordforge's hand-in program (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html and its ES modules,
// no build step, no network request), and this program hands it in: it copies
// game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library. Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): text_max_bytes shapes the dossier's
// bytes; the rest refuse an entry the scorer would refuse.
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

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written:\n${listRefusals(out)}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of this entry, one line each, checked
 * the same way the dossier library checks them: the game tree's size and path
 * caps, the screenshots' count, names and bytes, and index.html's own cap.
 */
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  let entries = 0;
  let bytes = 0;
  let indexBytes: number | null = null;
  const walk = (path: string, rel: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        found.push(`  dossier cap: game/${childRel} is over ${caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES} path bytes`);
      }
      const child = join(path, entry.name);
      if (entry.isDirectory()) walk(child, childRel);
      else if (entry.isFile()) {
        const size = lstatSync(child).size;
        bytes += size;
        if (childRel === 'index.html') indexBytes = size;
      } else {
        found.push(`  dossier: game/${childRel} is a symbolic link or special file`);
      }
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    found.push('  dossier: game/ is missing or not a directory');
  }
  if (entries > (caps.game_max_files ?? Infinity)) {
    found.push(`  dossier cap: game/ has ${entries} files and directories (max ${caps.game_max_files})`);
  }
  if (bytes > (caps.game_max_bytes ?? Infinity)) {
    found.push(`  dossier cap: game/ comes to ${bytes} bytes (max ${caps.game_max_bytes})`);
  }
  if (indexBytes === null) found.push('  dossier: game/index.html is missing');
  else if (indexBytes > INDEX_HTML_MAX_BYTES) {
    found.push(`  dossier cap: game/index.html is ${indexBytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }

  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shots.length === 0) found.push('  dossier: screenshots/ holds no image');
    if (shots.length > maxShots) {
      found.push(`  dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    }
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`  dossier: screenshots/${name}: a name is letters, digits and . _ -, not starting with . or -`);
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) {
        found.push(`  dossier cap: screenshots/${name} is ${size} bytes (max ${maxShotBytes})`);
      }
    }
  } catch {
    found.push('  dossier: screenshots/ is missing or not a directory');
  }
  return found.length === 0
    ? ['  (no local refusal found; see buildDossier above)']
    : found;
}
