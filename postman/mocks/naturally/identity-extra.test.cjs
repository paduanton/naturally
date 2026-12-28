const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const http = require('node:http');
const { createMock } = require('./server.cjs');

let server, port;
before(async () => {
  server = createMock();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
});
after(async () => { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); });

function browser(versioned = false) {
  const context = randomUUID(), cookies = {};
  return async (path, method = 'GET', body = {}) => new Promise((resolve, reject) => {
    const payload = method === 'GET' ? undefined : JSON.stringify(body);
    const request = http.request({ hostname: '127.0.0.1', port, path, method, headers: {
      Host: 'localhost:4200', Origin: 'http://localhost:4200', 'x-mock-session': context,
      ...(versioned ? { 'x-mock-identity': 'versioned' } : {}),
      Cookie: Object.entries(cookies).map(([key, value]) => `${key}=${value}`).join('; '),
      'Content-Type': 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(cookies['XSRF-TOKEN'] || ''),
      ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
    } }, (response) => {
      for (const value of response.headers['set-cookie'] || []) { const [key, token] = value.split(';')[0].split('='); cookies[key] = token; }
      const chunks = []; response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => {
        const text = Buffer.concat(chunks).toString();
        resolve({ status: response.statusCode, location: response.headers.location, body: text ? JSON.parse(text) : null });
      });
    });
    request.on('error', reject); request.end(payload);
  });
}
async function account(versioned = false) {
  const request = browser(versioned), password = randomUUID();
  await request('/api/v1/auth/csrf-cookie');
  assert.equal((await request('/api/v1/auth/register', 'POST', { name: 'Pessoa sintética', username: 'cozinha01', email: 'pessoa@example.test', password, password_confirmation: password })).status, 201);
  return { request, password };
}
test('versioned identity: only the latest prepared intent confirms the current email', async () => {
  const verify = '/api/v1/auth/email/verify';
  const open = '/__mock/identity/open-verification';
  const resend = '/api/v1/auth/email/verification-notification';
  const legacy = await account();
  assert.equal((await legacy.request(verify, 'POST')).status, 501);
  const guest = browser(true);
  assert.equal((await guest(verify, 'POST')).status, 419);
  await guest('/api/v1/auth/csrf-cookie');
  assert.equal((await guest(verify, 'POST')).status, 401);
  const { request } = await account(true);
  assert.equal((await request(verify, 'POST')).status, 403);
  assert.equal((await request(open, 'POST')).status, 404);
  assert.equal((await request(resend, 'POST')).status, 202);
  assert.equal((await request(open, 'POST')).status, 204);
  assert.equal((await request(resend, 'POST')).status, 202);
  assert.equal((await request(verify, 'POST')).status, 403);
  assert.equal((await request(open, 'POST')).status, 204);
  assert.equal((await request(verify, 'POST', { id: 1 })).status, 422);
  assert.equal((await request('/api/v1/auth/me')).body.data.email_verified, false);
  assert.equal((await request(verify, 'POST')).status, 204);
  assert.equal((await request('/api/v1/auth/me')).body.data.email_verified, true);
});
async function authorize(request, provider, purpose = 'authorization') {
  const response = await request(`/api/v1/auth/social/${provider}/${purpose}`, 'POST');
  assert.equal(response.status, 200);
  return new URL(response.body.data.authorization_url).searchParams.get('state');
}
async function callback(request, provider, state) { return request(`/api/v1/auth/social/${provider}/callback?state=${state}&code=synthetic-code`); }

test('mock: sensitive changes require recent confirmation and revoke the session after password change', async () => {
  const { request, password } = await account();
  assert.equal((await request('/api/v1/users/me', 'PATCH', { name: 'Outra pessoa' })).status, 423);
  assert.equal((await request('/api/v1/auth/password/confirm', 'POST', { password: randomUUID() })).status, 422);
  assert.equal((await request('/api/v1/auth/password/confirm', 'POST', { password })).status, 204);
  assert.equal((await request('/api/v1/users/me', 'PATCH', { name: 'Outra pessoa' })).status, 204);
  assert.equal((await request('/api/v1/auth/me')).body.data.name, 'Outra pessoa');
  const replacement = randomUUID();
  assert.equal((await request('/api/v1/auth/password', 'PUT', { password: replacement, password_confirmation: replacement })).status, 204);
  assert.equal((await request('/api/v1/auth/me')).status, 401);
  assert.equal((await request('/api/v1/auth/login', 'POST', { login: 'cozinha01', password })).status, 422);
  assert.equal((await request('/api/v1/auth/login', 'POST', { login: 'cozinha01', password: replacement })).status, 204);
});

