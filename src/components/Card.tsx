import type { Item } from '../data/mock';

export default function Card({ item, onClick }: { item: Item; onClick: () => void }) {
  return (
    <button className="card" onClick={onClick}>
      <div className="cover" style={{ background: `linear-gradient(135deg, ${item.color}, #000c)` }} />
      <strong>{item.title}</strong>
      <span>{item.subtitle}</span>
    </button>
  );
}
