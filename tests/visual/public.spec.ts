import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

for (const width of [390, 1440]) {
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
}
