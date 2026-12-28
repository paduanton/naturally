import { resolve } from 'node:path';

export const revision = 'cf6d8ea9d6d86b0d0f39d29315b4fd6c773bc42b';
const name = 'identity-' + revision.slice(0, 7);
export const root = resolve('.cache', name);
export const compose = [
  'compose',
  '-p',
  'naturally-frontend-' + name,
  '-f',
  resolve(root, 'compose.modern.yml'),
  '-f',
  resolve(root, 'local-runtime.yml'),
];
