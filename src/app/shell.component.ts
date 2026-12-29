import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionStore } from './features/identity/application/session-store';
import { ButtonDirective } from './shared/ui/atoms/button.directive';
import { RECIPES_ONLY } from './core/runtime-config';
@Component({
  selector: 'nat-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ButtonDirective],
  host: { '(window:focus)': 'checkPrivateSession()' },
  template: `<a class="skip-link" tabindex="0" href="#main">Pular para o conteúdo</a>
    <header>
      <a class="brand" tabindex="0" routerLink="/recipes" aria-label="Naturally, início"
        ><img src="/brand/symbol.svg" alt="" width="36" height="36" /><span
          >naturally<span aria-hidden="true">.</span></span
        ></a
      >
      <nav aria-label="Principal">
        <a
          tabindex="0"
          routerLink="/recipes"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
          ariaCurrentWhenActive="page"
          >Receitas</a
        >
        <a tabindex="0" routerLink="/people" routerLinkActive="active" ariaCurrentWhenActive="page"
          >Comunidade</a
        >
        @if (session.account()) {
          @if (!recipesOnly) {
            <a tabindex="0" routerLink="/favorites" routerLinkActive="active" ariaCurrentWhenActive="page"
              >Favoritos</a
            >
          }
          <a tabindex="0" routerLink="/recipes/new" routerLinkActive="active" ariaCurrentWhenActive="page"
            >Compartilhar receita</a
          >
        }
        <a
          class="account"
          [routerLink]="session.account() ? '/account' : '/auth/login'"
          tabindex="0"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          >{{ session.account() ? 'Minha conta' : 'Entrar' }}</a
        >
      </nav>
    </header>
    <main #content id="main" tabindex="-1">
      @if (session.state().status === 'unavailable' && requiresSession()) {
        <aside role="alert">
          <p>Não foi possível consultar sua sessão. Verifique a conexão e tente novamente.</p>
          <button natButton tone="secondary" [disabled]="checking()" (click)="retry()">
            Consultar sessão
          </button>
        </aside>
      } @else if (session.state().status === 'guest' && requiresSession()) {
        <aside role="alert">
          <p>Sua sessão terminou. Entre novamente para continuar.</p>
          <a routerLink="/auth/login" [queryParams]="{ returnUrl: router.url }">Retomar acesso</a>
        </aside>
      }
      <router-outlet (activate)="focusContent()" />
    </main>
    <footer>
      <p>Feito para compartilhar à mesa.</p>
      @if (!recipesOnly) {
        <a routerLink="/rankings/likes">Receitas em destaque</a>
        <a routerLink="/reports">Fale conosco</a>
      }
    </footer>`,
  styles: `
    header {
      max-width: 1200px;
      margin: auto;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .brand {
      display: flex;
      gap: 0.5rem;
      align-items: center;
      font-size: 1.8rem;
      font-weight: 800;
      text-decoration: none;
      color: var(--text);
    }
    .brand [aria-hidden] {
      color: var(--action);
    }
    nav {
      display: flex;
      align-items: center;
      gap: 1.25rem;
      flex-wrap: wrap;
    }
    nav a {
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      padding: 0.5rem 0;
      font-weight: 700;
      color: var(--text);
      text-decoration: none;
    }
    nav .account {
      background: var(--brand-tint);
      border-radius: 2rem;
      color: var(--action);
      padding-inline: 1rem;
    }
    nav a.active,
    nav a:hover {
      color: var(--action);
      text-decoration: underline;
      text-underline-offset: 0.4rem;
    }
    main {
      padding: 1rem 1.5rem;
      min-height: 75vh;
    }
    main:focus {
      outline: none;
    }
    /* The outlet is present before the lazy page. Avoid painting a transient footer. */
    main:has(> router-outlet:only-child) + footer {
      visibility: hidden;
    }
    footer {
      text-align: center;
      padding: 2rem;
      color: var(--text-muted);
      font-size: 0.85rem;
    }
    footer a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding-inline: 0.6rem;
    }
    @media (max-width: 600px) {
      header {
        padding: 0.75rem 1rem 0.5rem;
        gap: 0.5rem;
      }
      nav {
        width: 100%;
        justify-content: space-between;
        gap: 0.25rem 0.75rem;
        font-size: 0.875rem;
      }
      nav .account {
        padding-inline: 0.8rem;
      }
      nav:has(a:nth-child(5)) {
        display: grid;
        grid-template-columns: auto 1fr auto;
        text-align: center;
      }
      nav a {
        justify-content: center;
      }
      nav a:nth-child(4) {
        grid-column: span 2;
        justify-content: flex-start;
      }
      footer {
        padding: 1.25rem 0.5rem;
      }
      main {
        padding: 1rem;
      }
    }
  `,
})
export class ShellComponent {
  readonly recipesOnly = inject(RECIPES_ONLY);
  readonly session = inject(SessionStore);
  readonly router = inject(Router);
  readonly checking = signal(false);
  checkPrivateSession(): void {
    if (this.session.state().status === 'authenticated' && this.requiresSession())
      void this.session.restore();
  }
  async retry(): Promise<void> {
    this.checking.set(true);
    try {
      await this.session.restore();
    } finally {
      this.checking.set(false);
    }
  }
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  focusContent(): void {
    this.content().nativeElement.focus({ preventScroll: true });
  }
  requiresSession(): boolean {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
      if (route.routeConfig?.canActivate?.length) return true;
    }
    return false;
  }
}
