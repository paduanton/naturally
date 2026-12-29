import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { createMock } from '../postman/mocks/naturally/server.cjs';

// Production bundle + the actual static server's policy. No proxy to a live API.
export async function withBuild(run) {
  const root = 'dist/naturally/browser';
  const assets = new Map(
    readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const file = join(entry.parentPath, entry.name);
        return ['/' + file.slice(root.length + 1).replaceAll('\\', '/'), file];
      }),
  );
  const types = {
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.woff2': 'font/woff2',
    '.svg': 'image/svg+xml',
    '.html': 'text/html',
    '.json': 'application/json',
  };
  const headers = [
    ...readFileSync('infra/nginx/security-headers.conf', 'utf8').matchAll(
      /add_header ([\w-]+) "?(.*?)"? always;/g,
    ),
  ];
  if (!headers.some(([, key]) => key === 'Content-Security-Policy')) throw Error('CSP ausente');
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const mock = createMock({ origin });
  server.on('request', (req, res) => {
    if (req.headers.host !== server.address().address + ':' + server.address().port)
      return res.writeHead(403).end();
    const { pathname } = new URL(req.url, origin);
    if (pathname.startsWith('/api/v1/')) return mock.emit('request', req, res);
    const file =
      assets.get(pathname) ??
      (req.headers['sec-fetch-dest'] === 'document' ? assets.get('/index.html') : undefined);
    if (!file || !types[extname(file)] || req.method !== 'GET') return res.writeHead(404).end();
    for (const [, name, value] of headers) res.setHeader(name, value);
    res.setHeader('Content-Type', types[extname(file)]);
    res.end(readFileSync(file));
  });
  let browser;
  try {
    browser = await chromium.launch();
    await run(browser, origin);
  } finally {
    await browser?.close();
    server.closeAllConnections();
    server.close();
  }
}
