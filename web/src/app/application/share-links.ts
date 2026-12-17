/**
 * Arma los links que el organizador comparte. Funciones puras: el `origin`
 * (por ejemplo `https://amigo-secreto.netlify.app`) lo entrega la UI desde el navegador.
 */

export function participantLink(origin: string, token: string): string {
  return `${origin}/p/${token}`;
}

export function adminLink(origin: string, adminToken: string): string {
  return `${origin}/admin/${adminToken}`;
}

/** Mensaje corto para WhatsApp con el link personal de cada familiar. */
export function whatsAppMessage(name: string, eventName: string, link: string): string {
  return (
    `¡Hola ${name}! 🎄 Este es tu link secreto para el amigo secreto "${eventName}". ` +
    `Entra y escribe tus 3 deseos: ${link} (no lo compartas con nadie)`
  );
}

/** Mensaje para que el organizador se mande a sí mismo su link de admin y no lo pierda. */
export function adminWhatsAppMessage(eventName: string, link: string): string {
  return `Mi link de organizador del amigo secreto "${eventName}" (no lo compartas): ${link}`;
}

/** Link `wa.me` que abre WhatsApp con el mensaje listo; la persona elige a quién mandarlo. */
export function whatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
