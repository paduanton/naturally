import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionStore } from '../application/session-store';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
@Component({
  selector: 'nat-account-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NoticeComponent, ButtonDirective],
  template: `<section class="account">
    <p class="eyebrow">SUA CONTA</p>
    @if (session.account(); as account) {
      <h1>Olá, {{ account.name }}.</h1>
      <p>Que bom compartilhar esta mesa com você.</p>
      <dl>
        <dt>Nome de usuário</dt>
        <dd>{{ account.username }}</dd>
        <dt>E-mail</dt>
        <dd>{{ account.email }}</dd>
        <dt>Verificação do e-mail</dt>
        <dd>
          @if (account.email_verified) {
            Verificado
          } @else {
            Pendente · <a routerLink="/auth/email-verification">Confirmar meu e-mail</a>
          }
        </dd>
      </dl>
      <p>
        <a routerLink="/settings/profile">Editar perfil e contatos</a> ·
        <a routerLink="/settings/security">Segurança e sessões</a>
      </p>
      <button natButton tone="secondary" (click)="logout()" [disabled]="busy()">
        {{ busy() ? 'Saindo…' : 'Sair da conta' }}
      </button>
    } @else {
      <h1>Consulte sua sessão</h1>
      <p>Sua conta não está disponível nesta tela.</p>
      <a routerLink="/auth/login">Voltar para entrar</a>
    }
    @if (problem(); as error) {
      <nat-notice [message]="error.message" [reference]="error.correlationId" />
    }
  </section>`,
  styles: `
    .account {
      max-width: 680px;
      margin: 3rem auto;
      padding: 2rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 1.5rem;
    }
    h1 {
      font: 2.5rem var(--font-editorial);
    }
    dl {
      display: grid;
      gap: 0.6rem;
      margin: 2rem 0;
    }
    dt {
      color: var(--text-muted);
      font-size: 0.85rem;
    }
    dd {
      margin: 0 0 0.5rem;
      overflow-wrap: anywhere;
    }
  `,
})
export class AccountPage {
  readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  readonly busy = signal(false);
  readonly problem = signal<ApiProblem | null>(null);
  async logout(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.problem.set(null);
    try {
      await this.session.logout();
      await this.router.navigateByUrl('/auth/login');
    } catch (error) {
      this.problem.set(toApiProblem(error));
    } finally {
      this.busy.set(false);
    }
  }
}
