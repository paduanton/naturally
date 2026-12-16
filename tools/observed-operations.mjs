import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';

const inventory = JSON.parse(readFileSync('contracts/frontend-operations.json', 'utf8'));
const roots = process.argv.slice(2);
if (!roots.length) roots.push('test-results/mock');
const observed = new Map();
for (const root of roots) {
  const run = JSON.parse(readFileSync(join(root, '.last-run.json'), 'utf8'));
  assert.equal(run.status, 'passed', 'Only inspect successful browser runs: ' + root);
  const reports = readdirSync(root, { recursive: true }).filter((file) => file.endsWith('operations.json'));
  assert(reports.length, 'No browser evidence for ' + root);
  for (const file of reports) {
    const { target, operations } = JSON.parse(readFileSync(join(root, file), 'utf8'));
    const entries = observed.get(target) ?? new Set();
    for (const key of operations) {
      assert(Object.hasOwn(inventory, key), 'Unknown operation in evidence');
      entries.add(key);
    }
    observed.set(target, entries);
  }
}
const direct = Object.entries(inventory)
  .filter(([, client]) => client.includes('.'))
  .map(([key]) => key);
if (roots.length > 1) {
  const union = new Set([...observed.values()].flatMap((seen) => [...seen]));
  observed.set('Combined (' + [...observed.keys()].join(' + ') + ')', union);
}
for (const [target, seen] of observed) {
  const missing = direct.filter((key) => !seen.has(key));
  console.log(
    target +
      ' • ' +
      seen.size +
      ' operations with 2xx, ' +
      (direct.length - missing.length) +
      '/' +
      direct.length +
      ' direct bindings',
  );
  if (missing.length && (roots.length === 1 || target.startsWith('Combined ('))) {
    console.log('No 2xx observation in this run');
    console.log(missing.join('\n'));
  }
}
