import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { SessionStore } from '../application/session-store';
import { privateAccountScope } from '../application/private-account-scope';
import { notifyOpener, SOCIAL_WINDOW } from '../application/social-auth';
import { OAuthFailure } from '../domain/oauth-failure';
import { PROVIDERS, SessionPage, SocialAccountPage } from '../domain/identity-contracts';
import { AccountFormComponent } from './account-form.component';
import { passwordFields } from './recovery.page';
import { ReauthenticationComponent } from './reauthentication.component';
import { SocialButtonsComponent } from './social-buttons.component';
@Component({
  selector: 'nat-security-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    ButtonDirective,
    NoticeComponent,
    AccountFormComponent,
    ReauthenticationComponent,
    SocialButtonsComponent,
  ],
  template: `<section class="settings">
    <a routerLink="/account">Minha conta</a>
    <h1>Segurança da conta</h1>
    @if (failure) {
      <nat-notice [message]="failure.message" />
    }
    @for (account of [session.account()]; track account?.id) {
      @if (account) {
        @if (problem(); as error) {
          <nat-notice [message]="error.message" [reference]="error.correlationId" />
        }
        @if (message()) {
          <p role="status">{{ message() }}</p>
        }
        @if (loading()) {
          <p role="status">Consultando sessões e vínculos…</p>
        }
        <details>
          <summary>Confirmar identidade para uma alteração</summary>
          <nat-reauthentication />
        </details>
        <section class="panel">
          <h2>Sua senha</h2>
          <p>
            Ao definir ou alterar sua senha, as sessões anteriores serão encerradas. Você receberá um aviso de
            segurança por e-mail.
          </p>
          <label class="choice"
            ><input type="checkbox" [checked]="establish()" (change)="establish.set(!establish())" /> Estou
            definindo a primeira senha de uma conta social</label
          >
          <nat-account-form
            formId="change-password"
            [fields]="passwordFields"
            [busy]="busy()"
            [errors]="problem()?.fields || {}"
            [submitLabel]="establish() ? 'Definir primeira senha' : 'Alterar senha'"
            (submitted)="password($event)"
          />
        </section>
        <section class="panel">
          <h2>Onde sua conta está conectada</h2>
          <p>As referências representam suas sessões, sem expor credenciais ou endereço IP.</p>
          @if (sessions(); as page) {
            @if (!page.data.length) {
              <p>Nenhuma sessão disponível.</p>
            }
            <ul>
              @for (entry of page.data; track entry.reference) {
                <li>
                  <div>
                    <strong>{{ entry.current ? 'Esta sessão' : 'Outra sessão' }}</strong><br /><span
                      >Última atividade: {{ entry.last_seen_at | date: 'dd/MM/yyyy, HH:mm' }}</span
                    >
                  </div>
                  <button natButton tone="secondary" [disabled]="busy()" (click)="revoke(entry.reference)">
                    {{ entry.current ? 'Encerrar esta sessão' : 'Encerrar' }}
                  </button>
                </li>
              }
            </ul>
            <div class="actions">
              <button
                natButton
                tone="secondary"
                [disabled]="busy() || page.meta.current_page <= 1"
                (click)="load(page.meta.current_page - 1)"
              >
                Anteriores</button
              ><span>Página {{ page.meta.current_page }}</span
              ><button
                natButton
                tone="secondary"
                [disabled]="busy() || page.meta.current_page * page.meta.per_page >= page.meta.total"
                (click)="load(page.meta.current_page + 1)"
              >
                Próximas
              </button>
            </div>
            <button natButton tone="secondary" [disabled]="busy()" (click)="revokeOthers()">
              Encerrar outras sessões
            </button>
          }
        </section>
        <section class="panel">
          <h2>Contas vinculadas</h2>
          <p>
            Vincular um provedor é uma ação explícita. O último método disponível de acesso é protegido pelo
            servidor.
          </p>
          @if (socialAccounts(); as page) {
            @if (!page.data.length) {
              <p>Nenhum provedor vinculado.</p>
            }
            <ul>
              @for (entry of page.data; track entry.id) {
                <li>
                  <span>{{ labels[entry.provider] }}</span><button
                    natButton
                    tone="secondary"
                    [disabled]="busy()"
                    (click)="unlink(entry.id)"
                  >
                    Desvincular {{ labels[entry.provider] }}
                  </button>
                </li>
              }
            </ul>
          }
          <nat-social-buttons purpose="link" label="Vincular" (completed)="load()" />
        </section>
        <button natButton tone="secondary" [disabled]="loading()" (click)="load()">
          Atualizar informações
        </button>
      }
    }
  </section>`,
  styles: `
    .settings {
      max-width: 800px;
      margin: 2rem auto;
    }
    h1 {
      font: 2.4rem var(--font-editorial);
    }
    h2 {
      font: 1.5rem var(--font-editorial);
    }
    .panel,
    details {
      padding: 1.5rem;
      margin: 1.5rem 0;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
    }
    ul {
      padding: 0;
      list-style: none;
    }
    li,
    .actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin: 1rem 0;
      flex-wrap: wrap;
    }
    .choice {
      display: flex;
      gap: 0.7rem;
      align-items: center;
    }
    .choice input {
      flex: 0 0 20px;
      min-height: 20px;
    }
    @media (max-width: 32rem) {
      .actions {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.6rem;
      }
      .actions span {
        grid-area: 1 / 1 / 2 / -1;
        text-align: center;
      }
      .actions button {
        padding-inline: 0.4rem;
      }
      .panel,
      details {
        padding: 1rem;
      }
      h1 {
        font-size: clamp(1.8rem, 9vw, 2.4rem);
      }
    }
    summary {
      cursor: pointer;
      font-weight: 600;
    }
  `,
})
export class SecurityPage {
  private readonly browser = inject(SOCIAL_WINDOW);
  readonly failure = OAuthFailure.fromSearch(this.browser.location.search);
  private readonly api = inject(IdentityAccountApi);
  readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  readonly sessions = signal<SessionPage | null>(null);
  readonly socialAccounts = signal<SocialAccountPage | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly problem = signal<ApiProblem | null>(null);
  readonly message = signal('');
  readonly establish = signal(false);
  readonly passwordFields = passwordFields;
  readonly labels = PROVIDERS;
  readonly form = viewChild(AccountFormComponent);
  private readonly scope = privateAccountScope(
    () => {
      this.loading.set(false);
      this.sessions.set(null);
      this.socialAccounts.set(null);
      this.establish.set(false);
      this.problem.set(null);
      this.message.set('');
    },
    () => this.load(),
  );
  constructor() {
    inject(DestroyRef).onDestroy(notifyOpener(this.browser, this.failure));
  }
  async load(page = 1): Promise<void> {
    const owner = this.scope();
    if (this.loading() || owner.id === undefined) return;
    this.loading.set(true);
    this.problem.set(null);
    try {
      const [sessions, links] = await Promise.all([this.api.sessions(page), this.api.socialAccounts()]);
      if (this.scope() === owner) {
        this.sessions.set(sessions);
        this.socialAccounts.set(links);
      }
    } catch (error) {
      if (this.scope() === owner) this.problem.set(toApiProblem(error));
    } finally {
      if (this.scope() === owner) this.loading.set(false);
    }
  }
  async password(values: Record<string, string>): Promise<void> {
    await this.run(async () => {
      await this.api.changePassword(
        { password: values['password'], password_confirmation: values['password_confirmation'] },
        this.establish(),
      );
      this.form()?.clearCredentials();
      await this.afterSensitiveChange();
    });
  }
  async revoke(reference: string): Promise<void> {
    await this.run(async () => {
      await this.api.revokeSession(reference);
      await this.afterSensitiveChange();
    });
  }
  async revokeOthers(): Promise<void> {
    await this.run(async () => {
      await this.api.revokeOtherSessions();
      await this.load();
    });
  }
  async unlink(id: number): Promise<void> {
    await this.run(async () => {
      await this.api.unlinkSocial(id);
      await this.afterSensitiveChange();
    });
  }
  private async afterSensitiveChange(): Promise<void> {
    const state = await this.session.refresh({ notifyTabs: true });
    if (state.status === 'guest') await this.router.navigateByUrl('/auth/login');
    else if (state.status === 'authenticated') await this.load();
    else throw new Error('Session unavailable');
  }
  private async run(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.problem.set(null);
    this.message.set('');
    try {
      await action();
      this.message.set('Operação concluída.');
    } catch (error) {
      this.problem.set(toApiProblem(error));
    } finally {
      this.busy.set(false);
    }
  }
}
