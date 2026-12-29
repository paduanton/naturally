import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from './operations';
import {
  communityJourneys,
  confirm,
  identityJourneys,
  login,
  mockHeaders,
  register,
  write,
} from './contract-journeys';

test.beforeEach(async ({ baseURL, context }, info) => {
  if (baseURL !== 'http://localhost:4200' || !info.project.name.endsWith('-mock')) {
    throw new Error('Estas jornadas exigem o mock local.');
  }
  await context.setExtraHTTPHeaders(mockHeaders('Mock')!);
});

identityJourneys('Mock');
communityJourneys('Mock');

async function changePassword(page: Page, button: string, method: string, path: RegExp) {
  const next = randomUUID();
  await page.getByLabel('Nova senha', { exact: true }).fill(next);
  await page.getByLabel('Confirme a nova senha').fill(next);
  await write(page, button, method, path);
  return next;
}

test('Mock · trocar senha e e-mail exige novo login e deixa o endereço pendente', async ({ page }) => {
  const { username, password } = await register(page);
  await page.goto('/settings/security');
  await confirm(page, password);
  const next = await changePassword(page, 'Alterar senha', 'PUT', /\/auth\/password$/);
  await expect(page).toHaveURL(/\/auth\/login$/);
  await login(page, username, next);
  await page.goto('/settings/profile');
  await confirm(page, next);
  const email = randomUUID() + '@example.test';
  await page.getByLabel('Novo e-mail', { exact: true }).fill(email);
  await write(page, 'Alterar e-mail', 'PUT', /\/users\/me\/email$/);
  await expect(page).toHaveURL(/\/auth\/login$/);
  await login(page, email, next);
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Confirmar meu e-mail' })).toBeVisible();
});

for (const kind of ['recovery', 'restoration'] as const) {
  const restore = kind === 'restoration';
  test(
    'Mock · ' + (restore ? 'restauração de conta' : 'recuperação de senha') + ' pela caixa sintética',
    async ({ page }) => {
      const { username, email, password } = await register(page);
      if (restore) {
        await page.goto('/settings/profile');
        await confirm(page, password);
        await page.getByRole('button', { name: 'Solicitar exclusão' }).click();
        await write(page, 'Confirmar exclusão da conta', 'DELETE', /\/users\/me$/);
      } else {
        await page.getByRole('button', { name: 'Sair da conta' }).click();
      }
      await expect(page).toHaveURL(/\/auth\/login$/);
      await page.goto(restore ? '/auth/restore-account' : '/auth/forgot-password');
      await page.getByLabel('E-mail', { exact: true }).fill(email);
      await write(
        page,
        'Enviar instruções',
        'POST',
        restore ? /\/account\/restoration$/ : /\/password\/recovery$/,
      );
      // Keep the synthetic proof inside the browser. Never serialize it in a report.
      await page.goto('/auth/login');
      const path = restore ? '/auth/restore-account' : '/auth/reset-password';
      await page.evaluate(
        async ({ kind, email, path }) => {
          const response = await fetch('/__mock/identity/mailbox');
          const { data } = await response.json();
          const entry = data.find(
            (item: { kind: string; email: string }) => item.kind === kind && item.email === email,
          );
          if (!entry) throw new Error('Mensagem sintética ausente');
          location.replace(path + '#' + new URLSearchParams({ email, token: entry.token }));
        },
        { kind, email, path },
      );
      await expect.poll(() => page.url() === 'http://localhost:4200' + path).toBe(true);
      const next = await changePassword(
        page,
        'Salvar nova senha',
        'POST',
        restore ? /\/account\/restore$/ : /\/password\/reset$/,
      );
      if (restore) await expect(page.getByText('Conta restaurada', { exact: true })).toBeVisible();
      await login(page, username, next);
      await expect(page.getByText(email, { exact: true })).toBeVisible();
    },
  );
}
