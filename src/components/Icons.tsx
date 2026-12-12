// Íconos de trazo de 24×24 que toman el color del texto (currentColor). Son decorativos
// (aria-hidden): el botón que solo lleva un ícono necesita su propio aria-label.
type P = { filled?: boolean };
const base = {
  width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, focusable: false,
};

export const HomeIcon = ({ filled }: P) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}><path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" /></svg>
);
export const SearchIcon = () => (
  <svg {...base}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const LibraryIcon = ({ filled }: P) => (
  <svg {...base}><path d="M4 3v18M9 3v18" /><rect x="13" y="3" width="6" height="18" rx="1" transform="rotate(-12 16 12)" fill={filled ? 'currentColor' : 'none'} /></svg>
);
export const PlayIcon = () => (
  <svg {...base} fill="currentColor" stroke="none"><path d="M7 4v16l13-8z" /></svg>
);
export const PauseIcon = () => (
  <svg {...base} fill="currentColor" stroke="none"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
);
export const PlusIcon = () => (
  <svg {...base}><path d="M12 5v14M5 12h14" /></svg>
);
export const UsersIcon = () => (
  <svg {...base}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
);
export const CloseIcon = () => (
  <svg {...base}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const UserIcon = () => (
  <svg {...base}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
);
export const GearIcon = () => (
  <svg {...base}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
);
export const NoteIcon = () => (
  <svg {...base}><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
);
export const CameraIcon = () => (
  <svg {...base}><path d="M4 8h3l2-3h6l2 3h3v12H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
export const BackIcon = () => (
  <svg {...base}><path d="M15 5l-7 7 7 7" /></svg>
);
export const ChevronIcon = () => (
  <svg {...base}><path d="M9 5l7 7-7 7" /></svg>
);
export const SortIcon = () => (
  <svg {...base}><path d="M7 4v16M3.5 7.5 7 4l3.5 3.5M17 20V4M13.5 16.5 17 20l3.5-3.5" /></svg>
);
export const CheckIcon = () => (
  <svg {...base}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const PencilIcon = () => (
  <svg {...base}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg>
);
export const SectionsIcon = () => (
  <svg {...base}><path d="M4 4h16M4 13h16" /><rect x="4" y="7" width="7" height="3" rx=".8" /><rect x="13" y="7" width="7" height="3" rx=".8" /><rect x="4" y="16" width="7" height="3" rx=".8" /><rect x="13" y="16" width="7" height="3" rx=".8" /></svg>
);
// Vista portadas ↔ lista: los 4 bloques se transforman en 2 bloques y 2 líneas (las coordenadas
// van en CSS, .view-icon, para que la transición las anime)
export const ViewIcon = ({ lista }: { lista: boolean }) => (
  <svg {...base} className={lista ? 'view-icon lista' : 'view-icon'}>
    <rect className="vi-a" /><rect className="vi-b" /><rect className="vi-c" /><rect className="vi-d" />
  </svg>
);
export const StarIcon = ({ filled }: P) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}><path d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1 6L12 17l-5.35 2.85 1-6L3.3 9.6l6-.9z" /></svg>
);
// Noticias: periódico doblado (hoja con titular, foto y renglones, y la solapa trasera a la izquierda)
export const NewsIcon = () => (
  <svg {...base}><path d="M4 21h15a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14a2 2 0 0 1-4 0v-9h4" /><rect x="10" y="7" width="7" height="4" rx=".5" /><path d="M10 15h7M10 18h4" /></svg>
);
// Calendario: hoja con las dos anillas arriba y unos días marcados
export const CalendarIcon = () => (
  <svg {...base}><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" /></svg>
);
// Campus: marcador de mapa (se puede usar como MapPinIcon)
export const CampusIcon = () => (
  <svg {...base}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
export const MapPinIcon = CampusIcon;
// Me gusta (letras y música)
export const HeartIcon = ({ filled }: P) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4 7.4 4c2 0 3.6 1.1 4.6 2.7C13 5.1 14.6 4 16.6 4c3.5 0 5.8 3.6 4.6 7.1-1.7 4.8-9.2 9.4-9.2 9.4z" /></svg>
);
// Fijar arriba (chincheta); la aguja no se rellena
export const PinIcon = ({ filled }: P) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}><path d="M9 3h6l-1 6 4 3v2H6v-2l4-3-1-6z" /><path d="M12 14v7" fill="none" /></svg>
);
// Asa para arrastrar y reordenar: 2 columnas de 3 puntos
export const GripIcon = () => (
  <svg {...base} fill="currentColor" stroke="none">
    {[6, 12, 18].map((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}
  </svg>
);
// Artista: busto (como UserIcon, con relleno opcional de la cabeza)
export const ArtistIcon = ({ filled }: P) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" fill="none" /></svg>
);
// Película o serie: claqueta (Películas y series)
export const FilmIcon = () => (
  <svg {...base}><rect x="3" y="9" width="18" height="12" rx="2" /><path d="M3.4 9 19.6 4.4l-.8-2.9L3 6z" /><path d="m7.6 4.8 2.2 3.2M12.6 3.4l2.2 3.2" /></svg>
);
// Chat: globo de diálogo (el mismo trazo que el de components/social/iconos.tsx)
export const ChatIcon = () => (
  <svg {...base}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>
);
// Libro abierto (seguir estudiando)
export const BookIcon = () => (
  <svg {...base}><path d="M2 5.5C4.5 4.3 8.5 4.2 12 6.5c3.5-2.3 7.5-2.2 10-1v13.5c-2.5-1.2-6.5-1.1-10 1.2-3.5-2.3-7.5-2.4-10-1.2z" /><path d="M12 6.5v13.7" /></svg>
);
