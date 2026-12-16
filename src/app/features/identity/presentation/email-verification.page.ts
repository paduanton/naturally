import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionStore, SessionState } from '../application/session-store';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { RetryGate } from '../../../core/retry-gate';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { AuthLayoutComponent } from '../../../shared/ui/templates/auth-layout.component';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { OutcomeComponent } from '../../../shared/ui/molecules/outcome.component';

@Component({
  selector: 'nat-email-verification-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonDirective, AuthLayoutComponent, OutcomeComponent, NoticeComponent],
  providers: [RetryGate],
  host: { '(window:focus)': 'onReturn()' },
  template: `<nat-auth-layout heading="Confirmar e‑mail">
    @let session = state();
    @switch (session.status) {
      @case ('initializing') {
        <p role="status">Consultando sua conta…</p>
      }
      @case ('unavailable') {
        <nat-notice message="Não foi possível consultar sua conta. Tente novamente em instantes." />
        <button natButton (click)="check()" [disabled]="busy()">Tentar novamente</button>
      }
      @case ('guest') {
        <nat-outcome
          title="Entre na sua conta"
          description="Use a conta que recebeu o e-mail. Depois de entrar, abra o link da mensagem neste navegador se a confirmação ainda estiver pendente."
        />
        <a natButton routerLink="/auth/login" [queryParams]="{ intent: 'email-verification' }"
          >Entrar e continuar</a
        >
      }
      @case ('authenticated') {
        @if (hint === 'account-mismatch') {
          <nat-outcome
            title="Confira a conta"
            description="Este link pode pertencer a outra conta. Confira seu perfil e, se precisar, saia e entre com a conta correta."
          />
          <a natButton routerLink="/account">Consultar minha conta</a>
        } @else if (session.account.email_verified) {
          <nat-outcome
            kind="success"
            title="E-mail confirmado"
            description="O endereço da sua conta já está verificado. Que tal escolher a próxima receita?"
          />
          <div class="actions">
            <a natButton routerLink="/recipes">Explorar receitas</a><a routerLink="/account">Minha conta</a>
          </div>
        } @else {
          <nat-outcome
            [kind]="hint === 'invalid' ? 'info' : 'mail'"
            [title]="hint === 'invalid' ? 'Link inválido ou expirado' : 'Confira seu e-mail'"
            [description]="
              hint === 'invalid'
                ? 'Solicite um novo link e abra a mensagem mais recente.'
                : 'Abra o link de confirmação neste navegador, com sua conta conectada. Ao voltar a esta aba, consultaremos sua conta novamente.'
            "
          />
          <p class="email">{{ session.account.email }}</p>
          <p><a routerLink="/settings/profile">Corrigir meu e-mail</a></p>
          @if (problem(); as error) {
            <nat-notice [message]="error.message" [reference]="error.correlationId" />
          }
          <p role="status">{{ feedback() }}</p>
          <div class="actions">
            <button natButton (click)="check()" [disabled]="busy()">Já confirmei, consultar novamente</button>
            <button natButton tone="secondary" (click)="resend()" [disabled]="busy() || gate.blocked()">
              Reenviar confirmação
            </button>
          </div>
        }
      }
    }
  </nat-auth-layout>`,
  styles: `
    .actions {
      display: grid;
      gap: 0.85rem;
      text-align: center;
    }
    .email {
      overflow-wrap: anywhere;
      font-weight: 700;
    }
  `,
})
export class EmailVerificationPage {
  private readonly session = inject(SessionStore);
  private readonly api = inject(IdentityAccountApi);
  readonly gate = inject(RetryGate);
  readonly state = this.session.state;
  // Only advisory messages. Success always requires a verified account in /auth/me.
  readonly hint = inject(ActivatedRoute).snapshot.queryParamMap.get('result');
  readonly busy = signal(false);
  private readonly result = signal<{ owner: SessionState; text?: string; error?: ApiProblem } | null>(null);
  private readonly current = computed(() => (this.result()?.owner === this.state() ? this.result() : null));
  readonly feedback = computed(() => this.current()?.text ?? '');
  readonly problem = computed(() => this.current()?.error);
  onReturn(): void {
    const state = this.state();
    if (state.status === 'authenticated' && !state.account.email_verified && !this.gate.blocked()) {
      void this.check();
    }
  }
  async check() {
    if (this.busy()) return;
    this.busy.set(true);
    this.result.set(null);
    try {
      const previous = this.state();
      const owner = await this.session.restore();
      if (
        previous.status === 'authenticated' &&
        owner.status === 'authenticated' &&
        owner.account.id === previous.account.id &&
        !owner.account.email_verified
      ) {
        this.result.set({
          owner,
          text: 'A confirmação ainda está pendente. Confira também a pasta de spam.',
        });
      }
    } finally {
      this.busy.set(false);
    }
  }
  async resend() {
    const owner = this.state();
    if (
      this.busy() ||
      this.gate.blocked() ||
      owner.status !== 'authenticated' ||
      owner.account.email_verified
    )
      return;
    this.busy.set(true);
    this.result.set(null);
    try {
      await this.api.resendVerification();
      this.result.set({ owner, text: 'Reenvio solicitado. Confira sua caixa de entrada e a pasta de spam.' });
    } catch (e) {
      const error = toApiProblem(e);
      this.gate.accept(error);
      this.result.set({ owner, error });
    } finally {
      this.busy.set(false);
    }
  }
}
