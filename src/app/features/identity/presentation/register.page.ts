import { focusFirstInvalid } from './form-focus';
import { ElementRef, ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { safeReturnUrl } from '../domain/account';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { FieldComponent } from '../../../shared/ui/molecules/field.component';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { AuthLayoutComponent } from '../../../shared/ui/templates/auth-layout.component';
import { SessionStore } from '../application/session-store';
import { RetryGate } from '../../../core/retry-gate';
import { SocialButtonsComponent } from './social-buttons.component';
import { unicodeLength } from '../application/unicode-length';

@Component({
  selector: 'nat-register-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [RetryGate],
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ButtonDirective,
    FieldComponent,
    NoticeComponent,
    AuthLayoutComponent,
    SocialButtonsComponent,
  ],
  template: `<nat-auth-layout [heading]="created() ? 'Conta criada' : 'Sua mesa está pronta'">
    @if (unavailable()) {
      <nat-notice
        [message]="
          created()
            ? 'Seu cadastro foi salvo. Consulte a sessão para continuar.'
            : 'Não foi possível consultar sua sessão. Verifique a conexão e tente novamente.'
        "
      >
        <button natButton tone="secondary" (click)="retry()" [disabled]="busy()">Consultar sessão</button>
      </nat-notice>
    } @else if (created()) {
      <p>Seu cadastro foi salvo. Entre para continuar.</p>
      <a routerLink="/auth/login" [queryParams]="{ returnUrl }">Entrar</a>
    } @else {
      @if (problem(); as error) {
        <nat-notice [message]="error.message" [reference]="error.correlationId" />
      }
      <form [formGroup]="form" (ngSubmit)="submit()" [attr.aria-busy]="busy()" novalidate>
        @for (field of fields; track field.key) {
          <nat-field
            [forId]="field.key"
            [label]="field.label"
            [hint]="field.hint"
            [error]="fieldError(field.key)"
          >
            <input
              [id]="field.key"
              [formControlName]="field.key"
              [type]="field.type"
              [autocomplete]="field.autocomplete"
              required
              [attr.aria-invalid]="fieldError(field.key) ? 'true' : null"
              [attr.aria-describedby]="
                field.key + '-hint' + (fieldError(field.key) ? ' ' + field.key + '-error' : '')
              "
            />
          </nat-field>
        }
        <button natButton type="submit" [disabled]="busy() || retryGate.blocked()">
          {{ busy() ? 'Criando conta…' : 'Criar conta' }}
        </button>
      </form>
      <nat-social-buttons [returnUrl]="returnUrl" />
      <p class="form-footer">
        Já tem uma conta?
        <a routerLink="/auth/login" [queryParams]="returnUrl === '/account' ? null : { returnUrl }">Entrar</a>
      </p>
    }
  </nat-auth-layout>`,
})
export class RegisterPage {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly retryGate = inject(RetryGate);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  readonly returnUrl = safeReturnUrl(inject(ActivatedRoute).snapshot.queryParamMap.get('returnUrl'));
  readonly busy = signal(false);
  readonly created = signal(false);
  readonly unavailable = computed(() => this.session.state().status === 'unavailable');
  readonly problem = signal<ApiProblem | null>(null);
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, unicodeLength(0, 255)]],
    username: [
      '',
      [
        Validators.required,
        Validators.minLength(4),
        Validators.maxLength(20),
        Validators.pattern(/^[a-zA-Z0-9]+(?:[._][a-zA-Z0-9]+)?$/),
      ],
    ],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, unicodeLength(15, 1024)]],
    password_confirmation: ['', Validators.required],
  });
  readonly fields = [
    {
      key: 'name',
      label: 'Seu nome',
      type: 'text',
      autocomplete: 'name',
      hint: 'Como você gostaria de ser chamado?',
    },
    {
      key: 'username',
      label: 'Nome de usuário',
      type: 'text',
      autocomplete: 'username',
      hint: '4 a 20 caracteres. Letras, números e até um ponto ou sublinhado interno.',
    },
    {
      key: 'email',
      label: 'E-mail',
      type: 'email',
      autocomplete: 'email',
      hint: 'Use um endereço ao qual você tenha acesso.',
    },
    {
      key: 'password',
      label: 'Senha',
      type: 'password',
      autocomplete: 'new-password',
      hint: 'Use de 15 a 1024 caracteres. Uma frase longa funciona bem.',
    },
    {
      key: 'password_confirmation',
      label: 'Confirme sua senha',
      type: 'password',
      autocomplete: 'new-password',
      hint: 'Repita a senha escolhida.',
    },
  ] as const;
  fieldError(field: keyof typeof this.form.controls): string {
    if (this.problem()?.fields[field]) return 'Verifique o valor informado.';
    const control = this.form.controls[field];
    return control.touched && control.invalid ? 'Confira as orientações deste campo.' : '';
  }
  async retry(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    const state = await this.session.restore();
    this.busy.set(false);
    if (state.status === 'authenticated') await this.router.navigateByUrl(this.returnUrl);
  }
  async submit(): Promise<void> {
    if (this.busy() || this.created() || this.unavailable() || this.retryGate.blocked()) return;
    this.form.markAllAsTouched();
    this.form.controls.password_confirmation.updateValueAndValidity();
    if (this.form.controls.password.value !== this.form.controls.password_confirmation.value)
      this.form.controls.password_confirmation.setErrors({ mismatch: true });
    if (this.form.invalid) {
      focusFirstInvalid(this.host.nativeElement, this.form);
      return;
    }
    this.busy.set(true);
    this.problem.set(null);
    try {
      const state = await this.session.register(this.form.getRawValue());
      this.form.controls.password.reset();
      this.form.controls.password_confirmation.reset();
      if (state.status === 'authenticated') await this.router.navigateByUrl(this.returnUrl);
      else this.created.set(true);
    } catch (error) {
      const problem = toApiProblem(error);
      this.problem.set(problem);
      this.retryGate.accept(problem);
    } finally {
      this.busy.set(false);
    }
  }
}
