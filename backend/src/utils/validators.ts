import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

/**
 * Validates that a date string (YYYY-MM-DD) is today or in the past.
 * Used to prevent future birth dates during registration and profile updates.
 */
export function IsPastDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isPastDate',
      target: (object as any).constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, _args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          const date = new Date(value);
          if (isNaN(date.getTime())) return false;
          // Compare date-only (strip time) to prevent timezone edge cases
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return date <= today;
        },
        defaultMessage(_args: ValidationArguments) {
          return 'Doğum tarihi bugünden ileri bir tarih olamaz.';
        },
      },
    });
  };
}
