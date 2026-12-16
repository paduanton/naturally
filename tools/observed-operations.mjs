import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';

const inventory = JSON.parse(readFileSync('contracts/frontend-operations.json', 'utf8'));
const root = process.argv[2] ?? 'test-results/mock';
const observed = new Map();
for (const file of readdirSync(root, { recursive: true })) {
  if (!file.endsWith('operations.json')) continue;
  const { target, operations } = JSON.parse(readFileSync(join(root, file), 'utf8'));
  const entries = observed.get(target) ?? new Set();
  for (const key of operations) {
    assert(Object.hasOwn(inventory, key), 'Unknown operation in evidence');
    entries.add(key);
  }
  observed.set(target, entries);
}
assert(observed.size, 'No browser evidence. Run Playwright first.');
for (const [target, seen] of observed) {
  const direct = Object.entries(inventory)
    .filter(([, client]) => client.includes('.'))
    .map(([key]) => key);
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
  console.log('No 2xx observation in this run');
  console.log(missing.join('\n'));
}
