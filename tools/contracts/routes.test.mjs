import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { laravelOperations, openApiOperations } from './routes.mjs';

test('Laravel inventory keeps each API verb and ignores infrastructure routes', () => {
  const routes = laravelOperations([
    { method: 'GET|HEAD', uri: 'health/live' },
    { method: 'GET|HEAD|OPTIONS', uri: 'api/v1/users/{username}' },
    { method: 'POST|PUT', uri: 'api/v1/auth/password' },
  ]);
  assert.deepEqual(
    routes,
    new Set(['GET /api/v1/users/{username}', 'POST /api/v1/auth/password', 'PUT /api/v1/auth/password']),
  );
});

test('Identity rejects partial, failed, mixed or out-of-scope evidence', (t) => {
  const workspace = mkdtempDisposableSync(join(tmpdir(), 'naturally-routes-'));
  t.after(() => workspace.remove());
  const cwd = workspace.path;
  mkdirSync(join(cwd, 'contracts'));
  for (const file of [
    'identity.openapi.json',
    'frontend-operations.json',
    'identity-versioned.json',
    'recipes-versioned.json',
  ]) {
    copyFileSync(join('contracts', file), join(cwd, 'contracts', file));
  }
  const { revision } = JSON.parse(readFileSync('contracts/identity-versioned.json', 'utf8'));
  const report = (suite, target, operations, status = 'passed', source = revision) => {
    const dir = join(cwd, 'test-results', suite);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, '.last-run.json'), JSON.stringify({ status }));
    writeFileSync(join(dir, 'operations.json'), JSON.stringify({ target, operations, revision: source }));
  };
  const inspect = () =>
    spawnSync(process.execPath, [resolve('tools/observed-operations.mjs'), '--identity'], {
      cwd,
      encoding: 'utf8',
    });
  const complete = [...openApiOperations('identity.openapi.json')];
  const login = 'POST /api/v1/auth/login';
  report(
    'identity',
    'chromium-identity-local',
    complete.filter((key) => key !== login),
  );
  const target = 'chromium-identity-social-simulated';
  report('identity-social', target, []);
  report('identity-email', 'chromium-identity-email', []);
  const partial = inspect();
  assert.equal(partial.status, 1);
  assert(partial.stdout.includes(login));
  const verify = 'POST /api/v1/auth/email/verify';
  assert(partial.stdout.includes(verify));
  report('identity-email', 'chromium-identity-email', [verify]);
  report('identity-social', target, [login], 'failed');
  assert.match(inspect().stderr, /Only inspect successful browser runs/);
  report('identity-social', 'chromium-bff-social-simulated', [login]);
  assert.match(inspect().stderr, /Unexpected suite in Identity evidence/);
  report('identity-social', target, [login], 'passed', 'other-revision');
  assert.match(inspect().stderr, /Unexpected BFF revision/);
  report('identity-social', target, [login, 'POST /api/v1/recipes/{recipe}/pdf-exports']);
  assert.match(inspect().stderr, /outside the selected contract/);
  report('identity-social', target, [login]);
  const missingRecipes = inspect();
  assert.equal(missingRecipes.status, 1);
  assert.match(missingRecipes.stdout, /POST \/api\/v1\/recipes/);
  const recipes = JSON.parse(readFileSync('contracts/recipes-versioned.json', 'utf8'));
  report('identity', 'chromium-identity-local', [
    ...complete.filter((key) => key !== login),
    ...recipes.operations.filter((key) => !key.startsWith('GET /api/v1/recipes/{recipe}/')),
  ]);
  const combined = inspect();
  assert.equal(combined.status, 0, combined.stderr);
  assert.match(combined.stdout, /47\/47 direct bindings/);
});

test('Candidate requires matching contracts and both BFF suites without help from mocks', (t) => {
  const workspace = mkdtempDisposableSync(join(tmpdir(), 'naturally-candidate-'));
  t.after(() => workspace.remove());
  const cwd = workspace.path;
  mkdirSync(join(cwd, 'contracts'));
  for (const file of ['frontend-operations.json', 'provenance.json']) {
    copyFileSync(join('contracts', file), join(cwd, 'contracts', file));
  }
  const inventory = JSON.parse(readFileSync('contracts/frontend-operations.json', 'utf8'));
  const direct = Object.keys(inventory).filter((key) => inventory[key].includes('.'));
  const hashes = JSON.parse(readFileSync('contracts/provenance.json', 'utf8')).files.map((file) => file.sha256);
  const report = (suite, target, operations, contracts = hashes) => {
    const dir = join(cwd, 'test-results', suite);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, '.last-run.json'), JSON.stringify({ status: 'passed' }));
    writeFileSync(join(dir, 'operations.json'), JSON.stringify({ target, contracts, operations }));
  };
  const inspect = () => spawnSync(process.execPath, [resolve('tools/observed-operations.mjs'), '--candidate'], { cwd, encoding: 'utf8' });
  report('bff', 'chromium-bff-local', direct.slice(1));
  const target = 'chromium-bff-social-simulated';
  report('bff-social', 'chromium-mock', [direct[0]]);
  assert.match(inspect().stderr, /Unexpected suite in candidate evidence/);
  report('bff-social', target, [direct[0]], hashes.slice(1));
  assert.match(inspect().stderr, /Unexpected candidate contract hashes/);
  report('bff-social', target, []);
  assert.equal(inspect().status, 1);
  report('bff-social', target, [direct[0]]);
  const result = inspect();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /80\/80 direct bindings/);
});

test('Mock coverage requires all direct calls in each expected browser independently', (t) => {
  const workspace = mkdtempDisposableSync(join(tmpdir(), 'naturally-browser-evidence-'));
  t.after(() => workspace.remove());
  const cwd = workspace.path;
  mkdirSync(join(cwd, 'contracts'));
  const file = 'contracts/frontend-operations.json';
  copyFileSync(file, join(cwd, file));
  const inventory = JSON.parse(readFileSync(file, 'utf8'));
  const direct = Object.keys(inventory).filter((key) => inventory[key].includes('.'));
  const report = (suite, target, operations) => {
    const dir = join(cwd, 'test-results', suite);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, '.last-run.json'), JSON.stringify({ status: 'passed' }));
    writeFileSync(join(dir, target + '-operations.json'), JSON.stringify({ target, operations }));
  };
  const inspect = (mode) =>
    spawnSync(process.execPath, [resolve('tools/observed-operations.mjs'), mode], { cwd, encoding: 'utf8' });
  report('mock', 'chromium-mock', direct.slice(1));
  assert.equal(inspect('--mock').status, 1);
  report('mock', 'chromium-mock', direct);
  assert.equal(inspect('--mock').status, 0);
  report('browsers', 'firefox-mock', direct);
  assert.match(inspect('--browsers').stderr, /Missing browser evidence: webkit-mock/);
  report('browsers', 'webkit-mock', direct.slice(1));
  const partial = inspect('--browsers');
  assert.equal(partial.status, 1);
  assert(partial.stdout.includes(direct[0]));
  report('browsers', 'webkit-mock', direct);
  assert.equal(inspect('--browsers').status, 0);
  report('browsers', 'chromium-bff-local', direct);
  assert.match(inspect('--browsers').stderr, /Unexpected suite in mock evidence/);
});
