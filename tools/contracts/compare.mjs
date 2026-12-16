import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { unresolvedReferences } from './references.mjs';

const manifest = JSON.parse(readFileSync('contracts/provenance.json', 'utf8'));
const backend = resolve('../naturally-server');
const dir = 'runtime/resources/contracts';
const git = (...args) => execFileSync('git', ['--no-optional-locks', '-C', backend, ...args]);
const sha = git('rev-parse', 'HEAD').toString().trim();
const target = process.argv[2] ?? 'candidate';
if (!['head', 'worktree', 'candidate'].includes(target))
  throw new Error('Expected head, worktree or candidate');
const root = target === 'candidate' ? join(backend, manifest.candidate) : backend;
const entries =
  target === 'head'
    ? git('ls-tree', '--name-only', sha + ':' + dir)
        .toString()
        .trim()
        .split('\n')
    : readdirSync(join(root, dir));
console.log(target, target === 'head' ? sha : join(root, dir));
const fail = (reason) => {
  process.exitCode = 1;
  console.log('  ' + reason);
};
for (const file of entries.filter((file) => file.endsWith('.openapi.json'))) {
  if (!manifest.files.some((entry) => entry.file === file)) fail('Additional contract: ' + file);
}
for (const { file, source, sha256 } of manifest.files) {
  if (!entries.includes(file)) {
    fail('Missing contract: ' + file);
    continue;
  }
  const bytes = target === 'head' ? git('show', sha + ':' + source) : readFileSync(join(root, source));
  const hash = createHash('sha256').update(bytes).digest('hex');
  const next = JSON.parse(bytes);
  console.log(file, hash.slice(0, 12));
  for (const ref of unresolvedReferences(next)) fail('Unresolved: ' + ref);
  if (hash === sha256) continue;
  fail('SHA-256 differs from the snapshot');
  const previous = JSON.parse(readFileSync(join('contracts', file)));
  for (const [section, before, after] of [
    ['path', previous.paths, next.paths],
    ['schema', previous.components?.schemas ?? {}, next.components?.schemas ?? {}],
  ]) {
    for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (!isDeepStrictEqual(before[name], after[name])) {
        const change = !Object.hasOwn(before, name)
          ? 'added'
          : !Object.hasOwn(after, name)
            ? 'removed'
            : 'changed';
        console.log('  ' + section + ' ' + change + ' ' + name);
      }
    }
  }
}
