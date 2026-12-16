import { expect, test } from './operations';
import { randomUUID } from 'node:crypto';
import type axe from 'axe-core';

test('consulta e reenvio dependem da conta, mesmo com um resultado forjado na URL', async ({ page }) => {
  const username = 'v' + randomUUID().replaceAll('-', '').slice(0, 10);
  const password = randomUUID();
  await page.goto('/auth/register');
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da cozinha');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(username);
  await page.getByLabel('E-mail', { exact: true }).fill(username + '@example.test');
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme sua senha').fill(password);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await page.getByRole('link', { name: 'Confirmar meu e-mail' }).click();
  await expect(page.getByText('Confira seu e-mail')).toBeVisible();
  await page.goto('/auth/email-verification?result=success');
  await expect(page.getByText('Confira seu e-mail')).toBeVisible();
  await expect(page.getByText('E-mail confirmado')).toHaveCount(0);
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  expect(
    await page.evaluate(async () => {
      const result = await (window as unknown as { axe: typeof axe }).axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
      });
      return result.violations.map((v) => v.id);
    }),
  ).toEqual([]);
  await page.getByRole('button', { name: 'Reenviar confirmação' }).click();
  await expect(page.getByText(/Reenvio solicitado/)).toBeVisible();
  await page.getByRole('button', { name: /Já confirmei/ }).click();
  await expect(page.getByText(/ainda está pendente/)).toBeVisible();
  await page.goto('/account');
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page).toHaveURL(/auth\/login/);
  await page.goto('/auth/email-verification?result=success');
  await page.getByRole('link', { name: 'Entrar e continuar' }).click();
  await page.getByLabel('E-mail ou nome de usuário').fill(username);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/auth\/email-verification$/);
  await expect(page.getByText('Confira seu e-mail')).toBeVisible();
});
test('recuperação não revela a existência da conta e oferece saída para um link incompleto', async ({
  page,
}) => {
  await page.goto('/auth/reset-password');
  await page.getByRole('link', { name: 'Solicitar novas instruções' }).click();
  await page.getByLabel('E-mail', { exact: true }).fill(randomUUID() + '@example.test');
  await page.getByRole('button', { name: 'Enviar instruções' }).click();
  await expect(page.getByText(/Se os dados permitirem/)).toBeVisible();
  await expect(page.locator('form')).toHaveCount(0);
});

test('recuperação permite escolher a restauração de uma conta excluída', async ({ page }) => {
  await page.goto('/auth/forgot-password');
  await page.getByRole('link', { name: 'Solicitar restauração' }).click();
  await expect(page.getByRole('heading', { name: 'Restaurar minha conta' })).toBeVisible();
  await page.getByLabel('E-mail', { exact: true }).fill(randomUUID() + '@example.test');
  await page.getByRole('button', { name: 'Enviar instruções' }).click();
  await expect(page.getByText(/Se os dados permitirem/)).toBeVisible();
});
