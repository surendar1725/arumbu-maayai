/* eslint-disable @next/next/no-img-element */
'use client';

// The card: break the seal, it slides out of its envelope, then swing the cover open and read.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useDesktop } from '@/lib/desktop';
import type { Wish } from '@/lib/wish';
import css from './Card.module.css';

type Props = { wish: Wish; flower: string; onOpen: () => void; onClose: () => void };

export function Card({ wish, flower, onOpen, onClose }: Props) {
  const [stage, setStage] = useState<'sealed' | 'drawn' | 'open'>('sealed');
  const desktop = useDesktop();
  const press = desktop ? 'Click' : 'Tap';
  const close = useRef<HTMLButtonElement>(null);
  const start = useRef<number | null>(null);
  const lines = wish.note.split('\n');
  // several short lines are a poem, and a single short line stands better in the middle too
  const poem = (lines.length > 2 || wish.note.length <= 80) && lines.every((l) => l.length <= 48);

  useEffect(() => {
    close.current?.focus();
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);

  const open = () => {
    if (stage !== 'drawn') return;
    setStage('open');
    navigator.vibrate?.(15);
    onOpen();
  };
  // the card leans towards the finger, and catches the light
  const lean = (e: PointerEvent<HTMLElement>) => {
    if (stage !== 'drawn') return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', String((e.clientX - box.left) / box.width - 0.5 || 0));
    e.currentTarget.style.setProperty('--y', String((e.clientY - box.top) / box.height - 0.5 || 0));
  };
  const rest = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--x', '0');
    e.currentTarget.style.setProperty('--y', '0');
  };

  return (
    <div className={`${css.room} ${css[stage]}`} role="dialog" aria-modal="true" aria-label="Your card">
      <button ref={close} type="button" className={css.close} aria-label="Close the card" onClick={onClose}>×</button>

      <div className={css.envelope} aria-hidden={stage !== 'sealed'}>
        <div className={css.flap} />
        <div className={css.pocket}>{wish.to && <p>For {wish.to}</p>}</div>
        <button type="button" className={css.seal} aria-label="Break the seal" disabled={stage !== 'sealed'} onClick={() => { navigator.vibrate?.(20); setStage('drawn'); }}>
          {wish.from.trim().charAt(0).toUpperCase() || '❀'}
        </button>
      </div>

      {stage !== 'sealed' && (
        <div className={css.card} onPointerMove={lean} onPointerLeave={rest}>
          <div className={css.inside}>
            {stage === 'open' && (
              <div className={`${css.words} ${poem ? css.poem : ''}`} tabIndex={0}>
                {wish.to && <p className={css.dear} style={{ '--i': 0 } as CSSProperties}>Dear {wish.to},</p>}
                {wish.note && lines.map((line, i) => <p key={i} style={{ '--i': Math.min(i + 1, 14) } as CSSProperties}>{line || ' '}</p>)}
                {wish.from && <p className={css.dear} style={{ '--i': Math.min(lines.length + 1, 15) } as CSSProperties}>Yours, {wish.from}</p>}
              </div>
            )}
          </div>
          <button
            type="button"
            className={css.cover}
            aria-label="Open the card"
            disabled={stage === 'open'}
            onClick={open}
            onPointerDown={(e) => { start.current = e.clientX; }}
            onPointerUp={(e) => { if (start.current !== null && start.current - e.clientX > 40) open(); start.current = null; }}
          >
            <img src={flower} alt="" />
            <span>{wish.occasion || 'For you'}</span>
            <em aria-hidden="true">Read what’s inside <i>→</i></em>
          </button>
        </div>
      )}

      <p className={css.hint} role="status">{stage === 'sealed' ? `${press} the seal` : stage === 'drawn' ? `${press} the card or swipe it left` : ''}</p>
    </div>
  );
}
