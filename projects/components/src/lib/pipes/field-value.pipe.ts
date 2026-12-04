import { Pipe, PipeTransform } from '@angular/core';

/**
 * Shows a packet field value, or '-' when the value is missing.
 * False and 0 are values, so they are shown as they are.
 */
@Pipe({ name: 'hytFieldValue' })
export class FieldValuePipe implements PipeTransform {
  transform(value: unknown): string {
    return value === null || value === undefined || value === '' ? '-' : String(value);
  }
}
