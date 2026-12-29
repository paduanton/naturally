import type { FormGroup } from '@angular/forms';

// Follow the visible field order, including forms with a per-instance ID prefix.
export function focusFirstInvalid(host: HTMLElement, form: FormGroup, prefix = ''): void {
  for (const input of host.querySelectorAll<HTMLInputElement>('input[id]')) {
    if (form.get(input.id.slice(prefix.length))?.invalid) {
      input.focus();
      return;
    }
  }
}
