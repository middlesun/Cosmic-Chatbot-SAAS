/**
 * Node.js CLI Environment & Entrypoint Helpers (`scripts/lib/cliEnv.ts`)
 *
 * Isolated exclusively for offline Node CLI scripts (`scripts/backfillSnapshots.ts`,
 * `scripts/runPreparationWorker.ts`, verification scripts).
 * NEVER import this file from Cloudflare Worker runtime modules (`worker.prep.ts`,
 * `server/services/**`, `scripts/lib/snapshotArtifactBuilder.ts`).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Returns true only when the module identified by `importMetaUrl` is the direct
 * CLI entrypoint executed via Node / tsx (`process.argv[1]`).
 */
export function isExecutedDirectly(
  importMetaUrl: string,
  argv: readonly string[] = process.argv
): boolean {
  const entryArg = argv[1];
  if (!entryArg) return false;
  try {
    const modulePath = fileURLToPath(importMetaUrl);
    const resolvedEntry = path.resolve(entryArg);
    if (modulePath === resolvedEntry) return true;
    const realModule = fs.existsSync(modulePath) ? fs.realpathSync(modulePath) : modulePath;
    const realEntry = fs.existsSync(resolvedEntry) ? fs.realpathSync(resolvedEntry) : resolvedEntry;
    return realModule === realEntry;
  } catch {
    return false;
  }
}

/**
 * Loads optional `.env.local` and `.env` files into `process.env` without overwriting
 * variables already provided by the host environment.
 */
export function loadOptionalEnvFiles(cwd: string = process.cwd()): void {
  const candidates = ['.env.local', '.env'];
  for (const relPath of candidates) {
    const absPath = path.resolve(cwd, relPath);
    if (!fs.existsSync(absPath)) continue;
    try {
      const content = fs.readFileSync(absPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = line.slice(0, eqIdx).trim();
        if (!key || Object.prototype.hasOwnProperty.call(process.env, key)) continue;
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        process.env[key] = val;
      }
    } catch {
      // Non-fatal: continue with existing process.env
    }
  }
}
