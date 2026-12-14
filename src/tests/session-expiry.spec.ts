import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, throwError } from 'rxjs';
import { sessionExpiryInterceptor } from '../app/features/identity/application/session-expiry.interceptor';
import { SessionStore } from '../app/features/identity/application/session-store';

describe('expired session reconciliation', () => {
  const restore = vi.fn();
  beforeEach(() => {
    restore.mockReset().mockResolvedValue({ status: 'guest' });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sessionExpiryInterceptor])),
        provideHttpClientTesting(),
        { provide: SessionStore, useValue: { restore } },
      ],
    });
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('consults the authoritative session after401 and returns the original error without replay', async () => {
    const result = firstValueFrom(TestBed.inject(HttpClient).post('/api/v1/recipes', {})).catch(
      (error) => error,
    );
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/recipes')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect((await result).status).toBe(401);
    expect(restore).toHaveBeenCalledOnce();
    TestBed.inject(HttpTestingController).expectNone('/api/v1/recipes');
  });
  it.each(['/api/v1/auth/me', '/api/v1/auth/me?query=1', '/runtime-config.json'])(
    'never recursively handles session reads or nonAPI calls: %s',
    async (url) => {
      const result = firstValueFrom(TestBed.inject(HttpClient).get(url)).catch((error) => error);
      TestBed.inject(HttpTestingController)
        .expectOne(url)
        .flush({}, { status: 401, statusText: 'Unauthorized' });
      expect((await result).status).toBe(401);
      expect(restore).not.toHaveBeenCalled();
    },
  );
  it.each([419, 422, 503])('preserves HTTP%s without classifying it as session expiry', async (status) => {
    const result = firstValueFrom(TestBed.inject(HttpClient).post('/api/v1/recipes', {})).catch(
      (error) => error,
    );
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/recipes')
      .flush({}, { status, statusText: 'Error' });
    expect((await result).status).toBe(status);
    expect(restore).not.toHaveBeenCalled();
  });
  it('preserves an unknown transport error without making an authentication claim', async () => {
    const error = new Error('transport');
    const { HttpRequest } = await import('@angular/common/http');
    const result = TestBed.runInInjectionContext(() =>
      firstValueFrom(
        sessionExpiryInterceptor(new HttpRequest('GET', '/api/v1/recipes'), () => throwError(() => error)),
      ),
    ).catch((value) => value);
    expect(await result).toBe(error);
    expect(restore).not.toHaveBeenCalled();
  });
  it('passes successful responses through unchanged', async () => {
    const result = firstValueFrom(TestBed.inject(HttpClient).get('/api/v1/recipes'));
    TestBed.inject(HttpTestingController).expectOne('/api/v1/recipes').flush({ data: [] });
    expect(await result).toEqual({ data: [] });
    expect(restore).not.toHaveBeenCalled();
  });
});
