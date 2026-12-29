import { focusFirstInvalid } from './form-focus';
import { ElementRef, ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { FieldComponent } from '../../../shared/ui/molecules/field.component';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { AuthLayoutComponent } from '../../../shared/ui/templates/auth-layout.component';
import { SessionStore } from '../application/session-store';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import { safeReturnUrl } from '../domain/account';
import { RetryGate } from '../../../core/retry-gate';
import { SocialButtonsComponent } from './social-buttons.component';
import { unicodeLength } from '../application/unicode-length';

@Component({
  selector: 'nat-login-page',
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
  template: `<nat-auth-layout [heading]="unavailable() ? 'Verificar acesso' : 'Que bom ter você aqui'">
    @if (returnUrl.startsWith('/auth/email-verification')) {
      <p>Entre com a conta que recebeu o e-mail para consultar a verificação.</p>
    }
    @if (unavailable()) {
      <nat-notice message="Não foi possível consultar sua sessão. Verifique a conexão e tente novamente."
        ><button natButton tone="secondary" (click)="retry()" [disabled]="busy()">
          Consultar sessão
        </button></nat-notice
      >
    } @else {
      @if (unconfirmed()) {
        <nat-notice
          message="A sessão não foi confirmada. Confira se o navegador aceita cookies e entre novamente."
        />
      }
      @if (problem(); as error) {
        <nat-notice [message]="error.message" [reference]="error.correlationId" />
      }
      <form [formGroup]="form" (ngSubmit)="submit()" [attr.aria-busy]="busy()" novalidate>
        <nat-field forId="login" label="E-mail ou nome de usuário" [error]="fieldError('login')">
          <input
            id="login"
            formControlName="login"
            autocomplete="username"
            required
            [attr.aria-invalid]="fieldError('login') ? 'true' : null"
            [attr.aria-describedby]="fieldError('login') ? 'login-error' : null"
          />
        </nat-field>
        <nat-field forId="password" label="Senha" [error]="fieldError('password')">
          <input
            id="password"
            type="password"
            formControlName="password"
            autocomplete="current-password"
            required
            [attr.aria-invalid]="fieldError('password') ? 'true' : null"
            [attr.aria-describedby]="fieldError('password') ? 'password-error' : null"
          />
        </nat-field>
        <button natButton type="submit" [disabled]="busy() || retryGate.blocked()">
          {{ busy() ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
      <p><a routerLink="/auth/forgot-password">Esqueci minha senha</a></p>
      <nat-social-buttons [returnUrl]="returnUrl" />
      <p class="form-footer">
        Ainda não tem conta?
        <a routerLink="/auth/register" [queryParams]="returnUrl === '/account' ? null : { returnUrl }"
          >Criar minha conta</a
        >
      </p>
    }
  </nat-auth-layout>`,
})
export class LoginPage {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly retryGate = inject(RetryGate);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly returnUrl =
    this.route.snapshot.queryParamMap.get('intent') === 'email-verification'
      ? inject(RUNTIME_CONFIG).emailVerificationIntent
        ? '/auth/email-verification?result=ready'
        : '/auth/email-verification'
      : safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
  readonly form = inject(FormBuilder).nonNullable.group({
    login: ['', [Validators.required, unicodeLength(0, 255)]],
    password: ['', [Validators.required, unicodeLength(0, 1024)]],
  });
  readonly busy = signal(false);
  readonly problem = signal<ApiProblem | null>(null);
  readonly unavailable = computed(() => this.session.state().status === 'unavailable');
  readonly unconfirmed = signal(false);
  fieldError(field: 'login' | 'password'): string {
    if (this.problem()?.fields[field]) return 'Verifique o valor informado.';
    const control = this.form.controls[field];
    return control.touched && control.invalid ? 'Preencha este campo corretamente.' : '';
  }
  async retry(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    const state = await this.session.restore();
    this.busy.set(false);
    if (state.status === 'authenticated') await this.navigate();
  }
  async submit(): Promise<void> {
    if (this.busy() || this.unavailable() || this.retryGate.blocked()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      focusFirstInvalid(this.host.nativeElement, this.form);
      return;
    }
    this.busy.set(true);
    this.problem.set(null);
    this.unconfirmed.set(false);
    try {
      const { login, password } = this.form.getRawValue();
      const state = await this.session.login(login, password);
      this.form.controls.password.reset();
      this.unconfirmed.set(state.status !== 'authenticated');
      if (state.status === 'authenticated') await this.navigate();
    } catch (error) {
      const problem = toApiProblem(error);
      this.problem.set(problem);
      this.retryGate.accept(problem);
    } finally {
      this.busy.set(false);
    }
  }
  private navigate() {
    return this.router.navigateByUrl(this.returnUrl);
  }
}
