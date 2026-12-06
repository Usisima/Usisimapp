// Datos de ejemplo. Sustituir por el contenido real de la app.
export interface Item {
  id: string;
  title: string;
  subtitle: string;
  color: string;
}

const palette = ['#7c3aed', '#db2777', '#0891b2', '#ea580c', '#16a34a', '#4f46e5', '#ca8a04', '#be123c'];

export const items: Item[] = Array.from({ length: 16 }, (_, i) => ({
  id: String(i + 1),
  title: `Elemento ${i + 1}`,
  subtitle: ['Colección', 'Lista', 'Proyecto', 'Recurso'][i % 4],
  color: palette[i % palette.length],
}));

export const sections = [
  { title: 'Recientes', items: items.slice(0, 8) },
  { title: 'Recomendado para ti', items: items.slice(6, 14) },
  { title: 'Populares', items: items.slice(3, 11) },
];

export const categories = [
  'Categoría A', 'Categoría B', 'Categoría C', 'Categoría D',
  'Categoría E', 'Categoría F', 'Categoría G', 'Categoría H',
].map((name, i) => ({ name, color: palette[i % palette.length] }));
