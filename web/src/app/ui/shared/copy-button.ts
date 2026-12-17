import { Component, DOCUMENT, inject, input, signal } from '@angular/core';

/**
 * Botón "Copiar" con confirmación visual. Usa la Clipboard API y, si no está disponible
 * (por ejemplo, al probar desde el celular por http en la red local), un respaldo con execCommand.
 */
@Component({
  selector: 'app-copy-button',
  template: `
    <button type="button" class="btn btn--secondary" (click)="copy()">
      {{ copied() ? '¡Copiado!' : label() }}
    </button>
  `,
})
export class CopyButton {
  readonly text = input.required<string>();
  readonly label = input('Copiar');

  private readonly document = inject(DOCUMENT);
  protected readonly copied = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected async copy(): Promise<void> {
    const ok = await this.writeClipboard(this.text());
    if (!ok) return;
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), 2000);
  }

  private async writeClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = this.document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      this.document.body.appendChild(area);
      area.select();
      const ok = this.document.execCommand('copy');
      area.remove();
      return ok;
    }
  }
}
