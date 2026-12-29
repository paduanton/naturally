import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { FormControl } from '@angular/forms';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';
import { IdentityAccountApi } from '../app/features/identity/data-access/identity-account-api';
import { SessionStore } from '../app/features/identity/application/session-store';
import { SOCIAL_WINDOW, SocialAuthService } from '../app/features/identity/application/social-auth';
import { unicodeLength } from '../app/features/identity/application/unicode-length';
import { LoginPage } from '../app/features/identity/presentation/login.page';
import { RegisterPage } from '../app/features/identity/presentation/register.page';
import { AccountPage } from '../app/features/identity/presentation/account.page';
import { RecoveryPage } from '../app/features/identity/presentation/recovery.page';
import { SecurityPage } from '../app/features/identity/presentation/security.page';
import { ProfileSettingsPage } from '../app/features/identity/presentation/profile-settings.page';
import { ReauthenticationComponent } from '../app/features/identity/presentation/reauthentication.component';
import { SocialButtonsComponent } from '../app/features/identity/presentation/social-buttons.component';
import { SocialCompletionPage } from '../app/features/identity/presentation/social-completion.page';

const account = {
  id: 1,
  name: 'Ana',
  username: 'anacozinha',
  email: 'ana@example.test',
  birthday: null,
  email_verified: false,
};
const password = '🍲'.repeat(15);
const sessionPage = {
  data: [{ reference: 'a'.repeat(64), last_seen_at: '2026-12-10T12:00:00Z', current: false }],
  meta: { current_page: 2, per_page: 1, total: 3 },
};
type Mock = ReturnType<typeof vi.fn<(...args: unknown[]) => Promise<unknown>>>;
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((complete, fail) => {
    resolve = complete;
    reject = fail;
  });
  return { resolve, reject, promise };
}
function input<T>(fixture: ComponentFixture<T>, id: string, value: string): void {
  const element = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
  expect(element, id).not.toBeNull();
  element.value = value;
  element.dispatchEvent(new Event('input', { bubbles: true }));
}
async function submit<T>(fixture: ComponentFixture<T>, inputId: string): Promise<void> {
  fixture.nativeElement
    .querySelector(`#${inputId}`)
    .closest('form')
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await fixture.whenStable();
  fixture.detectChanges();
}
async function click<T>(fixture: ComponentFixture<T>, text: string): Promise<void> {
  const element = [...fixture.nativeElement.querySelectorAll('button')].find(
    (item) => item.textContent.trim() === text,
  ) as HTMLButtonElement;
  expect(element, text).toBeDefined();
  element.click();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('identity interactions through rendered controls', () => {
  let api: Record<string, Mock>;
  let state: ReturnType<typeof signal<{ status: string }>>;
  let session: {
    account: ReturnType<typeof signal<typeof account | null>>;
    state: typeof state;
    refresh: Mock;
    restore: Mock;
    login: Mock;
    register: Mock;
    logout: Mock;
  };
  let social: {
    busy: ReturnType<typeof signal<boolean>>;
    fallbackAvailable: ReturnType<typeof signal<boolean>>;
    start: Mock;
    continueInThisTab: Mock;
  };
  let data: Record<string, string>;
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
    api['pending']!.mockResolvedValue({ provider: 'x', email: null, email_verified: false });
    api['sessions']!.mockResolvedValue(sessionPage);
    api['socialAccounts']!.mockResolvedValue({
      data: [{ id: 1, provider: 'google', linked_at: null }],
      meta: sessionPage.meta,
    });
    api['phones']!.mockResolvedValue([
      { id: 1, label: 'Celular', country_code: 'BR', number: '+5511999990001', main: false },
    ]);
    state = signal({ status: 'guest' });
    session = {
      account: signal<typeof account | null>(account),
      state,
      refresh: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      restore: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      login: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      register: vi.fn().mockResolvedValue({ status: 'authenticated', account }),
      logout: vi.fn().mockResolvedValue(undefined),
    };
    social = {
      busy: signal(false),
      fallbackAvailable: signal(false),
      start: vi.fn().mockResolvedValue({ status: 'confirmed' }),
      continueInThisTab: vi.fn().mockResolvedValue(undefined),
    };
    data = {};
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data, queryParamMap: convertToParamMap({ returnUrl: '/recipes/42' }) } },
        },
        { provide: RUNTIME_CONFIG, useValue: { socialProviders: ['google', 'facebook', 'x'] } },
        {
          provide: SOCIAL_WINDOW,
          useValue: {
            opener: null,
            location: {
              hash: '',
              pathname: '/auth/complete',
              search: '',
              origin: 'https://naturally.example',
            },
            history: { replaceState: vi.fn() },
          },
        },
        { provide: IdentityAccountApi, useValue: api },
        { provide: SessionStore, useValue: session },
        { provide: SocialAuthService, useValue: social },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });
  it('submits local login, retries unavailable session and logs out through actual controls', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    await submit(fixture, 'login');
    expect(document.activeElement?.id).toBe('login');
    expect(session.login).not.toHaveBeenCalled();
    input(fixture, 'login', account.username);
    input(fixture, 'password', password);
    await submit(fixture, 'login');
    expect(session.login).toHaveBeenCalledWith(account.username, password);
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/recipes/42');
    state.set({ status: 'unavailable' });
    await fixture.whenStable();
    fixture.detectChanges();
    await click(fixture, 'Consultar sessão');
    expect(session.restore).toHaveBeenCalledOnce();
    fixture.destroy();
    const profile = TestBed.createComponent(AccountPage);
    profile.detectChanges();
    await click(profile, 'Sair da conta');
    expect(session.logout).toHaveBeenCalledOnce();
  });
  it('counts Unicode characters and recovers a mismatch by editing the first password', async () => {
    const fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();
    input(fixture, 'name', account.name);
    input(fixture, 'username', account.username);
    input(fixture, 'email', account.email);
    input(fixture, 'password', '🍲'.repeat(8));
    input(fixture, 'password_confirmation', '🍲'.repeat(8));
    await submit(fixture, 'name');
    expect(session.register).not.toHaveBeenCalled();
    expect(document.activeElement?.id).toBe('password');
    input(fixture, 'password', 'different password');
    input(fixture, 'password_confirmation', password);
    await submit(fixture, 'name');
    expect(session.register).not.toHaveBeenCalled();
    expect(document.activeElement?.id).toBe('password_confirmation');
    input(fixture, 'password', password);
    await submit(fixture, 'name');
    expect(session.register).toHaveBeenCalledWith(
      expect.objectContaining({ password, password_confirmation: password }),
    );
  });
  it('invokes enabled social buttons and explicit fallback, including hidden providers', async () => {
    const fixture = TestBed.createComponent(SocialButtonsComponent);
    fixture.detectChanges();
    social.start.mockRejectedValueOnce(new Error('blocked'));
    await click(fixture, 'Continuar com Google');
    expect(social.start).toHaveBeenCalledWith('google', 'login');
    social.fallbackAvailable.set(true);
    await fixture.whenStable();
    fixture.detectChanges();
    await click(fixture, 'Continuar nesta aba');
    expect(social.continueInThisTab).toHaveBeenCalledOnce();
    fixture.componentRef.setInput('providers', []);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
  it('submits recovery through the reusable form', async () => {
    const fixture = TestBed.createComponent(RecoveryPage);
    fixture.detectChanges();
    input(fixture, 'recovery-email', account.email);
    await submit(fixture, 'recovery-email');
    expect(api['requestRecovery']).toHaveBeenCalledWith(account.email, false);
    expect(fixture.nativeElement.textContent).toContain('Se os dados permitirem');
  });
  it('shows a safe recovery failure and preserves the address for a deliberate retry', async () => {
    const fixture = TestBed.createComponent(RecoveryPage);
    fixture.detectChanges();
    api['requestRecovery'].mockRejectedValueOnce(
      new HttpErrorResponse({ status: 503, error: { title: 'private error' } }),
    );
    input(fixture, 'recovery-email', account.email);
    await submit(fixture, 'recovery-email');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('indisponível');
    expect(fixture.nativeElement.textContent).not.toContain('private error');
    expect(fixture.nativeElement.querySelector('#recovery-email').value).toBe(account.email);
    expect(api['requestRecovery']).toHaveBeenCalledOnce();
    await submit(fixture, 'recovery-email');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Se os dados permitirem');
  });
  it('announces a rejected confirmation without emitting a success or replaying sensitive changes', async () => {
    const fixture = TestBed.createComponent(ReauthenticationComponent);
    fixture.detectChanges();
    const confirmed = vi.fn();
    fixture.componentInstance.confirmed.subscribe(confirmed);
    api['confirmPassword'].mockRejectedValueOnce(new HttpErrorResponse({ status: 422 }));
    input(fixture, 'confirm-password-password', password);
    await submit(fixture, 'confirm-password-password');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Confira');
    expect(confirmed).not.toHaveBeenCalled();
    expect(api['changePassword']).not.toHaveBeenCalled();
    await submit(fixture, 'confirm-password-password');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('#confirm-password-password').value).toBe('');
    expect(confirmed).toHaveBeenCalledOnce();
  });
  it('confirmation accepts a password or linked provider without replaying another operation', async () => {
    const fixture = TestBed.createComponent(ReauthenticationComponent);
    fixture.detectChanges();
    input(fixture, 'confirm-password-password', password);
    await submit(fixture, 'confirm-password-password');
    expect(api['confirmPassword']).toHaveBeenCalledWith(password);
    await click(fixture, 'Confirmar com Google');
    expect(social.start).toHaveBeenCalledWith('google', 'confirm');
    expect(fixture.nativeElement.textContent).toContain('Identidade confirmada');
    expect(api['changePassword']).not.toHaveBeenCalled();
  });
  it('security controls revoke sessions, paginate, update password and unlink explicitly', async () => {
    const fixture = TestBed.createComponent(SecurityPage);
    await fixture.whenStable();
    fixture.detectChanges();
    const checkbox = fixture.nativeElement.querySelector('input[type=checkbox]') as HTMLInputElement;
    checkbox.click();
    await fixture.whenStable();
    fixture.detectChanges();
    input(fixture, 'change-password-password', password);
    input(fixture, 'change-password-password_confirmation', password);
    await submit(fixture, 'change-password-password');
    expect(api['changePassword']).toHaveBeenCalledWith({ password, password_confirmation: password }, true);
    await click(fixture, 'Anteriores');
    expect(api['sessions']).toHaveBeenLastCalledWith(1);
    await click(fixture, 'Próximas');
    expect(api['sessions']).toHaveBeenLastCalledWith(3);
    await click(fixture, 'Encerrar');
    expect(api['revokeSession']).toHaveBeenCalledWith('a'.repeat(64));
    await click(fixture, 'Encerrar outras sessões');
    expect(api['revokeOtherSessions']).toHaveBeenCalledOnce();
    await click(fixture, 'Desvincular Google');
    expect(api['unlinkSocial']).toHaveBeenCalledWith(1);
    await click(fixture, 'Vincular Google');
    expect(social.start).toHaveBeenCalledWith('google', 'link');
    api['sessions'].mockClear();
    api['socialAccounts'].mockClear();
    await click(fixture, 'Atualizar informações');
    expect(api['sessions']).toHaveBeenCalledExactlyOnceWith(1);
    expect(api['socialAccounts']).toHaveBeenCalledOnce();
  });
  it('clears session details, providers and pending credentials on expiry and discards a late refresh', async () => {
    const fixture = TestBed.createComponent(SecurityPage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    await vi.waitFor(() => expect(fixture.nativeElement.textContent).toContain('Outra sessão'));
    input(fixture, 'change-password-password', password);
    const pending = deferred<typeof sessionPage>();
    api['sessions'].mockReturnValueOnce(pending.promise);
    const refresh = page.load();
    session.account.set(null);
    await fixture.whenStable();
    expect(page.sessions()).toBeNull();
    expect(page.socialAccounts()).toBeNull();
    expect(fixture.nativeElement.querySelector('input[type=password]')).toBeNull();
    pending.resolve(sessionPage);
    await refresh;
    await fixture.whenStable();
    expect(page.sessions()).toBeNull();
    expect(page.socialAccounts()).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Desvincular Google');
    api['sessions'].mockResolvedValue({ ...sessionPage, data: [] });
    api['socialAccounts'].mockResolvedValue({ data: [], meta: sessionPage.meta });
    session.account.set({ ...account, id: 2 });
    await fixture.whenStable();
    await vi.waitFor(() => expect(fixture.nativeElement.textContent).toContain('Nenhuma sessão disponível'));
    expect(fixture.nativeElement.querySelector('#change-password-password').value).toBe('');
  });
  it.each(['success', 'failure'])('discards a late resend %s after switching accounts', async (result) => {
    const fixture = TestBed.createComponent(ProfileSettingsPage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    const pending = deferred<unknown>();
    api['resendVerification'].mockReturnValueOnce(pending.promise);
    const write = page.resend();
    session.account.set({ ...account, id: 2 });
    await fixture.whenStable();
    if (result === 'success') pending.resolve(undefined);
    else pending.reject(new Error('unavailable'));
    await write;
    expect(page.message()).toBe('');
    expect(page.problem()).toBeNull();
    expect(page.busy()).toBe(false);
  });
  it('never shows a prior account’s phone data or unfinished edits after switching accounts', async () => {
    const fixture = TestBed.createComponent(ProfileSettingsPage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('+5511999990001');
    input(fixture, 'email-change-email', 'edited@example.test');
    await click(fixture, 'Solicitar exclusão');
    const pending = deferred<unknown>();
    api['phones'].mockReturnValueOnce(pending.promise).mockResolvedValue([]);
    const refresh = page.loadPhones();
    session.account.set({ ...account, id: 2, email: 'second@example.test' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('second@example.test');
    expect(fixture.nativeElement.textContent).not.toContain('+5511999990001');
    expect(fixture.nativeElement.querySelector('#email-change-email').value).toBe('');
    expect(page.deleting()).toBe(false);
    pending.resolve([{ id: 1, label: 'Antigo', number: '+5511999990001' }]);
    await refresh;
    await fixture.whenStable();
    expect(page.phones()).toEqual([]);
    session.account.set(null);
    await fixture.whenStable();
    expect(page.phones()).toBeNull();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
  it('does not surface errors from a former owner or send requests after expiry', async () => {
    const security = TestBed.createComponent(SecurityPage);
    const profile = TestBed.createComponent(ProfileSettingsPage);
    await vi.waitFor(() => {
      expect(security.componentInstance.sessions()).not.toBeNull();
      expect(profile.componentInstance.phones()).not.toBeNull();
    });
    api['sessions'].mockRejectedValueOnce(new Error('Previous account'));
    api['phones'].mockRejectedValueOnce(new Error('Previous account'));
    const requests = [security.componentInstance.load(), profile.componentInstance.loadPhones()];
    session.account.set(null);
    await Promise.all(requests);
    await security.whenStable();
    api['sessions'].mockClear();
    api['phones'].mockClear();
    await security.componentInstance.load();
    await profile.componentInstance.loadPhones();
    expect(api['sessions']).not.toHaveBeenCalled();
    expect(api['phones']).not.toHaveBeenCalled();
    expect(security.componentInstance.problem()).toBeNull();
    expect(profile.componentInstance.problem()).toBeNull();
  });
  it('profile forms and contact controls dispatch the exact user-selected changes', async () => {
    const fixture = TestBed.createComponent(ProfileSettingsPage);
    await fixture.whenStable();
    fixture.detectChanges();
    input(fixture, 'profile-name', 'Outra pessoa');
    await submit(fixture, 'profile-name');
    expect(api['changeProfile']).toHaveBeenCalledWith({
      name: 'Outra pessoa',
      username: account.username,
      birthday: null,
    });
    input(fixture, 'email-change-email', 'novo@example.test');
    await submit(fixture, 'email-change-email');
    expect(api['changeEmail']).toHaveBeenCalledWith('novo@example.test');
    await click(fixture, 'Reenviar confirmação');
    await click(fixture, 'Consultar verificação');
    expect(api['resendVerification']).toHaveBeenCalledOnce();
    input(fixture, 'phone-label-1-label', 'Pessoal');
    await submit(fixture, 'phone-label-1-label');
    expect(api['updatePhone']).toHaveBeenCalledWith(1, { label: 'Pessoal' });
    await click(fixture, 'Tornar principal');
    expect(api['updatePhone']).toHaveBeenCalledWith(1, { main: true });
    const checkbox = fixture.nativeElement.querySelector('input[type=checkbox]') as HTMLInputElement;
    checkbox.click();
    await fixture.whenStable();
    fixture.detectChanges();
    input(fixture, 'phone-new-label', 'Trabalho');
    input(fixture, 'phone-new-country_code', 'BR');
    input(fixture, 'phone-new-number', '+5511999990002');
    await submit(fixture, 'phone-new-label');
    expect(api['addPhone']).toHaveBeenCalledWith({
      label: 'Trabalho',
      country_code: 'BR',
      number: '+5511999990002',
      main: true,
    });
    await click(fixture, 'Remover telefone');
    expect(api['deletePhone']).toHaveBeenCalledWith(1);
    await click(fixture, 'Atualizar telefones');
    await click(fixture, 'Solicitar exclusão');
    await click(fixture, 'Cancelar');
    expect(api['deleteAccount']).not.toHaveBeenCalled();
    await click(fixture, 'Solicitar exclusão');
    await click(fixture, 'Confirmar exclusão da conta');
    expect(api['deleteAccount']).toHaveBeenCalledOnce();
  });
  it('social enrollment submits mailbox proof request, account data, cancel and refresh controls', async () => {
    session.refresh.mockResolvedValue({ status: 'guest' });
    const fixture = TestBed.createComponent(SocialCompletionPage);
    await fixture.whenStable();
    fixture.detectChanges();
    input(fixture, 'social-mailbox-email', account.email);
    await submit(fixture, 'social-mailbox-email');
    expect(api['requestMailbox']).toHaveBeenCalledWith(account.email);
    expect(fixture.nativeElement.querySelector('#social-registration-name')).toBeNull();
    api['pending'].mockResolvedValueOnce({ provider: 'x', email: account.email, email_verified: true });
    await click(fixture, 'Já confirmei, consultar cadastro');
    expect(fixture.nativeElement.querySelector('#social-registration-email').value).toBe(account.email);
    input(fixture, 'social-registration-name', account.name);
    input(fixture, 'social-registration-username', account.username);
    input(fixture, 'social-registration-email', account.email);
    await submit(fixture, 'social-registration-name');
    expect(api['completeRegistration']).toHaveBeenCalledWith({
      name: account.name,
      username: account.username,
      email: account.email,
    });
    await click(fixture, 'Consultar novamente');
    await click(fixture, 'Cancelar cadastro');
    expect(api['cancelRegistration']).toHaveBeenCalledOnce();
  });
});

describe('Unicode length boundary', () => {
  const validate = unicodeLength(15, 1024);
  it('counts code points and preserves optional empty values', () => {
    expect(validate(new FormControl(null))).toBeNull();
    expect(validate(new FormControl(''))).toBeNull();
    expect(validate(new FormControl('🍲'.repeat(8)))).toEqual({
      minlength: { requiredLength: 15, actualLength: 8 },
    });
    expect(validate(new FormControl(password))).toBeNull();
    expect(validate(new FormControl('🍲'.repeat(1024)))).toBeNull();
    expect(validate(new FormControl('🍲'.repeat(1025)))).toEqual({
      maxlength: { requiredLength: 1024, actualLength: 1025 },
    });
  });
});
