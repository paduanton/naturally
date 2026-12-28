import { submitRegistration } from './registration';
import { expect, test } from './operations';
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
  await submitRegistration(page);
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
  await expect(page.getByRole('button', { name: 'Consultar sessão' })).toBeEnabled();
  await expect(page.locator('main form, nat-social-buttons')).toHaveCount(0);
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

for (const flow of ['login', 'register'] as const) {
  test(`${flow}: falhas na preparação CSRF respeitam Retry-After e impedem a escrita`, async ({ page }) => {
    await page.clock.install();
    await page.goto(`/auth/${flow}`);
    const password = randomUUID();
    if (flow === 'login') {
      await page.getByLabel('E-mail ou nome de usuário').fill('pessoa');
    } else {
      await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da cozinha');
      await page.getByLabel('Nome de usuário', { exact: true }).fill('pessoa');
      await page.getByLabel('E-mail', { exact: true }).fill('pessoa@example.test');
      await page.getByLabel('Confirme sua senha').fill(password);
    }
    await page.getByLabel('Senha', { exact: true }).fill(password);
    const submit = page.getByRole('button', {
      name: flow === 'login' ? 'Entrar' : 'Criar conta',
      exact: true,
    });
    let preparations = 0;
    let writes = 0;
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === `/api/v1/auth/${flow}`) writes++;
    });
    // Identity f24d8fb documents these errors before a guest session is created.
    await page.route('**/api/v1/auth/csrf-cookie', (route) => {
      const limited = ++preparations === 1;
      const status = limited ? 429 : 503;
      return route.fulfill({
        status,
        contentType: 'application/problem+json',
        headers: limited ? { 'Retry-After': '30' } : {},
        json: {
          type: 'about:blank',
          title: limited ? 'Too Many Requests' : 'Service Unavailable',
          status,
          code: limited ? 'rate_limited' : 'service_unavailable',
          correlation_id: randomUUID().replaceAll('-', ''),
        },
      });
    });

    await submit.click();
    await expect(page.getByRole('alert')).toContainText('Muitas tentativas');
    await page.clock.fastForward(15_000);
    await expect(submit).toBeDisabled();
    await page.clock.fastForward(15_000);
    await expect(submit).toBeEnabled();
    expect(preparations).toBe(1);
    expect(writes).toBe(0);

    await submit.click();
    await expect(page.getByRole('alert')).toContainText('serviço está indisponível');
    await expect(submit).toBeEnabled();
    await page.clock.fastForward(60_000);
    expect(preparations).toBe(2);
    expect(writes).toBe(0);
  });
}
