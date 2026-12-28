import { expect, test, type BrowserContext } from './operations';
import { completePopup, manageMethods, restoreSocial, socialAccount } from './social-journeys';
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
    // WebKit cannot fulfill an intercepted route with a synthetic 302.
    // Let the simulated provider page navigate to the same callback in all engines.
    const destination = callback.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    await route.fulfill({
      contentType: 'text/html',
      headers: { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
      body: `<!doctype html><meta http-equiv="refresh" content="0;url=${destination}">`,
    });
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

test('mock OAuth: reautenticação, último acesso, vínculo e primeira senha', async ({ page, context }) => {
  await socialMock(context);
  await socialAccount(page, 'cozinhasocial');
  await manageMethods(page, 'cozinhasocial');
});

test('mock OAuth: restauração pelo provedor já vinculado', async ({ page, context }) => {
  await socialMock(context);
  await socialAccount(page, 'cozinhasocial');
  await restoreSocial(page);
});

test('mock OAuth: cancelar cadastro e verificar o e-mail ausente no retorno do X', async ({
  page,
  context,
}) => {
  await socialMock(context);
  await page.goto('/auth/login');
  await completePopup(page, 'Continuar com Facebook');
  await page.getByRole('button', { name: 'Cancelar cadastro' }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
  await completePopup(page, 'Continuar com X');
  const email = 'cozinha@example.test';
  await expect(page.getByText('Confirme seu e-mail primeiro')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Criar minha conta' })).toHaveCount(0);
  await page.locator('#social-mailbox-email').fill(email);
  await page.getByRole('button', { name: 'Enviar confirmação' }).click();
  await expect(page.getByText(/Se o envio estiver disponível/)).toBeVisible();
  // The synthetic proof never leaves this browser. Do not include it in assertion output.
  const verified = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/auth/social/registration/email/verify',
  );
  await page.evaluate(async () => {
    const response = await fetch('/__mock/identity/mailbox');
    const { data } = await response.json();
    const proof = data.find((entry: { kind: string }) => entry.kind === 'mailbox');
    location.replace('/auth/social/verify-email#' + new URLSearchParams({ token: proof.token }));
  });
  expect((await verified).status()).toBe(204);
  expect(new URL(page.url()).hash.length).toBe(0);
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa social');
  await page.getByLabel('Nome de usuário', { exact: true }).fill('cozinhasocial');
  await expect(page.locator('#social-registration-email')).toHaveValue(email);
  await page.getByRole('button', { name: 'Criar minha conta' }).click();
  await expect(page).toHaveURL(/\/account$/);
});

test('mock OAuth: voltar do cadastro preserva a rota privada e isola confirmação de vínculo', async ({
  page,
  context,
}) => {
  await socialMock(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings/security');
  await page.getByRole('link', { name: 'Criar minha conta' }).click();
  await completePopup(page, 'Continuar com Google');
  // The popup closes before the opener finishes checking the session.
  // The local signup form has the same field labels as the social one.
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === '/auth/social/complete' && url.searchParams.get('returnUrl') === '/settings/security',
  );
  const name = page.getByLabel('Seu nome', { exact: true });
  const username = page.getByLabel('Nome de usuário', { exact: true });
  await name.fill('Pessoa social');
  await username.fill('cozinhasocial');
  await expect(name).toHaveValue('Pessoa social');
  await expect(username).toHaveValue('cozinhasocial');
  await page.getByRole('button', { name: 'Criar minha conta', exact: true }).click();
  await expect(page).toHaveURL(/\/settings\/security$/);
  await page.getByText('Confirmar identidade para uma alteração').click();
  await page.evaluate(() => {
    window.open = () => null;
  });
  await page.getByRole('button', { name: 'Confirmar com Google' }).click();
  const fallback = page.getByRole('button', { name: 'Continuar nesta aba', exact: true });
  await expect(fallback).toHaveCount(1);
  await expect(page.locator('details').getByRole('button', { name: 'Continuar nesta aba' })).toBeVisible();
  await page.getByRole('button', { name: 'Vincular Facebook' }).click();
  await expect(fallback).toHaveCount(1);
  await expect(page.locator('details').getByRole('button', { name: 'Continuar nesta aba' })).toHaveCount(0);
  await page.locator('main').getByRole('link', { name: 'Minha conta' }).click();
  await page.getByRole('link', { name: 'Editar perfil e contatos' }).click();
  await expect(fallback).toHaveCount(0);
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

test('mock OAuth versionado: cancelamento no popup e na mesma aba não inicia cadastro', async ({
  page,
  context,
}) => {
  await socialMock(context, true);
  await context.setExtraHTTPHeaders({ 'x-mock-session': randomUUID(), 'x-mock-identity': 'versioned' });
  await page.goto('/auth/login');
  await completePopup(page, 'Continuar com Google');
  await expect(page.getByRole('alert')).toContainText('Você cancelou');
  await expect(page).toHaveURL(/\/auth\/login$/);
  await page.evaluate(() => {
    window.open = () => null;
  });
  await page.getByRole('button', { name: 'Continuar com Facebook' }).click();
  await page.getByRole('button', { name: 'Continuar nesta aba', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Você cancelou');
  await expect(page).toHaveURL(/\/auth\/complete\?result=cancelled$/);
  await expect(page.getByRole('button', { name: 'Criar minha conta' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Voltar para entrar' }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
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
