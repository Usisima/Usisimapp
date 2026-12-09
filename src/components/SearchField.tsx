import { useRef, type FocusEventHandler, type Ref, type RefObject } from 'react';
import { CloseIcon, SearchIcon } from './Icons';

// Barra de búsqueda común de toda la app: misma forma (clase .search-box de base.css) y mismas
// funciones en todas las páginas. Cada página la usa para buscar solo en su propio contenido;
// la pestaña Buscar es la única búsqueda general.
//  - Botón de borrar que no quita el foco ni cierra el teclado.
//  - Teclado de búsqueda, sin autocorrector ni mayúscula inicial; Intro baja el teclado.

export type SearchFieldProps = {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  /** aria-label; por defecto el placeholder */
  label?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Para páginas que animan la barra (Biblioteca) */
  barRef?: Ref<HTMLLabelElement>;
  autoFocus?: boolean;
  /** Clase extra de la página (márgenes, p. ej. 'mt-search') */
  className?: string;
  onClear?: () => void;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
};

export default function SearchField({
  value, onChange, placeholder, label, inputRef, barRef, autoFocus, className, onClear, onFocus, onBlur,
}: SearchFieldProps) {
  const propio = useRef<HTMLInputElement | null>(null);
  const ref = inputRef ?? propio;
  return (
    <label ref={barRef} className={className ? `search-box ${className}` : 'search-box'}>
      <SearchIcon />
      <input
        ref={ref} type="search" value={value} placeholder={placeholder} aria-label={label ?? placeholder}
        onChange={(e) => onChange(e.target.value)} onFocus={onFocus} onBlur={onBlur} autoFocus={autoFocus}
        inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      />
      {value && (
        <button
          type="button" className="search-x" aria-label="Borrar búsqueda"
          onPointerDown={(e) => e.preventDefault()}
          onClick={(e) => { e.preventDefault(); onChange(''); onClear?.(); ref.current?.focus({ preventScroll: true }); }}
        >
          <CloseIcon />
        </button>
      )}
    </label>
  );
}
