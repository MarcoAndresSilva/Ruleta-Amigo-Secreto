/**
 * Geometría de la ruleta, en funciones puras para poder probarla sin navegador.
 *
 * Convención: los ángulos se miden en grados, en sentido horario y desde arriba (las 12),
 * que es donde está el puntero. El SVG usa un viewBox centrado en (0, 0) con radio 100.
 */

export const WHEEL_RADIUS = 96;
const LABEL_INNER = 24; // el texto empieza después del centro decorado
const LABEL_OUTER = 90; // y termina antes del borde
const LABEL_LENGTH = LABEL_OUTER - LABEL_INNER;
const CHAR_WIDTH = 0.6; // ancho aproximado de un carácter, en "fontSizes"
const MAX_FONT = 13;
const MIN_FONT = 7;

export type SectorColor = 'green' | 'red' | 'gold';
const PALETTE: readonly SectorColor[] = ['green', 'red', 'gold'];

export function sectorAngle(count: number): number {
  return 360 / count;
}

/** Punto sobre el círculo para un ángulo medido desde arriba en sentido horario. */
function point(angle: number, radius: number): string {
  const rad = (angle * Math.PI) / 180;
  const x = radius * Math.sin(rad);
  const y = -radius * Math.cos(rad);
  return `${x.toFixed(3)} ${y.toFixed(3)}`;
}

/** Path SVG de la "tajada" `index` de `count`. */
export function sectorPath(index: number, count: number, radius = WHEEL_RADIUS): string {
  const size = sectorAngle(count);
  const start = index * size;
  const end = start + size;
  const largeArc = size > 180 ? 1 : 0;
  return `M0 0 L${point(start, radius)} A${radius} ${radius} 0 ${largeArc} 1 ${point(end, radius)} Z`;
}

/**
 * Verde, rojo y dorado alternados. Si la cantidad deja dos colores iguales juntos
 * al cerrar el círculo (el último junto al primero), el último pasa a rojo.
 */
export function sectorColors(count: number): SectorColor[] {
  const colors = Array.from({ length: count }, (_, i) => PALETTE[i % PALETTE.length]);
  if (count > 1 && colors[count - 1] === colors[0]) colors[count - 1] = 'red';
  return colors;
}

export interface SectorLabel {
  /** Transformación SVG que lleva el texto al radio central de su sector. */
  readonly transform: string;
  readonly x: number;
  readonly anchor: 'start' | 'end';
  readonly fontSize: number;
  /** El nombre, recortado con "…" si no cabe. */
  readonly text: string;
}

/**
 * El texto va a lo largo del radio, legible desde afuera hacia el centro.
 * En la mitad izquierda se gira 180° para que no quede cabeza abajo.
 * Primero se achica la letra (hasta MIN_FONT) y, si igual no cabe, se recorta.
 */
export function sectorLabel(name: string, index: number, count: number): SectorLabel {
  const size = sectorAngle(count);
  const center = index * size + size / 2;

  const chordAtMiddle = 2 * 58 * Math.sin(((Math.min(size, 180) / 2) * Math.PI) / 180);
  const byWidth = chordAtMiddle * 0.5;
  const byLength = LABEL_LENGTH / (CHAR_WIDTH * Math.max(name.length, 1));
  const fontSize = round(clamp(Math.min(byWidth, byLength), MIN_FONT, MAX_FONT));

  const maxChars = Math.floor(LABEL_LENGTH / (CHAR_WIDTH * fontSize));
  const text = name.length > maxChars ? `${name.slice(0, Math.max(maxChars - 1, 1))}…` : name;

  const flipped = center > 180;
  return flipped
    ? {
        transform: `rotate(${round(center + 90)})`,
        x: -LABEL_OUTER,
        anchor: 'start',
        fontSize,
        text,
      }
    : { transform: `rotate(${round(center - 90)})`, x: LABEL_OUTER, anchor: 'end', fontSize, text };
}

/**
 * Cuántos grados (en sentido horario) hay que girar la ruleta para que el puntero
 * quede sobre el sector `index`, después de `turns` vueltas completas.
 * `offset` va de -0.5 a 0.5 y mueve el punto de llegada dentro del sector sin salirse
 * de él (se usa un 70 % del ancho como margen), para que no caiga siempre en el centro.
 */
export function targetRotation(index: number, count: number, turns: number, offset = 0): number {
  const size = sectorAngle(count);
  const center = index * size + size / 2;
  const jitter = clamp(offset, -0.5, 0.5) * size * 0.7;
  return turns * 360 + (360 - center) - jitter;
}

/** Qué sector queda bajo el puntero con la ruleta girada `rotation` grados. */
export function sectorAtPointer(rotation: number, count: number): number {
  const underPointer = (((360 - rotation) % 360) + 360) % 360;
  return Math.floor(underPointer / sectorAngle(count)) % count;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
