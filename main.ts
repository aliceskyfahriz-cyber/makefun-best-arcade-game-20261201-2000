// Starlight Salvage — the hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ to /output and
// writes /output/dossier.json with the vendored make.fun library, exactly
// what the gate compares against. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier's bytes; the rest
// refuse an entry the scorer would refuse, so a local run reports them
// before the entry is ever submitted.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countTree(dir: string): { entries: number; bytes: number; files: string[] } {
  let entries = 0;
  let bytes = 0;
  const files: string[] = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    const abs = rel === '' ? dir : join(dir, rel);
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      entries += 1;
      const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        stack.push(relPath);
      } else if (entry.isFile()) {
        bytes += lstatSync(join(dir, relPath)).size;
        files.push(relPath);
      } else {
        throw new Error(`${relPath} is a link or special file, not a plain file`);
      }
    }
  }
  return { entries, bytes, files };
}

// A short preflight in plain words, so a refusal names the file and cap.
function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(out, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  } else if (lstatSync(join(gameDir, 'index.html')).size > 1048576) {
    problems.push('game/index.html is over 1 MiB');
  }
  const tree = countTree(gameDir);
  if (tree.entries > 993) problems.push(`game/ has ${tree.entries} files and directories (max 993)`);
  if (tree.bytes > 50331648) problems.push(`game/ is ${tree.bytes} bytes (max 48 MiB)`);
  for (const file of tree.files) {
    if (Buffer.byteLength(file) > 1000) problems.push(`game/${file}: path over 1000 bytes`);
  }
  const shotsDir = join(out, 'screenshots');
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > 4) problems.push(`screenshots/ has ${shots.length} files (max 4)`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name`);
    const path = join(shotsDir, name);
    if (lstatSync(path).size > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
    const head = readFileSync(path).subarray(0, 3);
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
  }
  return problems;
}

const found = preflight();
if (found.length > 0) {
  console.error(`main.ts: no dossier.json written (${found.length} problem${found.length === 1 ? '' : 's'}):`);
  for (const line of found) console.error(`  ${line}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log('dossier.json written');
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
