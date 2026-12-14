import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { setTimeout } from 'node:timers/promises';
const image = process.argv[2] ?? 'naturally:test';
function docker(args) {
  const result = spawnSync('docker', args, { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || result.error?.message || 'Docker failed');
  return result.stdout.trim();
}
let id;
try {
  docker(['run', '--rm', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--tmpfs', '/tmp:rw,noexec,nosuid,size=16m', image, '-t']);
  id = docker(['run', '--detach', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--tmpfs', '/tmp:rw,noexec,nosuid,size=16m', '--publish', '127.0.0.1::8080', image]);
  const binding = docker(['port', id, '8080/tcp']);
  const origin = `http://${binding}`;
  let ready = false;
  for (let attempt = 0; attempt < 20; attempt++) {
    try { ready = (await fetch(`${origin}/health/live`)).ok; } catch { /* wait for the new container */ }
    if (ready) break;
    await setTimeout(500);
  }
  assert.equal(ready, true, 'Static server becomes healthy');
  const configResponse = await fetch(`${origin}/runtime-config.json`);
  assert.equal(configResponse.status, 200);
  assert.match(configResponse.headers.get('cache-control'), /no-store/);
  assert.equal((await configResponse.json()).apiBasePath, '/api/v1');
  for (const path of ['/auth/login', '/auth/complete', '/auth/social/complete', '/settings/security']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, `SPA deep link ${path}`);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('cross-origin-opener-policy'), 'same-origin-allow-popups');
    assert.match(response.headers.get('content-security-policy'), /script-src 'self'/);
  }
  const api = await fetch(`${origin}/api/v1/does-not-exist`);
  assert.equal(api.status, 503, 'Standalone image cannot pretend to be the BFF');
  assert.match(api.headers.get('content-type'), /application\/problem\+json/);
  assert.equal((await fetch(`${origin}/missing.js`)).status, 404, 'Missing assets cannot return index.html');
  assert.equal(docker(['exec', id, 'id', '-u']), '101');
  console.log('Container smoke: health, runtime config, deep links, headers, API boundary and non-root passed.');
} finally {
  if (id) docker(['rm', '--force', id]);
}
