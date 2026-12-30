const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { randomUUID } = require('node:crypto');
const sharp = require('sharp');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const { createMock } = require('./server.cjs');
const { selectedPage, validVideo, renderPdf } = require('./content.cjs');
const contract = require('../../../contracts/recipes.openapi.json');
const ajv = new Ajv({ strict: false });
addFormats(ajv);
ajv.addSchema({ $id: 'recipe-contract', components: contract.components });
const validateDetail = ajv.compile({ $ref: 'recipe-contract#/components/schemas/RecipeDetail' });
let server, address;
before(async () => {
  server = createMock();
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  address = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
});
function client(context = randomUUID()) {
  const cookies = {};
  return {
    context,
    async request(path, method = 'GET', body = {}, extra = {}) {
      return new Promise((resolve, reject) => {
        const request = http.request(
          address + '/api/v1' + path,
          {
            method,
            headers: {
              Host: 'localhost:4200',
              Origin: 'http://localhost:4200',
              'x-mock-session': context,
              Cookie: Object.entries(cookies)
                .map(([key, value]) => `${key}=${value}`)
                .join('; '),
              ...(method !== 'GET'
                ? {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(JSON.stringify(body)),
                    'X-XSRF-TOKEN': cookies['XSRF-TOKEN'] ?? '',
                  }
                : {}),
              ...extra,
            },
          },
          (response) => {
            const chunks = [];
            response.on('data', (chunk) => chunks.push(chunk));
            response.on('end', () => {
              for (const cookie of response.headers['set-cookie'] ?? []) {
                const [key, value] = cookie.split(';')[0].split('=');
                cookies[key] = value;
              }
              const bytes = Buffer.concat(chunks);
              let data = null;
              if (response.headers['content-type']?.includes('json')) data = JSON.parse(bytes.toString());
              resolve({ status: response.statusCode, data, bytes, headers: response.headers });
            });
          },
        );
        request.on('error', reject);
        request.end(method === 'GET' ? undefined : JSON.stringify(body));
      });
    },
  };
}
async function register(browser) {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 8);
  const password = randomUUID();
  await browser.request('/auth/csrf-cookie');
  const result = await browser.request('/auth/register', 'POST', {
    name: 'Pessoa teste',
    username: `p${suffix}`,
    email: `${suffix}@example.test`,
    password,
    password_confirmation: password,
  });
  assert.equal(result.status, 201);
  return result.data.data.id;
}
const metadata = {
  title: 'Receita nova',
  description: 'Uma receita sintética para testar o fluxo completo.',
  cooking_time_seconds: 600,
  category: 'other',
  meal_type: 'lunch',
  yields: '2',
  cost: 1,
  complexity: 1,
};

