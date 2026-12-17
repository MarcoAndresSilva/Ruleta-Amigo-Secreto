import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameApi } from '../../../application/game-api';
import { FakeGameApi } from '../../../application/testing/fake-game-api';
import { AdminPanelPage } from './admin-panel-page';

describe('AdminPanelPage · lista de participantes', () => {
  let api: FakeGameApi;

  let fixture: ComponentFixture<AdminPanelPage>;

  async function render(): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [AdminPanelPage],
      providers: [{ provide: GameApi, useValue: api }],
    });
    fixture = TestBed.createComponent(AdminPanelPage);
    fixture.componentRef.setInput('adminToken', api.adminToken);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function badge(root: HTMLElement): string {
    return root.querySelector('.panel-header .badge')!.textContent!.replace(/\s+/g, ' ').trim();
  }

  function drawnWithLuisRevealed(): void {
    api.participants[1] = { ...api.participants[1], wishesComplete: true };
    api.participants[2] = { ...api.participants[2], revealed: true };
    api.game = { ...api.game, status: 'drawn', drawnAt: '2026-12-20T18:30:00.000Z' };
  }

  function rows(root: HTMLElement) {
    return [...root.querySelectorAll<HTMLDetailsElement>('.participant details')].map((d) => ({
      summary: d.querySelector('summary')!.textContent!.replace(/\s+/g, ' ').trim(),
      open: d.open,
    }));
  }

  beforeEach(() => {
    api = new FakeGameApi();
    api.participants[1] = { ...api.participants[1], wishesComplete: false };
  });

  it('pliega a quien ya completó, deja desplegado a quien no y respeta el orden de alta', async () => {
    expect(rows(await render())).toEqual([
      { summary: '✅ Marco ya completó sus deseos', open: false },
      { summary: '⏳ Ana le faltan deseos', open: true },
      { summary: '✅ Luis ya completó sus deseos', open: false },
    ]);
  });

  it('antes del sorteo la cabecera cuenta deseos completos', async () => {
    expect(badge(await render())).toBe('Abierto · 2 de 3 listos');
  });

  it('después del sorteo dice quién ya giró, deja desplegado a quien falta y respeta el orden', async () => {
    drawnWithLuisRevealed();
    const root = await render();
    expect(rows(root)).toEqual([
      { summary: '🎡 Marco todavía no gira', open: true },
      { summary: '🎡 Ana todavía no gira', open: true },
      { summary: '🎁 Luis ya sabe quién le tocó', open: false },
    ]);
    expect(badge(root)).toBe('1 de 3 ya giraron la ruleta');
    // Todos conservan su link adentro para reenviarlo.
    expect(root.querySelectorAll('.participant details .link-text').length).toBe(3);
  });

  it('ningún texto del panel revela a quién le tocó a cada uno', async () => {
    drawnWithLuisRevealed();
    const root = await render();
    const text = root.textContent!;
    expect(text).not.toMatch(/(tocó|toca|regala)( a)? (Marco|Ana|Luis)/i);
    // Cada fila nombra solo a su propia persona.
    for (const [i, name] of ['Marco', 'Ana', 'Luis'].entries()) {
      const others = ['Marco', 'Ana', 'Luis'].filter((n) => n !== name);
      const summary = rows(root)[i].summary;
      expect(summary).toContain(name);
      for (const other of others) expect(summary).not.toContain(other);
    }
  });

  it('"Actualizar" vuelve a pedir el panel y muestra a quien acaba de girar', async () => {
    drawnWithLuisRevealed();
    const root = await render();
    await api.markRevealed('t-ana');

    const button = [...root.querySelectorAll<HTMLButtonElement>('.panel-header button')].find((b) =>
      b.textContent!.includes('Actualizar'),
    )!;
    button.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api.calls.filter((c) => c.method === 'getAdminGame')).toHaveLength(2);
    expect(rows(root)[1]).toEqual({ summary: '🎁 Ana ya sabe quién le tocó', open: false });
    expect(badge(root)).toBe('2 de 3 ya giraron la ruleta');
  });
});
