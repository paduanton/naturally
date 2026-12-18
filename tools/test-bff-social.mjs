import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';

import * as versioned from './contracts/identity-revision.mjs';

const identity = process.argv[2] === '--identity';
const root = identity ? versioned.root : resolve('.cache/bff-integration');
const manifest = JSON.parse(readFileSync('contracts/provenance.json', 'utf8'));
const contracts = manifest.files.filter(({ file }) => !identity || file === 'identity.openapi.json');
assert.equal(contracts.length, identity ? 1 : manifest.files.length);
for (const { source, sha256 } of contracts) {
  const bytes = readFileSync(resolve(root, source));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, source);
}

const result = spawnSync(
  'docker',
  [
    ...(identity
      ? versioned.compose
      : ['compose', '-p', 'naturally-frontend-integration', '-f', resolve(root, 'compose.modern.yml')]),
    'run',
    '--detach',
    '--rm',
    '--no-deps',
    '--pull',
    'never',
    '--name',
    identity ? 'naturally-frontend-identity-social-test' : 'naturally-frontend-social-test',
    '--publish',
    '127.0.0.1:8091:8080',
    '--volume',
    resolve('tests/bff-social/router.php') + ':/social-test.php:ro',
    'tools',
    'php',
    '-S',
    '0.0.0.0:8080',
    '-t',
    'public',
    '/social-test.php',
  ],
  {
    encoding: 'utf8',
    env: { ...process.env, COMPOSE_DISABLE_ENV_FILE: 'true' },
    stdio: ['ignore', 'pipe', 'inherit'],
  },
);
if (result.status !== 0) throw result.error ?? new Error('Could not start the isolated social test service.');
const id = result.stdout.trim();
assert.match(id, /^[a-f0-9]{64}$/);
try {
  const suite = spawnSync(
    process.execPath,
    [
      'node_modules/@playwright/test/cli.js',
      'test',
      '-c',
      identity ? 'playwright.identity-social.config.ts' : 'playwright.social.config.ts',
      ...process.argv.slice(identity ? 3 : 2),
    ],
    { stdio: 'inherit' },
  );
  process.exitCode = suite.status ?? 1;
} finally {
  const stop = spawnSync('docker', ['stop', id], { stdio: 'inherit' });
  if (stop.status !== 0) throw new Error('Check the temporary social test service.');
}
