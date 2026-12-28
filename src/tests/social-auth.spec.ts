import { TestBed } from '@angular/core/testing';
import {
  SocialAuthService,
  SOCIAL_WINDOW,
  notifyOpener,
  validateAuthorizationUrl,
} from '../app/features/identity/application/social-auth';
import { IdentityAccountApi } from '../app/features/identity/data-access/identity-account-api';
import { SessionStore } from '../app/features/identity/application/session-store';
import { SessionEvents } from '../app/features/identity/application/session-events';
import { OAuthFailure } from '../app/features/identity/domain/oauth-failure';

describe('browser OAuth outcomes', () => {
  it('allows only fixed public error codes and never interprets a hint as success', () => {
    expect(OAuthFailure.fromSearch('?returnUrl=/account')).toBeNull();
    for (const code of [
      'cancelled',
      'invalid',
      'conflict',
      'reauthentication-required',
      'rate-limited',
      'unavailable',
    ]) {
      expect(OAuthFailure.fromSearch('?result=' + code)?.code).toBe(code);
    }
    for (const query of [
      '?result=cancelled&result=conflict',
      '?result=success',
      '?result=constructor',
      '?result=',
    ]) {
      expect(OAuthFailure.fromSearch(query)?.code).toBe('invalid');
    }
    expect(new OAuthFailure({}).code).toBe('invalid');
  });
});

describe('OAuth destination validation', () => {
  it.each([
    ['google', 'https://accounts.google.com/o/oauth2/v2/auth'],
    ['facebook', 'https://www.facebook.com/dialog/oauth'],
    ['x', 'https://x.com/i/oauth2/authorize'],
    ['x', 'https://twitter.com/i/oauth2/authorize'],
  ] as const)('accepts expected %s HTTPS origin', (provider, value) =>
    expect(validateAuthorizationUrl(value, provider).toString()).toBe(value),
  );
  it.each([
    'http://accounts.google.com',
    'https://accounts.google.com.evil.test',
    'https://user:secret@accounts.google.com',
    'https://accounts.google.com:8443',
    'javascript:alert(1)',
    'not-a-url',
  ])('rejects unsafe destination %s', (value) =>
    expect(() => validateAuthorizationUrl(value, 'google')).toThrow(),
  );
});

