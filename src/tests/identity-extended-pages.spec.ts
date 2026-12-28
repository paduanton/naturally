import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { signal, SimpleChange } from '@angular/core';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';
import { IdentityAccountApi } from '../app/features/identity/data-access/identity-account-api';
import { SessionStore } from '../app/features/identity/application/session-store';
import { SOCIAL_WINDOW, SocialAuthService } from '../app/features/identity/application/social-auth';
import { AccountFormComponent } from '../app/features/identity/presentation/account-form.component';
import { RecoveryPage } from '../app/features/identity/presentation/recovery.page';
import { SocialCompletionPage } from '../app/features/identity/presentation/social-completion.page';
import { SocialButtonsComponent } from '../app/features/identity/presentation/social-buttons.component';
import { ReauthenticationComponent } from '../app/features/identity/presentation/reauthentication.component';
import { SecurityPage } from '../app/features/identity/presentation/security.page';
import { OAuthFailure } from '../app/features/identity/domain/oauth-failure';
import { ProfileSettingsPage } from '../app/features/identity/presentation/profile-settings.page';

const account = {
  id: 1,
  name: 'Ana',
  username: 'ana01',
  email: 'ana@example.test',
  email_verified: false,
  birthday: null,
};
const meta = { current_page: 1, per_page: 20, total: 1 };
const pending = { provider: 'x', email: null, email_verified: false };
const phone = { id: 1, label: 'Celular', country_code: 'BR', number: '+5511999990001', main: true };
const fields = [
  { key: 'email', label: 'E-mail', type: 'email', hint: 'Use seu endereço', maxLength: 255 },
  { key: 'username', label: 'Usuário', minLength: 4, maxLength: 20, pattern: '[a-z]+' },
  { key: 'password', label: 'Senha', type: 'password' },
  { key: 'password_confirmation', label: 'Repita', type: 'password' },
  { key: 'birthday', label: 'Aniversário', required: false },
];

describe('reusable account form', () => {
  it('lets the user fix a mismatch by changing the first password and focuses invalid fields', () => {
    const fixture = TestBed.createComponent(AccountFormComponent);
    fixture.componentRef.setInput('formId', 'matching');
    fixture.componentRef.setInput('fields', fields);
    fixture.detectChanges();
    const form = fixture.componentInstance;
    const emit = vi.fn();
    form.submitted.subscribe(emit);
    const input = fixture.nativeElement.querySelector('#matching-email') as HTMLInputElement;
    const focus = vi.spyOn(input, 'focus');
    form.submit();
    expect(focus).toHaveBeenCalledOnce();
    form.form.setValue({
      email: 'ana@example.test',
      username: 'anacozinha',
      password: 'first',
      password_confirmation: 'second',
      birthday: '',
    });
    form.submit();
    expect(emit).not.toHaveBeenCalled();
    form.form.controls['password'].setValue('second');
    form.submit();
    expect(emit).toHaveBeenCalledOnce();
    expect(form.form.controls['password_confirmation'].hasError('mismatch')).toBe(false);
  });
  it('renders labels, validates native controls, matches passwords and emits no invalid payload', () => {
    const fixture = TestBed.createComponent(AccountFormComponent);
    fixture.componentRef.setInput('formId', 'test');
    fixture.componentRef.setInput('fields', fields);
    fixture.detectChanges();
    const form = fixture.componentInstance;
    const emit = vi.fn();
    form.submitted.subscribe(emit);
    expect(form.errorFor('email')).toBe('');
    expect(form.describedBy(fields[0])).toBe('test-email-hint');
    expect(form.describedBy(fields[4])).toBeNull();
    form.submit();
    fixture.detectChanges();
    expect(form.errorFor('email')).not.toBe('');
    expect(form.describedBy(fields[0])).toBe('test-email-hint test-email-error');
    expect(emit).not.toHaveBeenCalled();
    form.form.setValue({
      email: 'ana@example.test',
      username: 'anacozinha',
      password: 'phrase',
      password_confirmation: 'different',
      birthday: '',
    });
    form.submit();
    expect(form.form.controls['password_confirmation'].hasError('mismatch')).toBe(true);
    form.form.controls['password_confirmation'].setValue('phrase');
    form.busy = true;
    form.submit();
    expect(emit).not.toHaveBeenCalled();
    form.busy = false;
    form.submit();
    expect(emit).toHaveBeenCalledWith(form.form.getRawValue());
    form.clearCredentials();
    expect(form.form.controls['password'].value).toBe('');
    expect(form.form.controls['email'].value).toBe('ana@example.test');
    form.errors = { 'profile.username': ['Invalid'] };
    expect(form.errorFor('username')).not.toBe('');
    form.values = { email: 'new@example.test' };
    form.ngOnChanges({ values: new SimpleChange({}, form.values, false) });
    expect(form.form.controls['email'].value).toBe('new@example.test');
    form.form.controls['email'].setValue('kept@example.test');
    form.ngOnChanges();
    expect(form.form.controls['email'].value).toBe('kept@example.test');
  });
});

