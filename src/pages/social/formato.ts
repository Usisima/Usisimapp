// Fechas y horas de lo social, en español de México

const dia = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const DIA = 86_400_000;

/** Para la lista de chats: «14:05» hoy, «Ayer», «lun» esta semana, «3 mar» antes. */
export function horaCorta(ms: number) {
  if (!ms) return '';
  const hoy = dia(Date.now()), d = dia(ms);
  if (d === hoy) return new Date(ms).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  if (d === hoy - DIA) return 'Ayer';
  if (hoy - d < 6 * DIA) return new Date(ms).toLocaleDateString('es-MX', { weekday: 'short' });
  return new Date(ms).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

/** Hora de una burbuja. */
export const hora = (ms: number) => new Date(ms).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

/** Separador de día en el chat: «Hoy», «Ayer» o «lunes 3 de marzo». */
export function diaLargo(ms: number) {
  const hoy = dia(Date.now()), d = dia(ms);
  if (d === hoy) return 'Hoy';
  if (d === hoy - DIA) return 'Ayer';
  const mismoAño = new Date(ms).getFullYear() === new Date().getFullYear();
  return new Date(ms).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', ...(mismoAño ? {} : { year: 'numeric' }) });
}
export const mismoDia = (a: number, b: number) => dia(a) === dia(b);

/** «Amigos desde marzo de 2026» */
export function desde(ms: number) {
  return ms ? `Amigos desde ${new Date(ms).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}` : 'Amigos';
}
