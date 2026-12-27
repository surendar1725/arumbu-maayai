// Fetch a bouquet's pictures before showing it, so the flowers arrive whole on a slow connection.
import { BASE } from './base';
import { isGreen, type Wish } from './wish';
import { artOf } from './stems';

export function pictures({ stems, paper, ribbon }: Wish) {
  const names = stems.map(artOf).map((art) => (isGreen(art) ? `flowers/sprig-${art - 100}` : `flowers/stem-${art}`));
  names.push(`wrap/back-${paper.toLowerCase()}`, `wrap/front-${paper.toLowerCase()}-${ribbon.toLowerCase()}`);
  return [...new Set(names)].map((name) => `${BASE}/${name}.webp`);
}

// a picture that fails still counts, so one bad file cannot hold the bouquet back
export const load = (src: string) =>
  new Promise<void>((done) => {
    const image = new Image();
    image.onload = image.onerror = () => done();
    image.src = src;
  });
