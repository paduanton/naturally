// Snapshots are self-contained. Resolve local JSON Pointers before generating any types.
export function unresolvedReferences(document) {
  const broken = new Set();
  const visit = (value) => {
    if (!value || typeof value !== 'object') return;
    if (Object.hasOwn(value, '$ref')) {
      const ref = value.$ref;
      if (typeof ref !== 'string' || !ref.startsWith('#')) {
        broken.add('external or invalid reference');
      } else {
        const pointer = decodeURIComponent(ref.slice(1));
        let current = document;
        if (pointer && !pointer.startsWith('/')) broken.add(ref);
        for (const token of pointer.split('/').slice(1)) {
          const key = token.replaceAll('~1', '/').replaceAll('~0', '~');
          if (!current || !Object.hasOwn(current, key)) {
            broken.add(ref);
            break;
          }
          current = current[key];
        }
      }
    }
    for (const child of Object.values(value)) visit(child);
  };
  visit(document);
  return [...broken].sort();
}
