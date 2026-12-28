import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { IdentityAccountApi } from '../app/features/identity/data-access/identity-account-api';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';
import {
  consumeProofFragment,
  dataOf,
  isProvider,
  parseAuthorization,
  parsePending,
  parsePhone,
  parsePhones,
  parseSessions,
  parseSocialAccounts,
  record,
} from '../app/features/identity/domain/identity-contracts';

const meta = { current_page: 1, per_page: 20, total: 1 };
const phone = { id: 1, label: 'Celular', country_code: 'BR', number: '+5511999990001', main: true };
const session = { reference: 'a'.repeat(64), last_seen_at: '2026-12-10T12:00:00Z', current: true };
const social = { id: 1, provider: 'google' as const, linked_at: null };

describe('extended identity contract boundaries', () => {
  it.each(['not-a-date', '2026-13-40T00:00:00Z', '2026-01-01'])(
    'rejects malformed dates before rendering account details: %s',
    (date) => {
      expect(() => parseSessions({ data: [{ ...session, last_seen_at: date }], meta })).toThrow();
      expect(() => parseSocialAccounts({ data: [{ ...social, linked_at: date }], meta })).toThrow();
    },
  );
  it('recognizes only providers in the contract', () => {
    expect(['google', 'facebook', 'x'].every(isProvider)).toBe(true);
    expect(isProvider('twitter')).toBe(false);
  });
  it.each([null, [], 'text', 7])('rejects non-object envelopes %j', (value) =>
    expect(() => record(value)).toThrow(),
  );
  it('reads valid envelopes and rejects malformed authorization', () => {
    expect(dataOf({ data: { id: 1 } })).toEqual({ id: 1 });
    expect(parseAuthorization({ data: { authorization_url: 'https://accounts.google.com' } })).toBe(
      'https://accounts.google.com',
    );
    expect(() => parseAuthorization({ data: {} })).toThrow();
  });
  it.each([
    { provider: 'other', email: null, email_verified: true },
    { provider: 'x', email: 1, email_verified: true },
    { provider: 'x', email: null, email_verified: 1 },
  ])('rejects malformed pending registration %j', (data) => expect(() => parsePending({ data })).toThrow());
  it('preserves verified and missing email states', () => {
    expect(parsePending({ data: { provider: 'x', email: null, email_verified: false } }).email).toBeNull();
    expect(
      parsePending({ data: { provider: 'google', email: 'ana@example.test', email_verified: true } })
        .email_verified,
    ).toBe(true);
  });
  it('parses private pagination and strips unknown attributes', () => {
    expect(parseSessions({ data: [{ ...session, secret: 'ignored' }], meta })).toEqual({
      data: [session],
      meta,
    });
    expect(parseSocialAccounts({ data: [social], meta }).data).toEqual([social]);
    expect(
      parseSocialAccounts({ data: [{ ...social, linked_at: '2026-01-01T00:00:00Z' }], meta }).data[0]
        .linked_at,
    ).not.toBeNull();
  });
  it.each([
    { data: null, meta },
    { data: [], meta: { ...meta, current_page: 0 } },
    { data: [], meta: { ...meta, per_page: '20' } },
    { data: [], meta: { ...meta, total: -1 } },
    { data: [{ ...session, reference: 'token' }], meta },
    { data: [{ ...session, last_seen_at: null }], meta },
    { data: [{ ...session, current: 1 }], meta },
  ])('rejects malformed session page %j', (value) => expect(() => parseSessions(value)).toThrow());
  it.each([
    { ...social, id: 0 },
    { ...social, provider: 'twitter' },
    { ...social, linked_at: false },
  ])('rejects invalid social account %j', (value) =>
    expect(() => parseSocialAccounts({ data: [value], meta })).toThrow(),
  );
  it('parses private contacts', () => {
    expect(parsePhone(phone)).toEqual(phone);
    expect(parsePhones({ data: [phone] })).toEqual([phone]);
    expect(parsePhones({ data: [] })).toEqual([]);
  });
  it.each([
    null,
    { ...phone, id: 0 },
    ...['label', 'country_code', 'number', 'main'].map((key) => ({ ...phone, [key]: undefined })),
  ])('rejects malformed phone %j', (value) => expect(() => parsePhone(value)).toThrow());
  it('rejects oversized or malformed phone collections', () => {
    expect(() => parsePhones({ data: {} })).toThrow();
    expect(() => parsePhones({ data: [phone, phone, phone] })).toThrow();
  });
  it('consumes a proof once into memory and removes the fragment before calls', () => {
    const replaceState = vi.fn();
    const result = consumeProofFragment(
      { hash: '#email=ana%40example.test&token=proof', pathname: '/auth/reset-password', search: '?lang=pt' },
      { replaceState },
    );
    expect(result).toEqual({ email: 'ana@example.test', token: 'proof' });
    expect(replaceState).toHaveBeenCalledWith(null, '', '/auth/reset-password?lang=pt');
    replaceState.mockClear();
    expect(consumeProofFragment({ hash: '', pathname: '/', search: '' }, { replaceState })).toEqual({
      email: '',
      token: '',
    });
    expect(replaceState).not.toHaveBeenCalled();
  });
});

