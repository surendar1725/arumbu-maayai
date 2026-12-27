/* eslint-disable @next/next/no-img-element */
'use client';

// The first screen. Pull a flower out of the garden into your hand; drag the flowers in the bunch to arrange
// them, touch one to change its colour, or drag it down and out.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { BASE } from '@/lib/base';
import { isDesktop, useDesktop } from '@/lib/desktop';
import META from '@/lib/meta.json';
import { artOf, FAMILIES, familyOf, MAX_GREENS, MAX_STEMS, placed, spotOf, stemOf } from '@/lib/stems';
import { isGreen, room } from '@/lib/wish';
import { arrange, BouquetArt } from './BouquetArt';
import css from './Maayai.module.css';

const RISE = 22; // how far up a finger goes before it is plucking
const SLIDE = 14; // how far sideways, without rising, before it is sliding the garden
const LIFT = 30; // how far above where it started it must be let go to join the bunch
const HELD = 170; // width of the flower in the hand
const OUT = 90; // dragged this far down the bunch, in percent, a flower comes out
// a flower's head stays on the bunch, inside an oval the wrap will cover
function within(x: number, y: number) {
  const far = Math.max(1, Math.hypot((x - 50) / 30, (y - 36) / 23));
  return { x: 50 + (x - 50) / far, y: 36 + (y - 36) / far };
}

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
type Held = { art: number; x: number; y: number; tilt: number };