describe('social popup lifecycle', () => {
  let service: SocialAuthService;
  let popup: {
    closed: boolean;
    close: ReturnType<typeof vi.fn>;
    postMessage: ReturnType<typeof vi.fn>;
    location: { replace: ReturnType<typeof vi.fn> };
  };
  let browser: {
    open: ReturnType<typeof vi.fn>;
    location: { origin: string; assign: ReturnType<typeof vi.fn> };
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };
  let api: { authorization: ReturnType<typeof vi.fn>; pending: ReturnType<typeof vi.fn> };
  let session: {
    refresh: ReturnType<typeof vi.fn>;
    restore: ReturnType<typeof vi.fn>;
    account: ReturnType<typeof vi.fn>;
  };
  let publish: ReturnType<typeof vi.fn>;
  let listener: ((event: MessageEvent<unknown>) => void) | undefined;
  beforeEach(() => {
    vi.useFakeTimers();
    popup = { closed: false, close: vi.fn(), postMessage: vi.fn(), location: { replace: vi.fn() } };
    browser = {
      open: vi.fn().mockReturnValue(popup),
      location: { origin: 'https://naturally.example', assign: vi.fn() },
      addEventListener: vi.fn((_name, fn) => {
        listener = fn;
      }),
      removeEventListener: vi.fn(),
    };
    api = {
      authorization: vi.fn().mockResolvedValue('https://accounts.google.com/o/oauth2/v2/auth'),
      pending: vi
        .fn()
        .mockResolvedValue({ provider: 'google', email: 'ana@example.test', email_verified: true }),
    };
    session = {
      refresh: vi.fn().mockResolvedValue({ status: 'authenticated' }),
      account: vi.fn().mockReturnValue({ id: 1 }),
      restore: vi.fn().mockResolvedValue({ status: 'authenticated', account: { id: 1 } }),
    };
    publish = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: SOCIAL_WINDOW, useValue: browser },
        { provide: IdentityAccountApi, useValue: api },
        { provide: SessionStore, useValue: session },
        { provide: SessionEvents, useValue: { publish } },
      ],
    });
    service = TestBed.inject(SocialAuthService);
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });
  const complete = (overrides: Record<string, unknown> = {}) =>
    listener?.({
      origin: 'https://naturally.example',
      source: popup,
      data: { type: 'naturally:oauth:complete' },
      ...overrides,
    } as unknown as MessageEvent<unknown>);
  it('opens synchronously, validates destination and rereads server session on authenticated completion', async () => {
    const result = service.start('google');
    expect(browser.open).toHaveBeenCalledOnce();
    expect(service.busy()).toBe(true);
    await Promise.resolve();
    expect(popup.location.replace).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/v2/auth');
    complete();
    expect(await result).toEqual({ status: 'authenticated' });
    expect(session.refresh).toHaveBeenCalledOnce();
    expect(publish).toHaveBeenCalledOnce();
    expect(service.busy()).toBe(false);
    expect(popup.postMessage).toHaveBeenCalledWith(
      { type: 'naturally:oauth:ack' },
      'https://naturally.example',
    );
    expect(popup.close).toHaveBeenCalled();
  });
  it('ignores untrusted origin, wrong window and unrelated messages', async () => {
    const result = service.start('google');
    await Promise.resolve();
    complete({ origin: 'https://evil.test' });
    complete({ source: {} });
    complete({ data: null });
    complete({ data: 'string' });
    complete({ data: {} });
    complete({ data: { type: 'unrelated' } });
    expect(session.refresh).not.toHaveBeenCalled();
    complete();
    await result;
  });
  it.each(['login', 'confirm', 'link'] as const)(
    'does not report a cancelled %s as successful',
    async (purpose) => {
      const result = service.start('google', purpose);
      const data = { type: 'naturally:oauth:complete', failure: 'cancelled' };
      complete({ data, source: {} });
      complete({ data, origin: 'https://other.example' });
      expect(service.busy()).toBe(true);
      complete({ data });
      await expect(result).rejects.toThrow('Você cancelou');
      expect(session.restore).not.toHaveBeenCalled();
      expect(session.refresh).not.toHaveBeenCalled();
      expect(api.pending).not.toHaveBeenCalled();
      expect(service.fallbackAvailable(purpose)).toBe(false);
      expect(publish).not.toHaveBeenCalled();
      expect(popup.close).toHaveBeenCalledOnce();
      expect(service.busy()).toBe(false);
    },
  );
  it('one active flow prevents duplicate starts', async () => {
    const first = service.start('google');
    await expect(service.start('google')).rejects.toThrow('andamento');
    complete();
    await first;
  });
  it.each(['confirm', 'link'] as const)(
    'returns confirmed for %s but trusts no popup credentials',
    async (purpose) => {
      const result = service.start('google', purpose);
      complete({ data: { type: 'naturally:oauth:complete', token: 'untrusted' } });
      expect(await result).toEqual({ status: 'confirmed' });
      expect(session.restore).toHaveBeenCalledOnce();
      expect(session.refresh).not.toHaveBeenCalled();
    },
  );
  it.each([{ status: 'guest' }, { status: 'authenticated', account: { id: 2 } }])(
    'rejects account changes during social confirmation',
    async (state) => {
      session.restore.mockResolvedValueOnce(state);
      const result = service.start('google', 'confirm');
      complete();
      await expect(result).rejects.toThrow('conta mudou');
      expect(api.pending).not.toHaveBeenCalled();
      expect(publish).not.toHaveBeenCalled();
    },
  );
  it('loads pending registration for a guest and handles unavailable session', async () => {
    session.refresh.mockResolvedValueOnce({ status: 'guest' });
    const registration = service.start('google');
    complete();
    expect(await registration).toEqual({
      status: 'registration',
      pending: { provider: 'google', email: 'ana@example.test', email_verified: true },
    });
    expect(api.pending).toHaveBeenCalledOnce();
    session.refresh.mockResolvedValueOnce({ status: 'unavailable' });
    const unavailable = service.start('google');
    const rejected = expect(unavailable).rejects.toThrow('sessão');
    complete();
    await rejected;
  });
  it('keeps a fallback when popup opening is blocked and only navigates after explicit request', async () => {
    browser.open.mockReturnValueOnce(null);
    await expect(service.start('google')).rejects.toThrow('bloqueou');
    expect(service.fallbackAvailable()).toBe(true);
    expect(browser.location.assign).not.toHaveBeenCalled();
    await service.continueInThisTab();
    expect(browser.location.assign).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/v2/auth');
  });
  it('does not navigate without a preceding attempt or while another attempt is active', async () => {
    await service.continueInThisTab();
    expect(api.authorization).not.toHaveBeenCalled();
    const pending = service.start('google');
    await service.continueInThisTab();
    expect(api.authorization).toHaveBeenCalledOnce();
    complete();
    await pending;
  });
  it('rejects unsafe backend URL and authorization failure without visiting them', async () => {
    api.authorization.mockResolvedValueOnce('https://evil.test');
    await expect(service.start('google')).rejects.toThrow('permitido');
    expect(popup.location.replace).not.toHaveBeenCalled();
    api.authorization.mockRejectedValueOnce(new Error('unavailable'));
    await expect(service.start('google')).rejects.toThrow('unavailable');
    expect(service.busy()).toBe(false);
  });
  it('handles closed windows and timeout without treating them as authenticated', async () => {
    const closed = service.start('google');
    const first = expect(closed).rejects.toThrow('fechada');
    popup.closed = true;
    await vi.advanceTimersByTimeAsync(500);
    await first;
    expect(session.refresh).not.toHaveBeenCalled();
    popup.closed = false;
    const timeout = service.start('google');
    const second = expect(timeout).rejects.toThrow('não foi concluída');
    await vi.advanceTimersByTimeAsync(120000);
    await second;
  });
  it('ignores late authorization after destruction and releases listeners', async () => {
    let resolve!: (value: string) => void;
    api.authorization.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const result = service.start('google');
    const rejected = expect(result).rejects.toThrow('cancelada');
    TestBed.resetTestingModule();
    await rejected;
    resolve('https://accounts.google.com');
    await Promise.resolve();
    expect(popup.location.replace).not.toHaveBeenCalled();
    expect(browser.removeEventListener).toHaveBeenCalled();
  });
  it('keeps a blocked link separate from login and expires it when the account changes', async () => {
    browser.open.mockReturnValueOnce(null);
    await expect(service.start('google', 'link')).rejects.toThrow();
    expect(service.fallbackAvailable('link')).toBe(true);
    expect(service.fallbackAvailable('confirm')).toBe(false);
    expect(service.fallbackAvailable()).toBe(false);
    await service.continueInThisTab();
    session.account.mockReturnValue({ id: 2 });
    await service.continueInThisTab('link');
    expect(api.authorization).not.toHaveBeenCalled();
    expect(browser.location.assign).not.toHaveBeenCalled();
  });
  it('does not leave the page if the account changes during fallback authorization', async () => {
    browser.open.mockReturnValueOnce(null);
    await expect(service.start('google', 'confirm')).rejects.toThrow();
    const result = service.continueInThisTab('confirm');
    session.account.mockReturnValue({ id: 2 });
    await expect(result).rejects.toThrow('mudou');
    expect(browser.location.assign).not.toHaveBeenCalled();
  });
  it('releases busy state when fallback fails', async () => {
    browser.open.mockReturnValueOnce(null);
    await expect(service.start('google')).rejects.toThrow();
    api.authorization.mockRejectedValueOnce(new Error('failed'));
    await expect(service.continueInThisTab()).rejects.toThrow('failed');
    expect(service.busy()).toBe(false);
  });
});

