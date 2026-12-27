/* eslint-disable @next/next/no-img-element */
// The bunch: the picked stems, tied in the hand or inside a wrap.
import { BASE } from '@/lib/base';
import META from '@/lib/meta.json';
import { artOf, spotOf, stemOf } from '@/lib/stems';
import { isGreen } from '@/lib/wish';

type Props = {
  stems: number[]; // flower arts, 100 and up foliage
  label: string;
  wrapped?: boolean;
  paper?: string;
  ribbon?: string;
};

// In percent of the square picture: `knot` is where the stems meet, `y` the middle of the dome, `spread` its
// radius. `green` is the length of a sprig, `droop` how much shorter the outer ones are.
const HAND = { knot: 84, y: 36, bloom: [62, 24, 46], spread: [11, 29], flat: 0.7, green: 66, droop: 0.2 };
const WRAPPED = { knot: 72, y: 34, bloom: [68, 22, 42], spread: [9.5, 27], flat: 0.66, green: 62, droop: 0.1 };

// rounded, so the server and the browser write identical styles
const pc = (v: number) => `${v.toFixed(2)}%`;
const picture = (stem: number) => [...META.flowers.items, ...META.extra.items][stemOf(stem).like ?? artOf(stem)];

// where each flower goes: `i` is its place among the flowers, `head` the middle of its bloom
export function arrange(flowers: number[], shape: typeof HAND = HAND) {
  const n = flowers.length;
  const [size, least, most] = shape.bloom;
  const bloom = Math.min(most, Math.max(least, size / Math.sqrt(n + 0.6)));
  const spread = n > 1 ? Math.min(shape.spread[1], shape.spread[0] * Math.sqrt(n)) : 0;
  const arranged = flowers.some((s) => spotOf(s));
  const placed = flowers.map((stem, i) => {
    const r = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + 2.6;
    // where the sender put it, drawn a little closer together inside a wrap; otherwise a place in the dome
    const spot = spotOf(stem), k = shape === HAND ? 1 : 0.92;
    const x = spot ? 50 + (spot.x - 50) * k : 50 + Math.cos(a) * r * spread;
    const y = spot ? shape.y + (spot.y - HAND.y) * k : shape.y + Math.sin(a) * r * spread * shape.flat;
    const art = artOf(stem);
    const { a: box, root, head, width } = picture(art);
    // no two heads quite the same size
    const w = (bloom * (0.9 + ((i * 5) % 7) * 0.03) * box[2]) / width, h = (w * box[3]) / box[2];
    const fx = head[0] / box[2], fy = head[1] / box[3];
    const sx = ((root[0] - head[0]) / box[2]) * w, sy = ((root[1] - head[1]) / box[3]) * h;
    // turn the natural stem towards the knot, with a little variety so twins don't look cloned
    const lean = ((Math.atan2(shape.knot - y, 50 - x) - Math.atan2(sy, sx)) * 180) / Math.PI;
    const turn = Math.max(-42, Math.min(42, lean)) + (((i * 7) % 5) - 2) * 3;
    // cut the stem a little below the knot
    const extra = Math.max(0, Math.hypot(sx, sy) - Math.hypot(50 - x, shape.knot - y) - 8);
    return {
      art, i, spot, head: { x, y, size: (w * width) / box[2] },
      style: { left: pc(x - fx * w), top: pc(y - fy * h), width: pc(w), transformOrigin: `${pc(fx * 100)} ${pc(fy * 100)}`, transform: `rotate(${turn.toFixed(2)}deg)`, clipPath: `inset(-5% -5% ${pc((extra / h) * 100)} -5%)` },
    };
  });
  // stacked by height, without moving them in the page, so they can glide to new places
  // once arranged, the sender's layers count, and a flower plucked afterwards lands on top
  return placed.map((p) => ({ ...p, z: !arranged ? 1 + placed.filter((o) => o.head.y < p.head.y).length : p.spot ? 1 + p.spot.layer : 14 + p.i }));
}

// The sprigs, in the order of greens 100, 101, 102: size in pixels, where the stem starts (fraction of width),
// which way the sprig leans and how far its tip reaches (in heights).
const SPRIGS = [
  { w: 620, h: 542, base: 0.605, lean: -21, reach: 1.12 },
  { w: 342, h: 350, base: 0.161, lean: 22, reach: 1.3 },
  { w: 648, h: 654, base: 0.483, lean: 0, reach: 1 },
];
const FAN = [-30, 30, 0, -44, 44, 15]; // degrees from upright, one per green added

function sprig(art: number, i: number, shape: typeof HAND) {
  const { w, h, base, lean, reach } = SPRIGS[art - 100];
  const angle = FAN[i % FAN.length];
  const tall = (shape.green - Math.abs(angle) * shape.droop) / reach, wide = (tall * w) / h;
  return { left: pc(50 - base * wide), top: pc(shape.knot - tall), width: pc(wide), transformOrigin: `${pc(base * 100)} 100%`, transform: `rotate(${Math.max(-42, Math.min(42, angle - lean))}deg)` };
}

export function BouquetArt({ stems, label, wrapped = true, paper = 'Kraft', ribbon = 'Red' }: Props) {
  const shape = wrapped ? WRAPPED : HAND;
  const look = paper.toLowerCase();
  return (
    <div className={wrapped ? 'bouquet wrapped' : 'bouquet'} role="img" aria-label={label}>
      <div className="within">
        {wrapped && <img key={`back-${look}`} className="wrap back" src={`${BASE}/wrap/back-${look}.webp`} alt="" />}
        {stems.filter(isGreen).map(artOf).map((g, i) => (
          <img key={`g${i}`} data-n={`g${i}`} className="sprig" src={`${BASE}/flowers/sprig-${g - 100}.webp`} alt="" style={sprig(g, i, shape)} />
        ))}
        {arrange(stems.filter((s) => !isGreen(s)), shape).map(({ art, i, style, z }) => (
          <img key={i} data-n={i} className="stem" src={`${BASE}/flowers/stem-${art}.webp`} alt="" style={{ ...style, zIndex: z }} />
        ))}
        {wrapped && <img key={`front-${look}`} className="wrap front" src={`${BASE}/wrap/front-${look}-${ribbon.toLowerCase()}.webp`} alt="" />}
      </div>
    </div>
  );
}
