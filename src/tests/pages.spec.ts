import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, ActivatedRoute, convertToParamMap } from '@angular/router';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';
import { signal } from '@angular/core';
import { LoginPage } from '../app/features/identity/presentation/login.page';
import { RegisterPage } from '../app/features/identity/presentation/register.page';
import { AccountPage } from '../app/features/identity/presentation/account.page';
import { ShellComponent } from '../app/shell.component';
import { SessionState, SessionStore } from '../app/features/identity/application/session-store';
import { routes } from '../app/app.routes';
import { NotFoundPage } from '../app/shared/ui/pages/not-found.page';
const account = {
  id: 1,
  name: 'Ana',
  username: 'ana01',
  email: 'ana@example.test',
  email_verified: false,
  birthday: null,
};
const input = {
  name: 'Ana',
  username: 'ana01',
  email: 'ana@example.test',
  password: 'synthetic test password',
  password_confirmation: 'synthetic test password',
};
describe('identity pages', () => {
  const state = signal<SessionState>({ status: 'guest' });
  let session: {
    state: typeof state;
    account: ReturnType<typeof signal<typeof account | null>>;
    login: ReturnType<typeof vi.fn>;
    register: ReturnType<typeof vi.fn>;
    restore: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let navigate: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    state.set({ status: 'guest' });
    session = {
      state,
      account: signal<typeof account | null>(account),
      login: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      register: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      restore: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      logout: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        {
          provide: RUNTIME_CONFIG,
          useValue: { apiBasePath: '/api/v1', version: 'test', socialProviders: [] },
        },
        { provide: SessionStore, useValue: session },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ returnUrl: '/account' }) } },
        },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });
  it.each([true, false])(
    'keeps the email intent after local login with preview enabled = %s',
    async (enabled) => {
      Object.assign(TestBed.inject(RUNTIME_CONFIG), { emailVerificationIntent: enabled });
      Object.assign(TestBed.inject(ActivatedRoute).snapshot, {
        queryParamMap: convertToParamMap({ intent: 'email-verification', returnUrl: '/account' }),
      });
      const fixture = TestBed.createComponent(LoginPage);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('conta que recebeu o e-mail');
      const page = fixture.componentInstance;
      page.form.setValue({ login: 'ana01', password: 'synthetic' });
      await page.submit();
      expect(navigate).toHaveBeenCalledWith(
        enabled ? '/auth/email-verification?result=ready' : '/auth/email-verification',
      );
    },
  );
  it('login renders accessible native controls and errors for untouched/invalid/remote fields', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.querySelector('label[for="login"]').textContent).toContain('usuário');
    expect(page.fieldError('login')).toBe('');
    await page.submit();
    fixture.detectChanges();
    expect(page.fieldError('login')).not.toBe('');
    expect(session.login).not.toHaveBeenCalled();
    page.problem.set({
      status: 422,
      message: 'Invalid',
      fields: { password: ['Invalid'] },
      correlationId: 'a'.repeat(32),
    });
    fixture.detectChanges();
    expect(page.fieldError('password')).not.toBe('');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Referência');
  });
  it('login respects busy/unavailable state, sends exact values and clears the password', async () => {
    const page = TestBed.createComponent(LoginPage).componentInstance;
    page.form.setValue({ login: 'ana01', password: 'synthetic' });
    page.busy.set(true);
    await page.submit();
    expect(session.login).not.toHaveBeenCalled();
    page.busy.set(false);
    state.set({ status: 'unavailable' });
    await page.submit();
    expect(session.login).not.toHaveBeenCalled();
    state.set({ status: 'guest' });
    await page.submit();
    expect(session.login).toHaveBeenCalledWith('ana01', 'synthetic');
    expect(navigate).toHaveBeenCalledWith('/account');
    expect(page.form.controls.password.value).toBe('');
  });
  it('login exposes safe errors and does not navigate when me is unavailable', async () => {
    const page = TestBed.createComponent(LoginPage).componentInstance;
    page.form.setValue({ login: 'ana01', password: 'synthetic' });
    session.login.mockRejectedValueOnce(new HttpErrorResponse({ status: 419 }));
    await page.submit();
    expect(page.problem()?.status).toBe(419);
    expect(page.busy()).toBe(false);
    session.login.mockResolvedValueOnce({ status: 'unavailable' });
    await page.submit();
    expect(navigate).not.toHaveBeenCalled();
  });
  it('retry rechecks session and only navigates for an authenticated account', async () => {
    const page = TestBed.createComponent(LoginPage).componentInstance;
    await page.retry();
    expect(navigate).toHaveBeenCalledOnce();
    session.restore.mockResolvedValueOnce({ status: 'unavailable' });
    await page.retry();
    expect(navigate).toHaveBeenCalledOnce();
  });
  it('registration checks required fields and matching passwords', async () => {
    const fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(page.fieldError('email')).toBe('');
    await page.submit();
    expect(page.fieldError('email')).not.toBe('');
    page.form.setValue({ ...input, password_confirmation: 'different' });
    await page.submit();
    expect(page.form.controls.password_confirmation.hasError('mismatch')).toBe(true);
    expect(session.register).not.toHaveBeenCalled();
  });
  it('keeps the intended destination through local signup and rejects external destinations', async () => {
    const snapshot = TestBed.inject(ActivatedRoute).snapshot;
    for (const [returnUrl, expected] of [
      ['/favorites?page=2', '/favorites?page=2'],
      ['//example.test', '/account'],
    ]) {
      Object.assign(snapshot, { queryParamMap: convertToParamMap({ returnUrl }) });
      const fixture = TestBed.createComponent(RegisterPage);
      fixture.detectChanges();
      const page = fixture.componentInstance;
      page.form.setValue(input);
      await page.submit();
      expect(navigate).toHaveBeenLastCalledWith(expected);
      fixture.destroy();
    }
  });
  it('registration succeeds, clears credentials and ignores duplicate clicks', async () => {
    const page = TestBed.createComponent(RegisterPage).componentInstance;
    page.form.setValue(input);
    page.busy.set(true);
    await page.submit();
    expect(session.register).not.toHaveBeenCalled();
    page.busy.set(false);
    await page.submit();
    expect(session.register).toHaveBeenCalledWith(input);
    expect(navigate).toHaveBeenCalledWith('/account');
    expect(page.form.controls.password.value).toBe('');
  });
  it('registration renders validation and unavailable-session failures', async () => {
    const fixture = TestBed.createComponent(RegisterPage);
    const page = fixture.componentInstance;
    page.form.setValue(input);
    session.register.mockRejectedValueOnce(
      new HttpErrorResponse({ status: 422, error: { errors: { email: ['Invalid'] } } }),
    );
    await page.submit();
    fixture.detectChanges();
    expect(page.fieldError('email')).not.toBe('');
    session.register.mockResolvedValueOnce({ status: 'unavailable' });
    await page.submit();
    state.set({ status: 'unavailable' });
    fixture.detectChanges();
    expect(page.problem()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Conta criada');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(page.form.controls.password.value).toBe('');
    expect(page.form.controls.password_confirmation.value).toBe('');
    page.form.setValue(input);
    await page.submit();
    expect(session.register).toHaveBeenCalledTimes(2);
    session.restore.mockResolvedValueOnce({ status: 'guest' });
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    state.set({ status: 'guest' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Entre para continuar');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });
  it('recovers an unavailable signup session with a read and keeps the original destination', async () => {
    state.set({ status: 'unavailable' });
    const fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.form.setValue(input);
    await page.submit();
    expect(session.register).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('nat-social-buttons')).toBeNull();
    const retry = fixture.nativeElement.querySelector('button');
    retry.click();
    retry.click();
    await fixture.whenStable();
    expect(session.restore).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/account');
  });
  it('does not invite a second login or OAuth while session state is unknown', async () => {
    state.set({ status: 'unavailable' });
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form, nat-social-buttons')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Consultar sessão');
    state.set({ status: 'guest' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
    const page = fixture.componentInstance;
    session.login.mockResolvedValueOnce({ status: 'guest' });
    page.form.setValue({ login: 'ana01', password: 'synthetic' });
    await page.submit();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('A sessão não foi confirmada');
    expect(navigate).not.toHaveBeenCalled();
  });
  it('account renders the current user and handles logout failures before clearing navigation', async () => {
    const fixture = TestBed.createComponent(AccountPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Olá, Ana');
    page.busy.set(true);
    await page.logout();
    expect(session.logout).not.toHaveBeenCalled();
    page.busy.set(false);
    session.logout.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await page.logout();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('indisponível');
    await page.logout();
    expect(navigate).toHaveBeenCalledWith('/auth/login');
    session.account.set(null);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Consulte sua sessão');
    session.account.set({ ...account, email_verified: true });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Verificado');
  });
  it('keeps accessible navigation to the versioned routes without links to missing services', () => {
    Object.assign(TestBed.inject(RUNTIME_CONFIG), { recipesOnly: true });
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    const links = [...fixture.nativeElement.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(expect.arrayContaining(['/account', '/recipes/new', '/people']));
    for (const path of ['/favorites', '/rankings/likes', '/reports']) expect(links).not.toContain(path);
  });
  it('shell reflects session state and contains a skip link', async () => {
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.skip-link').getAttribute('href')).toBe('#main');
    expect(fixture.nativeElement.textContent).toContain('Minha conta');
    session.account.set(null);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Entrar');
    fixture.componentInstance.focusContent();
    expect(document.activeElement?.id).toBe('main');
    expect(fixture.nativeElement.querySelector('.brand').getAttribute('href')).toBe('/recipes');
  });
  it('unknown routes show a recovery link instead of pretending the user must sign in', () => {
    const fixture = TestBed.createComponent(NotFoundPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Página não encontrada');
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/recipes');
  });
  it('focuses the main landmark when router navigation activates a new page', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'missing', component: NotFoundPage }]);
    navigate.mockRestore();
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    await router.navigateByUrl('/missing');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('nat-not-found')).not.toBeNull();
    expect(document.activeElement?.id).toBe('main');
  });
  it('offers a safe return destination after session expiry on a private page', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'private', component: NotFoundPage, canActivate: [() => true] }]);
    navigate.mockRestore();
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    await router.navigateByUrl('/private');
    await fixture.whenStable();
    state.set({ status: 'authenticated', account });
    window.dispatchEvent(new Event('focus'));
    expect(session.restore).toHaveBeenCalledOnce();
    state.set({ status: 'unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível consultar sua sessão');
    fixture.nativeElement.querySelector('aside button').click();
    expect(session.restore).toHaveBeenCalledTimes(2);
    state.set({ status: 'guest' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Sua sessão terminou',
    );
    expect(fixture.nativeElement.querySelector('aside a').getAttribute('href')).toBe(
      '/auth/login?returnUrl=%2Fprivate',
    );
  });
  it('lazy routes resolve their actual page components', async () => {
    const resolved = await Promise.all(
      routes
        .filter((route) => route.loadComponent)
        .map((route) => (route.loadComponent as () => Promise<unknown>)()),
    );
    expect(resolved).toEqual(expect.arrayContaining([LoginPage, RegisterPage, AccountPage]));
    expect(resolved.every((component) => typeof component === 'function')).toBe(true);
  });
});
