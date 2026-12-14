import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { toApiProblem } from '../../../core/api-problem';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { AccountFormComponent, IdentityField } from './account-form.component';
import { SocialButtonsComponent } from './social-buttons.component';
@Component({
  selector: 'nat-reauthentication',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AccountFormComponent, SocialButtonsComponent, NoticeComponent],
  template: `<section aria-label="Confirmar identidade">
    <h2>Confirme sua identidade</h2>
    <p>
      Alterações sensíveis podem pedir uma confirmação recente. Use sua senha ou um provedor já vinculado.
      Depois, repita a ação desejada.
    </p>
    @if (message()) {
      <p role="status">{{ message() }}</p>
    }
    @if (error()) {
      <nat-notice [message]="error()" />
    }
    <nat-account-form
      #credentials
      formId="confirm-password"
      [fields]="fields"
      [busy]="busy()"
      submitLabel="Confirmar com senha"
      (submitted)="confirm($event['password'], credentials)"
    />
    <nat-social-buttons purpose="confirm" label="Confirmar com" (completed)="socialConfirmed()" />
  </section>`,
})
export class ReauthenticationComponent {
  private readonly api = inject(IdentityAccountApi);
  readonly confirmed = output<void>();
  readonly busy = signal(false);
  readonly message = signal('');
  readonly error = signal('');
  readonly fields: readonly IdentityField[] = [
    {
      key: 'password',
      label: 'Senha atual',
      type: 'password',
      autocomplete: 'current-password',
      maxLength: 1024,
    },
  ];
  async confirm(password: string, credentials: AccountFormComponent): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      await this.api.confirmPassword(password);
      credentials.clearCredentials();
      this.socialConfirmed();
    } catch (error) {
      this.error.set(toApiProblem(error).message);
    } finally {
      this.busy.set(false);
    }
  }
  socialConfirmed(): void {
    this.message.set('Identidade confirmada. Você pode repetir a alteração desejada.');
    this.confirmed.emit();
  }
}
