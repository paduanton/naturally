import { identityJourneys, communityJourneys, register, login, write, confirm } from './contract-journeys';
import { expect, test, type Page } from './operations';
import { expectNotice, mailLink } from './mailpit';
import { randomUUID } from 'node:crypto';

const origin = 'http://localhost:4200';
test.beforeEach(async ({ baseURL, request }, info) => {
  if (!['chromium-bff-local', 'chromium-identity-local'].includes(info.project.name) || baseURL !== origin) {
    throw new Error('Esta suíte exige o BFF isolado com o proxy local.');
  }
  if (info.project.name === 'chromium-identity-local') {
    const config = await request.get('/runtime-config.json');
    expect(await config.json()).toMatchObject({ emailVerificationIntent: true, recipesOnly: true });
  }
});

test('BFF versionado · Receitas · criação, edição, leitura pública e exclusão confirmada', async ({
  page,
}, info) => {
  expect(info.project.name).toBe('chromium-identity-local');
  const title = 'Cuscuz ' + randomUUID().slice(0, 8);
  const attempted: string[] = [];
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (path.startsWith('/api/v1/') && !path.startsWith('/api/v1/auth/')) {
      attempted.push(req.method() + ' ' + path.replace(/\/\d+(?=\/|$)/g, '/{id}'));
    }
  });
  const owner = await register(page);
  await expect(page.getByRole('link', { name: 'Favoritos' })).toHaveCount(0);
  await page.goto('/recipes/new');
  await expect(page.getByText(/O salvamento acontece por etapas/)).toBeVisible();
  await page.getByLabel('Medida 1', { exact: true }).fill('1 xícara');
  await page.getByLabel('Ingrediente 1', { exact: true }).fill('flocos de milho');
  await page.getByLabel('Passo 1', { exact: true }).fill('Cozinhe no vapor.');
  await page.getByLabel('Tags separadas por vírgula').fill('caseiro');
  await page.getByLabel('Título', { exact: true }).fill(title);
  await page.getByLabel('Descrição', { exact: true }).fill('Com legumes e ervas.');
  await page.getByLabel('Refeição').selectOption('lunch');
  const video = page.getByLabel('Vídeo no YouTube (opcional)');
  await video.fill('https://youtube.com.example.test/video');
  await page.getByRole('button', { name: 'Criar e salvar receita' }).click();
  await expect(video).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Use um link HTTPS do YouTube ou youtu.be.')).toBeVisible();
  expect(attempted).toEqual([]);
  await video.fill('https://music.youtube.com:443/watch?v=demo');
  const created = page.waitForResponse(
    (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/recipes',
  );
  await page.getByRole('button', { name: 'Criar e salvar receita' }).click();
  const response = await created;
  expect(response.status()).toBe(201);
  expect(Boolean(await response.request().headerValue('x-xsrf-token'))).toBe(true);
  const location = await response.headerValue('location');
  expect(location).toMatch(/^\/api\/v1\/recipes\/[1-9]\d*$/);
  await expect(page).toHaveURL(origin + location!.slice('/api/v1'.length));
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.locator('nat-recipe-preparation')).toContainText('Cozinhe no vapor.');
  await expect(page.getByRole('link', { name: /Assistir ao vídeo/ })).toHaveAttribute(
    'rel',
    'noopener noreferrer',
  );
  await expect(page.locator('nat-recipe-community,nat-pdf-export,nat-image-gallery')).toHaveCount(0);
  const updatedTitle = title + ' com milho';
  await page.getByRole('link', { name: 'Editar receita' }).click();
  await expect(page.getByLabel('Título', { exact: true })).toHaveValue(title);
  await page.getByLabel('Título', { exact: true }).fill(updatedTitle);
  await page.getByLabel('Vídeo no YouTube (opcional)').clear();
  await expect(page.getByLabel('Ingrediente 1', { exact: true })).toHaveValue('flocos de milho');
  await page.getByLabel('Passo 1', { exact: true }).fill('Hidrate e cozinhe no vapor.');
  await page.getByLabel('Tags separadas por vírgula').fill('milho');
  const patch = page.waitForResponse(
    (r) => r.request().method() === 'PATCH' && new URL(r.url()).pathname === location,
  );
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  expect((await patch).status()).toBe(200);
  await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();
  await expect(page.getByRole('link', { name: /Assistir ao vídeo/ })).toHaveCount(0);
  await page.goto('/account');
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('navigation').getByText('Entrar')).toBeVisible();
  await page.goto('/recipes?q=' + encodeURIComponent(title) + '&meal_type=lunch&tag=milho');
  await expect(page.locator('nat-recipe-card')).toHaveCount(1);
  await page.getByRole('link', { name: updatedTitle, exact: true }).click();
  await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();
  await expect(page.locator('.owner')).toHaveCount(0);
  await expect(page.locator('nat-recipe-preparation')).toContainText('Hidrate e cozinhe no vapor.');
  await expect(page.getByRole('link', { name: '#milho' })).toBeVisible();
  // Separate HTTP probes for alternative reads. The SPA uses the aggregated detail.
  const collections = {
    ingredients: [{ position: 1, measure: '1 xícara', description: 'flocos de milho' }],
    instructions: [{ position: 1, description: 'Hidrate e cozinhe no vapor.' }],
    tags: ['milho'],
  };
  for (const [path, expected] of Object.entries(collections)) {
    const res = await page.request.get(location + '/' + path);
    expect(res.status()).toBe(200);
    expect((await res.json()).data).toEqual(expected);
  }
  await expect(page.locator('nat-image-gallery')).toHaveCount(0);
  await login(page, owner.username, owner.password);
  const detailUrl = location!.slice('/api/v1'.length);
  await page.goto(detailUrl);
  const remove = page.getByRole('button', { name: 'Excluir receita', exact: true });
  await remove.click();
  await page.getByRole('button', { name: 'Manter receita' }).click();
  expect(attempted.some((key) => key.startsWith('DELETE'))).toBe(false);
  await remove.click();
  const deleted = page.waitForResponse(
    (r) => r.request().method() === 'DELETE' && new URL(r.url()).pathname === location,
  );
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
  const deletion = await deleted;
  expect(deletion.status()).toBe(204);
  expect(deletion.request().postDataJSON()).toEqual({});
  await expect(page).toHaveURL(origin + '/recipes');
  await page.goto(detailUrl);
  await expect(page.getByText('O conteúdo solicitado não foi encontrado.')).toBeVisible();
  await page.goto('/recipes?q=' + encodeURIComponent(title));
  await expect(page.getByText('Ainda não encontramos essa combinação.')).toBeVisible();
  const writes = ['ingredients', 'instructions', 'tags'].map(
    (section) => 'PUT /api/v1/recipes/{id}/' + section,
  );
  expect(attempted.filter((key) => !key.startsWith('GET'))).toEqual([
    'POST /api/v1/recipes',
    ...writes,
    'PATCH /api/v1/recipes/{id}',
    ...writes,
    'DELETE /api/v1/recipes/{id}',
  ]);
  expect([...new Set(attempted)].sort()).toEqual([
    'DELETE /api/v1/recipes/{id}',
    'GET /api/v1/recipes',
    'GET /api/v1/recipes/categories',
    'GET /api/v1/recipes/meal-types',
    'GET /api/v1/recipes/{id}',
    'PATCH /api/v1/recipes/{id}',
    'POST /api/v1/recipes',
    ...writes,
  ]);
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
  await expect(page).toHaveURL(/\/recipes$/);
  await expect(page.getByRole('heading', { name: 'O que vamos preparar?' })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Compartilhar receita' }).click();
  await expect(page).toHaveURL(/\/recipes\/new$/);
  await expect(title).toHaveValue('');
  expect(writes).toBe(0);
  await other.close();
});

communityJourneys('BFF isolado');
