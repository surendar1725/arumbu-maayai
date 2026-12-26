/* eslint-disable @next/next/no-img-element */
'use client';

// The first screen. Pull a flower out of the garden into your hand; touch a flower in the bunch to change
// its colour, or pull it out again.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { BASE } from '@/lib/base';
import META from '@/lib/meta.json';
import { FAMILIES, familyOf, MAX_GREENS, MAX_STEMS, stemOf } from '@/lib/stems';
import { isGreen, room } from '@/lib/wish';
import { arrange, BouquetArt } from './BouquetArt';
import css from './Maayai.module.css';

const RISE = 22; // how far up a finger goes before it is plucking
const SLIDE = 14; // how far sideways, without rising, before it is sliding the garden
const LIFT = 30; // how far above where it started it must be let go to join the bunch
const HELD = 170; // width of the flower in the hand

const picture = (art: number) => (isGreen(art) ? `${BASE}/flowers/sprig-${art - 100}.webp` : `${BASE}/flowers/stem-${art}.webp`);
// where the finger holds a flower, as a fraction of its picture
function grip(art: number) {
  if (isGreen(art)) return { x: 0.5, y: 0.5 };
  const { a, head } = [...META.flowers.items, ...META.extra.items][stemOf(art).like ?? art];
  return { x: head[0] / a[2], y: head[1] / a[3] };
}
const buzz = (ms: number) => navigator.vibrate?.(ms);
const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

type Props = { stems: number[]; onChange: (stems: number[]) => void; onUndo: () => void; onSurprise: () => void };
type Held = { art: number; x: number; y: number; tilt: number; out?: boolean };

