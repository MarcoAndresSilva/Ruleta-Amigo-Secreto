import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WakingBanner } from './ui/shared/waking-banner';

/** Cascarón de la app: aviso de servidor despertando y la pantalla de la ruta actual. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, WakingBanner],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
