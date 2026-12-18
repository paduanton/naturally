import { resolve } from 'node:path';

export const revision = '10055ab94c66394426be484f3b6e9742bfa059e5';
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
