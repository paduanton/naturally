import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { compose, contract, revision, root } from './contracts/identity-revision.mjs';
import { openApiOperations, laravelOperations, pathOperations } from './contracts/routes.mjs';
import { unresolvedReferences } from './contracts/references.mjs';
import recipes from '../contracts/recipes-versioned.json' with { type: 'json' };

const action = process.argv[2];
assert(['prepare', 'check', 'stop'].includes(action), 'Expected prepare, check or stop');
const git = (args, input) =>
  execFileSync(
    'git',
    ['--no-optional-locks', '-C', resolve(import.meta.dirname, '../../naturally-server'), ...args],
    {
      input,
      maxBuffer: 64 * 1024 * 1024,
    },
  );
const docker = (...args) =>
  execFileSync('docker', [...compose, ...args], {
    env: { ...process.env, COMPOSE_DISABLE_ENV_FILE: 'true' },
    encoding: 'utf8',
  }).trim();

// Read Git objects directly. A Windows checkout can change both line endings and hashes.
function materialize(file, bytes) {
  const dest = resolve(root, file);
  assert(dest.startsWith(root + sep));
  if (action === 'prepare') {
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, bytes, { flag: 'wx' });
  } else {
    assert(readFileSync(dest).equals(bytes), 'Unexpected local change in ' + file);
  }
}

function snapshot() {
  const files = git([
    'ls-tree',
    '-r',
    '--name-only',
    revision,
    'runtime',
    'docker/runtime',
    'compose.modern.yml',
  ])
    .toString()
    .trim()
    .split('\n');
  const batch = git(['cat-file', '--batch'], files.map((file) => revision + ':' + file + '\n').join(''));
  if (action === 'prepare') {
    mkdirSync(dirname(root), { recursive: true });
    mkdirSync(root);
  }
  let cursor = 0;
  for (const file of files) {
    const end = batch.indexOf(10, cursor);
    const [, kind, size] = batch.subarray(cursor, end).toString().split(' ');
    assert.equal(kind, 'blob', file);
    let bytes = batch.subarray(end + 1, end + 1 + Number(size));
    cursor = end + 2 + Number(size);
    if (file === 'runtime/settings/local.json') {
      const local = bytes.toString().replace('http://localhost:8080', 'http://localhost:4200');
      assert.equal(JSON.parse(local).url, 'http://localhost:4200');
      bytes = Buffer.from(local);
    }
    materialize(file, bytes);
  }
  assert.equal(cursor, batch.length);
  const expectedFiles = new Set(files);
  for (const dir of ['runtime', 'docker/runtime']) {
    const base = resolve(root, dir);
    for (const entry of readdirSync(base, { recursive: true, withFileTypes: true })) {
      if (entry.isDirectory()) continue;
      const file = resolve(entry.parentPath, entry.name)
        .slice(root.length + 1)
        .split(sep)
        .join('/');
      assert(entry.isFile() && expectedFiles.has(file), 'Unexpected runtime entry: ' + file);
    }
  }
  const override = ['init', 'tools', 'dependencies'].map(
    (service) => '  ' + service + ':\n    image: naturally-php-development:security-php8513',
  );
  // The API reads an immutable Git snapshot. Avoid reloading PHP files over a host bind mount.
  const command =
    '    command: [php, -d, opcache.enable_cli=1, -d, opcache.validate_timestamps=0, -S, "0.0.0.0:8080", -t, public, public/index.php]';
  materialize(
    'local-runtime.yml',
    Buffer.from(
      [
        'services:',
        ...override,
        '  api:',
        '    image: naturally-php-development:security-php8513',
        command,
      ].join('\n'),
    ),
  );
  function verifiedPaths(manifest) {
    assert.equal(manifest.revision, revision);
    assert(expectedFiles.has(manifest.source));
    const bytes = readFileSync(resolve(root, manifest.source));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.sha256, manifest.source);
    const document = JSON.parse(bytes);
    assert.deepEqual(unresolvedReferences(document), [], manifest.source);
    return document.paths;
  }
  const paths = verifiedPaths(contract);
  const expected = openApiOperations('identity.openapi.json');
  expected.add(contract.operation);
  assert.deepEqual(pathOperations(paths), expected, 'Unexpected versioned Identity contract');
  assert(paths['/api/v1/auth/email/verify'].post.responses['204']);
  assert(
    paths['/api/v1/auth/social/{provider}/callback'].get.responses[
      '303'
    ].headers.Location.schema.enum.includes('/auth/complete?result=cancelled'),
  );
  assert.deepEqual(pathOperations(verifiedPaths(recipes)), new Set(recipes.operations));
  for (const key of recipes.operations) expected.add(key);
  console.log(revision, files.length, 'files, Identity and Recipes snapshots matched');
  return expected;
}

function checkRuntime(expected) {
  for (const [service, port] of [
    ['api', '8080'],
    ['mailpit', '8025'],
  ]) {
    assert.equal(docker('port', service, port), '127.0.0.1:' + port);
  }
  const api = (...args) => docker('exec', '-T', 'api', ...args);
  const lock = JSON.parse(readFileSync(resolve(root, 'runtime/composer.lock'), 'utf8'));
  const installed = JSON.parse(api('cat', 'vendor/composer/installed.json'));
  const versions = (packages) =>
    new Map(packages.map(({ name, version, dist }) => [name, [version, dist?.reference]]));
  assert.deepEqual(
    versions(installed.packages),
    versions(lock.packages),
    'Runtime Composer dependencies differ from lock',
  );
  const routes = laravelOperations(JSON.parse(api('php', 'artisan', 'route:list', '--json', '--no-ansi')));
  assert.deepEqual(routes, expected, 'Unexpected versioned BFF routes');
  console.log(
    'PHP',
    api('php', '-r', 'echo PHP_VERSION;'),
    installed.packages.length,
    'packages,',
    routes.size,
    'routes matched',
  );
}

if (action === 'stop') {
  docker('stop', 'api', 'mailpit', 'redis', 'db');
} else {
  const expected = snapshot();
  if (action === 'check') checkRuntime(expected);
}