describe('completion bridge', () => {
  it('sends only a normalized failure to the opener', () => {
    const opener = { postMessage: vi.fn() };
    const location = { origin: 'https://naturally.example' };
    const browser = { opener, location, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    notifyOpener(browser as unknown as Window, new OAuthFailure('untrusted'))();
    expect(opener.postMessage).toHaveBeenCalledWith(
      { type: 'naturally:oauth:complete', failure: 'invalid' },
      location.origin,
    );
  });
  it('has no effects without an opener', () =>
    expect(() => notifyOpener({ opener: null } as Window)()).not.toThrow());
  it('notifies only its origin and closes only for the expected acknowledgement', () => {
    let listener!: (event: MessageEvent<unknown>) => void;
    const opener = { postMessage: vi.fn() };
    const browser = {
      opener,
      location: { origin: 'https://naturally.example' },
      addEventListener: vi.fn((_name, handler) => {
        listener = handler;
      }),
      removeEventListener: vi.fn(),
      close: vi.fn(),
    };
    const cleanup = notifyOpener(browser as unknown as Window);
    expect(opener.postMessage).toHaveBeenCalledWith(
      { type: 'naturally:oauth:complete' },
      'https://naturally.example',
    );
    const message = (data: unknown, origin = browser.location.origin, source: unknown = opener) =>
      listener({ data, origin, source } as MessageEvent<unknown>);
    message(null);
    message('wrong');
    message({});
    message({ type: 'wrong' });
    message({ type: 'naturally:oauth:ack' }, 'https://evil.test');
    message({ type: 'naturally:oauth:ack' }, browser.location.origin, {});
    expect(browser.close).not.toHaveBeenCalled();
    message({ type: 'naturally:oauth:ack' });
    expect(browser.close).toHaveBeenCalledOnce();
    cleanup();
    expect(browser.removeEventListener).toHaveBeenCalled();
  });
});
