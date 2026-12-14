import { Directive, input } from '@angular/core';
@Directive({
  selector: 'button[natButton], a[natButton]',
  host: { '[class.secondary]': 'tone() === "secondary"', class: 'button' },
})
export class ButtonDirective {
  readonly tone = input<'primary' | 'secondary'>('primary');
}
