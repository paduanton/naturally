import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'nat-outcome',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="outcome" role="status" aria-atomic="true">
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="32"
      height="32"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      @switch (kind()) {
        @case ('success') {
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        }
        @case ('mail') {
          <rect x="2" y="5" width="20" height="14" rx="3" />
          <path d="m3 7 9 6 9-6" />
        }
        @default {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5m0-9v.5" />
        }
      }
    </svg>
    <div>
      <strong>{{ title() }}</strong>
      <p>{{ description() }}</p>
    </div>
  </div>`,
  styles: `
    .outcome {
      display: flex;
      align-items: flex-start;
      gap: 0.85rem;
      background: var(--brand-tint);
      padding: 1rem;
      border-radius: var(--radius);
      margin: 1rem 0;
      overflow-wrap: anywhere;
    }
    svg {
      color: var(--action);
      flex-shrink: 0;
    }
    strong {
      display: block;
      font-size: 1.05rem;
    }
    p {
      margin: 0.3rem 0 0;
    }
    @media (max-width: 420px) {
      .outcome {
        display: grid;
        gap: 0.4rem;
      }
    }
  `,
})
export class OutcomeComponent {
  readonly kind = input<'mail' | 'success' | 'info'>('info');
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
