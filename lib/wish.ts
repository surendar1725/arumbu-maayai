// A virtual bouquet travels entirely inside its link, after the "#". That part is never sent to the server,
// so there is nothing to store and the note stays between the two people.
import { MOODS } from './moods';
import { artOf, MAX_GREENS, MAX_STEMS, PAPERS, placed, RIBBONS, spotOf, STEMS } from './stems';

// long enough for a letter or a poem; the link grows with what is written
export const LIMITS = { name: 30, note: 1500 };

export type Wish = { stems: number[]; paper: string; ribbon: string; to: string; from: string; note: string; occasion: string };

export const OCCASIONS = MOODS.map((m) => m.id);
// paper and ribbon that go together
export const LOOKS = [['Kraft', 'Red'], ['Gauze', 'Pink'], ['Frosted', 'Ivory'], ['Newsprint', 'Red'], ['Dotted', 'White']] as const;

export const isGreen = (stem: number) => artOf(stem) >= 100;
export const room = (stems: number[], art: number) =>
  stems.filter((s) => isGreen(s) === isGreen(art)).length < (isGreen(art) ? MAX_GREENS : MAX_STEMS);

const toBase64 = (bytes: number[]) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64 = (code: string) => Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// Words we offer travel as a number instead of in full. Links already sent point into these lists,
// so only ever add to the end of them (a test holds an old link to check).
const PHRASES = () => MOODS.flatMap((m) => [...m.lines, m.poem]);

// The link is a few packed bytes: the stems, the wrap, then the words.
export function encodeWish(w: Wish) {
  const utf8 = (text: string) => [...new TextEncoder().encode(text)];
  const sized = (text: string) => { const bytes = utf8(text); return [bytes.length, ...bytes]; };
  const phrase = PHRASES().indexOf(w.note) + 1;
  return '2' + toBase64([
    w.stems.length,
    // a flower the sender moved has its top bit set and carries where it is
    ...w.stems.flatMap((stem) => {
      const spot = spotOf(stem);
      return spot ? [artOf(stem) | 128, spot.x, spot.y, spot.layer] : [artOf(stem)];
    }),
    Math.max(0, PAPERS.indexOf(w.paper as never)) * 8 + Math.max(0, RIBBONS.indexOf(w.ribbon as never)),
    OCCASIONS.indexOf(w.occasion) + 1,
    ...sized(w.to),
    ...sized(w.from),
    phrase,
    ...(phrase ? [] : utf8(w.note)),
  ]);
}

// back to the fields, in the order the first links listed them
function unpack(code: string): unknown[] {
  const bytes = fromBase64(code);
  let at = 0;
  const next = () => {
    if (at >= bytes.length) throw new Error('cut short');
    return bytes[at++];
  };
  const text = (length: number) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from({ length }, next));
  const stems = Array.from({ length: next() }, () => {
    const first = next();
    return first & 128 ? placed(first & 127, next(), next(), next()) : first;
  });
  const look = next(), occasion = OCCASIONS[next() - 1], to = text(next()), from = text(next()), phrase = next();
  const note = phrase ? PHRASES()[phrase - 1] : text(bytes.length - at);
  return [1, stems, PAPERS[look >> 3], RIBBONS[look & 7], to, from, note, occasion];
}

// links sent before the packed format hold the same fields written out
const written = (code: string): unknown[] => JSON.parse(new TextDecoder().decode(fromBase64(code)));

// anyone can type a link, so everything in it is checked before it is shown
export function decodeWish(code: string): Wish | null {
  if (!code || code.length > 12_000) return null;
  try {
    const [version, stems, paper, ribbon, to, from, note, occasion] = (code[0] === '2' ? unpack(code.slice(1)) : written(code)) as any[];
    if (version !== 1 || !Array.isArray(stems)) return null;
    const kept: number[] = [];
    for (const art of stems.slice(0, MAX_STEMS + MAX_GREENS)) if (Number.isSafeInteger(art) && art >= 0 && STEMS.some((s) => s.art === artOf(art)) && room(kept, art)) kept.push(art);
    if (!kept.some((art) => !isGreen(art))) return null;
    const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
    return {
      stems: kept,
      paper: PAPERS.includes(paper) ? paper : PAPERS[0],
      ribbon: RIBBONS.includes(ribbon) ? ribbon : RIBBONS[0],
      to: text(to, LIMITS.name),
      from: text(from, LIMITS.name),
      note: text(note, LIMITS.note),
      occasion: OCCASIONS.includes(occasion) ? occasion : '',
    };
  } catch {
    return null;
  }
}
