import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { SessionStore, SessionState } from '../app/features/identity/application/session-store';
import { IdentityAccountApi } from '../app/features/identity/data-access/identity-account-api';
import { EmailVerificationPage } from '../app/features/identity/presentation/email-verification.page';
import { safeReturnUrl } from '../app/features/identity/domain/account';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';

const account = {
  id: 1,
  name: 'Ana',
  username: 'cozinha',
  email: 'ana@example.test',
  birthday: null,
  email_verified: false,
};
function render(result = 'success', emailVerificationIntent = false) {
  const state = signal<SessionState>({ status: 'authenticated', account });
  const restore = vi.fn(async () => state());
  const resendVerification = vi.fn(async () => undefined);
  const confirmVerification = vi.fn(async () => undefined);
  const refresh = vi.fn(async () => state());
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ result }) } } },
      { provide: RUNTIME_CONFIG, useValue: { emailVerificationIntent } },
      { provide: SessionStore, useValue: { state, restore, refresh } },
      { provide: IdentityAccountApi, useValue: { resendVerification, confirmVerification } },
    ],
  });
  const f = TestBed.createComponent(EmailVerificationPage);
  const view = () => {
    f.detectChanges();
    return f.nativeElement.textContent as string;
  };
  return {
    state,
    restore,
    refresh,
    confirmVerification,
    resendVerification,
    f,
    view,
    page: f.componentInstance,
  };
}
describe('verificação do e-mail da conta atual', () => {
  it('exige clique, não repete a escrita e só anuncia sucesso depois de me', async () => {
    const { page, f, state, view, refresh, confirmVerification } = render('ready', true);
    expect(view()).toContain('Confirmar este e-mail');
    expect(confirmVerification).not.toHaveBeenCalled();
    f.nativeElement.querySelector('button').click();
    await page.confirm();
    await f.whenStable();
    expect(confirmVerification).toHaveBeenCalledOnce();
    expect(refresh).toHaveBeenCalledWith({ notifyTabs: true });
    expect(view()).not.toContain('E-mail confirmado');
    await page.confirm();
    expect(confirmVerification).toHaveBeenCalledOnce();
    state.set({ status: 'authenticated', account: { ...account, email_verified: true } });
    expect(view()).toContain('E-mail confirmado');
  });
  it('descarta a intenção ao trocar de conta', async () => {
    const { state, page, view, confirmVerification } = render('ready', true);
    state.set({ status: 'authenticated', account: { ...account, id: 42 } });
    expect(view()).not.toContain('Confirmar este e-mail');
    await page.confirm();
    expect(confirmVerification).not.toHaveBeenCalled();
  });
  it.each([403, 419, 429, 503])('não confirma após erro %i', async (status) => {
    const { page, view, refresh, confirmVerification } = render('ready', true);
    confirmVerification.mockRejectedValueOnce(new HttpErrorResponse({ status }));
    await page.confirm();
    expect(view()).not.toContain('E-mail confirmado');
    expect(page.problem()?.status).toBe(status);
    expect(view().includes('Confirmar este e-mail')).toBe(status !== 403);
    expect(refresh).not.toHaveBeenCalled();
  });
  it('reconsulta uma conta pendente ao voltar à janela sem repetir o envio', async () => {
    const { f, state, restore, resendVerification, view } = render();
    view();
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new Event('focus'));
    await f.whenStable();
    expect(restore).toHaveBeenCalledOnce();
    state.set({ status: 'authenticated', account: { ...account, email_verified: true } });
    window.dispatchEvent(new Event('focus'));
    expect(view()).toContain('E-mail confirmado');
    state.set({ status: 'guest' });
    window.dispatchEvent(new Event('focus'));
    expect(restore).toHaveBeenCalledOnce();
    expect(resendVerification).not.toHaveBeenCalled();
  });
  it('não aplica resultado da aba anterior quando a conta muda', async () => {
    const { state, restore, page } = render();
    restore.mockImplementationOnce(async () => {
      state.set({ status: 'authenticated', account: { ...account, id: account.id + 1 } });
      return state();
    });
    await page.check();
    expect(page.feedback()).toBe('');
  });
  it('permite consultar, reenviar e recuperar indisponibilidade pelos botões da tela', async () => {
    const { view, f, state, resendVerification, restore } = render();
    const press = async (label: string) => {
      view();
      const buttons = Array.from<HTMLElement>(f.nativeElement.querySelectorAll('button'));
      buttons.find((button) => button.textContent?.includes(label))!.click();
      await f.whenStable();
    };
    await press('Reenviar confirmação');
    expect(resendVerification).toHaveBeenCalledOnce();
    await press('Já confirmei');
    expect(restore).toHaveBeenCalledOnce();
    state.set({ status: 'unavailable' });
    await press('Tentar novamente');
    expect(restore).toHaveBeenCalledTimes(2);
  });
  it('ignora sucesso na URL e usa somente a sessão para mostrar confirmação', async () => {
    const { view, page, state, restore, resendVerification } = render();
    expect(view()).toContain('Confira seu e-mail');
    expect(view()).not.toContain('E-mail confirmado');
    await page.resend();
    expect(view()).toContain('Reenvio solicitado');
    await Promise.all([page.check(), page.check()]);
    expect(restore).toHaveBeenCalledOnce();
    expect(view()).toContain('ainda está pendente');
    state.set({ status: 'authenticated', account: { ...account, email_verified: true } });
    expect(view()).toContain('E-mail confirmado');
    expect(view()).not.toContain('Reenviar');
    await page.resend();
    expect(resendVerification).toHaveBeenCalledOnce();
  });
  it('oferece retomada interna, consulta indisponível e espera sem expor a conta', async () => {
    const { view, state, f, page, resendVerification } = render();
    state.set({ status: 'guest' });
    expect(view()).toContain('Entre na sua conta');
    expect(f.nativeElement.querySelector('a').getAttribute('href')).toContain('intent=email-verification');
    await page.resend();
    expect(resendVerification).not.toHaveBeenCalled();
    state.set({ status: 'unavailable' });
    expect(view()).toContain('Tentar novamente');
    state.set({ status: 'initializing' });
    expect(view()).toContain('Consultando');
    expect(safeReturnUrl('/auth/email-verification')).toBe('/auth/email-verification');
    expect(safeReturnUrl('/auth/email-verification?next=//example.test')).toBe('/account');
  });
  it.each([
    ['invalid', 'Link inválido'],
    ['account-mismatch', 'Confira a conta'],
    ['ready', 'Confira seu e-mail'],
    ['rate-limited', 'Muitas tentativas de confirmação'],
    ['unavailable', 'Confirmação temporariamente indisponível'],
    ['unknown', 'Confira seu e-mail'],
  ])('interpreta apenas avisos públicos %s', (result, text) => {
    const { view } = render(result);
    expect(view()).toContain(text);
  });
  it.each(['rate-limited', 'unavailable'])('não reenvia nem confirma pelo retorno %s', (result) => {
    const { state, view, resendVerification } = render(result);
    expect(view()).not.toContain('E-mail confirmado');
    expect(view()).not.toContain('Reenviar confirmação');
    expect(resendVerification).not.toHaveBeenCalled();
    state.set({ status: 'authenticated', account: { ...account, email_verified: true } });
    expect(view()).toContain('E-mail confirmado');
    state.set({ status: 'guest' });
    expect(view()).toContain('Entre na sua conta');
    expect(view()).not.toContain(account.email);
  });
  it('bloqueia requisições concorrentes e respeita Retry-After sem repetir', async () => {
    vi.useFakeTimers();
    try {
      const { view, resendVerification, restore, page } = render();
      resendVerification.mockRejectedValueOnce(
        new HttpErrorResponse({ status: 429, headers: new HttpHeaders({ 'Retry-After': '2' }) }),
      );
      await Promise.all([page.resend(), page.resend()]);
      expect(view()).toContain('Muitas tentativas');
      page.onReturn();
      expect(restore).not.toHaveBeenCalled();
      await page.resend();
      vi.advanceTimersByTime(2000);
      expect(resendVerification).toHaveBeenCalledOnce();
      await page.resend();
      expect(resendVerification).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
  it('descarta o resultado de outra sessão enquanto o envio estava em curso', async () => {
    const { view, state, page } = render();
    const request = page.resend();
    state.set({ status: 'authenticated', account: { ...account, id: 2 } });
    await request;
    expect(view()).not.toContain('Reenvio solicitado');
  });
});
