import { ValidatorFn } from '@angular/forms';

/** Laravel's string bounds count Unicode code points, not UTF-16 code units. */
export function unicodeLength(minimum: number, maximum: number): ValidatorFn {
  return (control) => {
    if (typeof control.value !== 'string' || control.value.length === 0) return null;
    const length = Array.from(control.value).length;
    if (length < minimum) return { minlength: { requiredLength: minimum, actualLength: length } };
    if (length > maximum) return { maxlength: { requiredLength: maximum, actualLength: length } };
    return null;
  };
}
