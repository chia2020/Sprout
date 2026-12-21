import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const outputDirectory = resolve(".output/server");
const workerPath = resolve(outputDirectory, "worker.mjs");
const helperPath = fileURLToPath(
  import.meta.resolve("@agent-native/core/db/request-pool-context"),
);
const helperOutputPath = resolve(
  outputDirectory,
  "_libs/agent-native-request-pool-context.mjs",
);
const workerImport = "@agent-native/core/db/request-pool-context";
const bundledImport = "./_libs/agent-native-request-pool-context.mjs";

const worker = await readFile(workerPath, "utf8");
const occurrences = worker.split(workerImport).length - 1;

if (occurrences !== 1) {
  throw new Error(`Expected one generated Core import, found ${occurrences}`);
}

await mkdir(dirname(helperOutputPath), { recursive: true });
await copyFile(helperPath, helperOutputPath);
await writeFile(workerPath, worker.replace(workerImport, bundledImport));