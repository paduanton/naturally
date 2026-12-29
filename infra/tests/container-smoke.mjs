import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { setTimeout } from 'node:timers/promises';
const image = process.argv[2] ?? 'naturally:test';
// Opt-in local preview. CI always tests the files packaged in its image.
const local = process.argv.includes('--local-bundle');
const mounts = local
  ? [
      ['dist/naturally/browser', '/usr/share/nginx/html'],
      ['infra/nginx/nginx.conf', '/etc/nginx/nginx.conf'],
      ['infra/nginx/security-headers.conf', '/etc/nginx/security-headers.conf'],
    ].flatMap(([source, target]) => ['--mount', `type=bind,src=${resolve(source)},dst=${target},readonly`])
  : [];
const options = [
  '--pull',
  'never',
  '--read-only',
  '--cap-drop',
  'ALL',
  '--security-opt',
  'no-new-privileges',
  '--tmpfs',
  '/tmp:rw,noexec,nosuid,size=16m',
  ...mounts,
];
function docker(args) {
  const result = spawnSync('docker', args, { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || result.error?.message || 'Docker failed');
  return result.stdout.trim();
}
let id;
try {
  docker(['run', '--rm', ...options, image, '-t']);
  id = docker(['run', '--detach', ...options, '--publish', '127.0.0.1::8080', image]);
  const binding = docker(['port', id, '8080/tcp']);
  const origin = `http://${binding}`;
  let ready = false;
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      ready = (await fetch(`${origin}/health/live`)).ok;
    } catch {
      /* wait for the new container */
    }
    if (ready) break;
    await setTimeout(500);
  }
  assert.equal(ready, true, 'Static server becomes healthy');
  const configResponse = await fetch(`${origin}/runtime-config.json`);
  assert.equal(configResponse.status, 200);
  assert.match(configResponse.headers.get('cache-control'), /no-store/);
  assert.equal((await configResponse.json()).apiBasePath, '/api/v1');
  const index = await fetch(origin + '/index.html');
  assert.equal(index.status, 200);
  assert.match(index.headers.get('cache-control'), /no-cache/);
  const html = await index.text();
  assert.doesNotMatch(html, /<script\b(?![^>]*\bsrc=)[^>]*>/i, 'No inline bootstrap scripts');
  assert.doesNotMatch(html, /data-beasties-media|\bonload=/i, 'Styles must work with script-src self');
  for (const pattern of [/src="(main-[\w-]+\.js)"/, /href="(styles-[\w-]+\.css)"/]) {
    const asset = html.match(pattern)?.[1];
    assert.ok(asset, 'Expected a fingerprinted Angular entry point');
    const response = await fetch(origin + '/' + asset);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /immutable/);
    assert.doesNotMatch(response.headers.get('content-type'), /text\/html/);
  }
  for (const path of [
    '/auth/login',
    '/auth/login?intent=email-verification',
    '/auth/login?returnUrl=%2Fsettings%2Fsecurity',
    '/auth/register',
    '/auth/forgot-password',
    '/account',
    '/auth/complete',
    '/auth/complete?result=cancelled',
    '/auth/complete?result=conflict',
    '/auth/email-verification',
    '/auth/email-verification?result=ready',
    '/auth/email-verification?result=account-mismatch',
    '/auth/social/complete',
    '/auth/social/verify-email',
    '/auth/restore-account',
    '/auth/reset-password',
    '/settings/security',
    '/settings/security?result=cancelled',
    '/settings/profile',
    '/recipes/new',
    '/recipes/42',
    '/recipes/42/edit',
    '/favorites',
  ]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, `SPA deep link ${path}`);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('cross-origin-opener-policy'), 'same-origin-allow-popups');
    const policy = response.headers.get('content-security-policy');
    for (const rule of [
      "script-src 'self'",
      "script-src-attr 'none'",
      "frame-src 'none'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "connect-src 'self'",
      "form-action 'self'",
    ]) {
      assert.ok(
        policy
          ?.split(';')
          .map((value) => value.trim())
          .includes(rule),
        rule,
      );
    }
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
    assert.ok((await response.text()) === html, `SPA shell on ${path}`);
  }
  for (const path of [
    '/api/v1/auth/me',
    '/api/v1/auth/csrf-cookie',
    '/api/v1/recipes/42',
    '/api/v1/auth/email/verify/1/placeholder',
    '/api/v1/auth/social/google/callback',
    '/api/v1/auth/social/facebook/callback',
    '/api/v1/auth/social/x/callback',
    '/api/v1/does-not-exist',
  ]) {
    const boundary = await fetch(origin + path, { redirect: 'manual' });
    assert.equal(boundary.status, 503, `BFF route stays out of SPA: ${path}`);
    assert.match(boundary.headers.get('content-type'), /application\/problem\+json/);
  }
  const confirm = await fetch(origin + '/api/v1/auth/email/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
    redirect: 'manual',
  });
  assert.equal(confirm.status, 503, 'Email confirmation belongs to the BFF');
  assert.match(confirm.headers.get('content-type'), /application\/problem\+json/);
  assert.equal((await fetch(`${origin}/missing.js`)).status, 404, 'Missing assets cannot return index.html');
  const probe = await fetch(origin + '/api/v1/log-probe?proof=synthetic-marker');
  assert.equal(probe.status, 503);
  await probe.arrayBuffer();
  const access = docker(['logs', id]);
  assert.match(access, /^GET 503 \d+ [\d.]+\r?$/m, 'Expected a minimal access log entry');
  assert.ok(!/log-probe|synthetic-marker/.test(access), 'Access log must omit paths and query strings');
  assert.equal(docker(['exec', id, 'id', '-u']), '101');
  console.log(local ? 'Mounted local bundle passed.' : 'Packaged image passed.');
  console.log('Health, runtime config, cache, deep links, headers, API boundary and non-root passed.');
} finally {
  if (id) docker(['rm', '--force', id]);
}
