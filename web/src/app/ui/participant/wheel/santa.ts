import { Component, input } from '@angular/core';

/**
 * Santa propio, dibujado a mano en SVG plano (gorro, barba y traje rojo).
 * Con `throwing` hace el gesto de impulsar la ruleta: el brazo va atrás y empuja hacia arriba.
 * Es decoración: queda oculto para lectores de pantalla.
 */
@Component({
  selector: 'app-santa',
  template: `
    <svg
      class="santa"
      [class.santa--throw]="throwing()"
      viewBox="0 0 120 140"
      aria-hidden="true"
      focusable="false"
    >
      <!-- Cuerpo -->
      <g class="santa__body">
        <path d="M28 138 Q26 92 60 84 Q94 92 92 138 Z" fill="#c62828" />
        <rect x="27" y="116" width="66" height="9" rx="2" fill="#1c1917" />
        <rect x="53" y="114" width="14" height="13" rx="2" fill="#e0b43a" />
        <rect x="57" y="117.5" width="6" height="6" rx="1" fill="#1c1917" />
        <path d="M56 86 V114 M56 127 V138" stroke="#fff" stroke-width="6" />
        <!-- Brazo izquierdo, en reposo -->
        <path
          d="M34 96 Q20 110 26 126"
          stroke="#c62828"
          stroke-width="11"
          fill="none"
          stroke-linecap="round"
        />
        <circle cx="26" cy="127" r="6" fill="#fff" />
        <!-- Cabeza -->
        <circle cx="60" cy="56" r="20" fill="#f6c9a8" />
        <path
          d="M38 58 Q36 92 60 96 Q84 92 82 58 Q74 70 60 70 Q46 70 38 58 Z"
          fill="#fff"
          stroke="#e7e0cf"
          stroke-width="1"
        />
        <path
          d="M48 66 Q54 61 60 65 Q66 61 72 66 Q66 70 60 67 Q54 70 48 66 Z"
          fill="#fff"
          stroke="#e7e0cf"
          stroke-width="1"
        />
        <circle cx="60" cy="61" r="4" fill="#e88a7a" />
        <circle cx="52" cy="53" r="2.2" fill="#1c1917" />
        <circle cx="68" cy="53" r="2.2" fill="#1c1917" />
        <circle cx="47" cy="60" r="3" fill="#f4a0a0" opacity="0.7" />
        <circle cx="73" cy="60" r="3" fill="#f4a0a0" opacity="0.7" />
        <!-- Gorro -->
        <path
          d="M40 44 Q46 14 72 12 Q92 14 98 32 L86 36 Q80 26 72 26 Q76 36 80 44 Z"
          fill="#c62828"
        />
        <rect x="36" y="38" width="48" height="10" rx="5" fill="#fff" />
        <circle cx="96" cy="34" r="6.5" fill="#fff" />
      </g>
      <!-- Brazo derecho: el que impulsa la ruleta -->
      <g class="santa__arm">
        <path
          d="M86 96 Q100 84 104 68"
          stroke="#c62828"
          stroke-width="11"
          fill="none"
          stroke-linecap="round"
        />
        <rect
          x="97"
          y="62"
          width="14"
          height="6"
          rx="3"
          fill="#fff"
          transform="rotate(-20 104 65)"
        />
        <circle cx="105" cy="59" r="6" fill="#fff" />
      </g>
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    .santa {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .santa__arm {
      transform-box: view-box;
      transform-origin: 86px 96px;
    }
    .santa__body {
      transform-box: view-box;
      transform-origin: 60px 138px;
    }
    .santa--throw .santa__arm {
      animation: santa-push 0.75s ease-in-out;
    }
    .santa--throw .santa__body {
      animation: santa-lean 0.75s ease-in-out;
    }
    @keyframes santa-push {
      0% {
        transform: rotate(0);
      }
      35% {
        transform: rotate(38deg);
      }
      60% {
        transform: rotate(-28deg);
      }
      100% {
        transform: rotate(0);
      }
    }
    @keyframes santa-lean {
      0% {
        transform: rotate(0);
      }
      35% {
        transform: rotate(-4deg);
      }
      60% {
        transform: rotate(5deg);
      }
      100% {
        transform: rotate(0);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .santa--throw .santa__arm,
      .santa--throw .santa__body {
        animation: none;
      }
    }
  `,
})
export class Santa {
  readonly throwing = input(false);
}
