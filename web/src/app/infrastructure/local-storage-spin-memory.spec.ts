import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LocalStorageSpinMemory } from './local-storage-spin-memory';

describe('LocalStorageSpinMemory', () => {
  function setup(localStorage: Partial<Storage>) {
    TestBed.configureTestingModule({
      providers: [
        LocalStorageSpinMemory,
        { provide: DOCUMENT, useValue: { defaultView: { localStorage } } },
      ],
    });
    return TestBed.inject(LocalStorageSpinMemory);
  }

  it('recuerda por id público y la clave no contiene nada más que ese id', () => {
    const data = new Map<string, string>();
    const memory = setup({
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => void data.set(key, value),
    });
    expect(memory.hasSpun('id-ana')).toBe(false);
    memory.markSpun('id-ana');
    expect(memory.hasSpun('id-ana')).toBe(true);
    expect(memory.hasSpun('id-luis')).toBe(false);
    expect([...data.keys()]).toEqual(['amigo-secreto:ruleta-girada:id-ana']);
  });

  it('si el navegador bloquea el almacenamiento, no rompe la pantalla', () => {
    const blocked = () => {
      throw new DOMException('bloqueado', 'SecurityError');
    };
    const memory = setup({ getItem: blocked, setItem: blocked });
    expect(() => memory.markSpun('id-ana')).not.toThrow();
    expect(memory.hasSpun('id-ana')).toBe(false);
  });
});
