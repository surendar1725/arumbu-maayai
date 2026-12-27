// Flowers by family, one art per colour. `art` 0-24 is public/flowers/stem-N.webp; 100 and up is sprig-(art-100).
// Colours 16-24 are made by tools/make_variants.py and take their shape from the flower in `like`.
export type Stem = { art: number; name: string; colour: string; swatch: string; like?: number };

export const FAMILIES: { name: string; stems: Stem[] }[] = [
  { name: 'Tulip', stems: [
    { art: 0, name: 'Pink tulip', colour: 'pink', swatch: '#ec8aa6' },
    { art: 1, name: 'White tulip', colour: 'white', swatch: '#f6f1e2' },
    { art: 16, name: 'Yellow tulip', colour: 'yellow', swatch: '#f0c93c', like: 0 },
    { art: 17, name: 'Purple tulip', colour: 'purple', swatch: '#9b5cc4', like: 0 },
  ] },
  { name: 'Rose', stems: [
    { art: 4, name: 'Pink rose', colour: 'pink', swatch: '#ee9aa8' },
    { art: 8, name: 'Red rose', colour: 'red', swatch: '#a80f22' },
    { art: 5, name: 'Cream rose', colour: 'cream', swatch: '#f3e3b6' },
  ] },
  { name: 'Sunflower', stems: [{ art: 2, name: 'Sunflower', colour: 'yellow', swatch: '#f5bd16' }] },
  { name: 'Hydrangea', stems: [
    { art: 10, name: 'Blue hydrangea', colour: 'blue', swatch: '#5f93dd' },
    { art: 18, name: 'Pink hydrangea', colour: 'pink', swatch: '#e2689c', like: 10 },
    { art: 19, name: 'Purple hydrangea', colour: 'purple', swatch: '#8d63d2', like: 10 },
  ] },
  { name: 'Lily', stems: [{ art: 3, name: 'Oriental lily', colour: 'white', swatch: '#f4dfe4' }] },
  { name: 'Gerbera', stems: [
    { art: 11, name: 'Orange gerbera', colour: 'orange', swatch: '#ee5a12' },
    { art: 20, name: 'Pink gerbera', colour: 'pink', swatch: '#e43a78', like: 11 },
    { art: 21, name: 'Yellow gerbera', colour: 'yellow', swatch: '#f6c80f', like: 11 },
  ] },
  { name: 'Peony', stems: [{ art: 13, name: 'Peony', colour: 'pink', swatch: '#efa0bd' }] },
  { name: 'Orchid', stems: [
    { art: 6, name: 'Purple orchid', colour: 'purple', swatch: '#b12fae' },
    { art: 7, name: 'White orchid', colour: 'white', swatch: '#f6f4ee' },
  ] },
  { name: 'Carnation', stems: [
    { art: 12, name: 'Pink carnation', colour: 'pink', swatch: '#ec7590' },
    { art: 22, name: 'Red carnation', colour: 'red', swatch: '#c51b24', like: 12 },
    { art: 23, name: 'Purple carnation', colour: 'purple', swatch: '#a866cc', like: 12 },
  ] },
  { name: 'Delphinium', stems: [
    { art: 9, name: 'Blue delphinium', colour: 'blue', swatch: '#2740c8' },
    { art: 24, name: 'Purple delphinium', colour: 'purple', swatch: '#8432c4', like: 9 },
  ] },
  { name: 'Lisianthus', stems: [{ art: 15, name: 'Lisianthus', colour: 'white', swatch: '#f2efe4' }] },
  { name: 'Anthurium', stems: [{ art: 14, name: 'Anthurium', colour: 'red', swatch: '#cb1a1a' }] },
  { name: 'Fern', stems: [{ art: 100, name: 'Fern', colour: 'green', swatch: '#4c7a3a' }] },
  { name: 'Baby’s breath', stems: [{ art: 101, name: 'Baby’s breath', colour: 'white', swatch: '#f4f4ee' }] },
  { name: 'Eucalyptus', stems: [{ art: 102, name: 'Eucalyptus', colour: 'green', swatch: '#8aa893' }] },
];

export const STEMS = FAMILIES.flatMap((f) => f.stems);
// A stem in a bunch is its art, plus, once the sender has arranged it, where its head was put:
// x and y in percent of the picture held in the hand, and which layer it lies in.
export const artOf = (stem: number) => stem % 1000;
export function spotOf(stem: number) {
  const code = Math.floor(stem / 1000) - 1;
  return code < 0 ? null : { x: code % 101, y: Math.floor(code / 101) % 101, layer: Math.min(MAX_STEMS, Math.floor(code / 10201)) };
}
export const placed = (stem: number, x: number, y: number, layer: number) => artOf(stem) + 1000 * (1 + Math.round(x) + 101 * Math.round(y) + 10201 * layer);

export const stemOf = (stem: number) => STEMS.find((s) => s.art === artOf(stem))!;
export const familyOf = (stem: number) => FAMILIES.find((f) => f.stems.some((s) => s.art === artOf(stem)))!;

export const PAPERS = ['Kraft', 'Gauze', 'Frosted', 'Newsprint', 'Dotted'] as const;
export const RIBBONS = ['Red', 'Pink', 'Ivory', 'White'] as const;

export const MAX_STEMS = 12; // flowers
export const MAX_GREENS = 6;
