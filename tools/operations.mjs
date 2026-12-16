import { readFileSync, readdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import ts from 'typescript';

const read = (file) => readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const json = (file) => JSON.parse(read(file));
const inventory = json('contracts/frontend-operations.json');
const documented = new Set();
for (const { file } of json('contracts/provenance.json').files) {
  for (const [path, operations] of Object.entries(json('contracts/' + file).paths)) {
    for (const key of Object.keys(operations)) {
      if (!['get', 'post', 'put', 'patch', 'delete'].includes(key)) continue;
      const op = key.toUpperCase() + ' ' + path;
      assert(!documented.has(op), 'Duplicate OpenAPI operation ' + op);
      documented.add(op);
    }
  }
}
// Candidate Community/Http/routes.php and Community{Comment,Rating,Relation,Report}EndpointTest.
// Remove each exception when its official specification lands.
const provisional = new Set([
  'GET /api/v1/recipes/{target}/comments',
  'POST /api/v1/recipes/{target}/comments',
  'PATCH /api/v1/recipes/{target}/comments/{comment}',
  'DELETE /api/v1/recipes/{target}/comments/{comment}',
  'POST /api/v1/reports',
  ...[
    'recipes/{target}/ratings/me',
    'recipes/{target}/likes/me',
    'recipes/{target}/favorites/me',
    'users/me/following/{target}',
  ].flatMap((p) => ['PUT /api/v1/' + p, 'DELETE /api/v1/' + p]),
]);
for (const op of provisional) assert(!documented.has(op), 'Remove provisional entry for ' + op);
const expected = new Set([...documented, ...provisional]);
assert.deepEqual(
  new Set(Object.keys(inventory)),
  expected,
  'Update the reviewed frontend inventory for the contract delta',
);
if (process.argv[2]) {
  const exported = new Set();
  for (const { uri, method } of json(process.argv[2])) {
    if (!uri.startsWith('api/v1/')) continue;
    for (const verb of method.split('|'))
      if (verb !== 'HEAD' && verb !== 'OPTIONS') exported.add(verb + ' /' + uri);
  }
  assert.deepEqual(exported, expected, 'BFF route export differs from pinned contracts and exceptions');
}
const clients = new Set();
const root = 'src/app/features/';
for (const file of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('-api.ts'))) {
  const ast = ts.createSourceFile(file, read(root + file), ts.ScriptTarget.Latest, true);
  for (const node of ast.statements.filter(ts.isClassDeclaration)) {
    for (const method of node.members.filter(ts.isMethodDeclaration)) {
      if (!method.body || method.modifiers?.some((m) => m.kind === ts.SyntaxKind.PrivateKeyword)) continue;
      clients.add(node.name.text + '.' + method.name.getText());
    }
  }
}
const linked = Object.values(inventory).filter((v) => !['Navegação', 'Alternativa'].includes(v));
assert.deepEqual(new Set(linked), clients, 'Check API methods and their inventory entries');
console.log(
  expected.size +
    ' operations, ' +
    documented.size +
    ' OpenAPI, ' +
    provisional.size +
    ' provisional, ' +
    linked.length +
    ' client bindings checked.',
);