export function Picker({ stems, onChange, onUndo, onSurprise }: Props) {
  const [held, setHeld] = useState<Held | null>(null);
  // wide screens show the whole garden beside the bunch, so a flower can be dragged straight across
  const desktop = useDesktop();
  const press = desktop ? 'click' : 'tap';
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
  // the flower in the bunch being dragged, and whether letting go would take it out
  const moving = useRef<{ img: HTMLElement; head: HTMLElement; z: string } | null>(null);
  const [leaving, setLeaving] = useState(false);

  // Safari can still start a scroll of its own despite touch-action, which would cancel the pull
  const shelf = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const els = [shelf.current, holder.current];
    const keep = (e: Event) => {
      if (e.target instanceof Element && (shelf.current?.contains(e.target) || e.target.closest('button'))) e.preventDefault();
    };
    els.forEach((el) => el?.addEventListener('touchmove', keep, { passive: false }));
    return () => els.forEach((el) => el?.removeEventListener('touchmove', keep));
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
    // a new colour stays where the old one was put
    onChange(stems.map((s, i) => (i === at ? s - artOf(s) + art : s)));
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

  // how far down the bunch a point is, in percent
  const depth = (clientY: number) => {
    const box = holder.current!.getBoundingClientRect();
    return ((clientY - box.top) / box.height) * 100;
  };
  // the flower follows the finger; nothing is saved until it is let go
  const carry = (i: number, button: HTMLElement, dx: number, dy: number) => {
    if (!moving.current) {
      const img = holder.current?.querySelector<HTMLElement>(`[data-n="${i}"]`);
      if (!img) return;
      moving.current = { img, head: button, z: img.style.zIndex };
      img.style.transition = 'none';
      img.style.zIndex = '29';
    }
    moving.current.img.style.translate = `${dx}px ${dy}px`;
    button.style.translate = `calc(-50% + ${dx}px) calc(-50% + ${dy}px)`;
  };
  const putDown = () => {
    const m = moving.current;
    if (!m) return;
    moving.current = null;
    setLeaving(false);
    m.img.style.translate = m.head.style.translate = '';
    m.img.style.zIndex = m.z;
    // let the new place take hold before flowers glide again
    void m.img.offsetWidth;
    m.img.style.transition = '';
  };
  // over the garden beside the bunch (wide screens only)
  const overGarden = (clientX: number) => isDesktop() && clientX > shelf.current!.getBoundingClientRect().left;
  // only the flower that was moved keeps its place, on top; the others go on arranging themselves
  const settle = (i: number, dx: number, dy: number) => {
    const box = holder.current!.getBoundingClientRect();
    const to = within(heads[i].head.x + (dx / (box.width || 1)) * 100, heads[i].head.y + (dy / (box.height || 1)) * 100);
    const moved = heads.filter((h) => h.spot && h.i !== i).sort((a, b) => a.z - b.z);
    const next = [...stems];
    [...moved, heads[i]].forEach((h, layer) => {
      const at = place(h.i), spot = h.i === i ? to : h.spot!;
      next[at] = placed(stems[at], spot.x, spot.y, layer);
    });
    buzz(8);
    setChosen(null);
    flushSync(() => onChange(next));
  };

  const rest = (button: HTMLElement) => {
    const img = button.querySelector('img');
    if (img) img.style.transform = '';
  };
  // shared by the garden and the bunch: `out` means the flower is being pulled from the bunch
  const down = (art: number) => (e: PointerEvent<HTMLButtonElement>) => {
    // only the main button picks a flower up
    if (e.button > 0) return;
    dragged.current = false;
    // never start with a flower still nudged from a drag that was cut short
    putDown();
    setHeld(null);
    cancelAnimationFrame(glide.current);
    pull.current = { art, x: e.clientX, y: e.clientY, off: false, last: e.clientX, speed: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (bunched?: number) => (e: PointerEvent<HTMLButtonElement>) => {
    const out = bunched !== undefined;
    const p = pull.current;
    if (!p) return;
    // a mouse moving with nothing pressed has already let go
    if (e.pointerType === 'mouse' && e.buttons === 0) return cancel(e);
    // A thumb swings in an arc and often sets off sideways, so nothing is settled by the first few pixels:
    // rising far enough plucks, whatever came before. Only a flat swipe slides the garden along.
    const free = out || isDesktop();
    if (!free && p.way !== 'pull') {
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
    const far = free ? Math.hypot(e.clientX - p.x, e.clientY - p.y) : p.y - e.clientY;
    if (!p.off && (!free || far > 14)) {
      p.off = true;
      buzz(8);
      rest(e.currentTarget);
    }
    if (p.off && out) {
      carry(bunched, e.currentTarget, e.clientX - p.x, e.clientY - p.y);
      setLeaving(depth(e.clientY) > OUT || overGarden(e.clientX));
    } else if (p.off) {
      // the stem swings behind the finger
      const tilt = Math.max(-22, Math.min(22, (p.last - e.clientX) * 1.6));
      p.last = e.clientX;
      setHeld({ art: p.art, x: e.clientX, y: e.clientY, tilt });
    }
  };
  const cancel = (e: PointerEvent<HTMLButtonElement>) => {
    pull.current = null;
    rest(e.currentTarget);
    putDown();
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
  const offered = picked ? artOf(flowers[chosen!]) : colours[current.name] ?? current.stems[0].art;
  const greens = stems.length - flowers.length;

  return (
    <>
      {stems.length === 0 ? (
        <p className={css.hint} role="status">Make their bunch</p>
      ) : (
        <p className={css.hint} role="status">
          {leaving
            ? 'Let go to take it out.'
            : picked
            ? 'Pick a colour, or remove it.'
            : flowers.length >= MAX_STEMS
              ? 'Your bunch is full. Wrap it!'
              : `${flowers.length} ${flowers.length === 1 ? 'flower' : 'flowers'}${greens ? `, ${greens} ${greens === 1 ? 'green' : 'greens'}` : ''}. Drag to arrange, ${press} to change.`}
        </p>
      )}
      <div className={`${css.stage} ${css.handStage} ${held ? css.waiting : ''}`} onClick={() => setChosen(null)}>
        {/* a mouse would otherwise drag off a copy of the picture and drop the flower it holds */}
        <div ref={holder} className={css.holder} onDragStart={(e) => e.preventDefault()}>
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
              onPointerMove={move(i)}
              onPointerCancel={cancel}
              onLostPointerCapture={cancel}
              onPointerUp={(e) => {
                const p = release(e);
                if (!p) return;
                if (depth(e.clientY) > OUT || overGarden(e.clientX)) remove(i);
                else settle(i, e.clientX - p.x, e.clientY - p.y);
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
        <div className={css.stack}>
          {/* forgets where flowers were dragged to, so they fall back into a neat bunch */}
          <button type="button" className={css.glass} disabled={stems.every((s) => !spotOf(s))} onClick={() => { setChosen(null); buzz(10); onChange(stems.map(artOf)); }}>Auto arrange</button>
          <button type="button" className={css.glass} onClick={() => { setChosen(null); onSurprise(); }}>Pick for me</button>
        </div>
        <button type="button" className={css.glass} disabled={!stems.length} onClick={() => { setChosen(null); onUndo(); }}>Undo</button>
      </div>
      <div ref={shelf} className={css.tray} onContextMenu={(e) => e.preventDefault()}>
        <div className={css.colours}>
          <p aria-live="polite">
            {!stems.length && <span className={css.up} aria-hidden="true">{desktop ? '← ' : '↑ '}</span>}
            {!stems.length ? (desktop ? 'Click or drag a flower across' : 'Tap or pull a flower up') : stemOf(colours[family.name] ?? family.stems[0].art).name}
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
                  onPointerMove={move()}
                  onPointerCancel={cancel}
              onLostPointerCapture={cancel}
                  onPointerUp={(e) => {
                    const p = release(e);
                    // let go back over the garden and it stays there
                    if (p && (isDesktop() ? !overGarden(e.clientX) : p.y - e.clientY > LIFT)) pluck(p.art, e.clientX, e.clientY - (isDesktop() ? 0 : 50), HELD);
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
          style={{ width: HELD, left: held.x, top: held.y - (desktop ? 0 : 50), translate: `${-grip(held.art).x * 100}% ${-grip(held.art).y * 100}%`, rotate: `${held.tilt}deg`, transformOrigin: `${grip(held.art).x * 100}% ${grip(held.art).y * 100}%` }}
        />
      )}
    </>
  );
}
