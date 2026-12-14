import type { components } from '../../../generated/identity';

export type Provider = 'google' | 'facebook' | 'x';
export type OAuthPurpose = 'login' | 'link' | 'confirm' | 'restore';
export type PendingRegistration = components['schemas']['SocialRegistrationPending']['data'];
export type SocialRegistrationInput = components['schemas']['SocialRegistrationInput'];
export type PhoneInput = components['schemas']['PhoneContactInput'];
export type PhonePatch = components['schemas']['PhoneContactPatch'];
export type Phone = components['schemas']['PhoneContact'];
export type SessionPage = components['schemas']['SessionPage'];
export type SocialAccountPage = components['schemas']['SocialAccountPage'];
export type ProfilePatch = components['schemas']['ProfilePatch'];
export type PasswordChange = components['schemas']['PasswordChange'];
export type ResetInput = components['schemas']['Reset'];

export const PROVIDERS: Readonly<Record<Provider, string>> = {
  google: 'Google',
  facebook: 'Facebook',
  x: 'X',
};
export function isProvider(value: unknown): value is Provider {
  return value === 'google' || value === 'facebook' || value === 'x';
}
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Resposta inválida do servidor.');
  return value as Record<string, unknown>;
}
export function dataOf(value: unknown): Record<string, unknown> {
  return record(record(value)['data']);
}
export function parsePending(value: unknown): PendingRegistration {
  const data = dataOf(value);
  if (
    !isProvider(data['provider']) ||
    !(data['email'] === null || typeof data['email'] === 'string') ||
    typeof data['email_verified'] !== 'boolean'
  )
    throw new Error('Cadastro pendente inválido.');
  return { provider: data['provider'], email: data['email'], email_verified: data['email_verified'] };
}
export function parseAuthorization(value: unknown): string {
  const data = dataOf(value);
  if (typeof data['authorization_url'] !== 'string') throw new Error('Autorização inválida.');
  return data['authorization_url'];
}
function integer(value: unknown, minimum: number): value is number {
  return Number.isSafeInteger(value) && Number(value) >= minimum;
}
function timestamp(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}
function parsePage<T>(value: unknown, parse: (item: unknown) => T): { data: T[]; meta: SessionPage['meta'] } {
  const envelope = record(value),
    meta = record(envelope['meta']);
  if (
    !Array.isArray(envelope['data']) ||
    !integer(meta['current_page'], 1) ||
    !integer(meta['per_page'], 1) ||
    !integer(meta['total'], 0)
  )
    throw new Error('Paginação inválida.');
  return {
    data: envelope['data'].map(parse),
    meta: { current_page: meta['current_page'], per_page: meta['per_page'], total: meta['total'] },
  };
}
export function parseSessions(value: unknown): SessionPage {
  return parsePage(value, (item) => {
    const entry = record(item);
    if (
      typeof entry['reference'] !== 'string' ||
      !/^[a-f0-9]{64}$/.test(entry['reference']) ||
      !timestamp(entry['last_seen_at']) ||
      typeof entry['current'] !== 'boolean'
    )
      throw new Error('Sessão inválida.');
    return { reference: entry['reference'], last_seen_at: entry['last_seen_at'], current: entry['current'] };
  });
}
export function parseSocialAccounts(value: unknown): SocialAccountPage {
  return parsePage(value, (item) => {
    const entry = record(item);
    if (
      !integer(entry['id'], 1) ||
      !isProvider(entry['provider']) ||
      !(entry['linked_at'] === null || timestamp(entry['linked_at']))
    )
      throw new Error('Vínculo inválido.');
    return { id: entry['id'], provider: entry['provider'], linked_at: entry['linked_at'] };
  });
}
export function parsePhone(value: unknown): Phone {
  const entry = record(value);
  if (
    !integer(entry['id'], 1) ||
    typeof entry['label'] !== 'string' ||
    typeof entry['country_code'] !== 'string' ||
    typeof entry['number'] !== 'string' ||
    typeof entry['main'] !== 'boolean'
  )
    throw new Error('Telefone inválido.');
  return {
    id: entry['id'],
    label: entry['label'],
    country_code: entry['country_code'],
    number: entry['number'],
    main: entry['main'],
  };
}
export function parsePhones(value: unknown): Phone[] {
  const data = record(value)['data'];
  if (!Array.isArray(data) || data.length > 2) throw new Error('Contatos inválidos.');
  return data.map(parsePhone);
}

/** Read once into memory, then remove the proof from navigation history before API calls. */
export function consumeProofFragment(
  location: Pick<Location, 'hash' | 'pathname' | 'search'>,
  history: Pick<History, 'replaceState'>,
): { email: string; token: string } {
  const values = new URLSearchParams(location.hash.slice(1));
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  return { email: values.get('email') ?? '', token: values.get('token') ?? '' };
}
