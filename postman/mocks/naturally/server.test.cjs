const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const http = require('node:http');
// Keep the external target fixed to the local Postman manifest, never a BFF URL.
let address;
if (process.argv.includes('--postman')) {
  address = 'http://127.0.0.1:4301';
} else {
  const server = require('./server.cjs').createMock();
  before(async () => {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    address = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });
}
function browser() {
  const context = randomUUID(); const cookies = {};
  return {
    cookies,
    async request(path, { method = 'GET', body, headers = {}, csrf = true } = {}) {
      const response = await new Promise((resolve, reject) => {
        const request = http.request(address + path, { method, headers: Object.fromEntries(Object.entries({
        Host: 'localhost:4200', Origin: 'http://localhost:4200', 'x-mock-session': context,
        Cookie: Object.entries(cookies).map(([key, value]) => `${key}=${value}`).join('; '),
        ...(method !== 'GET' ? { 'Content-Type': 'application/json', ...(csrf && cookies['XSRF-TOKEN'] ? { 'X-XSRF-TOKEN': decodeURIComponent(cookies['XSRF-TOKEN']) } : {}) } : {}), ...headers,
        }).filter(([, value]) => value !== undefined)) }, (incoming) => {
          const chunks = []; incoming.on('data', (chunk) => chunks.push(chunk));
          incoming.on('end', () => {
            const headers = new Headers();
            for (let index = 0; index < incoming.rawHeaders.length; index += 2) headers.append(incoming.rawHeaders[index], incoming.rawHeaders[index + 1]);
            const text = Buffer.concat(chunks).toString();
            resolve(new Response(text || null, { status: incoming.statusCode, headers }));
          });
        });
        request.on('error', reject); request.end(method === 'GET' ? undefined : JSON.stringify(body ?? {}));
      });
      for (const cookie of response.headers.getSetCookie()) { const [key, value] = cookie.split(';')[0].split('='); cookies[key] = value; }
      return response;
    },
  };
}
function registration() {
  const password = randomUUID();
  return { name: 'Pessoa de teste', username: 'cozinha01', email: 'pessoa@example.test', password, password_confirmation: password };
}
test('anonymous csrf bootstrap creates HttpOnly session and readable XSRF cookie', async () => {
  const client = browser(); const response = await client.request('/api/v1/auth/csrf-cookie');
  assert.equal(response.status, 204); const cookies = response.headers.getSetCookie();
  assert.match(cookies[0], /HttpOnly/); assert.doesNotMatch(cookies[1], /HttpOnly/);
  assert.match(cookies[0], /SameSite=Lax/); assert.equal((await client.request('/api/v1/auth/me')).status, 401);
});
test('register, current account, session rotation, logout and login follow contract', async () => {
  const client = browser(); const data = registration(); await client.request('/api/v1/auth/csrf-cookie');
  const guest = client.cookies.naturally_session;
  const created = await client.request('/api/v1/auth/register', { method: 'POST', body: data });
  assert.equal(created.status, 201); assert.notEqual(client.cookies.naturally_session, guest);
  const current = await (await client.request('/api/v1/auth/me')).json();
  assert.equal(current.data.email, data.email); assert.equal(current.data.birthday, null); assert.equal('password' in current.data, false);
  assert.equal((await client.request('/api/v1/auth/logout', { method: 'POST' })).status, 204);
  assert.equal((await client.request('/api/v1/auth/me')).status, 401);
  assert.equal((await client.request('/api/v1/auth/login', { method: 'POST', body: { login: data.username, password: data.password } })).status, 204);
  assert.equal((await client.request('/api/v1/auth/me')).status, 200);
});
test('unauthenticated writes, foreign origins, wrong host and non-json are rejected', async () => {
  const client = browser();
  assert.equal((await client.request('/api/v1/auth/register', { method: 'POST', body: registration() })).status, 419);
  assert.equal((await client.request('/api/v1/auth/csrf-cookie', { headers: { Origin: 'https://foreign.test' } })).status, 403);
  assert.equal((await client.request('/api/v1/auth/csrf-cookie', { headers: { Host: 'localhost:8080' } })).status, 403);
  assert.equal((await client.request('/api/v1/auth/csrf-cookie', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  assert.equal((await client.request('/api/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await client.request('/api/v1/auth/login?extra=1', { method: 'POST' })).status, 400);
});
test('cross-site callback exception applies only to document navigations without Origin', async () => {
  const client = browser(); await client.request('/api/v1/auth/csrf-cookie');
  const navigation = { Origin: undefined, 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document' };
  const path = '/api/v1/auth/social/google/callback?state=invalid&code=invalid';
  const callback = await client.request(path, { headers: navigation });
  assert.notEqual((await callback.json()).code, 'browser_origin');
  assert.equal((await client.request(path, { headers: { ...navigation, 'Sec-Fetch-Mode': 'cors' } })).status, 403);
  assert.equal((await client.request(path, { headers: { ...navigation, Origin: 'https://foreign.test' } })).status, 403);
  assert.equal((await client.request('/api/v1/auth/me', { headers: navigation })).status, 403);
  assert.equal((await client.request('/api/v1/auth/me')).status, 401);
});
test('bad password, unknown identity and ambiguous login are sanitized validation errors', async () => {
  const client = browser(); const data = registration(); await client.request('/api/v1/auth/csrf-cookie');
  await client.request('/api/v1/auth/register', { method: 'POST', body: data });
  await client.request('/api/v1/auth/logout', { method: 'POST' });
  for (const body of [{ login: data.username, password: randomUUID() }, { login: 'unknown', password: data.password }, { login: data.username, email: data.email, password: data.password }]) {
    const response = await client.request('/api/v1/auth/login', { method: 'POST', body });
    assert.equal(response.status, 422); const problem = await response.json();
    assert.match(problem.correlation_id, /^[a-f0-9]{32}$/); assert.equal(JSON.stringify(problem).includes(data.password), false);
  }
});
test('registration validates bounds, matching passwords and duplicate accounts', async () => {
  const client = browser(); const data = registration(); await client.request('/api/v1/auth/csrf-cookie');
  for (const body of [{ ...data, username: 'a' }, { ...data, password_confirmation: randomUUID() }, { ...data, extra: 'unexpected' }, { ...data, name: ' ' }]) {
    assert.equal((await client.request('/api/v1/auth/register', { method: 'POST', body })).status, 422);
  }
  await client.request('/api/v1/auth/register', { method: 'POST', body: data });
  assert.equal((await client.request('/api/v1/auth/register', { method: 'POST', body: data })).status, 409);
  await client.request('/api/v1/auth/logout', { method: 'POST' });
  assert.equal((await client.request('/api/v1/auth/register', { method: 'POST', body: data })).status, 422);
});
test('session expiration and browser isolation do not expose another account', async () => {
  const first = browser(), second = browser(); await first.request('/api/v1/auth/csrf-cookie');
  await first.request('/api/v1/auth/register', { method: 'POST', body: registration() });
  assert.equal((await second.request('/api/v1/auth/me')).status, 401);
  await first.request('/__mock/expire', { method: 'POST' });
  assert.equal((await first.request('/api/v1/auth/me')).status, 401);
});
test('named scenarios and unimplemented operations never become fabricated success', async () => {
  const client = browser();
  for (const [scenario, status] of Object.entries({ unavailable: 503, unauthorized: 401, validation: 422, 'csrf-expired': 419, 'rate-limited': 429, missing: 400 })) {
    const response = await client.request('/api/v1/auth/me', { headers: { 'x-mock-scenario': scenario } });
    assert.equal(response.status, status); if (status === 429) assert.equal(response.headers.get('Retry-After'), '1');
  }
  assert.equal((await client.request('/api/v1/not-implemented')).status, 501);
});

