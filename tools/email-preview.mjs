import { strict as assert } from 'node:assert';
import { root as identityRoot, revision } from './contracts/identity-revision.mjs';
import { readFileSync, readdirSync, mkdirSync, writeFileSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
const manifest = JSON.parse(readFileSync('contracts/email-preview.json', 'utf8'));
const source = resolve('../naturally-server', manifest.candidate, 'runtime');
function list(dir) {
  return readdirSync(resolve(source, dir), { withFileTypes: true }).flatMap((entry) => {
    const name = dir + entry.name;
    if (name === 'vendor') return [];
    if (entry.isDirectory()) return list(name + '/');
    if (!entry.isFile()) throw new Error('Unexpected file type');
    return [name];
  });
}
const contents = list('')
  .sort()
  .map((path) => [path, readFileSync(resolve(source, path))]);
const digest = createHash('sha256');
for (const [path, bytes] of contents)
  digest.update(JSON.stringify([path, createHash('sha256').update(bytes).digest('hex')]));
const checksum = digest.digest('hex');
assert.equal(
  checksum,
  manifest.runtimeSha256,
  'Email candidate changed. Review the new source before testing.',
);
const files = new Map(contents);
const contract = files.get('resources/contracts/identity.openapi.json');
assert.equal(createHash('sha256').update(contract).digest('hex'), manifest.sha256);
const operations = JSON.parse(contract).paths;
assert(operations['/api/v1/auth/email/verify'].post.responses['204']);
assert(files.get('composer.lock').equals(readFileSync(resolve(identityRoot, 'runtime/composer.lock'))));
console.log('Email preview verified:', contents.length, 'files, contract and Composer lock matched');
if (process.argv[2] === 'prepare') {
  // Keep the preview migrations, sessions and messages out of the regular Identity stack.
  const dest = resolve('.cache/email-preview-' + checksum.slice(0, 8));
  mkdirSync(dest);
  // Compose mounts the reviewed Composer volume below a read-only /app.
  mkdirSync(resolve(dest, 'runtime/vendor'), { recursive: true });
  for (const [file, bytes] of contents) {
    const target = resolve(dest, 'runtime', file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(
      target,
      file === 'settings/local.json' ? readFileSync(resolve(identityRoot, 'runtime', file)) : bytes,
      { flag: 'wx' },
    );
  }
  for (const name of ['compose.modern.yml', 'docker/runtime', 'local-runtime.yml']) {
    cpSync(resolve(identityRoot, name), resolve(dest, name), { recursive: true });
  }
  const vendor = { volumes: ['reviewed-vendor:/app/vendor:ro'] };
  const override = {
    services: { api: vendor, tools: vendor },
    volumes: {
      'reviewed-vendor': {
        external: true,
        name: 'naturally-frontend-identity-' + revision.slice(0, 7) + '_vendor',
      },
    },
  };
  writeFileSync(resolve(dest, 'preview.json'), JSON.stringify(override), { flag: 'wx' });
}
