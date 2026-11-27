// DealHunt entry for black-friday-deal-finder-01 (Node 22, standard library only).
//
// The site lives in app/ next to this file: plain static files (index.html, style.css,
// app.js, deals.js) with no build step and nothing fetched from the network at run
// time; every deal links out to the store where its price was checked. This script
// stages the entry for the scorer: it copies app/ and screenshots/ into the output
// directory and writes dossier.json, the manifest the judge reads (screenshots,
// first-load files and bytes, and source inventory), using the vendored make.fun
// helper in vendor/. Keep vendor/makefun-frontend.ts untouched: the scorer only
// accepts a dossier.json byte-identical to what its own copy of that helper writes.
//
// Run outside the grader container with MAKEFUN_OUTPUT_DIR standing in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const appDir = join(root, "app");
const shotsDir = join(root, "screenshots");

if (!existsSync(appDir)) {
  throw new Error(`app/ directory not found next to main.ts: ${appDir}`);
}

mkdirSync(dest, { recursive: true });
cpSync(appDir, join(dest, "app"), { recursive: true });

const destShots = join(dest, "screenshots");
mkdirSync(destShots, { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, destShots, { recursive: true });
}

// Scorer caps from the kit's reference/gate.json. Only text_max_bytes changes the
// dossier bytes; the other limits reject an entry the scorer would refuse anyway:
// at most 4 screenshots, none over 256 KiB; app/ at most 993 files/directories and
// 16 MiB in total (app/ counts toward /output's own 1000-entry cap, next to
// screenshots/ and dossier.json).
const dossier = buildDossier(dest, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(dest, "dossier.json"), dossier);
