import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'nat-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section>
    <p>404 · Página não encontrada</p>
    <h1>Este caminho não chegou à cozinha.</h1>
    <p>O endereço pode ter mudado. Explore as receitas para encontrar sua próxima inspiração.</p>
    <a routerLink="/recipes">Explorar receitas</a>
  </section>`,
  styles: `
    section {
      max-width: 640px;
      margin: 4rem auto;
    }
    h1 {
      font-family: var(--font-editorial);
      font-size: clamp(2rem, 5vw, 3.5rem);
      line-height: 1.2;
    }
  `,
})
export class NotFoundPage {}
