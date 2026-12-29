import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test.use({ reducedMotion: 'reduce' });

for (const width of [390, 768, 1440]) {
  test(`login and discovery at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/auth/login');
    await expect(page.getByLabel('E-mail ou nome de usuário')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`login-${width}.png`, { fullPage: true });

    await page.goto('/recipes');
    const cards = page.locator('nat-recipe-card');
    await expect(cards).toHaveCount(3);
    for (const card of await cards.all()) {
      await card.scrollIntoViewIfNeeded();
      const photo = card.locator('img');
      await expect(photo).toBeVisible();
      await photo.evaluate((image: HTMLImageElement) => image.decode());
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`discovery-${width}.png`, { fullPage: true });
  });
  test(`recipe, filters and empty search at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/recipes/1');
    await expect(page.getByRole('heading', { name: 'Arroz de uma panela só' })).toBeVisible();
    await expect(page.getByText('Esta receita ainda não recebeu avaliações.')).toBeVisible();
    await expect(page.getByText('Seja a primeira pessoa a conversar sobre esta receita.')).toBeVisible();
    await page
      .locator('nat-image-gallery img')
      .first()
      .evaluate((image: HTMLImageElement) => image.decode());
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`recipe-${width}.png`, { fullPage: true });
    await page.goto('/recipes?q=sem-resultado');
    await expect(page.getByText('Ainda não encontramos essa combinação.')).toBeVisible();
    if (width === 390) await page.getByRole('button', { name: /Filtros e ordenação/ }).click();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`empty-search-${width}.png`, { fullPage: true });
  });
  test(`registration, private account and editor at ${width}px`, async ({ page, context }) => {
    await context.setExtraHTTPHeaders({ 'x-mock-session': randomUUID() });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/auth/register');
    await expect(page.getByRole('button', { name: 'Criar conta', exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`register-${width}.png`, { fullPage: true });
    const pass = randomUUID();
    for (const [label, value] of [
      ['Seu nome', 'Ana da cozinha'],
      ['Nome de usuário', 'anavisual'],
      ['E-mail', 'ana@example.test'],
      ['Senha', pass],
      ['Confirme sua senha', pass],
    ] as const) {
      await page.getByLabel(label, { exact: true }).fill(value);
    }
    await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole('heading', { name: 'Olá, Ana da cozinha.' })).toBeVisible();
    await expect(page).toHaveScreenshot(`account-${width}.png`, { fullPage: true });
    await page.goto('/recipes/new');
    await expect(page.getByLabel('Ingrediente 1', { exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`editor-${width}.png`, { fullPage: true });
  });
}
