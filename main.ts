import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

function copyRecursive(srcDir: string, destDir: string): void {
  if (!fs.existsSync(srcDir)) {
    throw new Error(`Source directory missing: ${srcDir}`);
  }

  fs.mkdirSync(destDir, { recursive: true });

  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeName ? a.name.localeCompare(b.name) : (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const resolvedOutDir = path.resolve(outDir);

  fs.mkdirSync(resolvedOutDir, { recursive: true });

  const gameSrc = path.join(here, 'game');
  const screenshotsSrc = path.join(here, 'screenshots');

  copyRecursive(gameSrc, path.join(resolvedOutDir, 'game'));
  copyRecursive(screenshotsSrc, path.join(resolvedOutDir, 'screenshots'));

  const dossierBytes = buildDossier(resolvedOutDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  });

  const dossierPath = path.join(resolvedOutDir, 'dossier.json');
  fs.writeFileSync(dossierPath, dossierBytes);

  console.log(`Output directory: ${resolvedOutDir}, Dossier bytes: ${dossierBytes.length}`);
}

main();
