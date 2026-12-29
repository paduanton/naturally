import { randomUUID } from 'node:crypto';
import { test, expect } from '../e2e/operations';
import { expectNotice, mailLink } from '../e2e/mailpit';
import { submitRegistration } from '../e2e/registration';
import {
  completePopup,
  confirmSocial,
  manageMethods,
  restoreSocial,
  socialAccount,
} from '../e2e/social-journeys';

const origin = 'http://localhost:4200';
const hosts = new Map([
  ['accounts.google.com', 'google'],
  ['www.facebook.com', 'facebook'],
  ['x.com', 'x'],
]);

test.beforeEach(async ({ context, baseURL }, info) => {
  expect(['chromium-bff-social-simulated', 'chromium-identity-social-simulated']).toContain(
    info.project.name,
  );
  expect(baseURL).toBe(origin);
  await context.route('**/runtime-config.json', (route) =>
    route.fulfill({
      json: {
        apiBasePath: '/api/v1',
        version: 'isolated-social',
        socialProviders: [...hosts.values()],
        recipesOnly: info.project.name === 'chromium-identity-social-simulated',
      },
    }),
  );
  // Never send a request to a real provider. Only translate the simulated HTTPS
  // callback to the loopback origin of this isolated HTTP test.
  let denyFirstLink =
    info.project.name === 'chromium-identity-social-simulated' && info.tags.includes('@link');
  await context.route(/^https:\/\//, async (route) => {
    const url = new URL(route.request().url());
    const provider = hosts.get(url.hostname);
    const path = '/api/v1/auth/social/' + provider + '/callback';
    const state = url.searchParams.get('state');
    if (
      !provider ||
      !state ||
      url.searchParams.get('redirect_uri') !== 'https://localhost:4200' + path ||
      url.searchParams.get('client_id') !== 'naturally-e2e-' + provider
    ) {
      await route.abort();
      throw new Error('Destino inesperado na simulação de autorização.');
    }
    expect(url.searchParams.has('code_challenge')).toBe(provider !== 'facebook');
    const callback = new URL(path, origin);
    callback.searchParams.set('state', state);
    if (info.tags.includes('@denied') || (denyFirstLink && provider === 'facebook')) {
      callback.searchParams.set('error', 'access_denied');
      denyFirstLink = false;
    } else callback.searchParams.set('code', randomUUID());
    await route.fulfill({ status: 302, headers: { location: callback.href }, body: '' });
  });
});

function username() {
  return 'social' + randomUUID().replaceAll('-', '').slice(0, 12);
}

test(
  'BFF com Socialite · autorização cancelada preserva a sessão de visitante',
  { tag: '@denied' },
  async ({ page, context }) => {
    await page.goto('/auth/login');
    const response = context.waitForEvent(
      'response',
      (r) => new URL(r.url()).pathname === '/api/v1/auth/social/facebook/callback',
    );
    const opened = page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Continuar com Facebook' }).click();
    const popup = await opened;
    const denied = await response;
    if (test.info().project.name === 'chromium-identity-social-simulated') {
      expect(denied.status()).toBe(303);
      expect(denied.headers()['location'] === '/auth/complete?result=cancelled').toBe(true);
      expect(denied.headers()['referrer-policy']).toBe('no-referrer');
      expect(denied.headers()['cache-control']).toContain('no-store');
      await expect(page.getByRole('alert')).toContainText('Você cancelou');
      await expect.poll(() => popup.isClosed()).toBe(true);
      await expect(page.getByRole('button', { name: 'Continuar nesta aba' })).toHaveCount(0);
    } else {
      expect(denied.status()).toBe(401);
      expect(denied.headers()['content-type']).toContain('json');
      await popup.close();
      await expect(page.getByRole('alert')).toContainText('Não foi possível concluir');
    }
    const me = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/auth/me');
    await page.reload();
    expect((await me).status()).toBe(401);
    await expect(page).toHaveURL(/\/auth\/login$/);
  },
);

test(
  'BFF com Socialite · Google, restauração, confirmação, vínculo Facebook e primeira senha',
  { tag: '@link' },
  async ({ page, context }) => {
    test.setTimeout(180000);
    const name = username();
    const callback = context.waitForEvent(
      'response',
      (r) => new URL(r.url()).pathname === '/api/v1/auth/social/google/callback',
    );
    await socialAccount(page, name);
    const redirect = await callback;
    expect(redirect.status()).toBe(303);
    expect(redirect.headers()['location']).toBe('/auth/social/complete');
    await page.reload();
    await expect(page.getByText(name, { exact: true })).toBeVisible();
    if (test.info().project.name === 'chromium-identity-social-simulated') {
      await page.goto('/settings/security');
      await confirmSocial(page);
      const cancelled = context.waitForEvent(
        'response',
        (r) => new URL(r.url()).pathname === '/api/v1/auth/social/facebook/callback',
      );
      await completePopup(page, 'Vincular Facebook');
      const denied = await cancelled;
      expect(denied.status()).toBe(303);
      expect(denied.headers()['location'] === '/settings/security?result=cancelled').toBe(true);
      await expect(page.getByRole('alert')).toContainText('Você cancelou');
      await page.reload();
      await expect(page.getByRole('button', { name: 'Desvincular Google' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Desvincular Facebook' })).toHaveCount(0);
      await page.goto('/account');
      await expect(page.getByText(name, { exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Sair da conta' }).click();
    await expect(page).toHaveURL(/\/auth\/login$/);
    await completePopup(page, 'Continuar com Google');
    await expect(page.getByText(name, { exact: true })).toBeVisible();
    const mailbox = await page.getByText(/^[a-f0-9]{32}@example\.test$/).innerText();
    await restoreSocial(page);
    await expectNotice(mailbox, 'restored');
    await expect(page.getByText(name, { exact: true })).toBeVisible();
    await manageMethods(page, name);
    await expectNotice(mailbox, 'password');
    await expect(page.getByText(name, { exact: true })).toBeVisible();
  },
);

test('BFF com Socialite · cancelamento, X sem e-mail e prova recebida no Mailpit', async ({ page }) => {
  await page.goto('/auth/login');
  await completePopup(page, 'Continuar com Facebook');
  await page.getByRole('button', { name: 'Cancelar cadastro' }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
  await completePopup(page, 'Continuar com X');
  const name = username();
  const email = name + '@example.test';
  await expect(page.getByText('Confirme seu e-mail primeiro')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Criar minha conta' })).toHaveCount(0);
  await page.locator('#social-mailbox-email').fill(email);
  await page.getByRole('button', { name: 'Enviar confirmação' }).click();
  await expect(page.getByText(/Se o envio estiver disponível/)).toBeVisible();
  const proof = await mailLink(email, '/auth/social/verify-email');
  const verified = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/auth/social/registration/email/verify',
  );
  await page.evaluate((link) => location.replace(link), proof);
  expect((await verified).status()).toBe(204);
  expect(new URL(page.url()).hash.length).toBe(0);
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa social');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(name);
  await expect(page.locator('#social-registration-email')).toHaveValue(email);
  await submitRegistration(page, 'social');
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  expect((await mailLink(email, '/auth/login')) === origin + '/auth/login').toBe(true);
});
