import { EventDatePipe } from './event-date-pipe';

describe('EventDatePipe', () => {
  const pipe = new EventDatePipe();

  it('muestra el mismo día que escribió el organizador, sin correrse por zona horaria', () => {
    const text = pipe.transform('2026-12-24');
    expect(text).toContain('24');
    expect(text).toContain('diciembre');
    expect(text).toContain('2026');
  });

  it('deja tal cual lo que no es una fecha YYYY-MM-DD', () => {
    expect(pipe.transform('pronto')).toBe('pronto');
    expect(pipe.transform(null)).toBe('');
  });
});
