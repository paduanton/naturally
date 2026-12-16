import openapiTS, { astToString } from 'openapi-typescript';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { unresolvedReferences } from './references.mjs';
const root = new URL('../../', import.meta.url);
const provenance = JSON.parse(await readFile(new URL('contracts/provenance.json', root), 'utf8'));
const generate = process.argv.includes('--generate');
for (const entry of provenance.files) {
  const source = new URL(`contracts/${entry.file}`, root);
  const bytes = await readFile(source);
  const broken = unresolvedReferences(JSON.parse(bytes));
  if (broken.length) throw new Error('Unresolved references in ' + entry.file + ': ' + broken.join(', '));
  if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256)
    throw new Error(`Contract changed without provenance: ${entry.file}`);
  const output = astToString(await openapiTS(source));
  const target = new URL(`src/app/generated/${entry.file.replace('.openapi.json', '.ts')}`, root);
  if (generate) {
    await mkdir(new URL('src/app/generated/', root), { recursive: true });
    await writeFile(target, output);
  } else if ((await readFile(target, 'utf8')) !== output)
    throw new Error(`Generated types are stale: ${entry.file}`);
  console.log(`${entry.file}: ${generate ? 'generated' : 'verified'} (${entry.sha256.slice(0, 12)})`);
}
