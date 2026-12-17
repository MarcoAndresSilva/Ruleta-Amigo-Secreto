/**
 * Entorno de producción (Netlify). Apunta al servicio de Render definido en
 * render.yaml (`name: ruleta-amigo-secreto-api`). Si Render asigna otro
 * subdominio, se cambia aquí: ver DEPLOY.md.
 */
export const environment = {
  production: true,
  apiBaseUrl: 'https://ruleta-amigo-secreto-api.onrender.com/api/v1',
};
