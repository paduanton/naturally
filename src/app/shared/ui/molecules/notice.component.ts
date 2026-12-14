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
      padding: 1rem;
      border: 1px solid var(--action);
      border-radius: var(--radius);
      background: var(--brand-tint);
    }
    p {
      margin: 0;
    }
    small {
      display: block;
      margin-top: 0.5rem;
      overflow-wrap: anywhere;
    }
  `,
})
export class NoticeComponent {
  readonly message = input.required<string>();
  readonly reference = input<string>();
}
