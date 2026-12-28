import { ChangeDetectionStrategy, Component, input } from '@angular/core';
@Component({
  selector: 'nat-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div role="alert" class="notice">
    <p>{{ message() }}</p>
    @if (reference()) {
      <small>Referência: {{ reference() }}</small>
    }
    <ng-content />
  </div>`,
  styles: `
    .notice {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      justify-items: start;
      row-gap: 1rem;
      padding: 1rem;
      border: 1px solid var(--action);
      border-radius: var(--radius);
      background: var(--brand-tint);
    }
    p {
      margin: 0;
    }
    small {
      overflow-wrap: anywhere;
    }
  `,
})
export class NoticeComponent {
  readonly message = input.required<string>();
  readonly reference = input<string>();
}
