import { randomUUID } from 'node:crypto';
import { expect, test } from './operations';
import type axe from 'axe-core';

test('configuração pública inválida bloqueia o bootstrap e uma nova carga recupera o acesso', async ({
  page,
}) => {
  let reads = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) reads++;
  });
  await page.route(
    '**/runtime-config.json',
    (route) =>
      route.fulfill({
        json: { apiBasePath: 'https://invalid.example.test/api/v1', version: 'test', socialProviders: [] },
      }),
    { times: 1 },
  );
  await page.goto('/auth/login');
  await expect(page.getByRole('heading', { name: 'Não foi possível iniciar o Naturally.' })).toBeVisible();
  expect(reads).toBe(0);
  await page.reload();
  await expect(page.getByLabel('E-mail ou nome de usuário')).toBeVisible();
  expect(reads).toBe(1);
});

test('retoma um destino privado após cadastro e recupera uma consulta sem repetir a escrita', async ({
  page,
  context,
}, info) => {
  await context.setExtraHTTPHeaders({ 'x-mock-session': randomUUID() });
  await page.setViewportSize({ width: 390, height: 844 });
  const username = 'a' + randomUUID().replaceAll('-', '').slice(0, 12);
  const password = randomUUID();
  let writes = 0;
  page.on('request', (r) => {
    if (r.method() !== 'GET' && new URL(r.url()).pathname.startsWith('/api/v1/')) writes++;
  });
  await page.goto('/settings/security');
  const signup = page.getByRole('link', { name: 'Criar minha conta' });
  await signup.click();
  await expect(page).toHaveURL(/auth\/register\?returnUrl=%2Fsettings%2Fsecurity/);
  await page.locator('main').getByRole('link', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/auth\/login\?returnUrl=%2Fsettings%2Fsecurity/);
  await signup.click();
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da cozinha');
  await page.getByLabel('Nome de usuário').fill(username);
  await page.getByLabel('E-mail', { exact: true }).fill(username + '@example.test');
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme sua senha').fill(password);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  const current = page.getByRole('button', { name: 'Encerrar esta sessão' });
  await expect(current).toBeVisible();
  await expect(page).toHaveURL(/\/settings\/security$/);
  await page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 503, json: {} }), { times: 1 });
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const retry = page.getByRole('button', { name: 'Consultar sessão' });
  await expect(retry).toBeVisible();
  await expect(page.getByText('Sua sessão terminou.', { exact: false })).toHaveCount(0);
  await expect(current).toHaveCount(0);
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(current).toBeVisible();
  await expect(retry).toHaveCount(0);
  await expect(page.getByText(/^Última atividade: \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}$/)).toBeVisible();
  const previous = await page.getByRole('button', { name: 'Anteriores' }).boundingBox();
  const next = await page.getByRole('button', { name: 'Próximas' }).boundingBox();
  expect(previous?.y).toBe(next?.y);
  expect(writes).toBe(1);
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const issues = await page.evaluate(async () => {
    const engine = (window as unknown as { axe: typeof axe }).axe;
    const result = await engine.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
    });
    return result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
  });
  await page.screenshot({ path: info.outputPath('security-mobile.png'), fullPage: true });
  expect(issues).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
