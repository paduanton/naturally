import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { OutcomeComponent } from '../../../shared/ui/molecules/outcome.component';
import { RetryGate } from '../../../core/retry-gate';
import { AuthLayoutComponent } from '../../../shared/ui/templates/auth-layout.component';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { consumeProofFragment } from '../domain/identity-contracts';
import { SOCIAL_WINDOW } from '../application/social-auth';
import { AccountFormComponent, IdentityField } from './account-form.component';
import { SocialButtonsComponent } from './social-buttons.component';
const emailField: IdentityField = {
  key: 'email',
  label: 'E-mail',
  type: 'email',
  autocomplete: 'email',
  maxLength: 255,
};
export const passwordFields: readonly IdentityField[] = [
  {
    key: 'password',
    label: 'Nova senha',
    type: 'password',
    autocomplete: 'new-password',
    minLength: 15,
    maxLength: 1024,
    hint: 'Use de 15 a 1024 caracteres.',
  },
  {
    key: 'password_confirmation',
    label: 'Confirme a nova senha',
    type: 'password',
    autocomplete: 'new-password',
    minLength: 15,
    maxLength: 1024,
  },
];
@Component({
  selector: 'nat-recovery-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [RetryGate],
  imports: [
    RouterLink,
    NoticeComponent,
    OutcomeComponent,
    AuthLayoutComponent,
    AccountFormComponent,
    SocialButtonsComponent,
  ],
  template: `<nat-auth-layout [heading]="heading">
    @if (problem(); as error) {
      <nat-notice [message]="error.message" [reference]="error.correlationId" />
    }
    @if (done()) {
      @if (isConsuming) {
        <nat-outcome
          kind="success"
          [title]="restoring ? 'Conta restaurada' : 'Senha atualizada'"
          description="Entre com a nova senha para continuar."
        />
      } @else {
        <nat-outcome
          kind="mail"
          title="Confira seu e-mail"
          description="Se os dados permitirem esta operação, enviaremos as instruções por e-mail. Confira também a pasta de spam."
        />
      }
    } @else if (invalidProof) {
      <nat-outcome
        title="Precisamos de um novo link"
        description="Este link está incompleto ou inválido. Solicite novas instruções."
      />
      <a [href]="restoring ? '/auth/restore-account' : '/auth/forgot-password'">Solicitar novas instruções</a>
    } @else {
      <p>
        {{
          isConsuming
            ? 'Escolha uma nova senha para sua conta.'
            : 'Informe o e-mail da conta. A resposta não informa se ele está cadastrado.'
        }}
      </p>
      <nat-account-form
        #credentials
        formId="recovery"
        [fields]="fields"
        [values]="initialValues"
        [busy]="busy() || gate.blocked()"
        [errors]="problem()?.fields || {}"
        [submitLabel]="isConsuming ? 'Salvar nova senha' : 'Enviar instruções'"
        (submitted)="submit($event, credentials)"
      />
      @if (restoring && !isConsuming) {
        <nat-social-buttons purpose="restore" label="Restaurar com" />
      } @else if (!isConsuming) {
        <p>Excluiu sua conta? <a routerLink="/auth/restore-account">Solicitar restauração</a></p>
      }
    }
    <p><a routerLink="/auth/login">Voltar para entrar</a></p>
  </nat-auth-layout>`,
})
export class RecoveryPage {
  readonly gate = inject(RetryGate);
  private readonly api = inject(IdentityAccountApi);
  private readonly browser = inject(SOCIAL_WINDOW);
  private readonly mode = inject(ActivatedRoute).snapshot.data['mode'] as string | undefined;
  private proof = consumeProofFragment(this.browser.location, this.browser.history);
  readonly restoring = this.mode === 'restore';
  readonly isConsuming = this.mode === 'reset' || (this.restoring && !!this.proof.token);
  readonly invalidProof = this.isConsuming && (!/^[a-f0-9]{64}$/.test(this.proof.token) || !this.proof.email);
  readonly heading = this.restoring
    ? 'Restaurar minha conta'
    : this.isConsuming
      ? 'Uma nova senha'
      : 'Recuperar meu acesso';
  readonly fields = this.isConsuming ? passwordFields : [emailField];
  readonly initialValues = { email: this.proof.email };
  readonly busy = signal(false);
  readonly done = signal(false);
  readonly problem = signal<ApiProblem | null>(null);
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.proof = { email: '', token: '' };
    });
  }
  async submit(values: Record<string, string>, credentials: AccountFormComponent): Promise<void> {
    if (this.busy() || this.gate.blocked() || this.done() || this.invalidProof) return;
    this.busy.set(true);
    this.problem.set(null);
    try {
      if (this.isConsuming) {
        await this.api.resetPassword(
          {
            email: this.proof.email,
            token: this.proof.token,
            password: values['password'],
            password_confirmation: values['password_confirmation'],
          },
          this.restoring,
        );
        this.proof = { email: '', token: '' };
        credentials.clearCredentials();
      } else await this.api.requestRecovery(values['email'], this.restoring);
      this.done.set(true);
    } catch (error) {
      const problem = toApiProblem(error);
      this.problem.set(problem);
      this.gate.accept(problem);
    } finally {
      this.busy.set(false);
    }
  }
}
