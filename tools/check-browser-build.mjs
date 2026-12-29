import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { withBuild } from './browser-build.mjs';

// Timings are local observations. Only deterministic invariants gate delivery.
const results = [];
await withBuild(async (browser, origin) => {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      baseURL: origin,
      viewport: { width, height: 900 },
      reducedMotion: 'reduce',
    });
    const errors = [],
      external = [];
    page.on('pageerror', (e) => errors.push(e.name));
    await page.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === origin) return route.continue();
      external.push(route.request().resourceType());
      return route.abort();
    });
    await page.addInitScript(() => {
      const obs = (window.natAudit = { blocked: [], lcp: 0, shifts: 0, events: [] });
      document.addEventListener('securitypolicyviolation', (event) =>
        obs.blocked.push(event.effectiveDirective),
      );
      const watch = (type, read) =>
        new PerformanceObserver((list) => list.getEntries().forEach(read)).observe({
          type,
          buffered: true,
          durationThreshold: 16,
        });
      watch('largest-contentful-paint', (e) => (obs.lcp = e.startTime));
      watch('layout-shift', (e) => {
        if (!e.hadRecentInput) obs.shifts += e.value;
      });
      watch('event', (e) => {
        if (e.interactionId) obs.events.push(e.duration);
      });
    });
    for (const path of ['/auth/login', '/recipes', '/recipes/1']) {
      const scripts = new Map();
      const watch = (response) => {
        if (['script', 'stylesheet'].includes(response.request().resourceType()))
          scripts.set(
            response.url(),
            response.body().then((bytes) => gzipSync(bytes).length),
          );
      };
      page.on('response', watch);
      const doc = await page.goto(path);
      assert.equal(doc.status(), 200);
      const headers = doc.headers();
      assert.match(headers['content-security-policy'], /script-src 'self';/);
      assert.match(headers['content-security-policy'], /frame-ancestors 'none'/);
      assert.equal(headers['referrer-policy'], 'no-referrer');
      assert.equal(headers['cross-origin-opener-policy'], 'same-origin-allow-popups');
      assert.equal(headers['x-content-type-options'], 'nosniff');
      await page.locator('main h1').waitFor();
      if (path === '/recipes') await page.locator('nat-recipe-card img').first().waitFor();
      if (path === '/recipes/1') await page.locator('nat-image-gallery img').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState('networkidle');
      page.off('response', watch);
      const gzipBytes = (await Promise.all(scripts.values())).reduce((a, b) => a + b, 0);
      const metrics = await page.evaluate(() => {
        const resources = performance.getEntriesByType('resource');
        const api = resources.map((r) => new URL(r.name)).filter((u) => u.pathname.startsWith('/api/v1/'));
        return {
          fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0),
          lcpMs: Math.round(window.natAudit.lcp),
          layoutShift: +window.natAudit.shifts.toFixed(4),
          cssActive: [...document.querySelectorAll('link[rel=stylesheet]')].some(
            (l) => l.sheet && matchMedia(l.media || 'all').matches,
          ),
          apiCalls: api.length,
          duplicates: api.length - new Set(api.map((u) => u.href)).size,
          fonts: ['Manrope', 'Lora'].every((name) =>
            [...document.fonts].some((face) => face.family.includes(name) && face.status === 'loaded'),
          ),
          blocked: window.natAudit.blocked,
        };
      });
      assert.deepEqual(metrics.blocked, [], path + ' CSP');
      assert(metrics.cssActive && metrics.fonts, path + ' CSS and local fonts');
      assert.equal(metrics.duplicates, 0, path + ' duplicate initial API reads');
      assert(gzipBytes > 0 && gzipBytes <= 150 * 1024, path + ' JS + CSS exceed 150 KiB gzip');
      if (path === '/recipes/1') {
        await page.getByRole('button', { name: 'Leitura ampliada' }).click();
        await page.locator('button[aria-pressed=true]').first().waitFor();
        await page.waitForTimeout(250);
        metrics.longestInteractionMs = await page.evaluate(
          () => Math.max(...window.natAudit.events, 0) || null,
        );
      }
      assert.deepEqual(errors, []);
      assert.deepEqual(external, []);
      const row = { path, width, gzipBytes, ...metrics };
      console.log(JSON.stringify(row));
      results.push(row);
    }
    await page.close();
  }
});
mkdirSync('test-results/performance', { recursive: true });
writeFileSync('test-results/performance/browser.json', JSON.stringify(results, null, 2));
