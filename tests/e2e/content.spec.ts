import { submitRegistration } from './registration';
import { expect, test, type Page } from './operations';
import { randomUUID } from 'node:crypto';

async function register(page: Page) {
  const user = `p${randomUUID().replaceAll('-', '').slice(0, 12)}`;
  const password = randomUUID();
  await page.goto('/auth/register');
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa das receitas');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(user);
  await page.getByLabel('E-mail', { exact: true }).fill(`${user}@example.test`);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme sua senha').fill(password);
  await submitRegistration(page);
  await expect(page).toHaveURL(/\/account$/);
}

test('descoberta pública preserva filtros e detalhe ausente tem erro recuperável', async ({ page }) => {
  await page.goto('/recipes');
  await expect(page.getByRole('heading', { name: 'O que vamos preparar?' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Buscar receita' }).fill('nenhuma-receita-com-este-nome');
  await expect(page).toHaveURL(/q=nenhuma-receita-com-este-nome/);
  await expect(page.getByText('Ainda não encontramos essa combinação.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('searchbox', { name: 'Buscar receita' })).toHaveValue(
    'nenhuma-receita-com-este-nome',
  );
  await page.goto('/recipes/999999');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explorar receitas' })).toBeVisible();
});

test('descoberta pública recusa links de receita inválidos antes do login ou da leitura', async ({
  page,
}) => {
  let recipeRequests = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/v1/recipes')) recipeRequests++;
  });
  for (const path of ['/recipes/0/edit', '/recipes/1e2', '/recipes/9007199254740993/edit']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Este caminho não chegou à cozinha.' })).toBeVisible();
    await expect(page.locator('main form')).toHaveCount(0);
  }
  expect(recipeRequests).toBe(0);
});

test('descoberta pública recupera filtros recusados e recarrega só as categorias ausentes', async ({
  page,
}) => {
  let lists = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/v1/recipes') lists++;
  });
  await page.route('**/api/v1/recipes/categories', (route) => route.fulfill({ status: 503, json: {} }), {
    times: 1,
  });
  const refused = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/recipes' && r.status() === 422,
  );
  await page.goto('/recipes?sort=deleted_at');
  await refused;
  const reset = page.getByRole('button', { name: 'Mostrar todas as receitas' });
  await expect(reset).toBeVisible();
  await reset.focus();
  const restored = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/recipes' && r.status() === 200,
  );
  await page.keyboard.press('Enter');
  const { data }: { data: { id: number; title: string }[] } = await (await restored).json();
  await expect(page).toHaveURL(/\/recipes$/);
  await expect(page.locator('nat-recipe-grid [aria-busy]')).toHaveAttribute('aria-busy', 'false');
  const cards = page.locator('nat-recipe-card');
  await expect(cards).toHaveCount(data.length);
  if (!data.length) await expect(page.getByText('Ainda não encontramos essa combinação.')).toBeVisible();
  for (const [index, recipe] of data.entries()) {
    const link = cards.nth(index).getByRole('link', { name: recipe.title, exact: true });
    await expect(link).toHaveAttribute('href', '/recipes/' + recipe.id);
  }
  const reload = page.getByRole('button', { name: 'Recarregar categorias' });
  const recovered = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/recipes/categories' && r.ok(),
  );
  await reload.click();
  await recovered;
  await expect(page.locator('select[formControlName=category] option').nth(1)).toBeAttached();
  await expect(reload).toHaveCount(0);
  expect(lists).toBe(2);
});

