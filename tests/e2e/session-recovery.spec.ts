import { randomUUID } from 'node:crypto';
import { expect, test } from './operations';
import { submitRegistration } from './registration';

test('sessão interrompida preserva o destino e recupera cadastro e login sem repetir escritas', async ({
  page,
  context,
}, info) => {
  if (info.project.name.endsWith('-mock')) {
    await context.setExtraHTTPHeaders({ 'x-mock-session': randomUUID() });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const user = 'a' + randomUUID().replaceAll('-', '').slice(0, 12);
  const password = randomUUID();
  const writes: string[] = [];
  let reads = 0;
  let privateReads = 0;
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/api/v1/auth/me') reads++;
    if (path === '/api/v1/auth/sessions') privateReads++;
    if (path.startsWith('/api/v1/') && request.method() !== 'GET') writes.push(path);
  });
  // Inject only the outage. Successful responses always come from the selected target.
  const interrupt = () =>
    page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 503, json: {} }), { times: 1 });
  const retry = page.getByRole('button', { name: 'Consultar sessão' });
  await interrupt();
  await page.goto('/settings/security');
  await expect(retry).toBeVisible();
  expect(reads).toBe(1);
  expect(privateReads).toBe(0);
  await expect(page.locator('main form, nat-social-buttons')).toHaveCount(0);
  await retry.focus();
  const message = page.getByRole('alert').locator('p');
  await expect(message).toBeVisible();
  const gap = await message.or(retry).evaluateAll((elements) => {
    if (elements.length !== 2) throw new Error('Expected one notice and one recovery action');
    const [text, button] = elements.map((element) => element.getBoundingClientRect());
    return button.top - text.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(12);
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: 'Criar minha conta' }).click();
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da cozinha');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(user);
  await page.getByLabel('E-mail', { exact: true }).fill(user + '@example.test');
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme sua senha').fill(password);
  await interrupt();
  await submitRegistration(page);
  await expect(page.getByRole('heading', { name: 'Conta criada' })).toBeVisible();
  await expect(page.locator('main form, nat-social-buttons')).toHaveCount(0);
  await interrupt();
  await retry.click();
  await expect(retry).toBeEnabled();
  await retry.click();
  await expect(page.getByRole('button', { name: 'Encerrar esta sessão' })).toBeVisible();
  await expect(page).toHaveURL(/\/settings\/security$/);
  expect(writes).toEqual(['/api/v1/auth/register']);

  await context.clearCookies({ name: 'naturally_session' });
  await page.goto('/account');
  await page.getByLabel('E-mail ou nome de usuário').fill(user);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await interrupt();
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(retry).toBeVisible();
  await expect(page.locator('input[type=password]')).toHaveCount(0);
  await retry.click();
  await expect(page.getByRole('heading', { name: 'Olá, Pessoa da cozinha.' })).toBeVisible();
  expect(writes).toEqual(['/api/v1/auth/register', '/api/v1/auth/login']);
});
