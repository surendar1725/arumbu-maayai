/* eslint-disable @next/next/no-img-element */
// The builder's bouquet: the picked stems, inside a wrap cut from a bouquet photo (tools/make_wrap.py).
import { BASE } from '@/lib/base';
import META from '@/lib/meta.json';
import { PAPERS, RIBBONS, wrapFor } from '@/lib/stems';
import { Cone, inside } from './Cone';

type Props = {
  stems: number[]; // 0-8 flowers, 100 and up foliage
  label: string;
  wrapped?: boolean;
  paper?: string; // names from PAPERS and RIBBONS
  ribbon?: string;
};

// Where the flower heads go, in percent of the square picture: `knot` is where the stems point, `y` the
// middle of the dome, `spread` its radius. The wrapped shape follows the opening in the wrap photo.
// `green` is the length of a sprig, `droop` how much shorter the outer ones are, `fan` how wide they open.
const LOOSE = { knot: 90, y: 37, bloom: [82, 28, 56], spread: [10.5, 29], flat: 0.72, green: 70, droop: 0.2, fan: 1 };
const WRAPPED = { knot: 72, y: 34, bloom: [68, 22, 42], spread: [9.5, 27], flat: 0.66, green: 62, droop: 0.1, fan: 1 };
// the narrow wraps, with the size of their paper
const NARROW = {
  sleeve: { knot: 84, y: 34, bloom: [40, 22, 32], spread: [9, 9], flat: 0.66, green: 54, droop: 0.1, fan: 0.3, half: 17, foot: 4.5 },
  cone: { knot: 84, y: 34, bloom: [49, 24, 31], spread: [8.5, 15], flat: 0.6, green: 58, droop: 0.1, fan: 0.55, half: 25, foot: 6 },
};

// rounded, so the server and the browser write identical styles
const pc = (v: number) => `${v.toFixed(2)}%`;

function arrange(flowers: number[], shape: typeof LOOSE) {
  const n = flowers.length;
  const [size, least, most] = shape.bloom;
  const bloom = Math.min(most, Math.max(least, size / Math.sqrt(n + 0.6)));
  const spread = n > 1 ? Math.min(shape.spread[1], shape.spread[0] * Math.sqrt(n)) : 0;
  return flowers
    .map((art, i) => {
      const r = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + 2.6;
      const x = 50 + Math.cos(a) * r * spread, y = shape.y + Math.sin(a) * r * spread * shape.flat;
      const { a: box, root, head, width } = [...META.flowers.items, ...META.extra.items][art];
      // no two heads quite the same size
      const w = (bloom * (0.9 + ((i * 5) % 7) * 0.03) * box[2]) / width, h = (w * box[3]) / box[2];
      const fx = head[0] / box[2], fy = head[1] / box[3];
      const sx = ((root[0] - head[0]) / box[2]) * w, sy = ((root[1] - head[1]) / box[3]) * h;
      // turn the natural stem towards the knot, with a little variety so twins don't look cloned
      const lean = ((Math.atan2(shape.knot - y, 50 - x) - Math.atan2(sy, sx)) * 180) / Math.PI;
      const turn = Math.max(-42, Math.min(42, lean)) + (((i * 7) % 5) - 2) * 3;
      // cut the stem just below the knot
      const extra = Math.max(0, Math.hypot(sx, sy) - Math.hypot(50 - x, shape.knot - y) - 3);
      return { art, i, y, style: { left: pc(x - fx * w), top: pc(y - fy * h), width: pc(w), transformOrigin: `${pc(fx * 100)} ${pc(fy * 100)}`, transform: `rotate(${turn.toFixed(2)}deg)`, clipPath: `inset(-5% -5% ${pc((extra / h) * 100)} -5%)` } };
    })
    .sort((p, q) => p.y - q.y);
}

// The sprigs from tools/make_sprigs.py, in the order of greens 100, 101, 102: size in pixels, where the stem
// starts (fraction of width), which way the sprig leans and how far its tip reaches (in heights).
const SPRIGS = [
  { w: 620, h: 542, base: 0.605, lean: -21, reach: 1.12 },
  { w: 342, h: 350, base: 0.161, lean: 22, reach: 1.3 },
  { w: 648, h: 654, base: 0.483, lean: 0, reach: 1 },
];
const FAN = [-30, 30, 0, -44, 44, 15]; // degrees from upright, one per green added

// each sprig grows from the same point as the flower stems, so it reads as part of the bunch
function sprig(art: number, i: number, shape: typeof LOOSE) {
  const { w, h, base, lean, reach } = SPRIGS[art - 100];
  const angle = FAN[i % FAN.length] * shape.fan;
  const length = shape.green - Math.abs(angle) * shape.droop;
  const tall = length / reach, wide = (tall * w) / h;
  return { left: pc(50 - base * wide), top: pc(shape.knot - tall), width: pc(wide), transformOrigin: `${pc(base * 100)} 100%`, transform: `rotate(${Math.max(-42, Math.min(42, angle - lean))}deg)` };
}

export function BouquetArt({ stems, label, wrapped = true, paper = 'Kraft', ribbon = 'Navy' }: Props) {
  const flowers = stems.filter((s) => s < 100);
  const greens = stems.filter((s) => s >= 100);
  const size = wrapped ? wrapFor(flowers.length).id : null;
  const narrow = size === 'sleeve' || size === 'cone' ? NARROW[size] : null;
  const shape = narrow ?? (wrapped ? WRAPPED : LOOSE);
  const blooms = arrange(flowers, shape);
  const colours = { paper: PAPERS.find((p) => p.name === paper)!.color, ribbon: RIBBONS.find((r) => r.name === ribbon)!.color };

  const stemsAndGreens = (
    <>
      {greens.map((g, i) => (
        <img key={`g${i}`} className="sprig" src={`${BASE}/flowers/sprig-${g - 100}.webp`} alt="" style={sprig(g, i, shape)} />
      ))}
      {blooms.map(({ art, i, style }) => (
        <img key={i} className="stem" src={`${BASE}/flowers/stem-${art}.webp`} alt="" loading="lazy" style={style} />
      ))}
    </>
  );

  return (
    <div className={wrapped ? 'bouquet wrapped' : 'bouquet'} data-wrap={size ?? 'none'} role="img" aria-label={label}>
      {narrow ? (
        <>
          <Cone shape={narrow} layer="back" {...colours} />
          <div className="within" style={{ clipPath: inside(narrow) }}>{stemsAndGreens}</div>
          <Cone shape={narrow} layer="front" {...colours} />
        </>
      ) : (
        // a smaller bunch gets a smaller wrap
        <div className="within" style={size === 'posy' ? { transform: 'scale(.86)', transformOrigin: '50% 80%' } : undefined}>
          {wrapped && <img className="wrap" src={`${BASE}/wrap/back-${paper.toLowerCase()}.webp`} alt="" />}
          {stemsAndGreens}
          {wrapped && <img className="wrap" src={`${BASE}/wrap/front-${paper.toLowerCase()}-${ribbon.toLowerCase()}.webp`} alt="" />}
        </div>
      )}
    </div>
  );
}
