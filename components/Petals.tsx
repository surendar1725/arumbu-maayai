'use client';

// Loose petals over the whole screen: a few where the wall is touched, a flurry when flowers are sent or opened.
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export type PetalsHandle = { burst: (x: number, y: number, count: number, lift?: number) => void; fall: (count: number) => void };
type Petal = { x: number; y: number; vx: number; vy: number; size: number; turn: number; spin: number; phase: number; colour: string; life: number };

export const Petals = forwardRef<PetalsHandle, { colours: string[] }>(function Petals({ colours }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const petals = useRef<Petal[]>([]);
  const frame = useRef(0);
  const palette = useRef(colours);
  palette.current = colours.length ? colours : ['#f2a7bd', '#ffd1dc', '#fff1e6'];

  const draw = () => {
    const el = canvas.current, ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (el.width !== Math.round(el.clientWidth * ratio)) {
      el.width = Math.round(el.clientWidth * ratio);
      el.height = Math.round(el.clientHeight * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, el.clientWidth, el.clientHeight);
    petals.current = petals.current.filter((p) => p.life > 0 && p.y < el.clientHeight + 30);
    for (const p of petals.current) {
      p.phase += 0.045;
      p.vx = p.vx * 0.97 + Math.sin(p.phase) * 0.05;
      p.vy = p.vy * 0.97 + 0.045;
      p.x += p.vx;
      p.y += p.vy;
      p.turn += p.spin;
      p.life -= 0.004;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.turn);
      // the petal tumbles, so it shows its edge now and then
      ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(p.phase * 0.8)));
      ctx.globalAlpha = Math.min(1, p.life * 2.5);
      ctx.fillStyle = p.colour;
      // white petals need an edge against the pale wall
      ctx.shadowColor = 'rgba(70,52,28,.3)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size, -p.size * 0.6, p.size * 0.7, p.size * 0.8, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.7, p.size * 0.8, -p.size, -p.size * 0.6, 0, -p.size);
      ctx.fill();
      ctx.restore();
    }
    frame.current = petals.current.length ? requestAnimationFrame(draw) : 0;
  };

  const add = (count: number, make: () => Pick<Petal, 'x' | 'y' | 'vx' | 'vy'>) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < count && petals.current.length < 260; i++) {
      petals.current.push({ ...make(), size: 5 + Math.random() * 7, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 0.08, phase: Math.random() * 6, colour: palette.current[i % palette.current.length], life: 1 });
    }
    if (!frame.current && typeof requestAnimationFrame === 'function') frame.current = requestAnimationFrame(draw);
  };

  useImperativeHandle(ref, () => ({
    burst: (x, y, count, lift = 2) => add(count, () => {
      const a = Math.random() * Math.PI * 2, s = Math.random() * 4.5;
      return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - lift };
    }),
    fall: (count) => add(count, () => ({ x: Math.random() * window.innerWidth, y: -20 - Math.random() * window.innerHeight * 0.7, vx: (Math.random() - 0.5) * 1.5, vy: 0.6 + Math.random() })),
  }));
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return <canvas ref={canvas} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 70 }} />;
});
