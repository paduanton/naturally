import { glob, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// A runner's per-file threshold only sees entries present in its own report.
const report = JSON.parse(await readFile('coverage/naturally/coverage-summary.json', 'utf8'));
const failures = [];
let count = 0;
function check(file, metrics) {
  for (const name of ['lines', 'statements', 'functions', 'branches']) {
    const percentage = metrics?.[name]?.pct;
    if (!Number.isFinite(percentage) || percentage < 90) {
      failures.push(`${file} — ${name}: ${percentage ?? 'missing'}`);
    }
  }
}
check('total', report.total);
for await (const file of glob('src/**/*.ts', {
  exclude: ['**/*.spec.ts', '**/*.stories.ts', '**/*.d.ts', '**/generated/**'],
})) {
  count++;
  check(file, report[resolve(file)]);
}
if (!count || failures.length) throw new Error(`Incomplete coverage:\n${failures.join('\n')}`);
console.log(`Coverage verified for all ${count} eligible files and overall.`);
