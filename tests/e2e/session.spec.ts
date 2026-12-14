import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('cadastro, recarga, logout e login usam sessão HttpOnly e CSRF', async ({ page, context }) => {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
  const user = `pessoa${suffix}`;
  const password = randomUUID();
  await page.goto('/auth/register');
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da cozinha');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(user);
  await page.getByLabel('E-mail', { exact: true }).fill(`${user}@example.test`);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme sua senha').fill(password);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Pessoa da cozinha.' })).toBeVisible();
  const cookies = await context.cookies();
  expect(cookies.find((cookie) => cookie.name === 'naturally_session')?.httpOnly).toBe(true);
  expect(await page.evaluate(() => document.cookie)).not.toContain('naturally_session');
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Pessoa da cozinha.' })).toBeVisible();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page).toHaveURL(/auth\/login/);
  await page.getByLabel('E-mail ou nome de usuário').fill(user);
  await page.getByLabel('Senha', { exact: true }).fill(randomUUID());
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Confira os campos');
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto('/settings/security');
  await expect(page.getByRole('button', { name: 'Encerrar esta sessão' })).toBeVisible();
  // Simulate loss of the session cookie while the private page is still mounted.
  await context.clearCookies({ name: 'naturally_session' });
  await page.getByRole('button', { name: 'Atualizar informações' }).click();
  await expect(page.getByRole('link', { name: 'Retomar acesso' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Encerrar esta sessão' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Retomar acesso' }).click();
  await expect(page).toHaveURL(/auth\/login\?returnUrl=%2Fsettings%2Fsecurity/);
});

test('acesso privado exige sessão e indisponibilidade não é apresentada como logout', async ({ page }) => {
  await page.goto('/account');
  await expect(page).toHaveURL(/auth\/login\?returnUrl=/);
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/problem+json',
      body: JSON.stringify({ status: 503 }),
    }),
  );
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Não foi possível consultar sua sessão');
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeDisabled();
});

test('419 renova CSRF sem reenviar o login', async ({ page }) => {
  await page.goto('/auth/login');
  let attempts = 0;
  await page.route('**/api/v1/auth/login', (route) => {
    attempts++;
    return route.fulfill({
      status: 419,
      contentType: 'application/problem+json',
      body: JSON.stringify({ status: 419 }),
    });
  });
  await page.getByLabel('E-mail ou nome de usuário').fill('pessoa');
  await page.getByLabel('Senha', { exact: true }).fill(randomUUID());
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('envie novamente');
  expect(attempts).toBe(1);
});