test('criação com resposta perdida permite conferir a publicação sem repetir o POST', async ({
  page,
  context,
}) => {
  await register(page);
  await page.goto('/recipes/new');
  const title = 'Cuscuz ' + randomUUID().slice(0, 8);
  await page.getByLabel('Título', { exact: true }).fill(title);
  await page.getByLabel('Descrição', { exact: true }).fill('Cuscuz de milho.');
  await page.getByLabel('Medida 1', { exact: true }).fill('1 xícara');
  await page.getByLabel('Ingrediente 1', { exact: true }).fill('Milho');
  await page.getByLabel('Passo 1', { exact: true }).fill('Cozinhe no vapor.');
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' && new URL(request.url()).pathname.startsWith('/api/v1/recipes')) {
      writes.push(request.method());
    }
  });
  // Send once to the selected backend. Drop only the response after the commit.
  let status = 0;
  await page.route('**/api/v1/recipes', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    status = (await route.fetch({ maxRetries: 0, maxRedirects: 0 })).status();
    await route.abort('failed');
  });
  const submit = page.getByRole('button', { name: 'Criar e salvar receita' });
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('pode já estar publicada');
  expect(status).toBe(201);
  await expect(submit).toBeDisabled();
  await page.getByLabel('Título', { exact: true }).press('Enter');
  const link = page.getByRole('link', { name: 'Conferir minhas receitas em outra aba' });
  await expect(link).toHaveAttribute('href', /^\/recipes\?author_id=[1-9]\d*$/);
  const [directory] = await Promise.all([context.waitForEvent('page'), link.click()]);
  const published = directory.getByRole('link', { name: title, exact: true });
  await expect(published).toBeVisible();
  await published.click();
  await expect(directory.getByRole('heading', { name: title })).toBeVisible();
  await directory.getByRole('button', { name: 'Excluir receita', exact: true }).click();
  await directory.getByRole('button', { name: 'Confirmar exclusão', exact: true }).click();
  await expect(directory).toHaveURL(/\/recipes$/);
  await directory.close();
  await page.getByRole('button', { name: 'Conferi e quero tentar criar de novo' }).click();
  await expect(submit).toBeEnabled();
  await expect(page.getByLabel('Título', { exact: true })).toHaveValue(title);
  expect(writes).toEqual(['POST']);
});

