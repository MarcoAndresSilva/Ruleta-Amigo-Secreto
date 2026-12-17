import { Component, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';

const COLORS = ['#e0b43a', '#f5d76e', '#c62828', '#1f9d55', '#ffffff'];
const DURATION_MS = 2600;
const BURSTS = 7;
const PARTICLES_PER_BURST = 34;
const GRAVITY = 0.05;
/** Los números de física están pensados para 60 cuadros por segundo. */
const FRAME_MS = 1000 / 60;

/** Versión suave para quien tiene activado "reducir movimiento" (o el ahorro de batería). */
export interface FireworksOptions {
  gentle?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

/**
 * Fuegos artificiales en un `<canvas>` propio, sin librerías: unas pocas explosiones
 * de partículas durante ~2,5 s sobre toda la pantalla. No intercepta toques.
 * La física avanza según el tiempo real, no por cuadro: se ve igual en un celular de 30, 60 o 120 Hz.
 * Con `gentle`, menos explosiones y partículas lentas que solo se desvanecen.
 */
@Component({
  selector: 'app-fireworks',
  template: `<canvas #canvas class="fireworks" aria-hidden="true"></canvas>`,
  styles: `
    .fireworks {
      position: fixed;
      inset: 0;
      z-index: 10;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
  `,
})
export class Fireworks {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
  }

  /** Lanza los fuegos alrededor de `origin` (coordenadas de la ventana), o arriba al centro. */
  play(origin?: { x: number; y: number }, options: FireworksOptions = {}): void {
    const canvas = this.canvas().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    const width = globalThis.innerWidth;
    const height = globalThis.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const center = origin ?? { x: width / 2, y: height / 3 };
    const gentle = options.gentle ?? false;
    const bursts = gentle ? 4 : BURSTS;
    const speedFactor = gentle ? 0.45 : 1;
    const gravity = gentle ? GRAVITY / 3 : GRAVITY;
    const particles: Particle[] = [];
    let start: number | null = null;
    let last = 0;
    let launched = 0;

    const burst = () => {
      const x = center.x + (Math.random() - 0.5) * width * 0.8;
      const y = center.y + (Math.random() - 0.5) * height * 0.35;
      const color = COLORS[launched % COLORS.length];
      for (let i = 0; i < PARTICLES_PER_BURST; i++) {
        const angle = (i / PARTICLES_PER_BURST) * Math.PI * 2;
        const speed = (1.8 + Math.random() * 2.8) * speedFactor;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color: Math.random() < 0.25 ? '#ffffff' : color,
        });
      }
      launched++;
    };

    cancelAnimationFrame(this.frame);
    const tick = (now: number) => {
      start ??= now;
      // Cuántos "cuadros de 60 Hz" pasaron desde el anterior (tope por si la pestaña se pausó).
      const steps = Math.min(last ? (now - last) / FRAME_MS : 1, 4);
      last = now;
      const elapsed = now - start;
      while (launched < bursts && elapsed > (launched * (DURATION_MS - 900)) / bursts) burst();

      const drag = Math.pow(0.985, steps);
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.vx *= drag;
        p.vy = p.vy * drag + gravity * steps;
        p.x += p.vx * steps;
        p.y += p.vy * steps;
        p.life -= 0.012 * steps;
        if (p.life <= 0) continue;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (elapsed < DURATION_MS) {
        this.frame = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };
    this.frame = requestAnimationFrame(tick);
  }
}
