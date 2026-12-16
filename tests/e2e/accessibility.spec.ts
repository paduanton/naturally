import { expect, test } from './operations';
import type axe from 'axe-core';

for (const width of [390, 1440]) {
  test(`public journeys are accessible and fit a ${width}px viewport`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of [
      '/recipes',
      '/auth/login',
      '/auth/register',
      '/auth/email-verification',
      '/auth/reset-password',
      '/auth/restore-account',
      '/reports',
      '/not-found',
    ]) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
      const violations = await page.evaluate(async () => {
        const engine = (window as unknown as { axe: typeof axe }).axe;
        const result = await engine.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
        });
        return result.violations.map(({ id, impact, nodes }) => ({
          id,
          impact,
          targets: nodes.map((node) => node.target),
        }));
      });
      expect(violations, `Accessibility violations on ${path}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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
}
