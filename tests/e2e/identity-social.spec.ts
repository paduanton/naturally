import { expect, test, type BrowserContext, type Page } from './operations';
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

async function completePopup(page: Page, label: string) {
  const opened = page.waitForEvent('popup');
  await page.getByRole('button', { name: label, exact: true }).click();
  const popup = await opened;
  await expect.poll(() => popup.isClosed()).toBe(true);
}

async function socialAccount(page: Page, context: BrowserContext) {
  await socialMock(context);
  await page.goto('/auth/login');
  await completePopup(page, 'Continuar com Google');
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa social');
  await page.getByLabel('Nome de usuário', { exact: true }).fill('cozinhasocial');
  await page.getByRole('button', { name: 'Criar minha conta', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
}

async function confirmSocial(page: Page) {
  await page.getByText('Confirmar identidade para uma alteração').click();
  await completePopup(page, 'Confirmar com Google');
  await expect(page.getByText(/Identidade confirmada/)).toBeVisible();
}

test('mock OAuth: reautenticação, último acesso, vínculo e primeira senha', async ({ page, context }) => {
  await socialAccount(page, context);
  await page.goto('/settings/security');
  await confirmSocial(page);
  const google = page.getByRole('button', { name: 'Desvincular Google' });
  const deny = page.waitForResponse(
    (r) => r.request().method() === 'DELETE' && r.url().includes('/social-accounts/'),
  );
  await google.click();
  expect((await deny).status()).toBe(409);
  await expect(google).toBeVisible();
  await completePopup(page, 'Vincular Facebook');
  const facebook = page.getByRole('button', { name: 'Desvincular Facebook' });
  await facebook.click();
  await expect(facebook).toHaveCount(0);
  await expect(google).toBeVisible();
  await page.getByLabel(/Estou definindo a primeira senha/).check();
  const password = randomUUID();
  await page.getByLabel('Nova senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme a nova senha').fill(password);
  await page.getByRole('button', { name: 'Definir primeira senha' }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
  await page.getByLabel('E-mail ou nome de usuário').fill('cozinhasocial');
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
});

test('mock OAuth: restauração pelo provedor já vinculado', async ({ page, context }) => {
  await socialAccount(page, context);
  await page.goto('/settings/profile');
  await confirmSocial(page);
  await page.getByRole('button', { name: 'Solicitar exclusão' }).click();
  await page.getByRole('button', { name: 'Confirmar exclusão da conta' }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
  await page.goto('/auth/restore-account');
  await completePopup(page, 'Restaurar com Google');
  await expect(page.getByRole('heading', { name: 'Olá, Pessoa social.' })).toBeVisible();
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
  await page.getByText('Confirmar ou alterar meu e-mail').click();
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
  await page.locator('#social-registration-email').fill(email);
  await page.getByRole('button', { name: 'Criar minha conta' }).click();
  await expect(page).toHaveURL(/\/account$/);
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
