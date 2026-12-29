import { identityJourneys, communityJourneys, register, login, write, confirm } from './contract-journeys';
import { expect, test, type Page } from './operations';
import { expectNotice, mailLink } from './mailpit';
import { randomUUID } from 'node:crypto';

const origin = 'http://localhost:4200';
test.beforeEach(async ({ baseURL, context }, info) => {
  if (!['chromium-bff-local', 'chromium-identity-local'].includes(info.project.name) || baseURL !== origin) {
    throw new Error('Esta suíte exige o BFF isolado com o proxy local.');
  }
  if (info.project.name === 'chromium-identity-local') {
    await context.route('**/runtime-config.json', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), emailVerificationIntent: true } });
    });
  }
});

test('BFF isolado · Identity · origem e CSRF atravessam o proxy de desenvolvimento', async ({ request }) => {
  const csrf = '/api/v1/auth/csrf-cookie';
  const login = '/api/v1/auth/login';
  for (const invalid of ['http://localhost:4201', 'http://127.0.0.1:4200']) {
    const denied = await request.get(csrf, { headers: { Origin: invalid } });
    expect(denied.status()).toBe(403);
  }
  const prepared = await request.get(csrf, { headers: { Origin: origin } });
  expect(prepared.status()).toBe(204);
  expect(prepared.headers()['cache-control']).toContain('no-store');
  const rejected = await request.post(login, { headers: { Origin: origin }, data: {} });
  expect(rejected.status()).toBe(419);
  const guest = await request.get('/api/v1/auth/me');
  expect(guest.status()).toBe(401);
});

identityJourneys('BFF isolado');

async function openVerification(page: Page, verification: string, status: number) {
  const mailTab = await page.context().newPage();
  try {
    const signed = mailTab.waitForResponse((r) =>
      new URL(r.url()).pathname.startsWith('/api/v1/auth/email/verify/'),
    );
    await mailTab.evaluate((link) => location.assign(link), verification);
    const response = await signed;
    expect(response.request().isNavigationRequest()).toBe(true);
    expect(response.headers()['cache-control']).toContain('no-store');
    if (test.info().project.name === 'chromium-identity-local') {
      const destination =
        status === 401
          ? '/auth/login?intent=email-verification'
          : '/auth/email-verification?result=' + (status === 403 ? 'account-mismatch' : 'ready');
      expect(response.status()).toBe(303);
      expect(response.headers()['location'] === destination).toBe(true);
      await expect.poll(() => mailTab.url() === origin + destination).toBe(true);
      if (status === 204) {
        await mailTab.getByRole('button', { name: 'Confirmar este e-mail' }).click();
        await expect(mailTab.getByText('E-mail confirmado', { exact: true })).toBeVisible();
      }
      return;
    }
    expect(response.status()).toBe(status);
    if (status !== 204) expect(response.headers()['content-type']).toContain('json');
  } finally {
    await mailTab.close();
  }
}

test('BFF isolado · Identity · link de e-mail exige a sessão da conta destinatária', async ({
  page,
  browser,
}) => {
  const { email } = await register(page);
  const link = await mailLink(email, '/api/v1/auth/email/verify/');
  const other = await browser.newContext({ baseURL: origin });
  try {
    const guest = await other.newPage();
    await openVerification(guest, link, 401);
    await register(guest);
    await openVerification(guest, link, 403);
    for (const account of [guest, page]) {
      await account.goto('/auth/email-verification');
      await expect(account.getByText('Confira seu e-mail', { exact: true })).toBeVisible();
    }
  } finally {
    await other.close();
  }
});

test('BFF isolado · Identity · link assinado, consulta de e-mail e recuperação pelo Mailpit', async ({
  page,
}) => {
  const { username, email } = await register(page);
  const welcome = await mailLink(email, '/auth/login');
  expect(welcome === origin + '/auth/login').toBe(true);
  const verification = await mailLink(email, '/api/v1/auth/email/verify/');
  await page.goto('/settings/profile');
  await write(page, 'Reenviar confirmação', 'POST', /\/auth\/email\/verification-notification$/);
  await page.getByRole('link', { name: 'acompanhe a confirmação' }).click();
  await expect(page.getByText('Confira seu e-mail')).toBeVisible();
  const currentLink =
    test.info().project.name === 'chromium-identity-local'
      ? await mailLink(email, '/api/v1/auth/email/verify/', verification)
      : verification;
  // Observe the original tab before opening the link. A cross-tab notification
  // can refresh it before focus returns, in which case no second GET is needed.
  const [refreshed] = await Promise.all([
    page.waitForResponse(async (response) => {
      if (new URL(response.url()).pathname !== '/api/v1/auth/me' || response.status() !== 200) return false;
      const { data } = await response.json();
      return data.email === email && data.email_verified === true;
    }),
    (async () => {
      await openVerification(page, currentLink, 204);
      // Headless Chromium can keep both tabs focused.
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    })(),
  ]);
  expect(refreshed.request().method()).toBe('GET');
  await expect(page.getByText('E-mail confirmado', { exact: true })).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: 'Minha conta' }).click();
  await expect(page.getByText('Verificado', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page).toHaveURL(/auth\/login/);
  await page.goto('/auth/forgot-password');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await write(page, 'Enviar instruções', 'POST', /\/auth\/password\/recovery$/);
  const reset = await mailLink(email, '/auth/reset-password');
  // A fragment stays in the browser and must disappear as the page loads.
  await page.evaluate((url) => location.replace(url), reset);
  await expect.poll(() => page.url() === origin + '/auth/reset-password').toBe(true);
  const password = randomUUID();
  await page.getByLabel('Nova senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme a nova senha').fill(password);
  await write(page, 'Salvar nova senha', 'POST', /\/auth\/password\/reset$/);
  await expectNotice(email, 'password');
  await login(page, username, password);
});

