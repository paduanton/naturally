import type { components } from '../../../generated/identity';
export type Account = components['schemas']['Account']['data'];
export type Registration = components['schemas']['Register'];

export function parseAccount(value: unknown): Account {
  if (!value || typeof value !== 'object' || !('data' in value))
    throw new Error('Resposta de sessão inválida.');
  const data = value.data as Record<string, unknown> | null;
  if (
    !data ||
    typeof data !== 'object' ||
    !Number.isSafeInteger(data['id']) ||
    Number(data['id']) < 1 ||
    typeof data['name'] !== 'string' ||
    typeof data['username'] !== 'string' ||
    typeof data['email'] !== 'string' ||
    typeof data['email_verified'] !== 'boolean' ||
    !(
      data['birthday'] === null ||
      (typeof data['birthday'] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data['birthday']))
    )
  ) {
    throw new Error('Resposta de sessão inválida.');
  }
  return {
    id: data['id'] as number,
    name: data['name'],
    username: data['username'],
    email: data['email'],
    email_verified: data['email_verified'],
    birthday: data['birthday'],
  };
}
export function safeReturnUrl(value: string | null): string {
  if (value === '/auth/email-verification' || value === '/auth/email-verification?result=ready') return value;
  // Reject control characters intentionally: browsers can normalize them into unsafe destinations.
  // eslint-disable-next-line no-control-regex
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value))
    return '/account';
  try {
    const url = new URL(value, 'https://naturally.invalid');
    if (
      url.origin !== 'https://naturally.invalid' ||
      url.pathname.startsWith('/auth') ||
      url.pathname.startsWith('/api')
    )
      return '/account';
    return url.pathname + url.search + url.hash;
  } catch {
    return '/account';
  }
}
