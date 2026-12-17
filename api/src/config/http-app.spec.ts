import { parseWebOrigins } from './http-app.js';

describe('parseWebOrigins', () => {
  it('usa el front local si WEB_ORIGIN no está definida', () => {
    expect(parseWebOrigins(undefined)).toEqual(['http://localhost:4300']);
  });

  it('separa por coma, recorta espacios y la barra final', () => {
    expect(
      parseWebOrigins(' https://amigo.netlify.app/ , http://localhost:4300'),
    ).toEqual(['https://amigo.netlify.app', 'http://localhost:4300']);
  });

  it('si queda vacía, vuelve al valor local', () => {
    expect(parseWebOrigins(' , ')).toEqual(['http://localhost:4300']);
  });
});
