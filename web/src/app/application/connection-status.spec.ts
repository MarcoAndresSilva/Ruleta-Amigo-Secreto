import { TestBed } from '@angular/core/testing';
import { ConnectionStatus, SLOW_REQUEST_MS } from './connection-status';

describe('ConnectionStatus', () => {
  let status: ConnectionStatus;

  beforeEach(() => {
    vi.useFakeTimers();
    status = TestBed.inject(ConnectionStatus);
  });

  afterEach(() => vi.useRealTimers());

  function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
    return { promise, resolve, reject };
  }

  it('no avisa si la respuesta llega rápido', async () => {
    const request = deferred<string>();
    const tracked = status.track(request.promise);
    vi.advanceTimersByTime(SLOW_REQUEST_MS - 1);
    request.resolve('ok');
    expect(await tracked).toBe('ok');
    vi.advanceTimersByTime(10);
    expect(status.waking()).toBe(false);
  });

  it('avisa pasados 3 segundos y deja de avisar al responder', async () => {
    const request = deferred<string>();
    const tracked = status.track(request.promise);
    vi.advanceTimersByTime(SLOW_REQUEST_MS);
    expect(status.waking()).toBe(true);

    request.resolve('ok');
    await tracked;
    expect(status.waking()).toBe(false);
  });

  it('también deja de avisar si la llamada falla', async () => {
    const request = deferred<string>();
    const tracked = status.track(request.promise);
    vi.advanceTimersByTime(SLOW_REQUEST_MS);
    request.reject(new Error('caído'));
    await expect(tracked).rejects.toThrow('caído');
    expect(status.waking()).toBe(false);
  });

  it('con dos llamadas lentas, avisa hasta que terminen ambas', async () => {
    const a = deferred<void>();
    const b = deferred<void>();
    const ta = status.track(a.promise);
    const tb = status.track(b.promise);
    vi.advanceTimersByTime(SLOW_REQUEST_MS);

    a.resolve();
    await ta;
    expect(status.waking()).toBe(true);
    b.resolve();
    await tb;
    expect(status.waking()).toBe(false);
  });
});
