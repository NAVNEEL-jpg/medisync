import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const modelsDir = path.resolve('public/models');
const backupDir = path.resolve('model-backup');
const outputDir = path.resolve('model-optimized');

fs.mkdirSync(outputDir, { recursive: true });

if (!fs.existsSync(backupDir)) {
  throw new Error('Create model-backup before optimisation.');
}

const models = fs
  .readdirSync(modelsDir)
  .filter((file) => file.endsWith('.glb'));

for (const file of models) {
  const input = path.join(modelsDir, file);
  const backup = path.join(backupDir, file);
  const output = path.join(outputDir, file);

  if (!fs.existsSync(backup)) {
    throw new Error(`Missing backup: ${file}`);
  }

  console.log(`Optimising ${file}...`);
  execFileSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    [
      'gltf-transform',
      'optimize',
      input,
      output,
      '--compress',
      'meshopt',
    ],
    { stdio: 'inherit', shell: process.platform === 'win32' }
  );

  const originalSize = fs.statSync(input).size;
  const optimisedSize = fs.statSync(output).size;
  console.log({
    file,
    originalMB: (originalSize / 1048576).toFixed(2),
    optimisedMB: (optimisedSize / 1048576).toFixed(2),
    reduction: `${((1 - optimisedSize / originalSize) * 100).toFixed(1)}%`,
  });
}
