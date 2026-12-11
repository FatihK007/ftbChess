import { access, copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const packageBin = join(process.cwd(), "node_modules", "stockfish", "bin");
const outputDir = join(process.cwd(), "public", "stockfish");
const files = [
  "stockfish-19-lite-single.js",
  "stockfish-19-lite-single.wasm"
];

await mkdir(outputDir, { recursive: true });

for (const file of files) {
  const source = join(packageBin, file);
  const destination = join(outputDir, file);
  try {
    await access(source);
  } catch {
    throw new Error(
      `Stockfish file not found: ${source}. Check that stockfish@19.0.2 was installed correctly.`
    );
  }
  await copyFile(source, destination);
}

const licenseSource = join(process.cwd(), "node_modules", "stockfish", "Copying.txt");
try {
  await access(licenseSource);
  await copyFile(licenseSource, join(outputDir, "COPYING.txt"));
} catch {
  console.warn("Stockfish license file was not found in the npm package.");
}

console.log("Stockfish 19 lite single-threaded WASM files copied to public/stockfish.");
