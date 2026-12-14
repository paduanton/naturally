import { ChangeDetectionStrategy, Component, input } from '@angular/core';
@Component({
  selector: 'nat-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label [for]="forId()">{{ label() }}</label
    ><ng-content />
    @if (hint()) {
      <small [id]="forId() + '-hint'">{{ hint() }}</small>
    }
    @if (error()) {
      <small class="field-error" [id]="forId() + '-error'">{{ error() }}</small>
    }`,
  styles: `
    :host {
      display: grid;
      gap: 0.45rem;
    }
    label {
      font-weight: 600;
    }
    small {
      font-size: 0.85rem;
      color: var(--text-muted);
    }
    .field-error {
      color: var(--danger);
    }
  `,
})
export class FieldComponent {
  readonly forId = input.required<string>();
  readonly label = input.required<string>();
  readonly hint = input('');
  readonly error = input('');
}
