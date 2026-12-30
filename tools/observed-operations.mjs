import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';
import { openApiOperations } from './contracts/routes.mjs';

const inventory = JSON.parse(readFileSync('contracts/frontend-operations.json', 'utf8'));
const mode = process.argv[2];
const identity = mode === '--identity';
const candidate = mode === '--candidate';
const expectedHashes = candidate
  ? JSON.parse(readFileSync('contracts/provenance.json', 'utf8')).files.map((file) => file.sha256)
  : undefined;
let revision;
const mockSuites = new Map([
  ['--mock', ['test-results/mock', ['chromium-mock']]],
  ['--browsers', ['test-results/browsers', ['firefox-mock', 'webkit-mock']]],
]);
const mock = mockSuites.get(mode);
if (mock) assert.equal(process.argv.length, 3, 'Mock checks require the selected suite alone');
const targets = candidate
  ? new Map([
      ['test-results/bff', 'chromium-bff-local'],
      ['test-results/bff-social', 'chromium-bff-social-simulated'],
    ])
  : new Map([
      ['test-results/identity', 'chromium-identity-local'],
      ['test-results/identity-social', 'chromium-identity-social-simulated'],
      ['test-results/identity-email', 'chromium-identity-email'],
    ]);
if (identity) assert.equal(process.argv.length, 3, 'Identity uses only the isolated Identity suites');
if (candidate) assert.equal(process.argv.length, 3, 'Candidate uses only the two isolated BFF suites');
const scope = identity ? openApiOperations('identity.openapi.json') : new Set(Object.keys(inventory));
if (identity) {
  const manifest = JSON.parse(readFileSync('contracts/identity-versioned.json', 'utf8'));
  const { operation, binding } = manifest;
  revision = manifest.revision;
  scope.add(operation);
  inventory[operation] = binding;
  const recipes = JSON.parse(readFileSync('contracts/recipes-versioned.json', 'utf8'));
  assert.equal(recipes.revision, revision, 'Different Identity and Recipes revisions');
  for (const key of recipes.operations) scope.add(key);
}
const roots = identity || candidate ? [...targets.keys()] : mock ? [mock[0]] : process.argv.slice(2);
if (!roots.length) roots.push('test-results/mock');
const observed = new Map();
for (const root of roots) {
  const run = JSON.parse(readFileSync(join(root, '.last-run.json'), 'utf8'));
  assert.equal(run.status, 'passed', 'Only inspect successful browser runs: ' + root);
  const reports = readdirSync(root, { recursive: true }).filter((file) => file.endsWith('operations.json'));
  assert(reports.length, 'No browser evidence for ' + root);
  for (const file of reports) {
    const {
      target,
      operations,
      contracts,
      revision: observedRevision,
    } = JSON.parse(readFileSync(join(root, file), 'utf8'));
    if (identity) assert.equal(observedRevision, revision, 'Unexpected BFF revision in browser evidence');
    if (identity) assert.equal(target, targets.get(root), 'Unexpected suite in Identity evidence');
    if (candidate) {
      assert.equal(target, targets.get(root), 'Unexpected suite in candidate evidence');
      assert.deepEqual(contracts, expectedHashes, 'Unexpected candidate contract hashes');
    }
    if (mock) assert(mock[1].includes(target), 'Unexpected suite in mock evidence');
    const entries = observed.get(target) ?? new Set();
    for (const key of operations) {
      assert(scope.has(key) && Object.hasOwn(inventory, key), 'Operation outside the selected contract');
      entries.add(key);
    }
    observed.set(target, entries);
  }
}
const direct = [...scope].filter((key) => inventory[key].includes('.'));
if (mock) {
  for (const target of mock[1]) assert(observed.has(target), 'Missing browser evidence: ' + target);
}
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
    if (identity || candidate || mock) process.exitCode = 1;
  }
}
