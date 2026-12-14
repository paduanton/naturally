import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { FieldComponent } from '../../../shared/ui/molecules/field.component';
import { unicodeLength } from '../application/unicode-length';
export interface IdentityField {
  key: string;
  label: string;
  type?: string;
  autocomplete?: string;
  hint?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}
@Component({
  selector: 'nat-account-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonDirective, FieldComponent],
  template: `<form [formGroup]="form" (ngSubmit)="submit()" [attr.aria-busy]="busy" novalidate>
    @for (field of fields; track field.key) {
      <nat-field
        [forId]="formId + '-' + field.key"
        [label]="field.label"
        [hint]="field.hint || ''"
        [error]="errorFor(field.key)"
      >
        <input
          [id]="formId + '-' + field.key"
          [formControlName]="field.key"
          [type]="field.type || 'text'"
          [autocomplete]="field.autocomplete || 'off'"
          [required]="field.required !== false"
          [attr.aria-invalid]="errorFor(field.key) ? 'true' : null"
          [attr.aria-describedby]="describedBy(field)"
        />
      </nat-field>
    }
    <button natButton type="submit" [disabled]="busy">{{ busy ? 'Aguarde…' : submitLabel }}</button>
  </form>`,
})
export class AccountFormComponent implements OnChanges {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  @Input({ required: true }) formId = '';
  @Input({ required: true }) fields: readonly IdentityField[] = [];
  @Input() values: Readonly<Record<string, string>> = {};
  @Input() errors: Readonly<Record<string, string[]>> = {};
  @Input() busy = false;
  @Input() submitLabel = 'Salvar';
  @Output() readonly submitted = new EventEmitter<Record<string, string>>();
  form = new FormGroup<Record<string, FormControl<string>>>({});
  ngOnChanges(changes: SimpleChanges = {}): void {
    const keys = Object.keys(this.form.controls);
    if (keys.length === this.fields.length && this.fields.every((field) => keys.includes(field.key))) {
      if (changes['values'])
        for (const field of this.fields) this.form.controls[field.key].setValue(this.values[field.key] ?? '');
      return;
    }
    const controls: Record<string, FormControl<string>> = {};
    for (const field of this.fields) {
      const validators: ValidatorFn[] = [];
      if (field.required !== false) validators.push(Validators.required);
      if (field.type === 'email') validators.push(Validators.email);
      if (field.minLength !== undefined || field.maxLength !== undefined)
        validators.push(unicodeLength(field.minLength ?? 0, field.maxLength ?? Number.MAX_SAFE_INTEGER));
      if (field.pattern) validators.push(Validators.pattern(field.pattern));
      controls[field.key] = new FormControl(this.values[field.key] ?? '', { nonNullable: true, validators });
    }
    this.form = new FormGroup(controls);
  }
  describedBy(field: IdentityField): string | null {
    const base = `${this.formId}-${field.key}`;
    const values = [field.hint ? `${base}-hint` : '', this.errorFor(field.key) ? `${base}-error` : ''].filter(
      Boolean,
    );
    return values.length ? values.join(' ') : null;
  }
  errorFor(key: string): string {
    if (Object.keys(this.errors).some((field) => field === key || field.endsWith(`.${key}`)))
      return 'Verifique o valor informado.';
    const control = this.form.controls[key];
    return control?.touched && control.invalid ? 'Confira as orientações deste campo.' : '';
  }
  submit(): void {
    if (this.busy) return;
    this.form.markAllAsTouched();
    const password = this.form.controls['password'],
      confirmation = this.form.controls['password_confirmation'];
    if (password && confirmation) {
      confirmation.updateValueAndValidity();
      if (password.value !== confirmation.value)
        confirmation.setErrors({ ...confirmation.errors, mismatch: true });
    }
    if (this.form.valid) this.submitted.emit(this.form.getRawValue());
    else {
      const invalid = Object.keys(this.form.controls).find((key) => this.form.controls[key].invalid);
      if (invalid)
        this.host.nativeElement.querySelector<HTMLInputElement>(`[id="${this.formId}-${invalid}"]`)?.focus();
    }
  }
  clearCredentials(): void {
    for (const field of this.fields) if (field.type === 'password') this.form.controls[field.key].reset();
  }
}
