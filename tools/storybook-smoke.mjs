import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

const directory = resolve('storybook-static');
const index = JSON.parse(await readFile(resolve(directory, 'index.json'), 'utf8'));
const stories = Object.values(index.entries).filter((entry) => entry.type === 'story');
if (!stories.length) throw new Error('The built Storybook contains no stories');
const browser = await chromium.launch();
const failed = [];
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  // Exercise the built catalog without an external server or hitting a live API.
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    const file = resolve(directory, '.' + decodeURIComponent(url.pathname));
    if (url.origin !== 'http://catalog.test' || !file.startsWith(directory + sep)) return route.abort();
    try {
      await route.fulfill({ path: file });
    } catch {
      await route.fulfill({ status: 404 });
    }
  });
  for (const { id } of stories) {
    const errors = [];
    const onError = (error) => errors.push(error.name);
    page.on('pageerror', onError);
    try {
      await page.goto('http://catalog.test/iframe.html?viewMode=story&id=' + encodeURIComponent(id));
      await page.waitForSelector(
        'body.sb-show-main #storybook-root > *, body.sb-show-errordisplay, body.sb-show-nopreview',
        { state: 'attached', timeout: 10000 },
      );
      if (!(await page.locator('body.sb-show-main #storybook-root > *').count()) || errors.length) {
        throw new Error(
          errors.join(', ') ||
            (await page.locator('#error-message').textContent({ timeout: 1000 }))?.slice(0, 180) ||
            'No preview',
        );
      }
    } catch (error) {
      failed.push(id);
      console.error(id, error.message.slice(0, 220));
    } finally {
      page.off('pageerror', onError);
    }
  }
} finally {
  await browser.close();
}
console.log('Chromium rendered ' + (stories.length - failed.length) + '/' + stories.length + ' stories.');
if (failed.length) process.exitCode = 1;