test('recipe discovery filters, bounds and detail obey the candidate schema', async () => {
  const browser = client();
  const recipes = await browser.request('/recipes?per_page=1');
  assert.equal(recipes.status, 200);
  assert.equal(recipes.data.data.length, 1);
  assert.equal(recipes.data.meta.has_more, true);
  const detail = await browser.request(`/recipes/${recipes.data.data[0].id}`);
  assert.equal(validateDetail(detail.data.data), true, JSON.stringify(validateDetail.errors));
  assert.ok(Array.isArray(detail.data.data.ingredients));
  assert.equal((await browser.request('/recipes?q=not-present')).data.data.length, 0);
  for (const query of [
    'page=0',
    'page=1&page=2',
    'unknown=1',
    'per_page=101',
    'sort=unsupported',
    'category=invalid',
    'meal_type=invalid',
    'author_id=0',
    'tag=',
  ])
    assert.equal((await browser.request(`/recipes?${query}`)).status, 422, query);
  assert.equal((await browser.request('/recipes/9999')).status, 404);
  assert.equal((await browser.request('/recipes/categories')).status, 200);
  assert.equal((await browser.request('/recipes/meal-types')).status, 200);
});
test('recipe sections normalize values, reject empty or oversized text and preserve the last save', async () => {
  const browser = client();
  await register(browser);
  const created = await browser.request('/recipes', 'POST', metadata);
  const path = '/recipes/' + created.data.data.id;
  const save = (section, items) => browser.request(path + '/' + section, 'PUT', { [section]: items });
  const ingredients = await save('ingredients', [{ measure: ' 1 ', description: ' ovo ' }]);
  assert.deepEqual(ingredients.data.data, [{ position: 1, measure: '1', description: 'ovo' }]);
  const description = 'á'.repeat(32767) + '.';
  const steps = await save('instructions', [{ description }]);
  assert.equal(steps.status, 200);
  assert.deepEqual(steps.data.data, [{ position: 1, description }]);
  const tags = await save('tags', ['ovo', ' Almoço ', 'ovo']);
  assert.deepEqual(tags.data.data, ['Almoço', 'ovo']);
  assert.equal((await save('ingredients', [{ measure: ' ', description: 'ovo' }])).status, 422);
  assert.equal((await save('instructions', [{ description: '  ' }])).status, 422);
  assert.equal((await save('instructions', [{ description: 'á'.repeat(32768) }])).status, 422);
  assert.equal((await save('tags', ['  '])).status, 422);
  assert.equal((await browser.request(path, 'PATCH', { title: ' ' })).status, 422);
  const detail = (await browser.request(path)).data.data;
  assert.deepEqual(detail.ingredients, ingredients.data.data);
  assert.deepEqual(detail.instructions, steps.data.data);
  assert.deepEqual(detail.tags, tags.data.data);
  assert.equal(detail.title, metadata.title);
});
test('creation and sectional saves preserve partial work and enforce ownership', async () => {
  const browser = client();
  await browser.request('/auth/csrf-cookie');
  assert.equal((await browser.request('/recipes', 'POST', metadata)).status, 401);
  await register(browser);
  const created = await browser.request('/recipes', 'POST', metadata);
  assert.equal(created.status, 201);
  const id = created.data.data.id;
  assert.equal(
    (
      await browser.request(`/recipes/${id}/ingredients`, 'PUT', {
        ingredients: [{ measure: '1 xícara', description: 'arroz' }],
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await browser.request(
        `/recipes/${id}/instructions`,
        'PUT',
        { instructions: [{ description: 'Cozinhe.' }] },
        { 'x-content-scenario': 'partial-save' },
      )
    ).status,
    503,
  );
  assert.equal((await browser.request(`/recipes/${id}`)).data.data.ingredients.length, 1);
  assert.equal(
    (
      await browser.request(`/recipes/${id}/instructions`, 'PUT', {
        instructions: [{ description: 'Cozinhe.' }],
      })
    ).status,
    200,
  );
  assert.equal((await browser.request(`/recipes/${id}/tags`, 'PUT', { tags: ['caseiro'] })).status, 200);
  assert.equal((await browser.request(`/recipes/${id}`, 'PATCH', { title: 'Novo título' })).status, 200);
  assert.equal((await browser.request('/recipes/1', 'PATCH', { title: 'Sem permissão' })).status, 404);
  for (const video of [
    'https://evil.test',
    'https://youtube.com:444/watch',
    'https://youtu.be/a b',
    'https://[',
    'https://@youtu.be/demo',
    'https:///youtu.be/demo',
    'https://%79outube.com/watch',
    'https://youtu.be/a\u0001b',
    'https://youtu.be/a\u007fb',
  ]) {
    const response = await browser.request('/recipes', 'POST', { ...metadata, youtube_video_url: video });
    assert.equal(response.status, 422);
  }
  const videoRecipe = await browser.request('/recipes', 'POST', {
    ...metadata,
    youtube_video_url: 'https://music.youtube.com:443/watch?v=demo',
  });
  assert.equal(videoRecipe.status, 201);
  assert.equal((await browser.request(`/recipes/${id}`, 'DELETE')).status, 204);
  assert.equal((await browser.request(`/recipes/${id}`)).status, 404);
});
test('community relations are idempotent and favorites remain private', async () => {
  const browser = client();
  const guest = client(browser.context);
  const userId = await register(browser);
  assert.equal((await guest.request('/users/me/favorites')).status, 401);
  for (let index = 0; index < 2; index++)
    assert.equal((await browser.request('/recipes/1/favorites/me', 'PUT')).status, 204);
  const favorites = await browser.request('/users/me/favorites');
  assert.deepEqual(favorites.data.data, [{ recipe_id: 1 }]);
  assert.equal(favorites.data.page, 1);
  assert.equal('meta' in favorites.data, false);
  assert.equal((await browser.request('/recipes/1/likes/me', 'PUT')).status, 204);
  assert.equal((await browser.request('/recipe-rankings/likes')).data.data[0].total, 1);
  assert.equal((await browser.request('/users/me/following/100001', 'PUT')).status, 204);
  assert.equal((await browser.request(`/users/${userId}/following`)).data.data[0].id, 100001);
  assert.equal((await browser.request(`/users/me/following/${userId}`, 'PUT')).status, 422);
  assert.equal((await browser.request('/recipes/1/favorites/me', 'DELETE')).status, 204);
  assert.equal((await browser.request('/users/me/favorites')).data.data.length, 0);
  assert.equal((await browser.request('/users?q=Ana')).status, 200);
  assert.equal((await guest.request('/users')).status, 401);
  assert.equal((await guest.request('/users/anacozinha')).status, 200);
});
test('comments support replies/edits and ratings use separate writes', async () => {
  const browser = client();
  await register(browser);
  const created = await browser.request('/recipes/1/comments', 'POST', { description: 'Gostei muito!' });
  assert.equal(created.status, 201);
  const id = created.data.data.id;
  assert.equal(
    (await browser.request('/recipes/1/comments', 'POST', { description: 'Também gostei.', parent_id: id }))
      .status,
    201,
  );
  assert.equal(
    (
      await browser.request('/recipes/2/comments', 'POST', {
        description: 'Resposta inválida',
        parent_id: id,
      })
    ).status,
    422,
  );
  assert.equal(
    (await browser.request(`/recipes/1/comments/${id}`, 'PATCH', { description: 'Gostei bastante!' })).status,
    200,
  );
  assert.equal((await browser.request('/recipes/1/comments')).data.data[0].description, 'Gostei bastante!');
  assert.equal(
    (await browser.request('/recipes/1/ratings/me', 'PUT', { value: 5, made_it: true, description: 'Bom!' }))
      .status,
    200,
  );
  assert.equal((await browser.request('/recipes/1/ratings')).data.data[0].value, 5);
  assert.equal((await browser.request('/recipes/1/ratings/me', 'PUT', { value: 6 })).status, 422);
  assert.equal((await browser.request('/recipes/1/ratings/me', 'DELETE')).status, 204);
  assert.equal((await browser.request(`/recipes/1/comments/${id}`, 'DELETE')).status, 204);
});
test('feedback requires guest contact and never accepts authenticated identity overrides', async () => {
  const browser = client();
  await browser.request('/auth/csrf-cookie');
  const message = {
    title: 'Uma sugestão',
    description: 'Gostaria de compartilhar uma ideia.',
    category: 'suggestion',
  };
  assert.equal((await browser.request('/reports', 'POST', message)).status, 422);
  assert.equal(
    (
      await browser.request('/reports', 'POST', {
        ...message,
        reporter_name: 'Pessoa',
        email: 'pessoa@example.test',
      })
    ).status,
    201,
  );
  await register(browser);
  assert.equal((await browser.request('/reports', 'POST', message)).status, 201);
  assert.equal(
    (await browser.request('/reports', 'POST', { ...message, reporter_name: 'Outra pessoa' })).status,
    422,
  );
});
test('images validate and normalize raster data; assets and metadata remain separate', async () => {
  const browser = client();
  await register(browser);
  const created = await browser.request('/recipes', 'POST', metadata);
  const id = created.data.data.id;
  const jpeg = await sharp({ create: { width: 20, height: 10, channels: 3, background: '#eba08c' } })
    .jpeg()
    .toBuffer();
  const upload = await browser.request(`/recipes/${id}/images`, 'POST', {
    content: jpeg.toString('base64'),
    thumbnail: true,
    title: 'Receita',
    alt: 'Prato servido',
  });
  assert.equal(upload.status, 201);
  const image = upload.data.data;
  assert.equal(image.width, 20);
  assert.equal(image.height, 10);
  assert.equal('url' in image, false);
  const asset = await browser.request(`/media-assets/${image.asset_id}`);
  assert.equal(asset.headers['content-type'], 'image/png');
  assert.equal((await sharp(asset.bytes).metadata()).format, 'png');
  assert.equal(
    (
      await browser.request(`/recipes/${id}/images/${image.id}`, 'PUT', {
        thumbnail: false,
        title: null,
        alt: 'Outra descrição',
      })
    ).status,
    200,
  );
  assert.equal(
    (await browser.request(`/recipes/${id}/images`, 'POST', { content: 'invalid', thumbnail: true })).status,
    422,
  );
  assert.equal(
    (
      await browser.request('/recipes/1/images', 'POST', {
        content: jpeg.toString('base64'),
        thumbnail: true,
      })
    ).status,
    422,
  );
  assert.equal((await browser.request(`/recipes/${id}/images/${image.id}`, 'DELETE')).status, 204);
  assert.equal((await browser.request(`/media-assets/${image.asset_id}`)).status, 404);
});
test('anonymous PDF jobs are deduplicated, asynchronous and invalidated by recipe changes', async () => {
  const browser = client();
  await browser.request('/auth/csrf-cookie');
  const first = await browser.request('/recipes/1/pdf-exports', 'POST');
  assert.equal(first.status, 202);
  const id = first.data.data.id;
  assert.equal((await browser.request('/recipes/1/pdf-exports', 'POST')).data.data.id, id);
  assert.equal((await browser.request(`/recipes/1/pdf-exports/${id}/file`)).status, 404);
  await new Promise((done) => setTimeout(done, 2050));
  assert.equal((await browser.request(`/recipes/1/pdf-exports/${id}`)).data.data.status, 'ready');
  const pdf = await browser.request(`/recipes/1/pdf-exports/${id}/file`);
  assert.equal(pdf.headers['content-type'], 'application/pdf');
  assert.match(pdf.bytes.toString(), /^%PDF/);
  await register(browser);
  const created = await browser.request('/recipes', 'POST', metadata);
  const recipeId = created.data.data.id;
  const exportResult = await browser.request(`/recipes/${recipeId}/pdf-exports`, 'POST');
  await browser.request(`/recipes/${recipeId}`, 'PATCH', { title: 'Receita alterada' });
  assert.equal(
    (await browser.request(`/recipes/${recipeId}/pdf-exports/${exportResult.data.data.id}`)).status,
    404,
  );
});
test('helpers reject unsupported page fields and untrusted video destinations', () => {
  assert.equal(selectedPage(new URL('https://example.test?page=1001')), null);
  assert.equal(validVideo(null), true);
  assert.equal(validVideo('https://youtu.be/test'), true);
  assert.equal(validVideo('javascript:alert(1)'), false);
  assert.equal(validVideo('invalid'), false);
  assert.match(renderPdf('Receita (teste)').toString(), /xref/);
});
