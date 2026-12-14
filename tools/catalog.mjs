import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';

const root = resolve('src/app');
const files = (await readdir(root, { recursive: true })).filter(
  (file) => file.endsWith('.ts') && !file.endsWith('.d.ts'),
);
const components = new Set();
const documented = new Set();
const titles = new Set();
for (const file of files) {
  const path = resolve(root, file);
  const source = ts.createSourceFile(path, await readFile(path, 'utf8'), ts.ScriptTarget.Latest, true);
  if (!file.endsWith('.stories.ts')) {
    for (const node of source.statements.filter(ts.isClassDeclaration)) {
      const decorators = ts.getDecorators(node) ?? [];
      if (
        decorators.some(
          (d) =>
            ts.isCallExpression(d.expression) &&
            ['Component', 'Directive'].includes(d.expression.expression.getText()),
        )
      ) {
        components.add(path + '#' + node.name.text);
      }
    }
    continue;
  }
  const variables = source.statements.filter(ts.isVariableStatement);
  const exported = source.statements.find(ts.isExportAssignment)?.expression;
  const meta = variables
    .flatMap((node) => [...node.declarationList.declarations])
    .find((node) => node.name.getText() === exported?.getText())?.initializer;
  if (!meta || !ts.isObjectLiteralExpression(meta))
    throw new Error('Expected default story metadata in ' + file);
  const property = (name) => meta.properties.find((node) => node.name?.getText() === name)?.initializer;
  const title = property('title')?.text;
  const name = property('component')?.getText();
  if (
    !title ||
    !/^[^/]+\/(Atoms|Molecules|Organisms|Templates|Pages)\/[^/]+$/.test(title) ||
    titles.has(title)
  )
    throw new Error('Invalid or duplicate catalog title in ' + file);
  titles.add(title);
  const imported = source.statements
    .filter(ts.isImportDeclaration)
    .find((node) =>
      node.importClause?.namedBindings?.elements?.some((binding) => binding.name.text === name),
    );
  if (
    !imported ||
    !variables.some((node) => node.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword))
  )
    throw new Error('Missing real component or named story in ' + file);
  const key = resolve(dirname(path), imported.moduleSpecifier.text + '.ts') + '#' + name;
  if (documented.has(key)) throw new Error('Duplicate component story ' + key);
  documented.add(key);
}
for (const key of components) if (!documented.has(key)) throw new Error('Missing story for ' + key);
for (const key of documented) if (!components.has(key)) throw new Error('Unknown component ' + key);
if (!components.size) throw new Error('Empty component inventory');
console.log(
  'Catalog verified: ' + documented.size + '/' + components.size + ' visual components and directives.',
);
