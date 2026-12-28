import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { OutcomeComponent } from '../../../shared/ui/molecules/outcome.component';
import { RetryGate } from '../../../core/retry-gate';
import { AuthLayoutComponent } from '../../../shared/ui/templates/auth-layout.component';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { consumeProofFragment, PendingRegistration } from '../domain/identity-contracts';
import { safeReturnUrl } from '../domain/account';
import { OAuthFailure } from '../domain/oauth-failure';
import { notifyOpener, SOCIAL_WINDOW } from '../application/social-auth';
import { SessionStore } from '../application/session-store';
import { AccountFormComponent, IdentityField } from './account-form.component';
@Component({
  selector: 'nat-social-completion-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [RetryGate],
  imports: [
    RouterLink,
    ButtonDirective,
    NoticeComponent,
    OutcomeComponent,
    AuthLayoutComponent,
    AccountFormComponent,
  ],
  template: `<nat-auth-layout heading="Vamos concluir seu acesso">
    @if (failure) {
      <nat-notice [message]="failure.message" />
    }
    @if (busy()) {
      <p role="status">Consultando sua conta…</p>
    }
    @if (problem(); as error) {
      @if (error.status === 401) {
        <nat-outcome
          title="Acesso não concluído"
          description="A autorização pode ter sido cancelada ou expirado. Volte para entrar e inicie o acesso novamente."
        />
      } @else {
        <nat-notice [message]="error.message" [reference]="error.correlationId" />
      }
    }
    @if (message()) {
      <p role="status">{{ message() }}</p>
    }
    @if (pending(); as registration) {
      @if (registration.email_verified && registration.email) {
        <p>
          Complete os dados para criar sua conta Naturally. Para usar outro endereço, confirme-o primeiro.
        </p>
        <nat-account-form
          formId="social-registration"
          [fields]="fields"
          [values]="{ email: registration.email || '' }"
          [busy]="busy()"
          [errors]="problem()?.fields || {}"
          submitLabel="Criar minha conta"
          (submitted)="complete($event)"
        />
      } @else {
        <nat-outcome
          kind="mail"
          title="Confirme seu e-mail primeiro"
          description="Envie o link para um endereço seu. Depois de confirmar, você poderá escolher seu nome de usuário."
        />
      }
      <details [open]="!registration.email_verified">
        <summary>Confirmar ou alterar meu e-mail</summary>
        <p>
          Abra o link recebido neste mesmo navegador. Se sua conta já usa este e-mail, entre nela e vincule o
          provedor em Segurança.
        </p>
        <nat-account-form
          formId="social-mailbox"
          [fields]="emailFields"
          [values]="{ email: registration.email || '' }"
          [busy]="busy() || gate.blocked()"
          submitLabel="Enviar confirmação"
          (submitted)="sendEmail($event['email'])"
        />
        <button natButton tone="secondary" [disabled]="busy()" (click)="load()">
          Já confirmei, consultar cadastro
        </button>
      </details>
      <button natButton tone="secondary" [disabled]="busy()" (click)="cancel()">Cancelar cadastro</button>
    } @else if (!busy() && !failure) {
      <button natButton tone="secondary" (click)="load()">Consultar novamente</button>
    }
    @if (failure && account()) {
      <p><a routerLink="/settings/security">Revisar métodos de acesso</a></p>
    } @else {
      <p><a routerLink="/auth/login">Voltar para entrar</a></p>
    }
  </nat-auth-layout>`,
})
export class SocialCompletionPage {
  readonly gate = inject(RetryGate);
  private readonly api = inject(IdentityAccountApi);
  private readonly session = inject(SessionStore);
  readonly account = this.session.account;
  private readonly browser = inject(SOCIAL_WINDOW);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly mode = this.route.snapshot.data['mode'];
  readonly failure = this.mode === 'complete' ? OAuthFailure.fromSearch(this.browser.location.search) : null;
  private readonly destination = safeReturnUrl(this.route.snapshot.queryParamMap?.get('returnUrl') ?? null);
  readonly pending = signal<PendingRegistration | null>(null);
  readonly busy = signal(false);
  readonly problem = signal<ApiProblem | null>(null);
  readonly message = signal('');
  readonly fields: readonly IdentityField[] = [
    { key: 'name', label: 'Seu nome', autocomplete: 'name', maxLength: 255 },
    {
      key: 'username',
      label: 'Nome de usuário',
      autocomplete: 'username',
      minLength: 4,
      maxLength: 20,
      pattern: '^[a-zA-Z0-9]+(?:[._][a-zA-Z0-9]+)?$',
    },
    { key: 'email', label: 'E-mail', type: 'email', autocomplete: 'email', maxLength: 255 },
  ];
  readonly emailFields = [this.fields[2]];
  constructor() {
    const cleanup = notifyOpener(this.browser, this.failure);
    inject(DestroyRef).onDestroy(cleanup);
    if (!this.failure) void this.load();
  }
  async load(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.pending.set(null);
    this.message.set('');
    this.problem.set(null);
    try {
      if (this.mode === 'verify-email') {
        const proof = consumeProofFragment(this.browser.location, this.browser.history);
        if (proof.token) await this.api.verifyMailbox(proof.token);
      }
      const state = await this.session.refresh();
      if (state.status === 'unavailable') throw new Error('Session unavailable');
      if (state.status === 'authenticated') {
        this.message.set('Acesso concluído. Você pode voltar à janela principal.');
        if (!this.browser.opener) await this.router.navigateByUrl(this.destination);
      } else this.pending.set(await this.api.pending());
    } catch (error) {
      this.problem.set(toApiProblem(error));
    } finally {
      this.busy.set(false);
    }
  }
  async complete(values: Record<string, string>): Promise<void> {
    await this.run(async () => {
      await this.api.completeRegistration({
        name: values['name'],
        username: values['username'],
        email: values['email'],
      });
      this.pending.set(null);
      if ((await this.session.refresh({ notifyTabs: true })).status === 'authenticated')
        await this.router.navigateByUrl(this.destination);
      else this.message.set('Cadastro enviado. Consulte sua sessão antes de continuar.');
    });
  }
  async sendEmail(email: string): Promise<void> {
    if (this.gate.blocked()) return;
    await this.run(async () => {
      try {
        await this.api.requestMailbox(email);
      } catch (error) {
        this.gate.accept(toApiProblem(error));
        throw error;
      }
      this.message.set('Se o envio estiver disponível, você receberá as instruções por e-mail.');
    });
  }
  async cancel(): Promise<void> {
    await this.run(async () => {
      await this.api.cancelRegistration();
      await this.router.navigateByUrl('/auth/login');
    });
  }
  private async run(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.problem.set(null);
    this.message.set('');
    try {
      await action();
    } catch (error) {
      this.problem.set(toApiProblem(error));
    } finally {
      this.busy.set(false);
    }
  }
}
