import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { loadRuntimeConfig, parseRuntimeConfig } from '../app/core/runtime-config';
import { toApiProblem } from '../app/core/api-problem';
import { parseAccount, safeReturnUrl } from '../app/features/identity/domain/account';

const config = { apiBasePath: '/api/v1', version: 'test', socialProviders: ['google'] };
const account = {
  id: 1,
  name: 'Ana',
  username: 'anacozinha',
  email: 'ana@example.test',
  email_verified: false,
  birthday: null,
};
afterEach(() => vi.unstubAllGlobals());
describe('runtime configuration', () => {
  it('accepts immutable public configuration only', () => {
    const parsed = parseRuntimeConfig(config);
    expect(Object.isFrozen(parsed)).toBe(true);
    expect(Object.isFrozen(parsed.socialProviders)).toBe(true);
    expect(parsed.emailVerificationIntent).toBeUndefined();
    expect(parsed.recipesOnly).toBeUndefined();
    expect(parseRuntimeConfig({ ...config, recipesOnly: true }).recipesOnly).toBe(true);
    expect(parseRuntimeConfig({ ...config, emailVerificationIntent: true }).emailVerificationIntent).toBe(
      true,
    );
  });
  it.each([
    null,
    1,
    {},
    { ...config, apiBasePath: 'https://external.test' },
    { ...config, version: '' },
    { ...config, version: 1 },
    { ...config, emailVerificationIntent: 'true' },
    { ...config, recipesOnly: 'false' },
    { ...config, socialProviders: 'google' },
    { ...config, socialProviders: ['unknown'] },
    { ...config, socialProviders: [['google']] },
    { ...config, socialProviders: ['x', 'x'] },
    { ...config, secret: 'unexpected' },
  ])('rejects invalid configuration %j', (input) => expect(() => parseRuntimeConfig(input)).toThrow());
  it('loads without caching and rejects an unavailable resource', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => config })
      .mockResolvedValueOnce({ ok: false });
    vi.stubGlobal('fetch', fetcher);
    expect(await loadRuntimeConfig()).toEqual(config);
    expect(fetcher).toHaveBeenCalledWith('/runtime-config.json', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    await expect(loadRuntimeConfig()).rejects.toThrow('indisponível');
  });
});
describe('transport boundaries', () => {
  it('projects account data without transporting unknown properties', () => {
    expect(parseAccount({ data: { ...account, unexpected: 'ignored' } })).toEqual(account);
    expect(parseAccount({ data: { ...account, birthday: '2000-01-02' } }).birthday).toBe('2000-01-02');
  });
  it.each([
    null,
    1,
    {},
    { data: null },
    { data: 3 },
    ...Object.keys(account).map((key) => ({ data: { ...account, [key]: undefined } })),
    { data: { ...account, id: 0 } },
    { data: { ...account, birthday: 'yesterday' } },
  ])('rejects malformed account %j', (input) => expect(() => parseAccount(input)).toThrow());
  it.each([
    null,
    '',
    'https://evil.test',
    '//evil.test',
    '/\\evil.test',
    '/ path',
    '/auth/login',
    '/api/v1/auth/me',
  ])('rejects unsafe or looping return path %s', (input) => expect(safeReturnUrl(input)).toBe('/account'));
  it('preserves a local destination and query', () =>
    expect(safeReturnUrl('/recipes?q=sopa#preparo')).toBe('/recipes?q=sopa#preparo'));
  it.each([0, 400, 401, 403, 404, 409, 413, 415, 419, 422, 423, 429, 503, 500])(
    'maps HTTP %s to safe actionable text',
    (status) => {
      const result = toApiProblem(
        new HttpErrorResponse({
          status,
          error: {
            title: 'DO NOT DISPLAY',
            errors: { email: ['Invalid'], invalid: [1] },
            correlation_id: 'a'.repeat(32),
          },
        }),
      );
      expect(result.message).not.toContain('DO NOT DISPLAY');
      expect(result.fields).toEqual({ email: ['Invalid'] });
      expect(result.correlationId).toBe('a'.repeat(32));
    },
  );
  it('handles non-HTTP failures, non-object payloads and invalid references', () => {
    expect(toApiProblem(new Error()).status).toBe(500);
    expect(toApiProblem(new HttpErrorResponse({ status: 500, error: '<html>' })).fields).toEqual({});
    expect(
      toApiProblem(new HttpErrorResponse({ status: 500, error: { correlation_id: 'secret' } })).correlationId,
    ).toBeUndefined();
  });
  it('parses seconds and dates in Retry-After and ignores invalid values', () => {
    const parse = (value: string) =>
      toApiProblem(new HttpErrorResponse({ status: 429, headers: new HttpHeaders({ 'Retry-After': value }) }))
        .retryAfterSeconds;
    expect(parse('15')).toBe(15);
    expect(parse(new Date(Date.now() + 60000).toUTCString())).toBeGreaterThan(58);
    expect(parse('invalid')).toBeUndefined();
    expect(parse('Wed, 01 Jan 2020 00:00:00 GMT')).toBe(0);
  });
});
