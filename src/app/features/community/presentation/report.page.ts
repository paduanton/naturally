import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommunityApi } from '../data-access/community-api';
import { reportCategories } from '../domain/community';
import { SessionStore } from '../../identity/application/session-store';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { toApiProblem } from '../../../core/api-problem';
@Component({
  selector: 'nat-report-page',
  imports: [ReactiveFormsModule, ButtonDirective, NoticeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="report">
    <p class="eyebrow">SUA VOZ NA NOSSA COZINHA</p>
    <h1>Fale com o Naturally</h1>
    <p>Conte um problema, compartilhe uma ideia ou proponha uma parceria.</p>
    @if (success()) {
      <p role="status">Mensagem recebida. Obrigado por ajudar a melhorar nossa comunidade.</p>
    }
    @if (error()) {
      <nat-notice [message]="error()" />
    }
    <form [formGroup]="form" (ngSubmit)="submit()">
      <label
        >Assunto<input formControlName="title" minlength="5" maxlength="30" required /><small
          >De 5 a 30 caracteres.</small
        ></label
      ><label
        >Categoria<select formControlName="category">
          @for (category of categories; track category) {
            <option [value]="category">{{ labels[category] }}</option>
          }
        </select></label
      ><label
        >Sua mensagem<textarea
          formControlName="description"
          rows="5"
          minlength="10"
          maxlength="255"
          required
        ></textarea
        ><small>De 10 a 255 caracteres.</small></label
      >
      @if (!session.account()) {
        <label
          >Seu nome<input
            formControlName="reporter_name"
            autocomplete="name"
            maxlength="255"
            aria-required="true" /></label
        ><label
          >E-mail de contato<input
            type="email"
            formControlName="email"
            autocomplete="email"
            maxlength="255"
            aria-required="true"
        /></label>
      }
      <button natButton [disabled]="busy()">{{ busy() ? 'Enviando…' : 'Enviar mensagem' }}</button>
    </form>
  </section>`,
  styles: `
    .report {
      max-width: 650px;
      margin: auto;
    }
    h1 {
      font: 2.8rem var(--font-editorial);
    }
    label {
      display: grid;
      gap: 0.5rem;
    }
    textarea,
    select {
      font: inherit;
      padding: 0.75rem;
      background: var(--surface);
      border: 1px solid #998981;
      border-radius: var(--radius);
    }
    small {
      color: var(--text-muted);
    }
    form {
      padding: 1.5rem;
      background: var(--surface);
      border-radius: 1rem;
      border: 1px solid var(--border);
    }
  `,
})
export class ReportPage {
  private readonly api = inject(CommunityApi);
  readonly session = inject(SessionStore);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal(false);
  readonly labels = reportCategories;
  readonly categories = Object.keys(reportCategories);
  readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(30)]],
    category: 'suggestion',
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(255)]],
    reporter_name: '',
    email: ['', Validators.email],
  });
  async submit(): Promise<void> {
    if (this.busy()) return;
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    const signedIn = !!this.session.account();
    if (this.form.invalid || (!signedIn && (!value.reporter_name.trim() || !value.email.trim()))) {
      this.error.set('Confira os campos e seus limites antes de enviar.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.success.set(false);
    try {
      await this.api.report({
        title: value.title.trim(),
        description: value.description.trim(),
        category: value.category,
        ...(!signedIn ? { reporter_name: value.reporter_name.trim(), email: value.email.trim() } : {}),
      });
      this.success.set(true);
      this.form.reset();
    } catch (error) {
      this.error.set(toApiProblem(error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
