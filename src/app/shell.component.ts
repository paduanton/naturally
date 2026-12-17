import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionStore } from './features/identity/application/session-store';
import { ButtonDirective } from './shared/ui/atoms/button.directive';
@Component({
  selector: 'nat-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ButtonDirective],
  host: { '(window:focus)': 'checkPrivateSession()' },
  template: `<a class="skip-link" tabindex="0" href="#main">Pular para o conteúdo</a>
    <header>
      <a class="brand" tabindex="0" routerLink="/recipes" aria-label="Naturally, início"
        ><img src="/brand/symbol.svg" alt="" width="36" height="36" />naturally<span aria-hidden="true"
          >.</span
        ></a
      >
      <nav aria-label="Principal">
        <a tabindex="0" routerLink="/recipes" routerLinkActive="active" ariaCurrentWhenActive="page"
          >Receitas</a
        >
        <a tabindex="0" routerLink="/people" routerLinkActive="active" ariaCurrentWhenActive="page"
          >Comunidade</a
        >
        @if (session.account()) {
          <a tabindex="0" routerLink="/favorites" routerLinkActive="active" ariaCurrentWhenActive="page"
            >Favoritos</a
          >
          <a tabindex="0" routerLink="/recipes/new">Compartilhar receita</a>
        }
        <a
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
      <a routerLink="/rankings/likes">Receitas em destaque</a> ·
      <a routerLink="/reports">Fale conosco</a>
    </footer>`,
  styles: `
    header {
      max-width: 1200px;
      margin: auto;
      padding: 1.5rem;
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
    .brand span {
      color: var(--action);
    }
    nav {
      display: flex;
      align-items: center;
      gap: 1.25rem;
      flex-wrap: wrap;
    }
    nav a {
      padding: 0.65rem 0;
      text-decoration: none;
    }
    nav a.active {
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
    footer {
      text-align: center;
      padding: 2rem;
      color: var(--text-muted);
      font-size: 0.85rem;
    }
    @media (max-width: 600px) {
      header {
        padding: 1rem;
      }
      nav {
        gap: 0.75rem;
        font-size: 0.9rem;
      }
      main {
        padding: 1rem;
      }
    }
  `,
})
export class ShellComponent {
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
