import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempDisposableSync, writeFileSync } from 'node:fs';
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
  for (const file of ['identity.openapi.json', 'frontend-operations.json', 'identity-versioned.json']) {
    copyFileSync(join('contracts', file), join(cwd, 'contracts', file));
  }
  const report = (suite, target, operations, status = 'passed') => {
    const dir = join(cwd, 'test-results', suite);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, '.last-run.json'), JSON.stringify({ status }));
    writeFileSync(join(dir, 'operations.json'), JSON.stringify({ target, operations }));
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
  report('identity-social', target, [login, 'GET /api/v1/recipes']);
  assert.match(inspect().stderr, /outside the selected contract/);
  report('identity-social', target, [login]);
  const combined = inspect();
  assert.equal(combined.status, 0, combined.stderr);
  assert.match(combined.stdout, /37\/37 direct bindings/);
});
