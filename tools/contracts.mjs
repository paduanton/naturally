import { spawnSync } from 'node:child_process';
const result = spawnSync(process.execPath, ['tools/contracts/generate.mjs', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
