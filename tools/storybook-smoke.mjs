import { chromium, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

const directory = resolve('storybook-static');
const index = JSON.parse(await readFile(resolve(directory, 'index.json'), 'utf8'));
const stories = Object.values(index.entries).filter((entry) => entry.type === 'story');
if (!stories.length) throw new Error('The built Storybook contains no stories');

const failed = [];
const interactions = new Map([
  [
    'recipes-pages-editor--uncertain-creation',
    async (root) => {
      const title = root.getByLabel('Título', { exact: true });
      await title.fill('Arroz de forno');
      await root.getByLabel('Descrição', { exact: true }).fill('Arroz com legumes');
      await root.getByLabel('Medida 1', { exact: true }).fill('1 xícara');
      await root.getByLabel('Ingrediente 1', { exact: true }).fill('Arroz');
      await root.getByLabel('Passo 1', { exact: true }).fill('Cozinhe o arroz.');
      const submit = root.getByRole('button', { name: 'Criar e salvar receita' });
      await submit.click();
      await expect(root.getByRole('alert')).toContainText('pode já estar publicada');
      await expect(submit).toBeDisabled();
      await root.getByRole('button', { name: 'Conferi e quero tentar criar de novo' }).press('Enter');
      await expect(submit).toBeEnabled();
      await expect(title).toHaveValue('Arroz de forno');
    },
  ],
  [
    'recipes-pages-detail--recipes-only',
    async (root) => {
      await expect(root.getByRole('heading', { name: 'Ingredientes' })).toBeVisible();
      await expect(root.locator('nat-image-gallery,nat-pdf-export,nat-recipe-community')).toHaveCount(0);
    },
  ],
  [
    'identity-organisms-accountform--default',
    async (root) => {
      await root.getByRole('button', { name: 'Salvar perfil' }).press('Enter');
      const field = root.getByLabel('Seu nome');
      await expect(field).toBeFocused();
      await expect(field).toHaveAttribute('aria-invalid', 'true');
    },
  ],
  [
    'recipes-organisms-preparation--default',
    async (root) => {
      await root.getByRole('checkbox').first().press('Space');
      await expect(root.getByRole('status')).toContainText('1 de');
      const reading = root.getByRole('button', { name: 'Leitura ampliada' });
      await reading.press('Enter');
      await expect(reading).toHaveAttribute('aria-pressed', 'true');
      await root.getByRole('button', { name: 'Limpar marcações' }).press('Enter');
      await expect(root.getByRole('status')).toContainText('0 de');
    },
  ],
  [
    'recipes-organisms-recipegrid--ranking',
    async (root) => {
      await expect(root.locator('nat-recipe-card')).toHaveCount(2);
      await expect(root.getByText('1º lugar')).toBeVisible();
    },
  ],
  [
    'recipes-organisms-recipegrid--next-page',
    async (root) => {
      await expect(root.locator('[aria-busy="true"] nat-recipe-card')).toHaveCount(2);
      await expect(root.getByRole('status')).toContainText('Carregando receitas');
    },
  ],
]);
for (const key of interactions.keys()) {
  if (!stories.some(({ id }) => id === key)) throw new Error('Missing interaction story ' + key);
}

const browser = await chromium.launch();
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
      await interactions.get(id)?.(page.locator('#storybook-root'));
      if (errors.length) throw new Error(errors.join(', '));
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