test('BFF isolado · Identity · senha e e-mail novos encerram sessões e exigem novo login', async ({
  page,
}) => {
  const { username, password, email: previous } = await register(page);
  const secondTab = await page.context().newPage();
  await secondTab.goto('/account');
  await expect(secondTab.getByText(previous, { exact: true })).toBeVisible();
  await page.goto('/settings/security');
  await confirm(page, password);
  const next = randomUUID();
  await page.getByLabel('Nova senha', { exact: true }).fill(next);
  await page.getByLabel('Confirme a nova senha', { exact: true }).fill(next);
  await write(page, 'Alterar senha', 'PUT', /\/auth\/password$/);
  await expect(page).toHaveURL(/auth\/login/);
  await expect(secondTab.getByRole('link', { name: 'Retomar acesso' })).toBeVisible();
  await expect(secondTab.getByText(previous, { exact: true })).toHaveCount(0);
  await secondTab.close();
  await expectNotice(previous, 'password');
  await login(page, username, next);
  await page.goto('/settings/profile');
  await confirm(page, next);
  const email = randomUUID() + '@example.test';
  await page.getByLabel('Novo e-mail', { exact: true }).fill(email);
  await write(page, 'Alterar e-mail', 'PUT', /\/users\/me\/email$/);
  await expect(page).toHaveURL(/auth\/login/);
  await expectNotice(previous, 'email', email);
  await mailLink(email, '/api/v1/auth/email/verify/');
  await login(page, email, next);
  await expect(page.getByRole('link', { name: 'Confirmar meu e-mail' })).toBeVisible();
});

test('BFF isolado · Identity · exclusão e restauração da própria conta descartável pelo Mailpit', async ({
  page,
}) => {
  const { username, email, password } = await register(page);
  await page.goto('/settings/profile');
  await confirm(page, password);
  await page.getByRole('button', { name: 'Solicitar exclusão' }).click();
  await write(page, 'Confirmar exclusão da conta', 'DELETE', /\/users\/me$/);
  await expect(page).toHaveURL(/auth\/login/);
  await page.goto('/auth/restore-account');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await write(page, 'Enviar instruções', 'POST', /\/auth\/account\/restoration$/);
  const url = await mailLink(email, '/auth/restore-account');
  await page.goto('/auth/login');
  await page.evaluate((link) => location.replace(link), url);
  await expect.poll(() => page.url() === origin + '/auth/restore-account').toBe(true);
  const next = randomUUID();
  await page.getByLabel('Nova senha', { exact: true }).fill(next);
  await page.getByLabel('Confirme a nova senha', { exact: true }).fill(next);
  await write(page, 'Salvar nova senha', 'POST', /\/auth\/account\/restore$/);
  await expect(page.getByText('Conta restaurada', { exact: true })).toBeVisible();
  await expectNotice(email, 'restored');
  await login(page, username, next);
});

test('BFF isolado · Identity · editor separa contas quando outra aba encerra a sessão', async ({
  page,
  context,
}) => {
  await register(page);
  await page.goto('/recipes/new');
  const title = page.getByLabel('Título', { exact: true });
  await title.fill('Texto ainda não publicado');
  let writes = 0;
  page.on('request', (request) => {
    if (request.method() !== 'GET' && new URL(request.url()).pathname.startsWith('/api/v1/recipes')) writes++;
  });
  const other = await context.newPage();
  await other.goto('/account');
  await other.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(other).toHaveURL(/\/auth\/login$/);
  await expect(page.getByRole('link', { name: 'Retomar acesso' })).toBeVisible();
  await expect(title).toHaveCount(0);
  await register(other);
  await expect(page.getByRole('heading', { name: 'A conta mudou' })).toBeVisible();
  await expect(title).toHaveCount(0);
  await page.getByRole('link', { name: 'Voltar às receitas' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'Compartilhar receita' }).click();
  await expect(title).toHaveValue('');
  expect(writes).toBe(0);
  await other.close();
});

communityJourneys('BFF isolado');
