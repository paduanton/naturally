import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '../e2e/operations';
import { mailLink } from '../e2e/mailpit';
import { submitRegistration } from '../e2e/registration';

const origin = 'http://localhost:4200';
const verification = '/api/v1/auth/email/verify';
test.beforeEach(async ({ baseURL, context }, info) => {
  if (baseURL !== origin || info.project.name !== 'chromium-identity-email')
    throw new Error('Use o ambiente isolado de confirmação de e-mail.');
  // Enable only the SPA option. All API responses come from versioned Identity.
  await context.route('**/runtime-config.json', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), emailVerificationIntent: true } });
  });
});

async function register(page: Page) {
  const username = 'p' + randomUUID().replaceAll('-', '').slice(0, 12);
  const email = username + '@example.test';
  const password = randomUUID();
  await page.goto('/auth/register');
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da cozinha');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(username);
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme sua senha').fill(password);
  await submitRegistration(page);
  await expect(page).toHaveURL(/\/account$/);
  return { username, password, email, link: await mailLink(email, verification + '/') };
}

async function openLink(page: Page, link: string, destination: string) {
  const response = page.waitForResponse((r) => new URL(r.url()).pathname.startsWith(verification + '/'));
  await page.evaluate((url) => location.assign(url), link);
  const redirect = await response;
  expect(redirect.status()).toBe(303);
  expect(redirect.headers()['location'] === destination).toBe(true);
  expect(redirect.headers()['referrer-policy']).toBe('no-referrer');
  expect(redirect.headers()['cache-control']).toContain('no-store');
  await expect.poll(() => page.url() === origin + destination).toBe(true);
}

for (const guest of [false, true]) {
  test('confirmação explícita ' + (guest ? 'após entrar' : 'com sessão ativa'), async ({ page }) => {
    const { username, password, link } = await register(page);
    let writes = 0;
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === verification) writes++;
    });
    if (guest) {
      await page.getByRole('button', { name: 'Sair da conta' }).click();
      await expect(page).toHaveURL(/\/auth\/login$/);
      await openLink(page, link, '/auth/login?intent=email-verification');
      await page.getByLabel('E-mail ou nome de usuário').fill(username);
      await page.getByLabel('Senha', { exact: true }).fill(password);
      await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    } else {
      await openLink(page, link, '/auth/email-verification?result=ready');
    }
    const confirm = page.getByRole('button', { name: 'Confirmar este e-mail' });
    await expect(confirm).toBeVisible();
    expect(writes).toBe(0);
    const confirmed = page.waitForResponse((r) => new URL(r.url()).pathname === verification);
    await confirm.click();
    const response = await confirmed;
    expect(response.status()).toBe(204);
    expect(response.request().method()).toBe('POST');
    expect(response.request().postData() === '{}').toBe(true);
    expect(Boolean(await response.request().headerValue('x-xsrf-token'))).toBe(true);
    await expect(page.getByText('E-mail confirmado', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('E-mail confirmado', { exact: true })).toBeVisible();
    expect(writes).toBe(1);
  });
}

test('confirmação explícita rejeita a intenção anterior após reenvio', async ({ page }) => {
  const { email, link } = await register(page);
  await openLink(page, link, '/auth/email-verification?result=ready');
  await page.goto('/settings/profile');
  const resend = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/auth/email/verification-notification',
  );
  await page.getByRole('button', { name: 'Reenviar confirmação' }).click();
  expect((await resend).ok()).toBe(true);
  const latest = await mailLink(email, verification + '/', link);
  await page.goto('/auth/email-verification?result=ready');
  const confirm = page.getByRole('button', { name: 'Confirmar este e-mail' });
  const rejected = page.waitForResponse((r) => new URL(r.url()).pathname === verification);
  await confirm.click();
  expect((await rejected).status()).toBe(403);
  await expect(page.getByText('Link inválido ou expirado')).toBeVisible();
  await openLink(page, latest, '/auth/email-verification?result=ready');
  await confirm.click();
  await expect(page.getByText('E-mail confirmado', { exact: true })).toBeVisible();
});

test('confirmação explícita não aceita a conta errada nem uma intenção ausente', async ({ page }) => {
  const { link } = await register(page);
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
  await register(page);
  await openLink(page, link, '/auth/email-verification?result=account-mismatch');
  await expect(page.getByText('Confira a conta', { exact: true })).toBeVisible();
  const confirm = page.getByRole('button', { name: 'Confirmar este e-mail' });
  await expect(confirm).toHaveCount(0);
  await page.goto('/auth/email-verification?result=ready');
  const denied = page.waitForResponse((r) => new URL(r.url()).pathname === verification);
  await confirm.click();
  expect((await denied).status()).toBe(403);
  await expect(page.getByText('Link inválido ou expirado')).toBeVisible();
  await expect(confirm).toHaveCount(0);
  await expect(page.getByText('E-mail confirmado', { exact: true })).toHaveCount(0);
});
