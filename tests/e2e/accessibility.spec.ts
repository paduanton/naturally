import { mockHeaders, register } from './contract-journeys';
import { expect, test, type Page } from './operations';
import type axe from 'axe-core';

async function audit(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('main h1')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => getComputedStyle(document.querySelector('router-outlet + *')!).animationName),
  ).toBe('none');
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const violations = await page.evaluate(async () => {
    const engine = (window as unknown as { axe: typeof axe }).axe;
    const result = await engine.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return result.violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      targets: nodes.map((node) => node.target),
    }));
  });
  expect(violations, `Accessibility violations on ${path}`).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

for (const width of [320, 390, 768, 1440]) {
  test(`public journeys are accessible and fit a ${width}px viewport`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of [
      '/recipes',
      '/recipes/1',
      '/people/anacozinha',
      '/rankings/likes',
      '/auth/forgot-password',
      '/auth/login',
      '/auth/register',
      '/auth/email-verification',
      '/auth/reset-password',
      '/auth/restore-account',
      '/reports',
      '/not-found',
    ]) {
      await audit(page, path);
      await page.screenshot({
        path: testInfo.outputPath(`${path.replaceAll('/', '-')}-${width}.png`),
        fullPage: true,
      });
    }
    await page.goto('/recipes');
    await expect(page.locator('main h1')).toBeVisible();
    await page.locator('main').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('navigation').getByText('Entrar')).toBeFocused();
    await page.locator('.brand').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });
  test(`private journeys fit a ${width}px viewport and pass automated checks`, async ({ page, context }) => {
    await context.setExtraHTTPHeaders(mockHeaders('Mock')!);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await register(page);
    for (const path of [
      '/account',
      '/settings/security',
      '/settings/profile',
      '/people',
      '/favorites',
      '/recipes/new',
    ]) {
      await audit(page, path);
      await expect(page).toHaveURL('http://localhost:4200' + path);
    }
  });
}

test('keyboard recovery, filter disclosure and preparation controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, submit, field] of [
    ['/auth/login', 'Entrar', 'login'],
    ['/auth/register', 'Criar conta', 'name'],
  ]) {
    await page.goto(path);
    await page.getByRole('button', { name: submit, exact: true }).press('Enter');
    const invalid = page.locator('#' + field);
    await expect(invalid).toBeFocused();
    await expect(invalid).toHaveAttribute('aria-invalid', 'true');
    await expect(invalid).toHaveAttribute('aria-describedby', new RegExp(field + '-error'));
    await expect(page.locator('#' + field + '-error')).toBeVisible();
  }
  await page.goto('/recipes');
  const filters = page.getByRole('button', { name: /Filtros e ordenação/ });
  await filters.press('Space');
  await expect(filters).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByLabel('Categoria')).toBeVisible();
  await filters.press('Enter');
  await expect(page.getByLabel('Categoria')).toBeHidden();
  const search = page.getByRole('searchbox', { name: 'Buscar receita' });
  await search.fill('arroz');
  await search.press('Enter');
  await expect(page.locator('nat-recipe-grid [role=status]')).toHaveText('1 receita exibida');
  await page.getByRole('link', { name: 'Arroz de uma panela só', exact: true }).press('Enter');
  const section = page.locator('nat-recipe-preparation');
  await section.getByRole('checkbox').first().press('Space');
  await expect(section.getByRole('status')).toContainText('1 de');
  const reading = section.getByRole('button', { name: 'Leitura ampliada' });
  await reading.press('Enter');
  await expect(reading).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(search).toHaveValue('arroz');
  await expect(page.locator('nat-recipe-card')).toHaveCount(1);
});