describe('IdentityAccountApi', () => {
  let api: IdentityAccountApi, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RUNTIME_CONFIG, useValue: { apiBasePath: '/api/v1' } },
      ],
    });
    api = TestBed.inject(IdentityAccountApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it.each([
    ['login', '/auth/social/google/authorization'],
    ['link', '/users/me/social-accounts/google/authorization'],
    ['confirm', '/auth/social/google/confirmation'],
    ['restore', '/auth/social/google/restoration'],
  ] as const)('starts %s with CSRF and empty JSON', async (purpose, path) => {
    const result = api.authorization('google', purpose);
    http.expectOne('/api/v1/auth/csrf-cookie').flush(null);
    await Promise.resolve();
    const request = http.expectOne('/api/v1' + path);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({ data: { authorization_url: 'https://accounts.google.com' } });
    expect(await result).toBe('https://accounts.google.com');
  });
  it('reads typed session, social, phone and pending responses', async () => {
    const sessions = api.sessions(2);
    http.expectOne('/api/v1/auth/sessions?page=2&per_page=20').flush({ data: [session], meta });
    await sessions;
    const socials = api.socialAccounts();
    http.expectOne('/api/v1/users/me/social-accounts?page=1&per_page=20').flush({ data: [social], meta });
    await socials;
    const phones = api.phones();
    http.expectOne('/api/v1/users/me/phones').flush({ data: [phone] });
    expect(await phones).toEqual([phone]);
    const pending = api.pending();
    http
      .expectOne('/api/v1/auth/social/registration')
      .flush({ data: { provider: 'x', email: null, email_verified: false } });
    await pending;
  });
  it('uses the documented methods and payloads for account writes', async () => {
    const password = { password: 'synthetic test phrase', password_confirmation: 'synthetic test phrase' };
    const cases: [() => Promise<unknown>, string, string, unknown][] = [
      [
        () => api.completeRegistration({ name: 'Ana', username: 'ana01', email: 'ana@example.test' }),
        'POST',
        '/auth/social/registration',
        { name: 'Ana', username: 'ana01', email: 'ana@example.test' },
      ],
      [() => api.cancelRegistration(), 'DELETE', '/auth/social/registration', {}],
      [
        () => api.requestMailbox('ana@example.test'),
        'POST',
        '/auth/social/registration/email',
        { email: 'ana@example.test' },
      ],
      [() => api.resendVerification(), 'POST', '/auth/email/verification-notification', {}],
      [() => api.confirmVerification(), 'POST', '/auth/email/verify', {}],
      [() => api.confirmPassword('synthetic'), 'POST', '/auth/password/confirm', { password: 'synthetic' }],
      [() => api.changePassword(password), 'PUT', '/auth/password', password],
      [() => api.changePassword(password, true), 'POST', '/auth/password', password],
      [() => api.changeEmail('ana@example.test'), 'PUT', '/users/me/email', { email: 'ana@example.test' }],
      [() => api.changeProfile({ name: 'Ana' }), 'PATCH', '/users/me', { name: 'Ana' }],
      [() => api.deleteAccount(), 'DELETE', '/users/me', {}],
      [() => api.revokeSession('a'.repeat(64)), 'DELETE', '/auth/sessions/' + 'a'.repeat(64), {}],
      [() => api.revokeOtherSessions(), 'DELETE', '/auth/sessions/others', {}],
      [() => api.unlinkSocial(1), 'DELETE', '/users/me/social-accounts/1', {}],
      [() => api.addPhone(phone), 'POST', '/users/me/phones', phone],
      [() => api.updatePhone(1, { main: true }), 'PATCH', '/users/me/phones/1', { main: true }],
      [() => api.deletePhone(1), 'DELETE', '/users/me/phones/1', {}],
    ];
    for (const [action, method, path, body] of cases) {
      const result = action();
      const request = http.expectOne('/api/v1' + path);
      expect(request.request.method).toBe(method);
      expect(request.request.body).toEqual(body);
      expect(request.request.headers.get('Content-Type')).toBe('application/json');
      request.flush(null);
      await result;
    }
  });
  it.each([false, true])('prepares guest proofs for restoration=%s', async (restoring) => {
    const recovery = api.requestRecovery('ana@example.test', restoring);
    http.expectOne('/api/v1/auth/csrf-cookie').flush(null);
    await Promise.resolve();
    http.expectOne('/api/v1/auth/' + (restoring ? 'account/restoration' : 'password/recovery')).flush(null);
    await recovery;
    const reset = api.resetPassword(
      {
        email: 'ana@example.test',
        token: 'a'.repeat(64),
        password: 'synthetic test phrase',
        password_confirmation: 'synthetic test phrase',
      },
      restoring,
    );
    http.expectOne('/api/v1/auth/csrf-cookie').flush(null);
    await Promise.resolve();
    http.expectOne('/api/v1/auth/' + (restoring ? 'account/restore' : 'password/reset')).flush(null);
    await reset;
  });
  it('verifies mailbox proof and never repeats a failed write', async () => {
    const verify = api.verifyMailbox('a'.repeat(64));
    http.expectOne('/api/v1/auth/csrf-cookie').flush(null);
    await Promise.resolve();
    http.expectOne('/api/v1/auth/social/registration/email/verify').flush(null);
    await verify;
    const action = api.deleteAccount();
    const assertion = expect(action).rejects.toMatchObject({ status: 419 });
    http.expectOne('/api/v1/users/me').flush({}, { status: 419, statusText: 'Expired' });
    await Promise.resolve();
    http.expectOne('/api/v1/auth/csrf-cookie').flush({}, { status: 503, statusText: 'Unavailable' });
    await assertion;
    http.expectNone('/api/v1/users/me');
    const failed = api.deleteAccount();
    const rejected = expect(failed).rejects.toMatchObject({ status: 423 });
    http.expectOne('/api/v1/users/me').flush({}, { status: 423, statusText: 'Locked' });
    await rejected;
  });
});
