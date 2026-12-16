import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { unresolvedReferences } from './references.mjs';

test('validates local pointers through arrays and escaped keys without following cycles', () => {
  assert.deepEqual(
    unresolvedReferences({
      schemas: { 'key/~': { $ref: '#/schemas/key~1~0' } },
      links: [{ $ref: '#/schemas/key~1~0' }, { $ref: '#/links/0' }, { $ref: '#' }],
    }),
    [],
  );
});

test('identifies a missing public profile once, including nested responses', () => {
  const profile = { $ref: '#/components/schemas/PublicProfile' };
  const document = {
    paths: { '/users/{username}': { get: { responses: { 200: { schema: profile } } } } },
    components: { schemas: { Page: { items: profile } } },
  };
  assert.deepEqual(unresolvedReferences(document), [profile.$ref]);
  document.components.schemas.PublicProfile = { type: 'object' };
  assert.deepEqual(unresolvedReferences(document), []);
});

test('rejects external and inherited references without reading files or remote content', () => {
  assert.deepEqual(
    unresolvedReferences([{ $ref: 'https://example.test/other.json' }, { $ref: '#/constructor' }]),
    ['#/constructor', 'external or invalid reference'],
  );
});
