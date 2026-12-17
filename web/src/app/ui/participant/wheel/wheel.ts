import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { WheelSector } from '../../../domain/game.model';
import { Fireworks } from './fireworks';
import { Santa } from './santa';
import { sectorColors, sectorLabel, sectorPath, targetRotation } from './wheel-geometry';

const SPIN_MS = 5200;
const TURNS = 6;
/** Lo que dura el gesto de Santa antes de que la ruleta arranque. */
const THROW_MS = 300;
/** Pausa con la ruleta detenida (y los fuegos) antes de tapar la ruleta con "¡Te tocó!". */
const OVERLAY_DELAY_MS = 700;
/** Empieza rápido y frena suave al final, como una ruleta de verdad. */
const EASING = 'cubic-bezier(0.12, 0.6, 0.1, 1)';

type Phase = 'idle' | 'spinning' | 'stopped' | 'revealed';

/**
 * Ruleta SVG con Santa: un sector por persona, un puntero arriba y la capa "¡Te tocó!".
 * Recibe el resultado (`targetId`) como input y solo lo anima: nunca elige.
 * Gira con la Web Animations API; con movimiento reducido salta directo al resultado,
 * sin fuegos artificiales.
 */
@Component({
  selector: 'app-wheel',
  imports: [Santa, Fireworks],
  templateUrl: './wheel.html',
  styleUrl: './wheel.scss',
})
export class Wheel {
  readonly sectors = input.required<readonly WheelSector[]>();
  readonly targetId = input.required<string>();
  /** La ruleta se detuvo en `targetId` (ya se ve el nombre). */
  readonly stopped = output<void>();
  /** Tocó la capa "¡Te tocó!" para ver la lista de regalos. */
  readonly continued = output<void>();

  private readonly injector = inject(Injector);
  private readonly disc = viewChild.required<ElementRef<SVGSVGElement>>('disc');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly overlay = viewChild<ElementRef<HTMLButtonElement>>('overlay');
  private readonly fireworks = viewChild.required(Fireworks);
  private animation: Animation | null = null;
  private timers: ReturnType<typeof setTimeout>[] = [];

  protected readonly phase = signal<Phase>('idle');
  protected readonly announcement = signal('');
  protected readonly reducedMotion = signal(false);

  protected readonly slices = computed(() => {
    const sectors = this.sectors();
    const colors = sectorColors(sectors.length);
    return sectors.map((sector, i) => ({
      id: sector.id,
      name: sector.name,
      color: colors[i],
      path: sectorPath(i, sectors.length),
      label: sectorLabel(sector.name, i, sectors.length),
    }));
  });

  protected readonly target = computed(() => {
    const index = this.sectors().findIndex((s) => s.id === this.targetId());
    return { index, name: this.sectors()[index]?.name ?? '' };
  });

  /**
   * Tamaño del nombre en la capa: lo más grande posible sin salirse del ancho (cqi = ancho
   * de la ruleta). Se mide por la palabra más larga, porque los nombres compuestos pasan a
   * otra línea solo entre palabras, y como mucho en unas 3 líneas.
   */
  protected readonly nameSize = computed(() => {
    const name = this.target().name;
    const longestWord = Math.max(...name.split(/\s+/).map((w) => w.length));
    const chars = Math.max(longestWord, Math.ceil(name.length / 3), 3);
    return `clamp(1.75rem, calc(125cqi / ${chars}), 5rem)`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.animation?.cancel();
      this.timers.forEach(clearTimeout);
    });
  }

  protected spin(): void {
    const { index } = this.target();
    if (this.phase() !== 'idle' || index < 0) return;

    // Math.random solo mueve el punto de llegada *dentro* del sector asignado: es estética, no sorteo.
    const rotation = targetRotation(index, this.sectors().length, TURNS, Math.random() - 0.5);
    const disc = this.disc().nativeElement;
    const finalTransform = `rotate(${rotation}deg)`;
    this.reducedMotion.set(prefersReducedMotion());

    if (this.reducedMotion() || typeof disc.animate !== 'function') {
      disc.style.transform = finalTransform;
      this.stop();
      return;
    }

    this.phase.set('spinning');
    this.announcement.set('Girando…');
    this.later(THROW_MS, () => {
      this.animation = disc.animate(
        [{ transform: 'rotate(0deg)' }, { transform: finalTransform }],
        { duration: SPIN_MS, easing: EASING, fill: 'forwards' },
      );
      this.animation.onfinish = () => {
        disc.style.transform = finalTransform;
        this.stop();
      };
    });
  }

  private stop(): void {
    this.phase.set('stopped');
    this.announcement.set(`Te tocó regalarle a ${this.target().name}`);
    this.stopped.emit();

    const rect = this.stage().nativeElement.getBoundingClientRect();
    const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    // Muchos celulares activan "reducir movimiento" con el ahorro de batería: igual hay fuegos,
    // pero en su versión suave, y la capa aparece de inmediato.
    this.fireworks().play(center, { gentle: this.reducedMotion() });
    if (this.reducedMotion()) {
      this.showOverlay();
      return;
    }
    this.later(OVERLAY_DELAY_MS, () => this.showOverlay());
  }

  private showOverlay(): void {
    this.phase.set('revealed');
    // El foco va a la capa para que Enter o Espacio la abran sin buscarla.
    afterNextRender(() => this.overlay()?.nativeElement.focus(), { injector: this.injector });
  }

  private later(ms: number, fn: () => void): void {
    this.timers.push(setTimeout(fn, ms));
  }
}

function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
