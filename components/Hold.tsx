'use client';

// Press and hold. `onProgress` follows the finger's patience from 0 to 1; letting go early drains it away.
import { useEffect, useRef, type CSSProperties } from 'react';
import css from './Maayai.module.css';

type Props = { label: string; tap: string; onProgress?: (p: number) => void; onDone: () => void; ms?: number };

export function Hold({ label, tap, onProgress, onDone, ms = 1800 }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const state = useRef({ p: 0, down: false, frame: 0, last: 0, done: false });
  const report = useRef({ onProgress, onDone });
  report.current = { onProgress, onDone };

  const set = (p: number) => {
    state.current.p = p;
    button.current?.style.setProperty('--p', String(p));
    report.current.onProgress?.(p);
  };
  const finish = () => {
    if (state.current.done) return;
    state.current.done = true;
    set(1);
    navigator.vibrate?.([20, 40, 30]);
    report.current.onDone();
  };
  const step = (now: number) => {
    const s = state.current;
    const passed = Math.min(64, now - s.last);
    s.last = now;
    const next = Math.max(0, Math.min(1, s.p + (s.down ? passed / ms : -passed / 600)));
    set(next);
    if (next >= 1) return finish();
    s.frame = s.down || next > 0 ? requestAnimationFrame(step) : 0;
  };
  const press = (down: boolean) => {
    const s = state.current;
    if (s.done) return;
    s.down = down;
    if (down) navigator.vibrate?.(10);
    if (!s.frame) {
      s.last = performance.now();
      s.frame = requestAnimationFrame(step);
    }
  };
  useEffect(() => () => cancelAnimationFrame(state.current.frame), []);

  return (
    <div className={css.holdArea}>
      <button
        ref={button}
        type="button"
        className={css.hold}
        style={{ '--p': 0 } as CSSProperties}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); press(true); }}
        onPointerUp={() => press(false)}
        onPointerCancel={() => press(false)}
        onContextMenu={(e) => e.preventDefault()}
        // a keyboard or screen reader "click" completes it at once
        onClick={(e) => { if (e.detail === 0) finish(); }}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45" />
          <circle cx="50" cy="50" r="45" pathLength="1" />
        </svg>
        <span aria-hidden="true">❀</span>
        <span className={css.holdLabel}>{label}</span>
      </button>
      <button type="button" className={css.link} onClick={finish}>{tap}</button>
    </div>
  );
}
