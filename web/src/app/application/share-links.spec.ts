import {
  adminLink,
  adminWhatsAppMessage,
  participantLink,
  whatsAppMessage,
  whatsAppUrl,
} from './share-links';

describe('share-links', () => {
  const origin = 'https://amigo.example';

  it('arma los links del front con el token en la ruta', () => {
    expect(participantLink(origin, 'Zk3_-x')).toBe('https://amigo.example/p/Zk3_-x');
    expect(adminLink(origin, 'q8x0')).toBe('https://amigo.example/admin/q8x0');
  });

  it('el mensaje incluye el nombre, el evento y el link', () => {
    const message = whatsAppMessage('Mamá', 'Navidad 2026', 'https://amigo.example/p/abc');
    expect(message).toContain('Mamá');
    expect(message).toContain('Navidad 2026');
    expect(message).toContain('https://amigo.example/p/abc');
  });

  it('el mensaje para el organizador lleva su link de admin', () => {
    const message = adminWhatsAppMessage('Navidad 2026', 'https://amigo.example/admin/q8x0');
    expect(message).toContain('https://amigo.example/admin/q8x0');
  });

  it('codifica el mensaje completo en el parámetro text de wa.me', () => {
    const message = '¡Hola Mamá! 🎄 link: https://amigo.example/p/a?b&c #x';
    const url = whatsAppUrl(message);

    expect(url.startsWith('https://wa.me/?text=')).toBe(true);
    const encoded = url.slice('https://wa.me/?text='.length);
    // Nada que rompa la query: ni espacios, ni & ni # sin codificar.
    expect(encoded).not.toMatch(/[ &#?]/);
    expect(decodeURIComponent(encoded)).toBe(message);
    expect(new URL(url).searchParams.get('text')).toBe(message);
  });
});
