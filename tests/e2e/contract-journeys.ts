import { randomUUID, randomInt } from 'node:crypto';
import { submitRegistration } from './registration';
import { expect, test, type Page } from './operations';

const origin = 'http://localhost:4200';
type Target = 'BFF isolado' | 'Mock';
export function mockHeaders(target: Target) {
  return target === 'Mock' ? { 'x-mock-session': test.info().testId } : undefined;
}
export async function register(page: Page) {
  const username = 'teste' + randomUUID().replaceAll('-', '').slice(0, 12);
  const email = username + '@example.test';
  const password = randomUUID();
  await page.goto('/auth/register');
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da cozinha');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(username);
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme sua senha').fill(password);
  await submitRegistration(page);
  await expect(page).toHaveURL(/\/account$/);
  return { username, email, password };
}

export async function login(page: Page, username: string, password: string) {
  await page.goto('/auth/login');
  await page.getByLabel('E-mail ou nome de usuário').fill(username);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
}

export async function write(page: Page, button: string, method: string, path: RegExp) {
  await test.step(button, async () => {
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.request().method() === method && path.test(new URL(r.url()).pathname), {
        timeout: 25000,
      }),
      page.getByRole('button', { name: button, exact: true }).click(),
    ]);
    expect(response.status(), button).toBeGreaterThanOrEqual(200);
    expect(response.status(), button).toBeLessThan(300);
  });
}

export async function confirm(page: Page, password: string) {
  await page.getByText('Confirmar identidade para uma alteração').click();
  await page.getByLabel('Senha atual').fill(password);
  await write(page, 'Confirmar com senha', 'POST', /\/auth\/password\/confirm$/);
  await expect(page.getByText(/Identidade confirmada/)).toBeVisible();
}

