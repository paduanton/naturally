import { readFileSync } from 'node:fs';

export function openApiOperations(file) {
  const { paths } = JSON.parse(readFileSync('contracts/' + file, 'utf8').replace(/^\uFEFF/, ''));
  return pathOperations(paths);
}

export function pathOperations(paths) {
  const operations = new Set();
  for (const [path, methods] of Object.entries(paths)) {
    for (const key of Object.keys(methods)) {
      if (['get', 'post', 'put', 'patch', 'delete'].includes(key))
        operations.add(key.toUpperCase() + ' ' + path);
    }
  }
  return operations;
}

export function laravelOperations(routes) {
  const operations = new Set();
  for (const { uri, method } of routes) {
    if (!uri.startsWith('api/v1/')) continue;
    for (const verb of method.split('|'))
      if (verb !== 'HEAD' && verb !== 'OPTIONS') operations.add(verb + ' /' + uri);
  }
  return operations;
}
