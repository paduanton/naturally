import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { RetryGate } from '../../../core/retry-gate';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { SessionState, SessionStore } from '../application/session-store';
import { privateAccountScope } from '../application/private-account-scope';
import { Phone } from '../domain/identity-contracts';
import { AccountFormComponent, IdentityField } from './account-form.component';
import { ReauthenticationComponent } from './reauthentication.component';
@Component({
  selector: 'nat-profile-settings-page',
  providers: [RetryGate],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonDirective, NoticeComponent, AccountFormComponent, ReauthenticationComponent],
  template: `<section class="settings">
    <a routerLink="/account">Minha conta</a>
    <h1>Seu perfil e contatos</h1>
    @for (account of [session.account()]; track account?.id) {
      @if (account) {
        @if (problem(); as error) {
          <nat-notice [message]="error.message" [reference]="error.correlationId" />
        }
        @if (message()) {
          <p role="status">{{ message() }}</p>
        }
        <details>
          <summary>Confirmar identidade para uma alteração</summary>
          <nat-reauthentication />
        </details>
        <section class="panel">
          <h2>Informações do perfil</h2>
          <nat-account-form
            formId="profile"
            [fields]="profileFields"
            [values]="{ name: account.name, username: account.username, birthday: account.birthday || '' }"
            [busy]="busy()"
            [errors]="problem()?.fields || {}"
            submitLabel="Salvar perfil"
            (submitted)="profile($event)"
          />
        </section>
        <section class="panel">
          <h2>E-mail</h2>
          <p>{{ account.email }} · {{ account.email_verified ? 'Verificado' : 'Verificação pendente' }}</p>
          @if (!account.email_verified) {
            <button natButton tone="secondary" [disabled]="busy() || gate.blocked()" (click)="resend()">
              Reenviar confirmação
            </button>
            <p>
              Após abrir o link recebido, volte e consulte a verificação ou
              <a routerLink="/auth/email-verification">acompanhe a confirmação</a>.
            </p>
            <button natButton tone="secondary" [disabled]="busy()" (click)="refresh()">
              Consultar verificação
            </button>
          }
          <p>
            Ao mudar o e-mail, você precisará entrar novamente. A confirmação irá para o novo endereço e o
            aviso de segurança para o anterior.
          </p>
          <nat-account-form
            formId="email-change"
            [fields]="emailFields"
            [busy]="busy()"
            [errors]="problem()?.fields || {}"
            submitLabel="Alterar e-mail"
            (submitted)="email($event['email'])"
          />
        </section>
        <section class="panel">
          <h2>Telefones</h2>
          <p>
            Até dois contatos. O primeiro deve ser principal. Cadastrar um telefone não verifica sua posse.
          </p>
          @if (loading()) {
            <p role="status">Consultando telefones…</p>
          }
          @if (phones(); as contacts) {
            @if (!contacts.length) {
              <p>Nenhum telefone cadastrado.</p>
            }
            <ul>
              @for (phone of contacts; track phone.id) {
                <li>
                  <strong>{{ phone.label }}</strong>
                  <p>{{ phone.number }} · {{ phone.country_code }} {{ phone.main ? '· Principal' : '' }}</p>
                  <nat-account-form
                    [formId]="'phone-label-' + phone.id"
                    [fields]="labelFields"
                    [values]="{ label: phone.label }"
                    [busy]="busy()"
                    submitLabel="Alterar descrição"
                    (submitted)="renamePhone(phone.id, $event['label'])"
                  />
                  <div class="actions">
                    @if (!phone.main) {
                      <button natButton tone="secondary" [disabled]="busy()" (click)="mainPhone(phone.id)">
                        Tornar principal
                      </button>
                    }
                    <button natButton tone="secondary" [disabled]="busy()" (click)="removePhone(phone.id)">
                      Remover telefone
                    </button>
                  </div>
                </li>
              }
            </ul>
            @if (contacts.length < 2) {
              <label class="choice"
                ><input
                  type="checkbox"
                  [checked]="main() || contacts.length === 0"
                  [disabled]="contacts.length === 0"
                  (change)="main.set(!main())"
                />
                Usar como principal</label
              >
              <nat-account-form
                formId="phone-new"
                [fields]="phoneFields"
                [busy]="busy()"
                [errors]="problem()?.fields || {}"
                submitLabel="Adicionar telefone"
                (submitted)="addPhone($event)"
              />
            }
          }
          <button
            natButton
            class="refresh-phones"
            tone="secondary"
            [disabled]="loading()"
            (click)="loadPhones()"
          >
            Atualizar telefones
          </button>
        </section>
        <section class="panel">
          <h2>Excluir minha conta</h2>
          <p>
            Esta ação remove seu acesso e afeta seus conteúdos públicos. A restauração segue as regras do
            servidor.
          </p>
          @if (!deleting()) {
            <button natButton tone="secondary" (click)="deleting.set(true)">Solicitar exclusão</button>
          } @else {
            <p>Confirma que deseja excluir sua conta?</p>
            <div class="actions">
              <button natButton [disabled]="busy()" (click)="deleteAccount()">
                Confirmar exclusão da conta</button
              ><button natButton tone="secondary" [disabled]="busy()" (click)="deleting.set(false)">
                Cancelar
              </button>
            </div>
          }
        </section>
      }
    }
  </section>`,
  styles: `
    .refresh-phones {
      margin-top: 1rem;
    }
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
    li {
      padding: 1rem 0;
      border-bottom: 1px solid var(--border);
    }
    .actions {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
      margin: 1rem 0;
    }
    .choice {
      display: flex;
      gap: 0.7rem;
      align-items: center;
    }
    .choice input {
      width: 20px;
      min-height: 20px;
    }
    summary {
      cursor: pointer;
      font-weight: 600;
    }
  `,
})
export class ProfileSettingsPage {
  private readonly api = inject(IdentityAccountApi);
  readonly gate = inject(RetryGate);
  private readonly router = inject(Router);
  readonly session = inject(SessionStore);
  readonly phones = signal<Phone[] | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly problem = signal<ApiProblem | null>(null);
  readonly message = signal('');
  readonly main = signal(false);
  readonly deleting = signal(false);
  readonly profileFields: readonly IdentityField[] = [
    { key: 'name', label: 'Seu nome', autocomplete: 'name', maxLength: 255 },
    {
      key: 'username',
      label: 'Nome de usuário',
      autocomplete: 'username',
      minLength: 4,
      maxLength: 20,
      pattern: '^[a-zA-Z0-9]+(?:[._][a-zA-Z0-9]+)?$',
    },
    {
      key: 'birthday',
      label: 'Data de nascimento',
      type: 'date',
      required: false,
      hint: 'Opcional. As regras de idade são verificadas pelo servidor.',
    },
  ];
  readonly emailFields: readonly IdentityField[] = [
    { key: 'email', label: 'Novo e-mail', type: 'email', autocomplete: 'email', maxLength: 255 },
  ];
  readonly labelFields: readonly IdentityField[] = [
    { key: 'label', label: 'Descrição', minLength: 4, maxLength: 15 },
  ];
  readonly phoneFields: readonly IdentityField[] = [
    ...this.labelFields,
    {
      key: 'country_code',
      label: 'País',
      minLength: 2,
      maxLength: 2,
      pattern: '[A-Za-z]{2}',
      hint: 'Código de duas letras, por exemplo BR.',
    },
    {
      key: 'number',
      label: 'Número de celular',
      type: 'tel',
      autocomplete: 'tel',
      maxLength: 16,
      pattern: '\\+[1-9][0-9]{1,14}',
      hint: 'Formato internacional, incluindo + e código do país.',
    },
  ];
  private readonly scope = privateAccountScope(
    () => {
      this.loading.set(false);
      this.phones.set(null);
      this.deleting.set(false);
      this.main.set(false);
      this.problem.set(null);
      this.message.set('');
    },
    () => this.loadPhones(),
  );
  async loadPhones(): Promise<void> {
    const owner = this.scope();
    if (this.loading() || owner.id === undefined) return;
    this.loading.set(true);
    try {
      const contacts = await this.api.phones();
      if (this.scope() === owner) this.phones.set(contacts);
    } catch (error) {
      if (this.scope() === owner) this.problem.set(toApiProblem(error));
    } finally {
      if (this.scope() === owner) this.loading.set(false);
    }
  }
  async profile(values: Record<string, string>) {
    await this.run(async () => {
      await this.api.changeProfile({
        name: values['name'],
        username: values['username'],
        birthday: values['birthday'] || null,
      });
      // Editing a profile keeps the current account mounted while /me revalidates it.
      await this.checkSession(await this.session.restore());
    });
  }
  async email(email: string) {
    await this.run(async () => {
      await this.api.changeEmail(email);
      await this.checkSession(await this.session.refresh({ notifyTabs: true }));
    });
  }
  async resend() {
    if (!this.gate.blocked())
      await this.run(() => this.api.resendVerification(), {
        message: 'Reenvio solicitado. Confira sua caixa de entrada e a pasta de spam.',
        gate: this.gate,
      });
  }
  async refresh() {
    await this.run(async () => this.checkSession(await this.session.restore()));
  }
  async addPhone(values: Record<string, string>) {
    await this.run(async () => {
      await this.api.addPhone({
        label: values['label'],
        country_code: values['country_code'],
        number: values['number'],
        main: this.main() || this.phones()?.length === 0,
      });
      await this.loadPhones();
    });
  }
  async renamePhone(id: number, label: string) {
    await this.run(async () => {
      await this.api.updatePhone(id, { label });
      await this.loadPhones();
    });
  }
  async mainPhone(id: number) {
    await this.run(async () => {
      await this.api.updatePhone(id, { main: true });
      await this.loadPhones();
    });
  }
  async removePhone(id: number) {
    await this.run(async () => {
      await this.api.deletePhone(id);
      await this.loadPhones();
    });
  }
  async deleteAccount() {
    if (this.deleting())
      await this.run(async () => {
        await this.api.deleteAccount();
        await this.session.refresh({ notifyTabs: true });
        await this.router.navigateByUrl('/auth/login');
      });
  }
  private async checkSession(state: SessionState): Promise<void> {
    if (state.status === 'guest') await this.router.navigateByUrl('/auth/login');
    else if (state.status === 'unavailable') throw new Error('Session unavailable');
  }
  private async run(
    action: () => Promise<void>,
    options?: { message: string; gate: RetryGate },
  ): Promise<void> {
    if (this.busy()) return;
    const owner = this.scope();
    this.busy.set(true);
    this.problem.set(null);
    this.message.set('');
    try {
      await action();
      if (owner === this.scope()) this.message.set(options?.message ?? 'Operação concluída.');
    } catch (error) {
      if (owner !== this.scope()) return;
      const problem = toApiProblem(error);
      this.problem.set(problem);
      options?.gate.accept(problem);
    } finally {
      this.busy.set(false);
    }
  }
}
