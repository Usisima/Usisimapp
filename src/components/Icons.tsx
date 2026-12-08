type P = { filled?: boolean };
const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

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
export const HeartIcon = ({ filled }: P) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" /></svg>
);
export const PlusIcon = () => (
  <svg {...base}><path d="M12 5v14M5 12h14" /></svg>
);
export const CloseIcon = () => (
  <svg {...base}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const CubeIcon = () => (
  <svg {...base}><path d="M12 2 3 7v10l9 5 9-5V7z" /><path d="M3 7l9 5 9-5M12 12v10" /></svg>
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
export const GroupIcon = () => (
  <svg {...base}><path d="M4 5h16M4 12h16M4 19h16" /></svg>
);
export const GridIcon = () => (
  <svg {...base}><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></svg>
);
export const CheckIcon = () => (
  <svg {...base}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const PencilIcon = () => (
  <svg {...base}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg>
);
export const ListIcon = () => (
  <svg {...base}><rect x="3" y="4.5" width="5" height="5" rx="1" /><rect x="3" y="14.5" width="5" height="5" rx="1" /><path d="M11 7h10M11 17h10" /></svg>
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
