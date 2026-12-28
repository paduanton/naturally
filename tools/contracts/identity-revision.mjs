import { resolve } from 'node:path';

import manifest from '../../contracts/identity-versioned.json' with { type: 'json' };

export const contract = manifest;
export const revision = contract.revision;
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
