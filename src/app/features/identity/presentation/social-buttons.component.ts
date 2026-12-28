import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import { toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { SocialAuthService } from '../application/social-auth';
import { OAuthPurpose, Provider, PROVIDERS } from '../domain/identity-contracts';
import { safeReturnUrl } from '../domain/account';
import { OAuthFailure } from '../domain/oauth-failure';
@Component({
  selector: 'nat-social-buttons',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonDirective, NoticeComponent],
  template: `@if (providers().length) {
    <div class="social" aria-label="Acesso com provedores externos">
      @for (provider of providers(); track provider) {
        <button natButton tone="secondary" type="button" [disabled]="social.busy()" (click)="start(provider)">
          {{ label() }} {{ labels[provider] }}
        </button>
      }
    </div>
    @if (message()) {
      <nat-notice [message]="message()" />
    }
    @if (message() && social.fallbackAvailable(purpose())) {
      <button natButton tone="secondary" type="button" [disabled]="social.busy()" (click)="fallback()">
        Continuar nesta aba
      </button>
    }
  }`,
  styles: `
    .social {
      display: grid;
      gap: 0.75rem;
      margin: 1.5rem 0;
    }
    .social button {
      width: 100%;
    }
  `,
})
export class SocialButtonsComponent {
  readonly social = inject(SocialAuthService);
  private readonly router = inject(Router);
  readonly providers = input<readonly Provider[]>(inject(RUNTIME_CONFIG).socialProviders);
  readonly purpose = input<OAuthPurpose>('login');
  readonly label = input('Continuar com');
  readonly returnUrl = input<string | null>(null);
  readonly completed = output<void>();
  readonly labels = PROVIDERS;
  readonly message = signal('');
  async start(provider: Provider): Promise<void> {
    this.message.set('');
    try {
      const result = await this.social.start(provider, this.purpose());
      const destination = safeReturnUrl(this.returnUrl());
      this.completed.emit();
      if (result.status === 'registration')
        await this.router.navigateByUrl(
          destination === '/account'
            ? '/auth/social/complete'
            : `/auth/social/complete?returnUrl=${encodeURIComponent(destination)}`,
        );
      else if (result.status === 'authenticated') await this.router.navigateByUrl(destination);
    } catch (error) {
      this.message.set(
        error instanceof OAuthFailure
          ? error.message
          : error instanceof HttpErrorResponse
            ? toApiProblem(error).message
            : 'Não foi possível concluir na janela. Tente novamente ou continue nesta aba.',
      );
    }
  }
  async fallback(): Promise<void> {
    try {
      await this.social.continueInThisTab(this.purpose());
    } catch (error) {
      this.message.set(toApiProblem(error).message);
    }
  }
}
