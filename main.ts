// Ember Tide Cards — deterministic make.fun packaging entry (Node 22).
import { buildDossier } from "./vendor/makefun-game.ts";
import { cp, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(scriptDir);
const gameDir = join(rootDir, "game");
const screenshotsDir = join(rootDir, "screenshots");
const readmePath = join(rootDir, "README.md");

const configuredOutput = process.env.MAKEFUN_OUTPUT_DIR?.trim();
const outputDir = configuredOutput
  ? (isAbsolute(configuredOutput) ? configuredOutput : resolve(rootDir, configuredOutput))
  : "/output";

const caps = Object.freeze({
  text_max_bytes: 163840,
  screenshots: Object.freeze({ max: 4, max_bytes: 262144 }),
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function stagePackage(): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  await rm(join(outputDir, "game"), { recursive: true, force: true });
  await rm(join(outputDir, "screenshots"), { recursive: true, force: true });
  await rm(join(outputDir, "dossier.json"), { force: true });

  await cp(gameDir, join(outputDir, "game"), {
    recursive: true,
    force: true,
    preserveTimestamps: true,
  });
  await cp(screenshotsDir, join(outputDir, "screenshots"), {
    recursive: true,
    force: true,
    preserveTimestamps: true,
  });
}

async function writeDossier(): Promise<void> {
  const dossierPath = join(outputDir, "dossier.json");
  const dossierBytes = buildDossier(outputDir, caps);
  await writeFile(dossierPath, dossierBytes);

  if (!(await exists(dossierPath))) {
    throw new Error("buildDossier did not produce dossier.json");
  }

  const dossierStat = await stat(dossierPath);
  if (dossierStat.size > 1.5 * 1024 * 1024) {
    throw new Error(`dossier.json exceeds 1.5 MiB (${dossierStat.size} bytes)`);
  }
}

async function main(): Promise<void> {
  await stagePackage();
  await writeDossier();
  const packageRoot = relative(rootDir, outputDir) || ".";
  process.stdout.write(`Ember Tide package staged at ${packageRoot}\n`);
}

await main();
