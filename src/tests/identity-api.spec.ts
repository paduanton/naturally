import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXsrfConfiguration } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { IdentityApi } from '../app/features/identity/data-access/identity-api';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';
describe('IdentityApi', () => {
  let api: IdentityApi, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' })),
        provideHttpClientTesting(),
        { provide: RUNTIME_CONFIG, useValue: { apiBasePath: '/api/v1' } },
      ],
    });
    api = TestBed.inject(IdentityApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('uses relative csrf bootstrap and parses current account', async () => {
    const csrf = api.csrf();
    http.expectOne('/api/v1/auth/csrf-cookie').flush(null, { status: 204, statusText: 'No Content' });
    await csrf;
    const me = api.me();
    const account = {
      id: 1,
      name: 'Ana',
      username: 'ana01',
      email: 'ana@example.test',
      birthday: null,
      email_verified: false,
    };
    http.expectOne('/api/v1/auth/me').flush({ data: account });
    expect(await me).toEqual(account);
  });
  it('writes JSON and uses the framework XSRF cookie/header pairing', async () => {
    document.cookie = 'XSRF-TOKEN=csrf%20test; Path=/';
    const login = api.login('ana01', 'synthetic test input');
    const request = http.expectOne('/api/v1/auth/login');
    expect(request.request.headers.get('Content-Type')).toBe('application/json');
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('csrf test');
    expect(request.request.body).toEqual({ login: 'ana01', password: 'synthetic test input' });
    request.flush(null);
    await login;
    const logout = api.logout();
    const out = http.expectOne('/api/v1/auth/logout');
    expect(out.request.body).toEqual({});
    out.flush(null);
    await logout;
  });
  it('registers the supplied contract payload', async () => {
    const input = {
      name: 'Ana',
      username: 'ana01',
      email: 'ana@example.test',
      password: 'synthetic test input',
      password_confirmation: 'synthetic test input',
    };
    const result = api.register(input);
    const req = http.expectOne('/api/v1/auth/register');
    expect(req.request.body).toEqual(input);
    req.flush({ data: { id: 1 } }, { status: 201, statusText: 'Created' });
    await result;
  });
  it.each([true, false])(
    'renews CSRF without replay even if renewal succeeds=%s',
    async (renewalSucceeds) => {
      const login = api.login('ana01', 'synthetic');
      const rejected = expect(login).rejects.toMatchObject({ status: 419 });
      http.expectOne('/api/v1/auth/login').flush({}, { status: 419, statusText: 'Expired' });
      await Promise.resolve();
      http
        .expectOne('/api/v1/auth/csrf-cookie')
        .flush(null, { status: renewalSucceeds ? 204 : 503, statusText: 'Result' });
      await rejected;
      http.expectNone('/api/v1/auth/login');
    },
  );
  it('does not retry validation failures', async () => {
    const login = api.login('ana01', 'synthetic');
    const rejected = expect(login).rejects.toMatchObject({ status: 422 });
    http.expectOne('/api/v1/auth/login').flush({}, { status: 422, statusText: 'Validation' });
    await rejected;
  });
});
