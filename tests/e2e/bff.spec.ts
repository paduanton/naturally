import { expect, test, type Page } from './operations';
import { randomUUID, randomInt } from 'node:crypto';

const origin = 'http://localhost:4200';
test.beforeEach(({ baseURL }, info) => {
  if (info.project.name !== 'chromium-bff-local' || baseURL !== origin) {
    throw new Error('Esta suíte exige o candidato isolado com o proxy local.');
  }
});

async function register(page: Page) {
  const username = 'teste' + randomUUID().replaceAll('-', '').slice(0, 12);
  const email = username + '@example.test';
  const password = randomUUID();
  await page.goto('/auth/register');
  await page.getByLabel('Seu nome', { exact: true }).fill('Pessoa da cozinha');
  await page.getByLabel('Nome de usuário', { exact: true }).fill(username);
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme sua senha').fill(password);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  return { username, email, password };
}

async function login(page: Page, username: string, password: string) {
  await page.goto('/auth/login');
  await page.getByLabel('E-mail ou nome de usuário').fill(username);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
}

async function write(page: Page, button: string, method: string, path: RegExp) {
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

async function confirm(page: Page, password: string) {
  await page.getByText('Confirmar identidade para uma alteração').click();
  await page.getByLabel('Senha atual').fill(password);
  await write(page, 'Confirmar com senha', 'POST', /\/auth\/password\/confirm$/);
  await expect(page.getByText(/Identidade confirmada/)).toBeVisible();
}

// Read only mail addressed to this synthetic account. Do not persist links or
// include proofs, request bodies, cookie values or full URLs in assertions.
async function mailLink(email: string, path: string) {
  const mailpit = 'http://127.0.0.1:8025/api/v1';
  let href = '';
  await expect
    .poll(
      async () => {
        const search = await fetch(mailpit + '/search?query=' + encodeURIComponent('to:' + email));
        const { messages } = await search.json();
        for (const message of messages) {
          if (!message.To.some((to: { Address: string }) => to.Address === email)) continue;
          const { HTML } = await (await fetch(mailpit + '/message/' + message.ID)).json();
          for (const match of HTML.matchAll(/href="([^"]+)"/g)) {
            const url = URL.parse(match[1].replaceAll('&amp;', '&'));
            if (url?.origin === origin && url.pathname.startsWith(path)) {
              href = url.href;
              return true;
            }
          }
        }
        return false;
      },
      { timeout: 30000, message: 'Aguardando mensagem para a conta de teste no Mailpit' },
    )
    .toBe(true);
  return href;
}

test('BFF isolado · perfil, telefones e revogação entre navegadores', async ({ page, browser, observe }) => {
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
  const other = await browser.newPage({ baseURL: origin });
  observe(other.context());
  try {
    await login(other, username, password);
    await expect(other.getByRole('heading', { name: 'Olá, Pessoa da horta.' })).toBeVisible();
    await page.goto('/settings/security');
    await expect(page.getByText('Outra sessão', { exact: true })).toBeVisible();
    await write(page, 'Encerrar', 'DELETE', /\/auth\/sessions\/[a-f0-9]{64}$/);
    await expect(page.getByText('Outra sessão', { exact: true })).toHaveCount(0);
    await other.reload();
    await expect(other).toHaveURL(/\/auth\/login\?returnUrl=/);
    await login(other, username, password);
    await write(page, 'Encerrar outras sessões', 'DELETE', /\/auth\/sessions\/others$/);
    await other.reload();
    await expect(other).toHaveURL(/\/auth\/login\?returnUrl=/);
    await expect(page.getByRole('button', { name: 'Encerrar esta sessão' })).toBeVisible();
  } finally {
    await other.close();
  }
});

test('BFF isolado · link assinado, consulta de e-mail e recuperação pelo Mailpit', async ({ page }) => {
  const { username, email } = await register(page);
  await page.goto('/settings/profile');
  await write(page, 'Reenviar confirmação', 'POST', /\/auth\/email\/verification-notification$/);
  const verification = await mailLink(email, '/api/v1/auth/email/verify/');
  const status = await page.evaluate(
    async (url) => (await fetch(url, { redirect: 'manual' })).status,
    verification,
  );
  expect(status).toBe(204);
  await page.goto('/auth/email-verification');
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
  await login(page, username, password);
});

test('BFF isolado · senha e e-mail novos encerram sessões e exigem novo login', async ({ page }) => {
  const { username, password } = await register(page);
  await page.goto('/settings/security');
  await confirm(page, password);
  const next = randomUUID();
  await page.getByLabel('Nova senha', { exact: true }).fill(next);
  await page.getByLabel('Confirme a nova senha', { exact: true }).fill(next);
  await write(page, 'Alterar senha', 'PUT', /\/auth\/password$/);
  await expect(page).toHaveURL(/auth\/login/);
  await login(page, username, next);
  await page.goto('/settings/profile');
  await confirm(page, next);
  const email = randomUUID() + '@example.test';
  await page.getByLabel('Novo e-mail', { exact: true }).fill(email);
  await write(page, 'Alterar e-mail', 'PUT', /\/users\/me\/email$/);
  await expect(page).toHaveURL(/auth\/login/);
  await login(page, email, next);
  await expect(page.getByRole('link', { name: 'Confirmar meu e-mail' })).toBeVisible();
});

test('BFF isolado · exclusão e restauração da própria conta descartável pelo Mailpit', async ({ page }) => {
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
  await login(page, username, next);
});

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

test('BFF isolado · galeria do perfil, diretório, seguir, relações e contato', async ({
  page,
  browser,
  observe,
}) => {
  const { username } = await register(page);
  await page.goto('/people/' + username);
  await galleryCycle(page);
  const other = await browser.newPage({ baseURL: origin });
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
});

test('BFF isolado · duas cozinhas interagem com a receita e editam suas imagens', async ({
  page,
  browser,
  observe,
}) => {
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
  const other = await browser.newPage({ baseURL: origin });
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
});