test('mock: recovery responses are generic and a proof is single-use', async () => {
  const { request } = await account(); await request('/api/v1/auth/logout', 'POST');
  assert.equal((await request('/api/v1/auth/password/recovery', 'POST', { email: 'absent@example.test' })).status, 202);
  assert.deepEqual((await request('/__mock/identity/mailbox')).body.data, []);
  assert.equal((await request('/api/v1/auth/password/recovery', 'POST', { email: 'pessoa@example.test' })).status, 202);
  const proof = (await request('/__mock/identity/mailbox')).body.data[0], password = randomUUID();
  const reset = { email: proof.email, token: proof.token, password, password_confirmation: password };
  assert.equal((await request('/api/v1/auth/password/reset', 'POST', reset)).status, 204);
  assert.equal((await request('/api/v1/auth/password/reset', 'POST', reset)).status, 422);
  assert.equal((await request('/api/v1/auth/me')).status, 401);
});

test('mock: social enrollment needs mailbox proof and protects the last method of access', async () => {
  const request = browser(); await request('/api/v1/auth/csrf-cookie');
  const state = await authorize(request, 'x');
  assert.equal((await callback(request, 'x', state)).location, '/auth/social/complete');
  assert.equal((await callback(request, 'x', state)).status, 401);
  assert.deepEqual((await request('/api/v1/auth/social/registration')).body.data, { provider: 'x', email: null, email_verified: false });
  const input = { name: 'Pessoa sintética', username: 'cozinha01', email: 'pessoa@example.test' };
  assert.equal((await request('/api/v1/auth/social/registration', 'POST', input)).status, 422);
  assert.equal((await request('/api/v1/auth/social/registration/email', 'POST', { email: input.email })).status, 202);
  const proof = (await request('/__mock/identity/mailbox')).body.data[0];
  assert.equal((await request('/api/v1/auth/social/registration/email/verify', 'POST', { token: proof.token })).status, 204);
  assert.deepEqual((await request('/api/v1/auth/social/registration')).body.data, { provider: 'x', email: input.email, email_verified: true });
  assert.equal((await request('/api/v1/auth/social/registration', 'POST', input)).status, 201);
  const confirmation = await authorize(request, 'x', 'confirmation'); await callback(request, 'x', confirmation);
  const links = (await request('/api/v1/users/me/social-accounts')).body.data;
  assert.equal((await request(`/api/v1/users/me/social-accounts/${links[0].id}`, 'DELETE')).status, 409);
  assert.equal((await request('/api/v1/auth/me')).body.data.email, input.email);
});

test('mock: phone contacts enforce mobile format, main-contact and two-contact limits', async () => {
  const { request, password } = await account(); await request('/api/v1/auth/password/confirm', 'POST', { password });
  const first = { label: 'Celular', country_code: 'BR', number: '+5511999990001', main: true };
  assert.equal((await request('/api/v1/users/me/phones', 'POST', { ...first, main: false })).status, 422);
  assert.equal((await request('/api/v1/users/me/phones', 'POST', { ...first, number: '+551133330001' })).status, 422);
  assert.equal((await request('/api/v1/users/me/phones', 'POST', first)).status, 201);
  assert.equal((await request('/api/v1/users/me/phones', 'POST', { ...first, number: '+5511999990002', main: false })).status, 201);
  assert.equal((await request('/api/v1/users/me/phones', 'POST', { ...first, number: '+5511999990003' })).status, 422);
  const phones = (await request('/api/v1/users/me/phones')).body.data;
  assert.equal((await request(`/api/v1/users/me/phones/${phones[0].id}`, 'PATCH', { main: false })).status, 422);
  assert.equal((await request(`/api/v1/users/me/phones/${phones[0].id}`, 'DELETE')).status, 204);
  assert.equal((await request('/api/v1/users/me/phones')).body.data[0].main, true);
});