describe('identity account journeys', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let session: {
    refresh: ReturnType<typeof vi.fn>;
    restore: ReturnType<typeof vi.fn>;
    account: ReturnType<typeof vi.fn>;
  };
  let social: {
    busy: ReturnType<typeof signal<boolean>>;
    fallbackAvailable: ReturnType<typeof signal<boolean>>;
    start: ReturnType<typeof vi.fn>;
    continueInThisTab: ReturnType<typeof vi.fn>;
  };
  let browser: {
    opener: null;
    location: { hash: string; pathname: string; search: string; origin: string };
    history: { replaceState: ReturnType<typeof vi.fn> };
  };
  let routeData: { mode?: string };
  let navigate: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    api = Object.fromEntries(
      [
        'pending',
        'completeRegistration',
        'cancelRegistration',
        'requestMailbox',
        'verifyMailbox',
        'requestRecovery',
        'resetPassword',
        'resendVerification',
        'confirmPassword',
        'changePassword',
        'changeEmail',
        'changeProfile',
        'deleteAccount',
        'sessions',
        'revokeSession',
        'revokeOtherSessions',
        'socialAccounts',
        'unlinkSocial',
        'phones',
        'addPhone',
        'updatePhone',
        'deletePhone',
      ].map((key) => [key, vi.fn().mockResolvedValue(undefined)]),
    );
    api['pending'].mockResolvedValue(pending);
    api['sessions'].mockResolvedValue({
      data: [{ reference: 'a'.repeat(64), last_seen_at: '2026-12-10T12:00:00Z', current: true }],
      meta,
    });
    api['socialAccounts'].mockResolvedValue({ data: [{ id: 1, provider: 'google', linked_at: null }], meta });
    api['phones'].mockResolvedValue([phone]);
    session = {
      restore: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      refresh: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      account: vi.fn().mockReturnValue(account),
    };
    social = {
      busy: signal(false),
      fallbackAvailable: signal(false),
      start: vi.fn().mockResolvedValue({ status: 'authenticated' }),
      continueInThisTab: vi.fn().mockResolvedValue(undefined),
    };
    browser = {
      opener: null,
      location: {
        hash: '',
        pathname: '/auth/forgot-password',
        search: '',
        origin: 'https://naturally.example',
      },
      history: { replaceState: vi.fn() },
    };
    routeData = {};
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: routeData } } },
        { provide: RUNTIME_CONFIG, useValue: { socialProviders: ['google', 'facebook', 'x'] } },
        { provide: SOCIAL_WINDOW, useValue: browser },
        { provide: IdentityAccountApi, useValue: api },
        { provide: SessionStore, useValue: session },
        { provide: SocialAuthService, useValue: social },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });
  it('social buttons handle login, registration, confirmation, failure and fallback', async () => {
    const fixture = TestBed.createComponent(SocialButtonsComponent);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const completed = vi.fn();
    page.completed.subscribe(completed);
    expect(fixture.nativeElement.querySelectorAll('button').length).toBe(3);
    await page.start('google');
    expect(navigate).toHaveBeenCalledWith('/account');
    social.start.mockResolvedValueOnce({ status: 'registration', pending });
    await page.start('x');
    expect(navigate).toHaveBeenCalledWith('/auth/social/complete');
    social.start.mockResolvedValueOnce({ status: 'confirmed' });
    await page.start('facebook');
    expect(completed).toHaveBeenCalledTimes(3);
    social.start.mockRejectedValueOnce(new HttpErrorResponse({ status: 429 }));
    await page.start('google');
    expect(page.message()).toContain('tentativas');
    social.start.mockRejectedValueOnce(new OAuthFailure('conflict'));
    await page.start('google');
    expect(page.message()).toContain('vincular');
    expect(completed).toHaveBeenCalledTimes(3);
    social.start.mockRejectedValueOnce(new Error('popup'));
    social.fallbackAvailable.set(true);
    await page.start('google');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Continuar nesta aba');
    await page.fallback();
    expect(social.continueInThisTab).toHaveBeenCalledOnce();
    social.continueInThisTab.mockRejectedValueOnce(new Error('failed'));
    await page.fallback();
    expect(page.message()).toContain('Não foi possível');
  });
  it('social login preserves an internal destination and rejects external redirects', async () => {
    const fixture = TestBed.createComponent(SocialButtonsComponent);
    fixture.componentRef.setInput('returnUrl', '/recipes/42?tab=comments');
    fixture.detectChanges();
    await fixture.componentInstance.start('google');
    expect(navigate).toHaveBeenLastCalledWith('/recipes/42?tab=comments');
    social.start.mockResolvedValueOnce({ status: 'registration', pending });
    await fixture.componentInstance.start('x');
    expect(navigate).toHaveBeenLastCalledWith(
      '/auth/social/complete?returnUrl=%2Frecipes%2F42%3Ftab%3Dcomments',
    );
    fixture.componentRef.setInput('returnUrl', '//foreign.test');
    await fixture.componentInstance.start('google');
    expect(navigate).toHaveBeenLastCalledWith('/account');
  });
  it('reauthentication clears the password and never replays the requested write', async () => {
    const fixture = TestBed.createComponent(ReauthenticationComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const credentials: AccountFormComponent = fixture.debugElement.query(
      By.directive(AccountFormComponent),
    ).componentInstance;
    credentials.form.controls['password'].setValue('synthetic');
    const confirmed = vi.fn();
    component.confirmed.subscribe(confirmed);
    component.busy.set(true);
    await component.confirm('synthetic', credentials);
    expect(api['confirmPassword']).not.toHaveBeenCalled();
    component.busy.set(false);
    await component.confirm('synthetic', credentials);
    expect(credentials.form.controls['password'].value).toBe('');
    expect(confirmed).toHaveBeenCalledOnce();
    expect(component.message()).toContain('confirmada');
    api['confirmPassword'].mockRejectedValueOnce(new HttpErrorResponse({ status: 422 }));
    await component.confirm('wrong', credentials);
    expect(component.error()).toContain('Confira');
  });
  it('recovery uses generic delivery confirmation and keeps errors recoverable', async () => {
    const fixture = TestBed.createComponent(RecoveryPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const credentials: AccountFormComponent = fixture.debugElement.query(
      By.directive(AccountFormComponent),
    ).componentInstance;
    page.busy.set(true);
    await page.submit({ email: account.email }, credentials);
    expect(api['requestRecovery']).not.toHaveBeenCalled();
    page.busy.set(false);
    vi.useFakeTimers();
    api['requestRecovery'].mockRejectedValueOnce(new HttpErrorResponse({ status: 429 }));
    await page.submit({ email: account.email }, credentials);
    expect(page.problem()?.status).toBe(429);
    await page.submit({ email: account.email }, credentials);
    vi.advanceTimersByTime(60000);
    vi.useRealTimers();
    expect(api['requestRecovery']).toHaveBeenCalledOnce();
    expect(page.done()).toBe(false);
    await page.submit({ email: account.email }, credentials);
    expect(api['requestRecovery']).toHaveBeenCalledWith(account.email, false);
    expect(page.done()).toBe(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Se os dados permitirem');
  });
  it('reset consumes the fragment, clears the password, and never logs in automatically', async () => {
    routeData.mode = 'reset';
    browser.location.hash = '#email=ana%40example.test&token=' + 'a'.repeat(64);
    const fixture = TestBed.createComponent(RecoveryPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(browser.history.replaceState).toHaveBeenCalled();
    const credentials: AccountFormComponent = fixture.debugElement.query(
      By.directive(AccountFormComponent),
    ).componentInstance;
    credentials.form.controls['password'].setValue('synthetic password');
    await page.submit(
      { password: 'synthetic password', password_confirmation: 'synthetic password' },
      credentials,
    );
    expect(api['resetPassword']).toHaveBeenCalledWith(
      {
        email: account.email,
        token: 'a'.repeat(64),
        password: 'synthetic password',
        password_confirmation: 'synthetic password',
      },
      false,
    );
    expect(credentials.form.controls['password'].value).toBe('');
    expect(session.refresh).not.toHaveBeenCalled();
    fixture.destroy();
  });
  it('rejects a reset without proof and supports both restoration steps', async () => {
    routeData.mode = 'reset';
    const invalid = TestBed.createComponent(RecoveryPage);
    invalid.detectChanges();
    expect(invalid.nativeElement.textContent).toContain('link está incompleto');
    expect(invalid.nativeElement.querySelector('form')).toBeNull();
    expect(api['resetPassword']).not.toHaveBeenCalled();
    invalid.destroy();
    routeData.mode = 'restore';
    const request = TestBed.createComponent(RecoveryPage);
    request.detectChanges();
    await request.componentInstance.submit(
      { email: account.email },
      request.debugElement.query(By.directive(AccountFormComponent)).componentInstance,
    );
    expect(api['requestRecovery']).toHaveBeenCalledWith(account.email, true);
    request.destroy();
    browser.location.hash = '#email=ana%40example.test&token=' + 'a'.repeat(64);
    const restore = TestBed.createComponent(RecoveryPage);
    restore.detectChanges();
    await restore.componentInstance.submit(
      {
        password: 'synthetic password',
        password_confirmation: 'synthetic password',
      },
      restore.debugElement.query(By.directive(AccountFormComponent)).componentInstance,
    );
    expect(api['resetPassword']).toHaveBeenCalledWith(
      expect.objectContaining({ email: account.email }),
      true,
    );
  });
  it.each([
    { signedIn: true, href: '/settings/security', label: 'Revisar métodos de acesso' },
    { signedIn: false, href: '/auth/login', label: 'Voltar para entrar' },
  ])('recovers from a same-tab callback failure via $href', async ({ signedIn, href, label }) => {
    routeData.mode = 'complete';
    browser.location.search = '?result=unavailable';
    if (!signedIn) session.account.mockReturnValue(null);
    const fixture = TestBed.createComponent(SocialCompletionPage);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('indisponível');
    expect(fixture.nativeElement.textContent).not.toContain('Consultar novamente');
    const recovery = fixture.nativeElement.querySelector('a');
    expect(recovery.getAttribute('href')).toBe(href);
    expect(recovery.textContent).toContain(label);
    expect(api['pending']).not.toHaveBeenCalled();
    expect(session.refresh).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
  it('shows a cancelled link in account security while keeping the existing methods', async () => {
    browser.location.search = '?result=cancelled';
    const fixture = TestBed.createComponent(SecurityPage);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Você cancelou');
    expect(fixture.componentInstance.socialAccounts()?.data[0]?.provider).toBe('google');
  });
  it('social completion renders pending data, requests proof, creates a passwordless account and cancels', async () => {
    session.refresh.mockResolvedValueOnce({ status: 'guest' });
    const fixture = TestBed.createComponent(SocialCompletionPage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(page.pending()).toEqual(pending);
    expect(fixture.nativeElement.textContent).toContain('Confirme seu e-mail primeiro');
    await page.sendEmail(account.email);
    expect(api['requestMailbox']).toHaveBeenCalledWith(account.email);
    expect(page.message()).toContain('instruções');
    session.refresh.mockResolvedValueOnce({ status: 'guest' });
    api['pending'].mockResolvedValueOnce({ ...pending, email: account.email, email_verified: true });
    await page.load();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Complete os dados');
    await page.complete({ name: account.name, username: account.username, email: account.email });
    expect(session.refresh).toHaveBeenLastCalledWith({ notifyTabs: true });
    expect(api['completeRegistration']).toHaveBeenCalledWith({
      name: account.name,
      username: account.username,
      email: account.email,
    });
    expect(navigate).toHaveBeenCalledWith('/account');
    await page.cancel();
    expect(api['cancelRegistration']).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/auth/login');
  });
  it('social completion rechecks existing sessions, handles unavailable state and does not fabricate login', async () => {
    const fixture = TestBed.createComponent(SocialCompletionPage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(page.message()).toContain('Acesso concluído');
    expect(navigate).toHaveBeenCalledWith('/account');
    session.refresh.mockResolvedValueOnce({ status: 'unavailable' });
    await page.load();
    expect(page.problem()).not.toBeNull();
    page.busy.set(true);
    await page.load();
    await page.cancel();
    expect(api['cancelRegistration']).not.toHaveBeenCalled();
    page.busy.set(false);
    api['requestMailbox'].mockRejectedValueOnce(new HttpErrorResponse({ status: 422 }));
    await page.sendEmail(account.email);
    expect(page.problem()?.status).toBe(422);
    session.refresh.mockResolvedValueOnce({ status: 'guest' });
    await page.complete({ name: account.name, username: account.username, email: account.email });
    expect(page.message()).toContain('Consulte sua sessão');
  });
  it('mailbox callback consumes the proof before loading the pending enrollment', async () => {
    routeData.mode = 'verify-email';
    browser.location.hash = '#token=' + 'a'.repeat(64);
    session.refresh.mockResolvedValue({ status: 'guest' });
    const fixture = TestBed.createComponent(SocialCompletionPage);
    await fixture.whenStable();
    expect(api['verifyMailbox']).toHaveBeenCalledWith('a'.repeat(64));
    expect(browser.history.replaceState).toHaveBeenCalled();
    browser.location.hash = '';
    await fixture.componentInstance.load();
    expect(api['verifyMailbox']).toHaveBeenCalledTimes(1);
  });
  it('guides a visitor back after a social cancellation and blocks repeated requests for proof', async () => {
    session.refresh.mockResolvedValueOnce({ status: 'guest' });
    api['pending'].mockRejectedValueOnce(new HttpErrorResponse({ status: 401 }));
    const f = TestBed.createComponent(SocialCompletionPage);
    await f.whenStable();
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Acesso não concluído');
    expect(navigate).not.toHaveBeenCalled();
    api['requestMailbox'].mockRejectedValueOnce(new HttpErrorResponse({ status: 429 }));
    await f.componentInstance.sendEmail(account.email);
    await f.componentInstance.sendEmail(account.email);
    expect(api['requestMailbox']).toHaveBeenCalledOnce();
  });
  it('security loads actual sessions and providers, handles recent confirmation and refreshes after mutations', async () => {
    const fixture = TestBed.createComponent(SecurityPage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Esta sessão');
    expect(fixture.nativeElement.textContent).toContain('Google');
    await page.revokeOthers();
    expect(api['revokeOtherSessions']).toHaveBeenCalledOnce();
    await page.revoke('a'.repeat(64));
    expect(api['revokeSession']).toHaveBeenCalledWith('a'.repeat(64));
    await page.unlink(1);
    expect(api['unlinkSocial']).toHaveBeenCalledWith(1);
    page.establish.set(true);
    page.form()?.form.controls['password'].setValue('synthetic password');
    await page.password({ password: 'synthetic password', password_confirmation: 'synthetic password' });
    expect(api['changePassword']).toHaveBeenCalledWith(expect.any(Object), true);
    expect(page.form()?.form.controls['password'].value).toBe('');
    page.busy.set(true);
    await page.revokeOthers();
    expect(api['revokeOtherSessions']).toHaveBeenCalledTimes(1);
    page.busy.set(false);
    api['unlinkSocial'].mockRejectedValueOnce(new HttpErrorResponse({ status: 423 }));
    await page.unlink(1);
    expect(page.problem()?.status).toBe(423);
  });
  it('security handles empty results, unavailable loads and revoked current session', async () => {
    api['sessions'].mockResolvedValue({ data: [], meta: { ...meta, total: 0 } });
    api['socialAccounts'].mockResolvedValue({ data: [], meta: { ...meta, total: 0 } });
    const fixture = TestBed.createComponent(SecurityPage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Nenhuma sessão');
    expect(fixture.nativeElement.textContent).toContain('Nenhum provedor');
    page.loading.set(true);
    await page.load();
    page.loading.set(false);
    api['sessions'].mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await page.load(2);
    expect(page.problem()?.status).toBe(503);
    session.refresh.mockResolvedValueOnce({ status: 'guest' });
    await page.revoke('a'.repeat(64));
    expect(navigate).toHaveBeenCalledWith('/auth/login');
    session.refresh.mockResolvedValueOnce({ status: 'unavailable' });
    await page.unlink(1);
    expect(page.problem()?.status).toBe(500);
  });
  it('profile edits account data, phones, verification and explicitly confirms deletion', async () => {
    const fixture = TestBed.createComponent(ProfileSettingsPage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Celular');
    await page.profile({ name: 'Outra pessoa', username: 'outrapessoa', birthday: '' });
    expect(session.restore).toHaveBeenCalledOnce();
    expect(session.refresh).not.toHaveBeenCalled();
    expect(page.message()).toBe('Operação concluída.');
    expect(api['changeProfile']).toHaveBeenCalledWith({
      name: 'Outra pessoa',
      username: 'outrapessoa',
      birthday: null,
    });
    await page.profile({ name: 'Ana', username: 'ana01', birthday: '2000-01-01' });
    await page.email('novo@example.test');
    expect(api['changeEmail']).toHaveBeenCalledWith('novo@example.test');
    await page.resend();
    expect(api['resendVerification']).toHaveBeenCalledOnce();
    await page.refresh();
    await page.addPhone({ label: 'Trabalho', country_code: 'BR', number: '+5511999990002' });
    expect(api['addPhone']).toHaveBeenCalledWith(expect.objectContaining({ main: false }));
    await page.renamePhone(1, 'Pessoal');
    expect(api['updatePhone']).toHaveBeenCalledWith(1, { label: 'Pessoal' });
    await page.mainPhone(1);
    expect(api['updatePhone']).toHaveBeenCalledWith(1, { main: true });
    await page.removePhone(1);
    expect(api['deletePhone']).toHaveBeenCalledWith(1);
    await page.deleteAccount();
    expect(api['deleteAccount']).not.toHaveBeenCalled();
    page.deleting.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Confirma que deseja');
    await page.deleteAccount();
    expect(api['deleteAccount']).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/auth/login');
  });
  it('profile preserves errors, supports empty contacts and handles account revocation', async () => {
    api['phones'].mockResolvedValue([]);
    const fixture = TestBed.createComponent(ProfileSettingsPage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Nenhum telefone');
    await page.addPhone({ label: 'Celular', country_code: 'BR', number: phone.number });
    expect(api['addPhone']).toHaveBeenCalledWith(expect.objectContaining({ main: true }));
    page.busy.set(true);
    await page.resend();
    expect(api['resendVerification']).not.toHaveBeenCalled();
    page.busy.set(false);
    page.loading.set(true);
    await page.loadPhones();
    page.loading.set(false);
    api['phones'].mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await page.loadPhones();
    expect(page.problem()?.status).toBe(503);
    api['changeProfile'].mockRejectedValueOnce(new HttpErrorResponse({ status: 422 }));
    await page.profile({ name: '', username: '', birthday: '' });
    expect(page.problem()?.status).toBe(422);
    session.refresh.mockResolvedValueOnce({ status: 'guest' });
    await page.email('novo@example.test');
    expect(navigate).toHaveBeenCalledWith('/auth/login');
    session.restore.mockResolvedValueOnce({ status: 'unavailable' });
    await page.refresh();
    expect(page.problem()?.status).toBe(500);
    session.account.mockReturnValue({ ...account, email_verified: true, birthday: '2000-01-01' });
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Verificado');
  });
});
