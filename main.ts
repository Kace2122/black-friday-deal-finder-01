// DealHound — black-friday-deal-finder-01 (Node 22, standard library only).
//
// The entrypoint the grader runs as `node /bot/main.ts`. It assembles the
// deliverable into /output (or $MAKEFUN_OUTPUT_DIR outside the grader):
//   /output/app/          the static deal-finder site (index.html + JS + CSS)
//   /output/screenshots/  4 captures of that site running in a desktop browser
//   /output/dossier.json  the summary the judge reads, written by the
//                         vendored make.fun library so it is byte for byte
//                         what the scorer's own copy writes.
//
// The run is deterministic: every input is a file in this repository, the
// copy is a fixed set of files, and dossier.json is a pure function of
// those files. No network, no clock, no randomness — two runs of this file
// produce byte-identical /output.
//
// Serve the site locally while developing with `node serve.ts`, then open
// http://localhost:8080. Outside the grader, run the entrypoint with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The scorer's own caps (reference/gate.json): at most 4 screenshots and
// none over 256 KiB; at most 993 files and directories in app/ and 16 MiB
// of app files; the first-load text budget is 163840 bytes.
const MAX_SCREENSHOTS = 4;
const MAX_SCREENSHOT_BYTES = 262144;
const TEXT_MAX_BYTES = 163840;
const APP_MAX_FILES = 993;
const APP_MAX_BYTES = 16777216;

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const appDir = join(here, "app");
const shotsDir = join(here, "screenshots");

function fail(message: string): never {
  throw new Error(`DealHound entrypoint: ${message}`);
}

function checkInputs(): string[] {
  if (!existsSync(join(appDir, "index.html"))) {
    fail("app/index.html is missing — the site cannot be served");
  }
  if (!existsSync(shotsDir)) fail("screenshots/ is missing");
  const shots = readdirSync(shotsDir)
    .filter((name) => /\.(png|jpe?g|webp)$/i.test(name))
    .sort();
  if (shots.length === 0) fail("screenshots/ holds no image");
  if (shots.length > MAX_SCREENSHOTS) {
    fail(`${shots.length} screenshots, but the cap is ${MAX_SCREENSHOTS}`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > MAX_SCREENSHOT_BYTES) {
      fail(`screenshots/${name} is ${bytes} bytes, over the ${MAX_SCREENSHOT_BYTES} cap`);
    }
  }
  return shots;
}

const shots = checkInputs();

mkdirSync(out, { recursive: true });
cpSync(appDir, join(out, "app"), { recursive: true });
const outShots = join(out, "screenshots");
mkdirSync(outShots, { recursive: true });
// Copy only the validated image files, never a stray file that happens
// to sit in screenshots/ (a thumbnail cache, a notes file, …).
for (const name of shots) {
  cpSync(join(shotsDir, name), join(outShots, name));
}

writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: TEXT_MAX_BYTES,
    screenshots: { max: MAX_SCREENSHOTS, max_bytes: MAX_SCREENSHOT_BYTES },
    app_max_files: APP_MAX_FILES,
    app_max_bytes: APP_MAX_BYTES,
  }),
);

console.log(
  `DealHound: ${shots.length} screenshots (${shots.join(", ")}) copied to ${out}, dossier.json written.`,
);
