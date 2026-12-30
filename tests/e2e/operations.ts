import { test as base, type BrowserContext, type Response } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export { expect, type Page, type BrowserContext } from '@playwright/test';

const inventory = JSON.parse(readFileSync('contracts/frontend-operations.json', 'utf8'));
const identity = JSON.parse(readFileSync('contracts/identity-versioned.json', 'utf8'));
function candidateHashes() {
  const provenance = JSON.parse(readFileSync('contracts/provenance.json', 'utf8'));
  return provenance.files.map(({ source, sha256 }: { source: string; sha256: string }) => {
    const bytes = readFileSync(join('.cache/bff-integration', source));
    const actual = createHash('sha256').update(bytes).digest('hex');
    if (actual !== sha256) throw new Error('Contrato divergente no candidato local: ' + source);
    return actual;
  });
}
const expressions = [...Object.keys(inventory), identity.operation as string].map((operation) => {
  const [method, path] = operation.split(' ');
  const pattern = path.replace(/\{(\w+)\}/g, (_, part: string) => {
    if (part === 'connection') return '(?:friends|followers|following)';
    if (part === 'session') return '[a-f0-9]{64}';
    return ['provider', 'hash', 'username', 'export', 'ranking'].includes(part) ? '[^/]+' : '[0-9]+';
  });
  return { operation, method, matcher: new RegExp('^' + pattern + '$') };
});

// Store only reviewed templates, never concrete URLs, bodies, headers or identifiers.
export const test = base.extend<{ observe: (context: BrowserContext) => void }>({
  observe: [
    async ({ context, baseURL }, use, info) => {
      const contracts = info.project.name.startsWith('chromium-bff-') ? candidateHashes() : undefined;
      const seen = new Set<string>();
      let unknown = 0;
      const record = (response: Response) => {
        const url = new URL(response.url());
        if (url.origin !== baseURL || !url.pathname.startsWith('/api/v1/')) return;
        const verb = response.request().method();
        if (
          verb + ' ' + url.pathname === identity.operation &&
          !info.project.name.startsWith('chromium-identity-')
        ) {
          unknown++;
          return;
        }
        const found = expressions.filter((op) => op.method === verb && op.matcher.test(url.pathname));
        if (found.length !== 1) {
          unknown++;
          return;
        }
        if (response.ok()) seen.add(found[0].operation);
      };
      const contexts = new Set<BrowserContext>();
      const observe = (c: BrowserContext) => {
        contexts.add(c);
        c.on('response', record);
      };
      observe(context);
      await use(observe);
      for (const c of contexts) c.off('response', record);
      if (info.status !== 'passed') return;
      if (unknown)
        throw new Error(
          'Há respostas de API sem correspondência única no inventário. Confira o método e a rota parametrizada.',
        );
      writeFileSync(
        info.outputPath('operations.json'),
        JSON.stringify(
          {
            target: info.project.name,
            contracts,
            ...(info.project.name.startsWith('chromium-identity-') ? { revision: identity.revision } : {}),
            operations: [...seen].sort(),
          },
          null,
          2,
        ),
      );
    },
    { auto: true },
  ],
});
