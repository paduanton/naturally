import { expect, type Page } from './operations';
import { randomUUID } from 'node:crypto';
import type { Response } from '@playwright/test';
import { submitRegistration } from './registration';

export async function completePopup(page: Page, label: string) {
  // Report only stages and HTTP statuses. OAuth URLs contain single-use proofs.
  const stages: string[] = [];
  const context = page.context();
  const origin = new URL(page.url()).origin;
  const observe = (response: Response) => {
    const url = new URL(response.url());
    if (url.origin !== origin) return;
    if (url.pathname.endsWith('/callback')) stages.push('callback ' + response.status());
    else if (response.request().isNavigationRequest()) stages.push('documento ' + response.status());
    else if (url.pathname === '/api/v1/auth/me') stages.push('sessão ' + response.status());
  };
  context.on('response', observe);
  try {
    const opened = page.waitForEvent('popup');
    await page.getByRole('button', { name: label, exact: true }).click();
    const popup = await opened;
    await expect.poll(() => (popup.isClosed() ? 'fechado' : 'aberto · ' + stages.join(', '))).toBe('fechado');
  } finally {
    context.off('response', observe);
  }
}

export async function confirmSocial(page: Page) {
  await page.getByText('Confirmar identidade para uma alteração').click();
  await completePopup(page, 'Confirmar com Google');
  await expect(page.getByText(/Identidade confirmada/)).toBeVisible();
}

export async function socialAccount(page: Page, username: string) {
  await page.goto('/auth/login');
  await completePopup(page, 'Continuar com Google');
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa social');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(username);
  await submitRegistration(page, 'social');
  await expect(page).toHaveURL(/\/account$/);
}

export async function manageMethods(page: Page, username: string) {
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
  await page.getByLabel('E-mail ou nome de usuário').fill(username);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
}

export async function restoreSocial(page: Page) {
  await page.goto('/settings/profile');
  await confirmSocial(page);
  await page.getByRole('button', { name: 'Solicitar exclusão' }).click();
  await page.getByRole('button', { name: 'Confirmar exclusão da conta' }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
  await page.goto('/auth/restore-account');
  await completePopup(page, 'Restaurar com Google');
  await expect(page.getByRole('heading', { name: 'Olá, Pessoa social.' })).toBeVisible();
}