test('publicação recupera falha parcial sem duplicar receita', async ({ page }) => {
  await register(page);
  await page.goto('/recipes/new');
  const title = `Receita ${randomUUID().slice(0, 8)}`;
  await page.getByLabel('Título', { exact: true }).fill(title);
  await page
    .getByLabel('Descrição', { exact: true })
    .fill('Receita sintética para validar o salvamento por etapas.');
  await page.getByLabel('Medida 1', { exact: true }).fill('1 xícara');
  await page.getByLabel('Ingrediente 1', { exact: true }).fill('arroz');
  await page.getByLabel('Passo 1', { exact: true }).fill('Cozinhe o arroz.');
  await page.getByLabel('Tags separadas por vírgula').fill('caseiro');
  await page.getByRole('button', { name: 'Prévia da receita' }).click();
  await expect(page.getByRole('dialog')).toContainText('Cozinhe o arroz.');
  await page.getByRole('button', { name: 'Voltar à edição' }).click();
  let failed = false;
  let creates = 0;
  let metadataUpdates = 0;
  let ingredientWrites = 0;
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (request.method() === 'PATCH' && /^\/api\/v1\/recipes\/\d+$/.test(path)) metadataUpdates++;
    if (request.method() === 'PUT' && path.endsWith('/ingredients')) ingredientWrites++;
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/v1/recipes') creates++;
  });
  await page.route('**/api/v1/recipes/*/instructions', (route) => {
    if (!failed && route.request().method() === 'PUT') {
      failed = true;
      return route.fulfill({
        status: 503,
        contentType: 'application/problem+json',
        body: JSON.stringify({ status: 503 }),
      });
    }
    return route.continue();
  });
  await page.getByRole('button', { name: 'Criar e salvar receita' }).click();
  await expect(page.getByText('Etapas confirmadas: informações, ingredientes.')).toBeVisible();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Título', { exact: true })).toHaveValue(title);
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  expect(creates).toBe(1);
  expect(metadataUpdates).toBe(0);
  expect(ingredientWrites).toBe(1);
  await expect(page.getByText('Cozinhe o arroz.', { exact: true })).toBeVisible();
  const preparation = page.locator('nat-recipe-preparation');
  await preparation.getByRole('checkbox').first().check();
  await expect(preparation.getByRole('progressbar')).toHaveAttribute('value', '1');
  await preparation.getByRole('button', { name: 'Leitura ampliada' }).click();
  await expect(preparation.getByRole('button', { name: 'Leitura ampliada' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await preparation.getByRole('button', { name: 'Limpar marcações' }).click();
  await expect(preparation.getByRole('progressbar')).toHaveAttribute('value', '0');
  await page.getByRole('button', { name: 'Excluir receita', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar exclusão', exact: true }).click();
  await expect(page).toHaveURL(/\/recipes$/);
});

test('receita própria aceita imagem, comentários, favoritos e PDF', async ({ page }) => {
  await register(page);
  await page.goto('/recipes/new');
  const title = `Receita ${randomUUID().slice(0, 8)}`;
  await page.getByLabel('Título', { exact: true }).fill(title);
  await page.getByLabel('Descrição', { exact: true }).fill('Arroz caseiro para uma refeição compartilhada.');
  await page.getByLabel('Medida 1', { exact: true }).fill('1 xícara');
  await page.getByLabel('Ingrediente 1', { exact: true }).fill('arroz');
  await page.getByLabel('Passo 1', { exact: true }).fill('Cozinhe o arroz.');
  await page.getByLabel('Tags separadas por vírgula').fill('caseiro');
  await page.getByRole('button', { name: 'Criar e salvar receita' }).click();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  const recipeUrl = page.url();
  const id = new URL(recipeUrl).pathname.split('/').pop();
  const sharp = (await import('sharp')).default;
  const buffer = await sharp({ create: { width: 320, height: 200, channels: 3, background: '#eba08c' } })
    .png()
    .toBuffer();
  await page
    .getByLabel('Adicionar imagem')
    .setInputFiles({ name: 'imagem.png', mimeType: 'image/png', buffer });
  await page.getByLabel('Descrição da imagem').fill('Imagem de teste da receita');
  await page.getByRole('button', { name: 'Enviar imagem' }).click();
  await expect(page.getByAltText('Imagem de teste da receita')).toBeVisible();
  const cover = page.getByAltText('Imagem de teste da receita');
  await expect(cover).toHaveAttribute('loading', 'eager');
  await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const description = `Comentário ${randomUUID().slice(0, 8)}`;
  await page.getByLabel('Seu comentário', { exact: true }).fill(description);
  await page.getByRole('button', { name: 'Comentar', exact: true }).click();
  await expect(page.getByText(description, { exact: true })).toBeVisible();
  const saved = page.waitForResponse(
    (response) => response.url().endsWith('/favorites/me') && response.request().method() === 'PUT',
  );
  await page.getByRole('button', { name: 'Salvar nos favoritos', exact: true }).click();
  expect((await saved).ok()).toBe(true);
  await page.goto('/favorites');
  await expect(page.locator('nat-recipe-card')).toHaveCount(1);
  await page.goto(recipeUrl);
  await page.getByRole('button', { name: 'Preparar PDF', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Baixar PDF', exact: true })).toBeVisible({ timeout: 20000 });
  // The first tab must not offer a superseded export after a change in another tab.
  const editor = await page.context().newPage();
  try {
    await editor.goto(recipeUrl + '/edit');
    const field = editor.getByLabel('Título', { exact: true });
    await expect(field).toHaveValue(title);
    await field.fill(title + ' atualizada');
    await editor.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
    await expect(editor.getByRole('heading', { name: title + ' atualizada', exact: true })).toBeVisible();
  } finally {
    await editor.close();
  }
  const superseded = page.waitForResponse((r) => new URL(r.url()).pathname.endsWith('/file'));
  await page.getByRole('button', { name: 'Baixar PDF' }).click();
  expect((await superseded).status()).toBe(404);
  await expect(page.getByText('O arquivo não está mais disponível. Prepare um novo PDF.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Baixar PDF' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Preparar PDF' }).click();
  await expect(page.getByRole('button', { name: 'Baixar PDF' })).toBeVisible({ timeout: 20000 });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar PDF', exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(`naturally-receita-${id}.pdf`);
  expect(await file.failure()).toBeNull();
  await page.getByRole('button', { name: 'Excluir receita', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar exclusão', exact: true }).click();
  await expect(page).toHaveURL(/\/recipes$/);
});
