import { ChangeDetectionStrategy, Component, input } from '@angular/core';
@Component({
  selector: 'nat-auth-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="auth-layout">
    <aside aria-label="Naturally">
      <p class="eyebrow">RECEITAS QUE APROXIMAM</p>
      <p class="slogan">O melhor ingrediente<br />é compartilhar.</p>
      <p>Um lugar para suas receitas, descobertas e boas conversas à mesa.</p>
      <div class="illustration" aria-hidden="true">
        <svg viewBox="0 0 320 200" fill="none">
          <ellipse cx="160" cy="150" rx="118" ry="25" fill="#EBA08C" />
          <path
            d="M55 85h210c-8 70-43 83-105 83S65 155 55 85Z"
            fill="#FFF8F2"
            stroke="#A84935"
            stroke-width="4"
          />
          <path
            d="M112 64c-22-28 15-30 0-54m48 54c-22-28 15-30 0-54m48 54c-22-28 15-30 0-54"
            stroke="#A84935"
            stroke-width="4"
            stroke-linecap="round"
          />
        </svg>
      </div>
    </aside>
    <section class="auth-card" [attr.aria-label]="heading()">
      <p class="eyebrow">SUA CONTA NATURALLY</p>
      <h1>{{ heading() }}</h1>
      <ng-content />
    </section>
  </div>`,
  styles: `
    .auth-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: clamp(2rem, 6vw, 6rem);
      align-items: center;
      max-width: 1080px;
      margin: 2rem auto;
    }
    aside .slogan {
      font: clamp(2.2rem, 4vw, 3.5rem)/1.15 var(--font-editorial);
    }
    aside > p {
      max-width: 36ch;
    }
    .illustration {
      max-width: 330px;
      margin: 2rem auto 0;
    }
    .auth-card {
      background: var(--surface);
      padding: clamp(1.5rem, 4vw, 3rem);
      border: 1px solid var(--border);
      border-radius: 1.5rem;
      box-shadow: 0 10px 40px #2f292608;
    }
    h1 {
      font: 2rem/1.2 var(--font-editorial);
      margin: 0.75rem 0 1.5rem;
    }
    @media (max-width: 720px) {
      .auth-layout {
        grid-template-columns: 1fr;
        margin: 1rem auto;
      }
      aside {
        display: none;
      }
    }
  `,
})
export class AuthLayoutComponent {
  readonly heading = input.required<string>();
}
