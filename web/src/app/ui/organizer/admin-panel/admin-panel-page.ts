import { Component, DOCUMENT, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AdminPanelStore } from '../../../application/admin-panel.store';
import {
  adminLink,
  adminWhatsAppMessage,
  participantLink,
  whatsAppMessage,
  whatsAppUrl,
} from '../../../application/share-links';
import { MAX_NAME_LENGTH, MAX_PARTICIPANTS } from '../../../domain/game-rules';
import { CopyButton } from '../../shared/copy-button';
import { EventSummary } from '../../shared/event-summary';

/**
 * Panel del organizador (`/admin/:adminToken`): avance de deseos, links para WhatsApp,
 * edición antes del sorteo y botón ¡Sortear!. Nunca muestra asignaciones: la API no las entrega.
 */
@Component({
  selector: 'app-admin-panel-page',
  imports: [ReactiveFormsModule, CopyButton, EventSummary],
  providers: [AdminPanelStore],
  templateUrl: './admin-panel-page.html',
  styleUrl: './admin-panel-page.scss',
})
export class AdminPanelPage implements OnInit {
  /** Llega desde la ruta gracias a withComponentInputBinding. */
  readonly adminToken = input.required<string>();

  protected readonly store = inject(AdminPanelStore);
  private readonly origin = inject(DOCUMENT).location.origin;

  protected readonly maxNameLength = MAX_NAME_LENGTH;
  protected readonly newName = new FormControl('', { nonNullable: true });
  protected readonly confirmingDraw = signal(false);
  protected readonly refreshing = signal(false);

  protected readonly adminUrl = computed(() => adminLink(this.origin, this.adminToken()));
  protected readonly adminWhatsApp = computed(() =>
    whatsAppUrl(adminWhatsAppMessage(this.store.view()?.game.eventName ?? '', this.adminUrl())),
  );

  /**
   * Cada participante listo para pintar: su link, su WhatsApp, su pareja y su estado.
   * Antes del sorteo el estado son los deseos (✅/⏳); después, si ya giró la ruleta (🎁/🎡).
   * `pending` = hay que recordarle algo, así que su fila parte desplegada con el link a mano.
   */
  protected readonly rows = computed(() => {
    const view = this.store.view();
    if (!view) return [];
    const drawn = view.game.status === 'drawn';
    const names = new Map(view.participants.map((p) => [p.id, p.name]));
    return view.participants.map((p) => {
      const link = participantLink(this.origin, p.token);
      const partnerId = this.store.partnerOf(p.id);
      const done = drawn ? p.revealed : p.wishesComplete;
      return {
        ...p,
        pending: !done,
        statusIcon: drawn ? (done ? '🎁' : '🎡') : done ? '✅' : '⏳',
        statusText: drawn
          ? done
            ? 'ya sabe quién le tocó'
            : 'todavía no gira'
          : done
            ? 'ya completó sus deseos'
            : 'le faltan deseos',
        link,
        whatsApp: whatsAppUrl(whatsAppMessage(p.name, view.game.eventName, link)),
        partnerId,
        partnerName: partnerId ? (names.get(partnerId) ?? null) : null,
      };
    });
  });

  protected readonly isFull = computed(() => this.rows().length >= MAX_PARTICIPANTS);

  ngOnInit(): void {
    void this.store.load(this.adminToken());
  }

  protected async addParticipant(): Promise<void> {
    if (!this.newName.value.trim()) return;
    if (await this.store.addParticipant(this.newName.value)) this.newName.reset();
  }

  protected async removeParticipant(id: string, name: string): Promise<void> {
    const ok = confirm(`¿Quitar a ${name}? Su link dejará de funcionar.`);
    if (ok) await this.store.removeParticipant(id);
  }

  protected onPartnerChange(id: string, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    void this.store.setPartner(id, value || null);
  }

  protected async refresh(): Promise<void> {
    this.refreshing.set(true);
    await this.store.refresh();
    this.refreshing.set(false);
  }

  protected async draw(): Promise<void> {
    await this.store.draw();
    this.confirmingDraw.set(false);
  }
}
