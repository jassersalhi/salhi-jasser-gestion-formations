import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** RG3 : la date de fin doit être postérieure à la date de début */
export const dateRangeValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;
  return start && end && new Date(end) <= new Date(start) ? { dateRange: true } : null;
};

/** Les deux mots de passe doivent être identiques */
export const passwordMatchValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null =>
  group.get('password')?.value === group.get('confirm')?.value ? null : { passwordMismatch: true };
