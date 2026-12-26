// A virtual bouquet travels entirely inside its link, after the "#". That part is never sent to the server,
// so there is nothing to store and the note stays between the two people.
import { MAX_GREENS, MAX_STEMS, PAPERS, RIBBONS, STEMS } from './stems';


export const LIMITS = { name: 30, note: 160 };

export type Wish = { stems: number[]; paper: string; ribbon: string; to: string; from: string; note: string; occasion: string };

export const OCCASIONS = ['Thinking of you', 'Happy birthday', 'I miss you', 'Thank you', 'Congratulations', 'Get well soon', 'I am sorry', 'With love'];
// paper and ribbon that go together
export const LOOKS = [['Kraft', 'Red'], ['Ivory', 'Navy'], ['Blush', 'White'], ['Sage', 'Gold']] as const;

export const isGreen = (art: number) => art >= 100;
export const room = (stems: number[], art: number) =>
  stems.filter((s) => isGreen(s) === isGreen(art)).length < (isGreen(art) ? MAX_GREENS : MAX_STEMS);

const toBase64 = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64 = (code: string) => new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export const encodeWish = (w: Wish) => toBase64(JSON.stringify([1, w.stems, w.paper, w.ribbon, w.to, w.from, w.note, w.occasion]));

// anyone can type a link, so everything in it is checked before it is shown
export function decodeWish(code: string): Wish | null {
  if (!code || code.length > 2000) return null;
  try {
    const [version, stems, paper, ribbon, to, from, note, occasion] = JSON.parse(fromBase64(code));
    if (version !== 1 || !Array.isArray(stems)) return null;
    const kept: number[] = [];
    for (const art of stems.slice(0, MAX_STEMS + MAX_GREENS)) if (STEMS.some((s) => s.art === art) && room(kept, art)) kept.push(art);
    if (!kept.some((art) => !isGreen(art))) return null;
    const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
    return {
      stems: kept,
      paper: PAPERS.some((p) => p.name === paper) ? paper : PAPERS[0].name,
      ribbon: RIBBONS.some((r) => r.name === ribbon) ? ribbon : RIBBONS[0].name,
      to: text(to, LIMITS.name),
      from: text(from, LIMITS.name),
      note: text(note, LIMITS.note),
      occasion: OCCASIONS.includes(occasion) ? occasion : '',
    };
  } catch {
    return null;
  }
}
