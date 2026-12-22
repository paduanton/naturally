import { spawn } from 'node:child_process';
const children = [];
let stopping = false;
function start(args) {
  const child = spawn(process.execPath, args, { stdio: 'inherit' });
  children.push(child);
  child.on('exit', (code) => stop(code ?? 1));
  return child;
}
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (!child.killed) child.kill();
  process.exitCode = code;
  setTimeout(() => process.exit(code), 1000).unref();
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
start(['postman/mocks/naturally/default.cjs']);
start([
  'node_modules/@angular/cli/bin/ng.js',
  'serve',
  '--host',
  'localhost',
  '--proxy-config',
  'proxy.mock.conf.cjs',
  // Keep a stable build during browser tests while retaining live reload for developers.
  ...(process.argv.includes('--e2e') ? ['--no-hmr', '--no-live-reload'] : []),
]);