export function Picker({ stems, onChange, onUndo, onSurprise }: Props) {
  const [held, setHeld] = useState<Held | null>(null);
  // the flower in the bunch that was touched, by its place among the flowers
  const [chosen, setChosen] = useState<number | null>(null);
  // the colour the garden offers for each family
  const [colours, setColours] = useState<Record<string, number>>({});
  const [showing, setShowing] = useState('Rose');
  const pull = useRef<{ art: number; x: number; y: number; off: boolean; last: number; way?: 'pull' | 'scroll'; speed: number } | null>(null);
  const garden = useRef<HTMLUListElement>(null);
  const glide = useRef(0);
  // a drag ends with a click, which must not count as a tap as well
  const dragged = useRef(false);
  const flight = useRef<{ key: string; x: number; y: number; width: number } | null>(null);
  const holder = useRef<HTMLDivElement>(null);

  // Safari can still start a scroll of its own despite touch-action, which would cancel the pull
  const shelf = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = shelf.current;
    const keep = (e: Event) => e.preventDefault();
    el?.addEventListener('touchmove', keep, { passive: false });
    return () => el?.removeEventListener('touchmove', keep);
  }, []);

  const flowers = stems.filter((s) => !isGreen(s));
  const heads = arrange(flowers);
  const picked = chosen !== null && chosen < flowers.length ? heads[chosen] : null;
  // nth flower -> its place in the whole list
  const place = (n: number) => stems.findIndex((s, i) => !isGreen(s) && stems.slice(0, i).filter((o) => !isGreen(o)).length === n);
  const remove = (n: number) => {
    buzz(10);
    setChosen(null);
    onChange(stems.filter((_, i) => i !== place(n)));
  };
  const offer = (art: number) => {
    const family = familyOf(art).name;
    setColours((c) => ({ ...c, [family]: art }));
    setShowing(family);
  };
  const recolour = (art: number) => {
    offer(art);
    if (chosen === null) return;
    const at = place(chosen);
    buzz(8);
    onChange(stems.map((s, i) => (i === at ? art : s)));
  };

  const pluck = (art: number, x: number, y: number, width: number) => {
    if (!room(stems, art)) return;
    const same = stems.filter((s) => isGreen(s) === isGreen(art)).length;
    flight.current = { key: isGreen(art) ? `g${same}` : `${same}`, x, y, width };
    setChosen(null);
    offer(art);
    buzz(14);
    onChange([...stems, art]);
  };

  // the new flower travels from the finger to its place in the bunch, and settles with a little bounce
  useLayoutEffect(() => {
    const from = flight.current;
    flight.current = null;
    const el = from && holder.current?.querySelector<HTMLElement>(`[data-n="${from.key}"]`);
    const box = el?.offsetParent?.getBoundingClientRect();
    if (!from || !el?.animate || !box || still()) return;
    const [ox, oy] = getComputedStyle(el).transformOrigin.split(' ').map(parseFloat);
    const dx = from.x - (box.left + el.offsetLeft + ox), dy = from.y - (box.top + el.offsetTop + oy);
    el.animate(
      [
        { translate: `${dx}px ${dy}px`, scale: `${from.width / el.offsetWidth || 1}`, zIndex: 40 },
        { translate: `${dx * 0.15}px ${dy * 0.15 - 55}px`, scale: '1.08', zIndex: 40, offset: 0.55 },
        { translate: '0px 8px', scale: '0.97', offset: 0.82 },
        { translate: '0px 0px', scale: '1' },
      ],
      { duration: 680, easing: 'ease-out' },
    );
  }, [stems]);

  const rest = (button: HTMLElement) => {
    const img = button.querySelector('img');
    if (img) img.style.transform = '';
  };
  // shared by the garden and the bunch: `out` means the flower is being pulled from the bunch
  const down = (art: number) => (e: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    cancelAnimationFrame(glide.current);
    pull.current = { art, x: e.clientX, y: e.clientY, off: false, last: e.clientX, speed: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (out: boolean) => (e: PointerEvent<HTMLButtonElement>) => {
    const p = pull.current;
    if (!p) return;
    // A thumb swings in an arc and often sets off sideways, so nothing is settled by the first few pixels:
    // rising far enough plucks, whatever came before. Only a flat swipe slides the garden along.
    if (!out && p.way !== 'pull') {
      if (p.y - e.clientY > RISE) p.way = 'pull';
      else {
        if (!p.way && Math.abs(e.clientX - p.x) > SLIDE) p.way = 'scroll';
        if (p.way === 'scroll') {
          p.speed = p.last - e.clientX;
          if (garden.current) garden.current.scrollLeft += p.speed;
        }
        p.last = e.clientX;
        // until it is sideways, let the stem stretch towards the finger
        const img = e.currentTarget.querySelector('img');
        const up = p.way ? 0 : Math.max(0, p.y - e.clientY);
        if (img) img.style.transform = up ? `translateY(${-up * 0.6}px) scaleY(${1 + up / 200})` : '';
        return;
      }
    }
    const far = out ? Math.hypot(e.clientX - p.x, e.clientY - p.y) : p.y - e.clientY;
    if (!p.off && (!out || far > 14)) {
      p.off = true;
      buzz(8);
      rest(e.currentTarget);
    }
    if (p.off) {
      // the stem swings behind the finger
      const tilt = Math.max(-22, Math.min(22, (p.last - e.clientX) * 1.6));
      p.last = e.clientX;
      setHeld({ art: p.art, x: e.clientX, y: e.clientY, tilt, out });
    }
  };
  const cancel = (e: PointerEvent<HTMLButtonElement>) => {
    pull.current = null;
    rest(e.currentTarget);
    setHeld(null);
  };
  // the pull that just ended, if the flower really came off
  const release = (e: PointerEvent<HTMLButtonElement>) => {
    const p = pull.current;
    cancel(e);
    if (p?.way === 'scroll') {
      dragged.current = true;
      // a flick keeps the garden sliding for a moment
      let speed = p.speed;
      const slide = () => {
        if (!garden.current || Math.abs(speed) < 0.5) return;
        garden.current.scrollLeft += speed;
        speed *= 0.93;
        glide.current = requestAnimationFrame(slide);
      };
      if (!still()) slide();
      return null;
    }
    if (!p?.off) return null;
    dragged.current = true;
    return p;
  };
  const tap = (then: () => void) => () => {
    if (dragged.current) dragged.current = false;
    else then();
  };

  const family = FAMILIES.find((f) => f.name === showing)!;
  const current = picked ? familyOf(flowers[chosen!]) : family;
  const offered = picked ? flowers[chosen!] : colours[current.name] ?? current.stems[0].art;
  const greens = stems.length - flowers.length;

  return (
    <>
      {stems.length === 0 ? (
        <p className={css.hint} role="status">Make their bunch</p>
      ) : (
        <p className={css.hint} role="status">
          {picked
            ? 'Pick a colour, or pull it out.'
            : flowers.length >= MAX_STEMS
              ? 'Your bunch is full. Wrap it!'
              : `${flowers.length} ${flowers.length === 1 ? 'flower' : 'flowers'}${greens ? `, ${greens} ${greens === 1 ? 'green' : 'greens'}` : ''}. Touch one to change it.`}
        </p>
      )}
      <div className={`${css.stage} ${css.handStage} ${held && !held.out ? css.waiting : ''}`} onClick={() => setChosen(null)}>
        <div ref={holder} className={css.holder}>
          <div className={css.sway}>
            <BouquetArt stems={stems} wrapped={false} label={`Your bunch of ${stems.length} stems`} />
          </div>
          {!stems.length && <span className={css.drop}>Drop flowers here</span>}
          {heads.map(({ art, i, head, z }) => (
            <button
              key={i}
              type="button"
              className={css.head}
              aria-label={`${stemOf(art).name} in your bunch`}
              aria-pressed={chosen === i}
              style={{ left: `${head.x}%`, top: `${head.y}%`, width: `${head.size * 0.72}%`, zIndex: 40 + z }}
              onPointerDown={down(art)}
              onPointerMove={move(true)}
              onPointerCancel={cancel}
              onPointerUp={(e) => {
                const p = release(e);
                // pulled down and away, it goes back to the garden
                if (p && e.clientY - p.y > 70) remove(i);
              }}
              onClick={(e) => {
                e.stopPropagation();
                tap(() => setChosen(chosen === i ? null : i))();
              }}
            />
          ))}
          {picked && (
            <div className={css.pop} style={{ top: `${Math.min(74, picked.head.y + picked.head.size * 0.5)}%` }} onClick={(e) => e.stopPropagation()}>
              {current.stems.length > 1 && current.stems.map((s) => (
                <button key={s.art} type="button" aria-label={`Change to ${s.colour}`} aria-pressed={offered === s.art} style={{ '--c': s.swatch } as CSSProperties} className={css.dot} onClick={() => recolour(s.art)} />
              ))}
              <button type="button" className={css.take} onClick={() => remove(chosen!)}>Remove</button>
            </div>
          )}
        </div>
      </div>
      <div className={css.tools}>
        <button type="button" className={css.glass} onClick={() => { setChosen(null); onSurprise(); }}>Pick for me</button>
        <button type="button" className={css.glass} disabled={!stems.length} onClick={() => { setChosen(null); onUndo(); }}>Undo</button>
      </div>
      <div ref={shelf} className={css.tray} onContextMenu={(e) => e.preventDefault()}>
        <div className={css.colours}>
          <p aria-live="polite">
            {!stems.length && <span className={css.up} aria-hidden="true">↑ </span>}
            {!stems.length ? 'Tap or pull a flower up' : stemOf(colours[family.name] ?? family.stems[0].art).name}
          </p>
          {stems.length > 0 && family.stems.length > 1 && family.stems.map((s) => (
            <button key={s.art} type="button" aria-label={`${s.colour} ${family.name.toLowerCase()} in the garden`} aria-pressed={(colours[family.name] ?? family.stems[0].art) === s.art} style={{ '--c': s.swatch } as CSSProperties} className={css.dot} onClick={() => { setChosen(null); offer(s.art); }} />
          ))}
        </div>
        <ul ref={garden}>
          {FAMILIES.map((f, i) => {
            const art = colours[f.name] ?? f.stems[0].art;
            return (
              <li key={f.name}>
                <button
                  type="button"
                  aria-label={stemOf(art).name}
                  disabled={!room(stems, art)}
                  className={i === 0 && !stems.length ? css.beckon : undefined}
                  onPointerDown={down(art)}
                  onPointerMove={move(false)}
                  onPointerCancel={cancel}
                  onPointerUp={(e) => {
                    const p = release(e);
                    // let go back over the garden and it stays there
                    if (p && p.y - e.clientY > LIFT) pluck(p.art, e.clientX, e.clientY - 50, HELD);
                  }}
                  onClick={(e) => {
                    const at = e.currentTarget.getBoundingClientRect();
                    tap(() => pluck(art, at.left + at.width / 2, at.top + at.height * 0.25, at.width))();
                  }}
                >
                  <img src={picture(art)} alt="" draggable={false} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {held && (
        <img
          className={css.held}
          src={picture(held.art)}
          alt=""
          style={{ width: HELD, left: held.x, top: held.y - 50, translate: `${-grip(held.art).x * 100}% ${-grip(held.art).y * 100}%`, rotate: `${held.tilt}deg`, transformOrigin: `${grip(held.art).x * 100}% ${grip(held.art).y * 100}%` }}
        />
      )}
    </>
  );
}
