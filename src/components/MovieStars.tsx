import { StarIcon } from './Icons';

// Cinco estrellas; tocar la misma que ya está marcada la quita (0 = sin calificar)
export default function MovieStars({ value, onChange, size = 'sm' }: { value: number; onChange?: (n: number) => void; size?: 'sm' | 'lg' }) {
  const label = value ? `${value} de 5 estrellas` : 'Sin calificar';
  return (
    <span className={`mv-stars ${size}`} role={onChange ? 'radiogroup' : 'img'} aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => onChange ? (
        <button key={n} type="button" role="radio" aria-checked={n === value} aria-label={n === 1 ? '1 estrella' : `${n} estrellas`}
          className={n <= value ? 'on' : ''} onClick={(e) => { e.stopPropagation(); onChange(n === value ? 0 : n); }}>
          <StarIcon filled={n <= value} />
        </button>
      ) : (
        <i key={n} className={n <= value ? 'on' : ''}><StarIcon filled={n <= value} /></i>
      ))}
    </span>
  );
}
