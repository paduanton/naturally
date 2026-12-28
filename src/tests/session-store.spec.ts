import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject } from 'rxjs';
import { SessionStore } from '../app/features/identity/application/session-store';
import { IdentityApi } from '../app/features/identity/data-access/identity-api';
import { SessionEvents } from '../app/features/identity/application/session-events';
import { sessionGuard } from '../app/features/identity/application/session-guard';
import { Router, RouterStateSnapshot, ActivatedRouteSnapshot, provideRouter } from '@angular/router';
const account = {
  id: 1,
  name: 'Ana',
  username: 'ana01',
  email: 'ana@example.test',
  birthday: null,
  email_verified: false,
};
describe('session lifecycle', () => {
  let api: {
    me: ReturnType<typeof vi.fn>;
    csrf: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
    register: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let events: { changes: Subject<void>; publish: ReturnType<typeof vi.fn> };
  let store: SessionStore;
  beforeEach(() => {
    api = {
      me: vi.fn().mockResolvedValue(account),
      csrf: vi.fn().mockResolvedValue(undefined),
      login: vi.fn().mockResolvedValue(undefined),
      register: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(undefined),
    };
    events = { changes: new Subject(), publish: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: IdentityApi, useValue: api },
        { provide: SessionEvents, useValue: events },
      ],
    });
    store = TestBed.inject(SessionStore);
  });
  it('signals confirmed changes to other tabs without broadcasting reads or credentials', async () => {
    await store.refresh();
    expect(events.publish).not.toHaveBeenCalled();
    api.me.mockRejectedValueOnce(new HttpErrorResponse({ status: 401 }));
    await store.refresh({ notifyTabs: true });
    expect(store.account()).toBeNull();
    expect(events.publish).toHaveBeenCalledWith();
    events.changes.next();
    await store.restore();
    expect(events.publish).toHaveBeenCalledOnce();
  });
  it('restores exclusively from me and deduplicates concurrent reads', async () => {
    expect(store.state().status).toBe('initializing');
    expect(store.account()).toBeNull();
    const first = store.restore(),
      second = store.restore();
    expect(first).toBe(second);
    await first;
    expect(api.me).toHaveBeenCalledTimes(1);
    expect(store.account()).toEqual(account);
    await store.restore();
    expect(api.me).toHaveBeenCalledTimes(2);
  });
  it.each([
    [401, 'guest'],
    [503, 'unavailable'],
    [0, 'unavailable'],
  ])('distinguishes HTTP %i as %s', async (status, expected) => {
    api.me.mockRejectedValue(new HttpErrorResponse({ status: Number(status) }));
    await store.restore();
    expect(store.state().status).toBe(expected);
    expect(store.account()).toBeNull();
  });
  it('treats malformed responses as unavailable', async () => {
    api.me.mockRejectedValue(new Error('malformed'));
    expect((await store.restore()).status).toBe('unavailable');
  });
  it('prepares CSRF, logs in, restores and notifies other tabs', async () => {
    await store.login('ana01', 'synthetic test input');
    expect(api.csrf).toHaveBeenCalledOnce();
    expect(api.login).toHaveBeenCalledWith('ana01', 'synthetic test input');
    expect(api.me).toHaveBeenCalledOnce();
    expect(events.publish).toHaveBeenCalledOnce();
    expect(api.csrf.mock.invocationCallOrder[0]).toBeLessThan(api.login.mock.invocationCallOrder[0]);
    expect(store.account()).toEqual(account);
  });
  it('does not manufacture a user on failed login or failed session lookup', async () => {
    api.login.mockRejectedValueOnce(new HttpErrorResponse({ status: 422 }));
    await expect(store.login('ana01', 'bad')).rejects.toMatchObject({ status: 422 });
    expect(api.me).not.toHaveBeenCalled();
    api.me.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    expect((await store.login('ana01', 'valid')).status).toBe('unavailable');
  });
  it('registers and rereads the authoritative account', async () => {
    const input = {
      name: 'Ana',
      username: 'ana01',
      email: 'ana@example.test',
      password: 'synthetic test input',
      password_confirmation: 'synthetic test input',
    };
    await store.register(input);
    expect(api.register).toHaveBeenCalledWith(input);
    expect(store.account()).toEqual(account);
  });
  it('clears data only after confirmed logout; expired session also clears it', async () => {
    await store.restore();
    api.logout.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await expect(store.logout()).rejects.toMatchObject({ status: 503 });
    expect(store.account()).toEqual(account);
    api.logout.mockRejectedValueOnce(new HttpErrorResponse({ status: 401 }));
    await store.logout();
    expect(store.state().status).toBe('guest');
    await store.logout();
    expect(events.publish).toHaveBeenCalledTimes(2);
  });
  it('propagates non-HTTP logout errors', async () => {
    api.logout.mockRejectedValue(new Error('network'));
    await expect(store.logout()).rejects.toThrow();
  });
  it('does not resurrect an account from a stale lookup after logout', async () => {
    let resolve!: (value: typeof account) => void;
    api.me.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const pending = store.restore();
    await store.logout();
    resolve(account);
    await pending;
    expect(store.state().status).toBe('guest');
  });
  it('a forced refresh supersedes a lookup started before an external authentication change', async () => {
    let finish!: (value: typeof account) => void;
    api.me.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const stale = store.restore();
    api.me.mockResolvedValueOnce({ ...account, id: 2, name: 'Outra conta' });
    await store.refresh();
    finish(account);
    await stale;
    expect(store.account()?.id).toBe(2);
  });
  it('revalidates on another tab notification without broadcasting in a loop', async () => {
    events.changes.next();
    await store.restore();
    expect(api.me).toHaveBeenCalledOnce();
    expect(events.publish).not.toHaveBeenCalled();
  });
  it('guards allow authenticated navigation and preserve a private destination for guests', async () => {
    const state = { url: '/account' } as RouterStateSnapshot;
    const route = {} as ActivatedRouteSnapshot;
    expect(await TestBed.runInInjectionContext(() => sessionGuard(route, state))).toBe(true);
    TestBed.inject(Router).navigated = true;
    api.me.mockRejectedValueOnce(new HttpErrorResponse({ status: 401 }));
    const result = await TestBed.runInInjectionContext(() => sessionGuard(route, state));
    expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['createUrlTree']>)).toBe(
      '/auth/login?returnUrl=%2Faccount',
    );
  });
  it('uses the completed bootstrap read on a private deep link even during an outage', async () => {
    api.me.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await store.restore();
    const result = await TestBed.runInInjectionContext(() =>
      sessionGuard({} as ActivatedRouteSnapshot, { url: '/favorites' } as RouterStateSnapshot),
    );
    expect(api.me).toHaveBeenCalledOnce();
    expect(store.state().status).toBe('unavailable');
    expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['createUrlTree']>)).toBe(
      '/auth/login?returnUrl=%2Ffavorites',
    );
  });
});

describe('cross-tab signals', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });
  it('sends no credentials, ignores unknown events and closes the channel', () => {
    const channel = {
      onmessage: null as ((event: { data: unknown }) => void) | null,
      postMessage: vi.fn(),
      close: vi.fn(),
    };
    vi.stubGlobal('BroadcastChannel', function () {
      return channel;
    });
    const events = TestBed.inject(SessionEvents);
    const listener = vi.fn();
    events.changes.subscribe(listener);
    channel.onmessage?.({ data: 'untrusted' });
    expect(listener).not.toHaveBeenCalled();
    channel.onmessage?.({ data: 'changed' });
    expect(listener).toHaveBeenCalledOnce();
    events.publish();
    expect(channel.postMessage).toHaveBeenCalledWith('changed');
    TestBed.resetTestingModule();
    expect(channel.close).toHaveBeenCalledOnce();
  });
  it('works without BroadcastChannel support', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    expect(() => TestBed.inject(SessionEvents).publish()).not.toThrow();
  });
});
