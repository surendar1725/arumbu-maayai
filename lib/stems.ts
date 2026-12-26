// SAMPLE PRICES, per stem, until real shops give theirs.
// `art` 0-15 is public/flowers/stem-N.webp; 100 and up is sprig-(art-100).webp.
// premium: imported or specialty stems. classics: everyday cut flowers.
// greens: fillers and foliage.
export type Category = 'premium' | 'classics' | 'greens';

export const CATEGORIES: [Category, string][] = [['premium', 'Premium'], ['classics', 'Classics'], ['greens', 'Greens & fillers']];

export const STEMS: { art: number; name: string; price: number; category: Category }[] = [
  { art: 0, name: 'Pink tulip', price: 90, category: 'premium' },
  { art: 1, name: 'White tulip', price: 90, category: 'premium' },
  { art: 2, name: 'Sunflower', price: 100, category: 'classics' },
  { art: 3, name: 'Oriental lily', price: 150, category: 'premium' },
  { art: 4, name: 'Pink rose', price: 110, category: 'premium' },
  { art: 5, name: 'Cream rose', price: 110, category: 'premium' },
  { art: 8, name: 'Red rose', price: 100, category: 'classics' },
  { art: 6, name: 'Purple orchid', price: 220, category: 'premium' },
  { art: 7, name: 'White orchid', price: 220, category: 'premium' },
  { art: 13, name: 'Peony', price: 280, category: 'premium' },
  { art: 10, name: 'Hydrangea', price: 250, category: 'premium' },
  { art: 9, name: 'Delphinium', price: 160, category: 'premium' },
  { art: 15, name: 'Lisianthus', price: 140, category: 'premium' },
  { art: 12, name: 'Carnation', price: 60, category: 'classics' },
  { art: 11, name: 'Gerbera', price: 70, category: 'classics' },
  { art: 14, name: 'Anthurium', price: 130, category: 'classics' },
  { art: 100, name: 'Fern', price: 40, category: 'greens' },
  { art: 101, name: 'Baby’s breath', price: 60, category: 'greens' },
  { art: 102, name: 'Eucalyptus', price: 60, category: 'greens' },
];

export const PAPERS = [
  { name: 'Kraft', color: '#cfab7f' },
  { name: 'Blush', color: '#e8b4bc' },
  { name: 'Sage', color: '#a9bfa0' },
  { name: 'Sky', color: '#a9c8e8' },
  { name: 'Lilac', color: '#c3b1dd' },
  { name: 'Ivory', color: '#efe8da' },
  { name: 'Charcoal', color: '#4a4f5a' },
];
export const RIBBONS = [
  { name: 'Navy', color: '#1c2431' },
  { name: 'Red', color: '#b3162c' },
  { name: 'Gold', color: '#c39a3b' },
  { name: 'White', color: '#ffffff' },
];

// SAMPLE LIMITS, until shops say how much one wrap holds. Greens and fillers count on their own.
export const MAX_STEMS = 12; // flowers
export const MAX_GREENS = 6;

// How florists wrap by size: a sleeve for one stem, a narrow cone for a few, a flared wrap for a bunch.
// SAMPLE PRICES. `up` is the most flowers that wrap is used for.
export const WRAPS = [
  { id: 'sleeve', name: 'Single stem sleeve', price: 30, up: 1 },
  { id: 'cone', name: 'Slim cone', price: 40, up: 3 },
  { id: 'posy', name: 'Posy wrap', price: 60, up: 7 },
  { id: 'full', name: 'Full bouquet wrap', price: 80, up: Infinity },
] as const;
export const wrapFor = (flowers: number) => WRAPS.find((w) => flowers <= w.up)!;