async function galleryCycle(page: Page) {
  const sharp = (await import('sharp')).default;
  const buffer = await sharp({ create: { width: 300, height: 220, channels: 3, background: '#eba08c' } })
    .png()
    .toBuffer();
  const gallery = page.locator('nat-image-gallery').filter({ has: page.getByLabel('Título da imagem') });
  await gallery
    .getByLabel('Adicionar imagem')
    .setInputFiles({ name: 'prato.png', mimeType: 'image/png', buffer });
  await expect(gallery.getByAltText('Prévia da imagem selecionada')).toBeVisible();
  await gallery.getByLabel('Descrição da imagem').fill('Prato de arroz');
  await write(page, 'Enviar imagem', 'POST', /\/images$/);
  await expect(gallery.getByAltText('Prato de arroz')).toBeVisible();
  await gallery.getByRole('button', { name: 'Editar imagem' }).click();
  await gallery.getByLabel('Título da imagem').fill('Minha cozinha');
  await gallery.getByLabel('Descrição da imagem').fill('Arroz no prato');
  await write(page, 'Salvar alterações da imagem', 'PUT', /\/images\/\d+$/);
  await expect(gallery.getByAltText('Arroz no prato')).toBeVisible();
  await gallery.getByRole('button', { name: /Ampliar imagem/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await gallery.getByRole('button', { name: 'Remover imagem' }).click();
  await write(page, 'Confirmar remoção', 'DELETE', /\/images\/\d+$/);
  await expect(gallery.getByAltText('Arroz no prato')).toHaveCount(0);
}

export function identityJourneys(target: Target) {
  test(target + ' · Identity · diretório privado e perfil público sem dados de contato', async ({ page }) => {
    const directory = '/api/v1/users';
    expect((await page.request.get(directory)).status()).toBe(401);
    const { username } = await register(page);
    const result = page.waitForResponse((r) => new URL(r.url()).pathname === directory);
    await page.goto('/people?q=' + username);
    const list = await (await result).json();
    expect(list.data.length).toBe(1);
    expect(Object.keys(list.data[0]).sort()).toEqual(['id', 'name', 'username']);
    await expect(page.locator('a[href="/people/' + username + '"]')).toBeVisible();
    await page.goto('/account');
    await page.getByRole('button', { name: 'Sair da conta' }).click();
    await expect(page).toHaveURL(/\/auth\/login$/);
    const response = page.waitForResponse((r) => new URL(r.url()).pathname === directory + '/' + username);
    await page.goto('/people/' + username);
    const profile = await (await response).json();
    expect(Object.keys(profile.data).sort()).toEqual(['id', 'name', 'username']);
    expect(profile.data.id).toBe(list.data[0].id);
    await expect(page.getByRole('heading', { name: 'Pessoa da cozinha' })).toBeVisible();
  });

  test(
    target + ' · Identity · perfil, telefones e revogação entre navegadores',
    async ({ page, browser, observe }) => {
      const { username, password } = await register(page);
      await page.goto('/settings/profile');
      await confirm(page, password);
      await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da horta');
      await write(page, 'Salvar perfil', 'PATCH', /\/users\/me$/);
      await expect(page.getByText('Operação concluída.', { exact: true })).toBeVisible();
      await page.getByLabel('Descrição', { exact: true }).fill('Mobile');
      await page.getByLabel('País').fill('BR');
      await page.getByLabel('Número de celular').fill('+551199' + randomInt(1000000, 10000000));
      await write(page, 'Adicionar telefone', 'POST', /\/users\/me\/phones$/);
      const phone = page.getByRole('listitem').filter({ hasText: 'Mobile' });
      await expect(phone).toContainText('Principal');
      await phone.getByLabel('Descrição').fill('Trabalho');
      await write(page, 'Alterar descrição', 'PATCH', /\/users\/me\/phones\/\d+$/);
      await expect(page.getByText('Trabalho', { exact: true })).toBeVisible();
      await write(page, 'Remover telefone', 'DELETE', /\/users\/me\/phones\/\d+$/);
      await expect(page.getByText('Nenhum telefone cadastrado.')).toBeVisible();
      const other = await browser.newPage({ baseURL: origin, extraHTTPHeaders: mockHeaders(target) });
      observe(other.context());
      try {
        await login(other, username, password);
        await expect(other.getByRole('heading', { name: 'Olá, Pessoa da horta.' })).toBeVisible();
        await page.goto('/settings/security');
        await expect(page.getByText('Outra sessão', { exact: true })).toBeVisible();
        await write(page, 'Encerrar', 'DELETE', /\/auth\/sessions\/[a-f0-9]{64}$/);
        await expect(page.getByText('Outra sessão', { exact: true })).toHaveCount(0);
        await other.evaluate(() => window.dispatchEvent(new Event('focus')));
        await expect(other.getByRole('link', { name: 'Retomar acesso' })).toBeVisible();
        await expect(other.getByText('Pessoa da horta', { exact: false })).toHaveCount(0);
        await login(other, username, password);
        await write(page, 'Encerrar outras sessões', 'DELETE', /\/auth\/sessions\/others$/);
        await other.reload();
        await expect(other).toHaveURL(/\/auth\/login\?returnUrl=/);
        await expect(page.getByRole('button', { name: 'Encerrar esta sessão' })).toBeVisible();
      } finally {
        await other.close();
      }
    },
  );
}
export function communityJourneys(target: Target) {
  test(
    target + ' · galeria do perfil, diretório, seguir, relações e contato',
    async ({ page, browser, observe }) => {
      const { username } = await register(page);
      await page.goto('/people/' + username);
      await galleryCycle(page);
      const other = await browser.newPage({ baseURL: origin, extraHTTPHeaders: mockHeaders(target) });
      observe(other.context());
      try {
        await register(other);
        await other.goto('/people?q=' + username);
        await other.locator('a[href="/people/' + username + '"]').click();
        await write(other, 'Seguir pessoa', 'PUT', /\/following\/\d+$/);
        await expect(other.getByText('Você agora segue esta pessoa.')).toBeVisible();
        const mutual = other.waitForResponse((r) => new URL(r.url()).pathname.includes('/mutual/'));
        await other.getByLabel('Em comum comigo').check();
        expect((await mutual).ok()).toBe(true);
        await write(other, 'Deixar de seguir', 'DELETE', /\/following\/\d+$/);
        await other.goto('/reports');
        await other.getByRole('textbox', { name: /Assunto/ }).fill('Sugestão de receita');
        await other.getByLabel('Sua mensagem').fill('Sugestão sintética para o ambiente isolado.');
        await write(other, 'Enviar mensagem', 'POST', /\/reports$/);
        await expect(other.getByText(/Mensagem recebida/)).toBeVisible();
      } finally {
        await other.close();
      }
    },
  );

  test(
    target + ' · duas cozinhas interagem com a receita e editam suas imagens',
    async ({ page, browser, observe }) => {
      test.setTimeout(210000);
      await register(page);
      await page.goto('/recipes/new');
      const title = 'Arroz ' + randomUUID().slice(0, 8);
      await page.getByLabel('Título', { exact: true }).fill(title);
      await page
        .getByLabel('Descrição', { exact: true })
        .fill('Receita sintética de arroz e legumes da estação.');
      await page.getByLabel('Medida 1', { exact: true }).fill('1 xícara');
      await page.getByLabel('Ingrediente 1', { exact: true }).fill('arroz');
      await page.getByLabel('Passo 1', { exact: true }).fill('Cozinhe o arroz.');
      await page.getByRole('button', { name: 'Criar e salvar receita' }).click();
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      const other = await browser.newPage({ baseURL: origin, extraHTTPHeaders: mockHeaders(target) });
      observe(other.context());
      try {
        await galleryCycle(page);
        await register(other);
        await other.goto(page.url());
        await expect(other.getByRole('heading', { name: title })).toBeVisible();
        await expect(other.getByRole('link', { name: 'Editar receita' })).toHaveCount(0);
        await write(other, 'Curtir receita', 'PUT', /\/likes\/me$/);
        await write(other, 'Salvar nos favoritos', 'PUT', /\/favorites\/me$/);
        await other.getByText('Mais ações', { exact: true }).click();
        await write(other, 'Remover minha curtida', 'DELETE', /\/likes\/me$/);
        await write(other, 'Remover dos favoritos', 'DELETE', /\/favorites\/me$/);
        await other.getByLabel('Seu comentário').fill('Gostei do preparo.');
        await write(other, 'Comentar', 'POST', /\/comments$/);
        await other.getByRole('button', { name: 'Editar', exact: true }).click();
        await other.getByLabel('Editar comentário').fill('Gostei da apresentação.');
        await write(other, 'Salvar comentário', 'PATCH', /\/comments\/\d+$/);
        await expect(other.getByText('Gostei da apresentação.')).toBeVisible();
        await write(other, 'Excluir', 'DELETE', /\/comments\/\d+$/);
        await other.getByLabel('Preparei esta receita').check();
        await other.getByLabel('Conte sua experiência').fill('Receita fácil e muito saborosa.');
        await write(other, 'Salvar minha avaliação', 'PUT', /\/ratings\/me$/);
        await galleryCycle(other);
        await write(other, 'Remover minha avaliação', 'DELETE', /\/ratings\/me$/);
        const rankings = other.waitForResponse((r) =>
          new URL(r.url()).pathname.endsWith('/recipe-rankings/likes'),
        );
        await other.goto('/rankings/likes');
        expect((await rankings).ok()).toBe(true);
      } finally {
        await other.close();
        await page.getByRole('button', { name: 'Excluir receita', exact: true }).click();
        await write(page, 'Confirmar exclusão', 'DELETE', /\/recipes\/\d+$/);
      }
    },
  );
}
