import type { Item } from '../data/mock';

export default function ListRow({ item, onClick }: { item: Item; onClick: () => void }) {
  return (
    <button className="list-row" onClick={onClick}>
      <div className="cover sm" style={{ background: `linear-gradient(135deg, ${item.color}, #000c)` }} />
      <div>
        <strong>{item.title}</strong>
        <span>{item.subtitle}</span>
      </div>
    </button>
  );
}
