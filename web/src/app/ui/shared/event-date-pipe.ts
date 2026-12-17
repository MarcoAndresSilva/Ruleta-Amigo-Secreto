import { Pipe, PipeTransform } from '@angular/core';

const formatter = new Intl.DateTimeFormat('es-CL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * "2026-12-24" → "jueves, 24 de diciembre de 2026".
 * Arma la fecha en hora local a propósito: `new Date("2026-12-24")` sería medianoche UTC,
 * que en Chile todavía es el 23.
 */
@Pipe({ name: 'eventDate' })
export class EventDatePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
    if (!match) return value ?? '';
    const [, year, month, day] = match;
    return formatter.format(new Date(Number(year), Number(month) - 1, Number(day)));
  }
}
