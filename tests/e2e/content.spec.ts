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
  await page.getByLabel('Buscar receita').fill('nenhuma-receita-com-este-nome');
  await expect(page).toHaveURL(/q=nenhuma-receita-com-este-nome/);
  await expect(page.getByText('Ainda não encontramos essa combinação.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Buscar receita')).toHaveValue('nenhuma-receita-com-este-nome');
  await page.goto('/recipes/999999');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explorar receitas' })).toBeVisible();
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
  page.on('request', (request) => {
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
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar PDF', exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(`naturally-receita-${id}.pdf`);
  expect(await file.failure()).toBeNull();
  await page.getByRole('button', { name: 'Excluir receita', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar exclusão', exact: true }).click();
  await expect(page).toHaveURL(/\/recipes$/);
});
