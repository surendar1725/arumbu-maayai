/* eslint-disable @next/next/no-img-element */
'use client';

// Make a bouquet, write on it, swipe it up to send. Whoever opens the link watches it arrive.
import { useEffect, useRef, useState } from 'react';
import { BASE } from '@/lib/base';
import { load, pictures } from '@/lib/pictures';
import { useSky, type Sky } from '@/lib/sky';
import { STEMS } from '@/lib/stems';
import { decodeWish, encodeWish, isGreen, LIMITS, LOOKS, OCCASIONS, room, type Wish } from '@/lib/wish';
import { BouquetArt } from './BouquetArt';
import css from './Maayai.module.css';

const SHOP = 'https://arumbu.netlify.app/flowers';
const EMPTY: Wish = { stems: [], paper: LOOKS[0][0], ribbon: LOOKS[0][1], to: '', from: '', note: '', occasion: '' };
const picture = (art: number) => (isGreen(art) ? `${BASE}/flowers/sprig-${art - 100}.webp` : `${BASE}/flowers/stem-${art}.webp`);

// the words above a bouquet, as the receiver reads them
function Words({ wish }: { wish: Wish }) {
  return (
    <div className={css.words}>
      {wish.occasion && <p className={css.occasion}>{wish.occasion}</p>}
      {wish.to && <p>For {wish.to}</p>}
      {wish.note && <p className={css.note}>{wish.note}</p>}
      {wish.from && <p>From {wish.from}</p>}
    </div>
  );
}

