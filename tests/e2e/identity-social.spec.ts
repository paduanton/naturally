import { expect, test, type BrowserContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';

/** Mock-target journeys. Provider traffic is intercepted before any external call. */
async function socialMock(context: BrowserContext, denied = false) {
  await context.setExtraHTTPHeaders({ 'x-mock-session': randomUUID() });
  await context.route('**/runtime-config.json', (route) =>
    route.fulfill({
      json: { apiBasePath: '/api/v1', version: 'e2e-mock', socialProviders: ['google', 'facebook', 'x'] },
    }),
  );
  await context.route(/^https:\/\/(accounts\.google\.com|www\.facebook\.com|x\.com)\//, async (route) => {
    const authorization = new URL(route.request().url());
    const callback = new URL(authorization.searchParams.get('redirect_uri')!);
    expect(callback.origin).toBe('http://localhost:4200');
    callback.searchParams.set('state', authorization.searchParams.get('state')!);
    callback.searchParams.set(denied ? 'error' : 'code', denied ? 'access_denied' : 'synthetic-code');
    await route.fulfill({ status: 302, headers: { location: callback.toString() }, body: '' });
  });
}

test('mock OAuth: popup enrollment, HttpOnly session, reload and existing-account login', async ({
  page,
  context,
}) => {
  await socialMock(context);
  await page.goto('/auth/login');
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continuar com Google', exact: true }).click();
  const popup = await popupPromise;
  await expect(page).toHaveURL(/\/auth\/social\/complete/);
  await expect.poll(() => popup.isClosed()).toBe(true);
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa social');
  await page.getByLabel('Nome de usuário', { exact: true }).fill('cozinhasocial');
  await page.getByRole('button', { name: 'Criar minha conta', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Pessoa social.' })).toBeVisible();
  expect((await context.cookies()).find((cookie) => cookie.name === 'naturally_session')?.httpOnly).toBe(
    true,
  );
  expect(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length }))).toEqual(
    { local: 0, session: 0 },
  );
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Pessoa social.' })).toBeVisible();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  const secondPopup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continuar com Google', exact: true }).click();
  await secondPopup;
  await expect(page.getByRole('heading', { name: 'Olá, Pessoa social.' })).toBeVisible();
});

test('mock OAuth: blocked popup requires explicit same-tab continuation', async ({ page, context }) => {
  await socialMock(context);
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await page.goto('/auth/login');
  await page.getByRole('button', { name: 'Continuar com Google', exact: true }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
  await page.getByRole('button', { name: 'Continuar nesta aba', exact: true }).click();
  await expect(page).toHaveURL(/\/auth\/social\/complete$/);
  await expect(page.getByRole('button', { name: 'Criar minha conta', exact: true })).toBeVisible();
});

test('mock OAuth: denied callback and closed popup never authenticate the opener', async ({
  page,
  context,
}) => {
  await socialMock(context, true);
  await page.goto('/auth/login');
  const opened = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continuar com Facebook', exact: true }).click();
  const popup = await opened;
  await expect(popup).toHaveURL(/\/api\/v1\/auth\/social\/facebook\/callback/);
  await popup.close();
  await expect(page.getByRole('alert')).toContainText('Não foi possível concluir');
  await expect(page).toHaveURL(/\/auth\/login$/);
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
});
