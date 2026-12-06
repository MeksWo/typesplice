/**
 * make.fun program/v1 hand-in entrypoint for TYPESPLICE.
 * Copies game/ and screenshots/ into /output with world-readable modes (0755/0644)
 * and writes /output/dossier.json using the unchanged kit library vendor/makefun-game.ts.
 */

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function makeTreeReadable(rootDir: string): void {
  const stack: string[] = [rootDir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    const entries = readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(current, entry.name);
      const st = lstatSync(fullPath);
      if (st.isDirectory()) {
        chmodSync(fullPath, 0o755);
        stack.push(fullPath);
      } else if (st.isFile()) {
        chmodSync(fullPath, 0o644);
      }
    }
  }
}

function main(): void {
  const repoDir = process.env.MAKEFUN_BOT_DIR ?? fileURLToPath(new URL(".", import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const srcGame = join(repoDir, "game");
  const srcShots = join(repoDir, "screenshots");

  if (!existsSync(srcGame)) {
    throw new Error(`Missing game directory at ${srcGame}`);
  }
  if (!existsSync(srcShots)) {
    throw new Error(`Missing screenshots directory at ${srcShots}`);
  }

  mkdirSync(outDir, { recursive: true, mode: 0o755 });
  cpSync(srcGame, join(outDir, "game"), { recursive: true });
  mkdirSync(join(outDir, "screenshots"), { recursive: true, mode: 0o755 });
  cpSync(srcShots, join(outDir, "screenshots"), { recursive: true });

  makeTreeReadable(outDir);

  let dossierBytes: string | Uint8Array;
  try {
    dossierBytes = buildDossier(outDir, GATE_CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refusal: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }

  const dossierPath = join(outDir, "dossier.json");
  writeFileSync(dossierPath, dossierBytes, { mode: 0o644 });
  chmodSync(dossierPath, 0o644);
}

main();