export default function Maayai() {
  const sky = useSky();
  const [wish, setWish] = useState<Wish>(EMPTY);
  const [step, setStep] = useState<'pick' | 'write' | 'flying' | 'sent'>('pick');
  // a bouquet that arrived in the link, or 'broken' when the link cannot be read
  const [gift, setGift] = useState<Wish | 'broken' | null>(null);
  const [arrived, setArrived] = useState(false);
  const [play, setPlay] = useState(0);
  const [link, setLink] = useState('');
  const [status, setStatus] = useState('');
  const swipe = useRef<number | null>(null);

  useEffect(() => {
    const read = () => {
      const code = window.location.hash.slice(1);
      setGift(code ? decodeWish(code) ?? 'broken' : null);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  // the flowers arrive once their pictures are here, and not before a short pause
  useEffect(() => {
    setArrived(false);
    if (!gift || gift === 'broken') return;
    let gone = false;
    const after = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
    // after 12 seconds show what there is rather than wait for ever
    Promise.all([after(900), Promise.race([Promise.all(pictures(gift).map(load)), after(12_000)])]).then(() => !gone && setArrived(true));
    return () => {
      gone = true;
    };
  }, [gift, play]);

  useEffect(() => {
    if (step !== 'flying') return;
    const timer = setTimeout(() => setStep('sent'), 550);
    return () => clearTimeout(timer);
  }, [step]);

  const flowers = wish.stems.filter((s) => !isGreen(s)).length;
  const last = STEMS.find((s) => s.art === wish.stems[wish.stems.length - 1]);
  const add = (art: number) => setWish((w) => (room(w.stems, art) ? { ...w, stems: [...w.stems, art] } : w));
  const undo = () => setWish((w) => ({ ...w, stems: w.stems.slice(0, -1) }));
  const surprise = () => {
    const pool = STEMS.filter((s) => !isGreen(s.art)).sort(() => Math.random() - 0.5).slice(0, 3);
    setWish((w) => ({ ...w, stems: [...Array.from({ length: 7 }, (_, i) => pool[i % 3].art), 102, 101] }));
  };
  const send = () => {
    setLink(`${window.location.origin}${window.location.pathname}#${encodeWish(wish)}`);
    setStatus('');
    setStep('flying');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Link copied');
    } catch {
      setStatus('Could not copy. Press and hold “See it arrive” to copy the link.');
    }
  };
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ text: `${wish.to ? `${wish.to}, ` : ''}I sent you flowers 🌷`, url: link });
    } catch {
      // closed without sharing
    }
  };
  const start = (seed: Partial<Wish> = {}) => {
    window.history.replaceState(null, '', window.location.pathname);
    setGift(null);
    setWish({ ...EMPTY, ...seed });
    setStep('pick');
  };
  const set = (key: 'to' | 'from' | 'note' | 'occasion', value: string) => setWish((w) => ({ ...w, [key]: value }));

  const brand = (
    <span className={css.brand}>
      <img src={`${BASE}/logo.webp`} alt="arumbu" width={84} height={19} />
      <em>maayai</em>
    </span>
  );
  const art = (w: Wish, wrapped: boolean, label: string) => (
    <BouquetArt stems={w.stems} wrapped={wrapped} paper={w.paper} ribbon={w.ribbon} label={label} />
  );

  let screen;
  if (gift === 'broken') {
    screen = (
      <section className={css.middle}>
        <h1>These flowers got lost</h1>
        <p>The link is incomplete. Ask for it again, or make your own.</p>
        <button type="button" className={css.light} onClick={() => start()}>Make a bouquet</button>
      </section>
    );
  } else if (gift && !arrived) {
    screen = <section className={css.middle}><h1>Opening your flowers…</h1></section>;
  } else if (gift) {
    screen = (
      <section key={play} className={`${css.screen} ${css.arrive}`}>
        <Words wish={gift} />
        <div className={css.stage}>{art(gift, true, 'Your bouquet')}</div>
        <div className={css.after}>
          <button type="button" className={css.dark} onClick={() => start({ to: gift.from, from: gift.to })}>
            Send flowers back{gift.from && ` to ${gift.from}`}
          </button>
          <div className={css.row}>
            <button type="button" className={css.link} onClick={() => setPlay(play + 1)}>Play again</button>
            <a className={css.link} href={SHOP}>Send real flowers</a>
          </div>
        </div>
      </section>
    );
  } else if (step === 'pick') {
    screen = (
      <section className={css.screen}>
        <header className={css.bar}>
          {brand}
          {flowers > 0 && <button type="button" className={css.pill} onClick={() => setStep('write')}>Wrap</button>}
        </header>
        <div className={css.stage}>
          {wish.stems.length ? art(wish, false, `Your bouquet of ${wish.stems.length} stems`) : <h1>Flowers that<br />never wilt</h1>}
        </div>
        <div className={css.tools}>
          <button type="button" className={css.glass} onClick={surprise}>Surprise me</button>
          <button type="button" className={css.glass} disabled={!wish.stems.length} onClick={undo}>Undo</button>
        </div>
        <div className={css.tray}>
          <p aria-live="polite">{last ? last.name : 'Tap a flower'}</p>
          <ul>
            {STEMS.map((s) => (
              <li key={s.art}>
                <button type="button" aria-label={s.name} disabled={!room(wish.stems, s.art)} onClick={() => add(s.art)}>
                  <img src={picture(s.art)} alt="" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  } else if (step === 'write' || step === 'flying') {
    screen = (
      <form className={css.screen} onSubmit={(e) => { e.preventDefault(); send(); }}>
        <header className={css.bar}>
          {brand}
          <button type="button" className={css.close} aria-label="Back to flowers" onClick={() => setStep('pick')}>×</button>
        </header>
        <div className={css.write}>
          <label>For<input value={wish.to} maxLength={LIMITS.name} placeholder="their name" onChange={(e) => set('to', e.target.value)} /></label>
          <textarea aria-label="Note" rows={2} value={wish.note} maxLength={LIMITS.note} placeholder="Write a note" onChange={(e) => set('note', e.target.value)} />
          <label>From<input value={wish.from} maxLength={LIMITS.name} placeholder="your name" onChange={(e) => set('from', e.target.value)} /></label>
          <select aria-label="Occasion" value={wish.occasion} onChange={(e) => set('occasion', e.target.value)}>
            <option value="">Occasion</option>
            {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div
          className={`${css.stage} ${css.swipe} ${step === 'flying' ? css.flying : ''}`}
          onPointerDown={(e) => { swipe.current = e.clientY; e.currentTarget.setPointerCapture?.(e.pointerId); }}
          onPointerUp={(e) => { if (swipe.current !== null && swipe.current - e.clientY > 70) send(); swipe.current = null; }}
          onPointerCancel={() => { swipe.current = null; }}
        >
          {art(wish, true, 'Your wrapped bouquet')}
        </div>
        <div className={css.looks} role="group" aria-label="Wrapping paper">
          {LOOKS.map(([paper, ribbon]) => (
            <button key={paper} type="button" aria-label={`${paper} paper`} aria-pressed={wish.paper === paper} onClick={() => setWish({ ...wish, paper, ribbon })}>
              <img src={`${BASE}/wrap/front-${paper.toLowerCase()}-${ribbon.toLowerCase()}.webp`} alt="" />
            </button>
          ))}
        </div>
        <button type="submit" className={css.send}><span aria-hidden="true">⌃</span>Swipe up to send</button>
      </form>
    );
  } else {
    screen = (
      <section className={css.screen}>
        <Words wish={wish} />
        <div className={css.stage}>{art(wish, true, 'Your wrapped bouquet')}</div>
        <div className={css.after}>
          <p>{wish.to ? `This link is for ${wish.to}.` : 'Your link is ready.'} Anyone who has it can read the note.</p>
          <button type="button" className={css.dark} onClick={share}>Send the link</button>
          <button type="button" className={css.light} onClick={copy}>Copy link</button>
          <p role="status">{status}</p>
          <div className={css.row}>
            <a className={css.link} href={link} data-testid="preview">See it arrive</a>
            <button type="button" className={css.link} onClick={() => setStep('write')}>Edit</button>
            <button type="button" className={css.link} onClick={() => start()}>Make another</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <main className={css.page}>
      {(['m', 'd', 'e'] as Sky[]).map((k) => <div key={k} className={`sky sky-${k}`} style={{ opacity: sky === k ? 1 : 0 }} />)}
      <div className={css.desktop}>
        <h1>Made for phones</h1>
        <p>Open this page on your phone to send or open virtual flowers.</p>
        <a className={css.link} href={SHOP}>See real flowers from Chennai shops</a>
      </div>
      <div className={css.phone}>{screen}</div>
    </main>
  );
}
