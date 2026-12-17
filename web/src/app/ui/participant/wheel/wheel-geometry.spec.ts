import {
  sectorAtPointer,
  sectorColors,
  sectorLabel,
  sectorPath,
  targetRotation,
} from './wheel-geometry';

describe('geometría de la ruleta', () => {
  it.each([2, 3, 9, 19])('con %i sectores, el giro termina en el sector pedido', (count) => {
    for (let index = 0; index < count; index++) {
      for (const offset of [-0.5, -0.2, 0, 0.3, 0.5]) {
        const rotation = targetRotation(index, count, 6, offset);
        expect(rotation).toBeGreaterThan(5 * 360);
        expect(sectorAtPointer(rotation, count)).toBe(index);
      }
    }
  });

  it('nunca deja dos colores iguales juntos, ni al cerrar el círculo', () => {
    for (let count = 2; count <= 19; count++) {
      const colors = sectorColors(count);
      colors.forEach((color, i) => expect(color).not.toBe(colors[(i + 1) % count]));
    }
  });

  it('con 2 sectores dibuja dos mitades', () => {
    expect(sectorPath(0, 2, 100)).toBe('M0 0 L0.000 -100.000 A100 100 0 0 1 0.000 100.000 Z');
  });

  it('achica la letra con muchos sectores y recorta los nombres que no caben', () => {
    const few = sectorLabel('Lilay', 0, 2);
    const many = sectorLabel('Lilay', 0, 19);
    expect(many.fontSize).toBeLessThan(few.fontSize);
    expect(many.text).toBe('Lilay');

    const long = sectorLabel('María José de los Ángeles Fernández', 3, 19);
    expect(long.text.endsWith('…')).toBe(true);
    expect(long.text.length).toBeLessThan(20);
  });

  it('en la mitad izquierda gira el texto para que no quede cabeza abajo', () => {
    expect(sectorLabel('Ana', 0, 4).anchor).toBe('end');
    expect(sectorLabel('Ana', 3, 4).anchor).toBe('start');
  });
});
