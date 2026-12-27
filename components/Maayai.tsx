/* eslint-disable @next/next/no-img-element */
'use client';

// Pluck, wrap and write, then hold to send. The receiver holds to make the flowers open.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { BASE } from '@/lib/base';
import { useDesktop } from '@/lib/desktop';
import { moodOf, MOODS } from '@/lib/moods';
import { load, pictures } from '@/lib/pictures';
import { artOf, stemOf, STEMS } from '@/lib/stems';
import { decodeWish, encodeWish, isGreen, LIMITS, LOOKS, type Wish } from '@/lib/wish';
import { BouquetArt } from './BouquetArt';
import { Card } from './Card';
import { Hold } from './Hold';
import { Petals, type PetalsHandle } from './Petals';
import { Picker } from './Picker';
import css from './Maayai.module.css';

const SHOP = 'https://arumbu.netlify.app/flowers';
const EMPTY: Wish = { stems: [], paper: LOOKS[0][0], ribbon: LOOKS[0][1], to: '', from: '', note: '', occasion: '' };
// the bunch that greets a visitor
const HERO: Wish = { ...EMPTY, stems: [8, 13, 4, 15, 5, 17, 13, 101, 102], paper: 'Gauze', ribbon: 'Pink' };
type Step = 'home' | 'pick' | 'wrap' | 'write' | 'tuck' | 'send' | 'flying' | 'sent';
const CONFESSION = 'There is something I have wanted to tell you.\n\n';
// words we put there, and so may replace; anything typed is the sender's to keep
const STARTERS = ['', CONFESSION, ...MOODS.flatMap((m) => [...m.lines, m.poem])];

// screens melt into one another where the browser can
function glide(change: () => void) {
  const doc = document as Document & { startViewTransition?: (run: () => void) => unknown };
  if (doc.startViewTransition) doc.startViewTransition(() => flushSync(change));
  else change();
}

export default function Maayai() {
  const [wish, setWish] = useState<Wish>(EMPTY);
  const [step, setStep] = useState<Step>('home');
  // a bouquet that arrived in the link, or 'broken' when the link cannot be read
  const [gift, setGift] = useState<Wish | 'broken' | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [play, setPlay] = useState(0);
  const [link, setLink] = useState('');
  const [reading, setReading] = useState(false);
  const [read, setRead] = useState(false);
  const [status, setStatus] = useState('');
  const desktop = useDesktop();
  const press = desktop ? 'click' : 'tap';
  const petals = useRef<PetalsHandle>(null);
  const flowersEl = useRef<HTMLDivElement>(null);
  // earlier bunches, so Undo takes back a move as well as a pluck
  const past = useRef<number[][]>([]);

  useEffect(() => {
    const read = () => {
      const code = window.location.hash.slice(1);
      setGift(code ? decodeWish(code) ?? 'broken' : null);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  // nothing can be opened until its pictures are here
  useEffect(() => {
    setReady(false);
    setOpen(false);
    setReading(false);
    setRead(false);
    if (!gift || gift === 'broken') return;
    let gone = false;
    const timer = new Promise<void>((done) => setTimeout(done, 12_000));
    Promise.race([Promise.all(pictures(gift).map(load)), timer]).then(() => !gone && setReady(true));
    return () => {
      gone = true;
    };
  }, [gift]);

  // the card takes a moment to fold itself in, and the flowers a moment to leave
  useEffect(() => {
    if (step !== 'flying' && step !== 'tuck') return;
    const timer = setTimeout(() => glide(() => setStep(step === 'tuck' ? 'send' : 'sent')), step === 'tuck' ? 2100 : 1500);
    return () => clearTimeout(timer);
  }, [step]);

  const shown = gift && gift !== 'broken' ? gift : wish;
  const mood = moodOf(shown.occasion);
  const colours = shown.stems.filter((s) => !isGreen(s)).map((s) => stemOf(s).swatch);
  const flowers = wish.stems.filter((s) => !isGreen(s)).length;

  const occasion = (id: string) =>
    setWish((w) => ({ ...w, occasion: id, note: STARTERS.includes(w.note) ? moodOf(id)!.lines[0] : w.note }));
  const go = (next: Step) => glide(() => setStep(next));
  const set = (key: 'to' | 'from' | 'note', value: string) => setWish((w) => ({ ...w, [key]: value }));
  const change = (stems: number[]) => {
    past.current.push(wish.stems);
    setWish((w) => ({ ...w, stems }));
  };
  const undo = () => {
    const before = past.current.pop() ?? wish.stems.slice(0, -1);
    setWish((w) => ({ ...w, stems: before }));
  };
  const surprise = () => {
    const pool = STEMS.filter((s) => !isGreen(s.art)).sort(() => Math.random() - 0.5).slice(0, 3).map((s) => s.art);
    change([...Array.from({ length: 7 }, (_, i) => pool[i % pool.length]), 102, 101]);
  };
  const burst = (count: number, lift?: number) => {
    const box = flowersEl.current?.getBoundingClientRect();
    if (box) petals.current?.burst(box.left + box.width / 2, box.top + box.height * 0.4, count, lift);
  };
  const send = () => {
    setReading(false);
    setLink(`${window.location.origin}${window.location.pathname}#${encodeWish(wish)}`);
    setStatus('');
    burst(110, 4);
    setStep('flying');
  };
  const opened = () => {
    setOpen(true);
    burst(90, 3);
    petals.current?.fall(70);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Link copied. Paste it to them.');
    } catch {
      setStatus('Could not copy. Press and hold “See what they see” to copy the link.');
    }
  };
  const message = `${wish.to ? `${wish.to}, ` : ''}I picked you some flowers 🌷`;
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ text: message, url: link });
    } catch {
      // closed without sharing
    }
  };
  const start = (seed: Partial<Wish> = {}) => {
    window.history.replaceState(null, '', window.location.pathname);
    past.current = [];
    glide(() => {
      setGift(null);
      setWish({ ...EMPTY, ...seed });
      setStep(seed.to || seed.from ? 'pick' : 'home');
    });
  };

  // while the finger holds, the flowers follow it
  const follow = (p: number) => flowersEl.current?.style.setProperty('--p', String(p));
  const art = (w: Wish, label: string) => <BouquetArt stems={w.stems} paper={w.paper} ribbon={w.ribbon} label={label} />;
  const letter = (onClick?: () => void, beckon = false) => (
    <button type="button" className={`${css.letter} ${beckon ? css.calling : ''}`} aria-label="The card in the flowers" onClick={onClick} disabled={!onClick}>
      <span />
    </button>
  );
  const bar = (back?: () => void, next?: React.ReactNode) => (
    <header className={css.bar}>
      {back ? (
        <button type="button" className={css.round} aria-label="Back" onClick={back}>←</button>
      ) : (
        <span className={css.brand}>
          <img src={`${BASE}/logo.webp`} alt="arumbu" width={84} height={19} />
          <em>maayai</em>
        </span>
      )}
      <span className={css.right}>
        {next}
      </span>
    </header>
  );

  let screen;
  if (gift === 'broken') {
    screen = (
      <section className={css.screen}>
        {bar()}
        <div className={css.middle}>
          <h1>These flowers got lost</h1>
          <p>The link is incomplete. Ask for it again, or make your own.</p>
          <button type="button" className={css.light} onClick={() => start()}>Make a bouquet</button>
        </div>
      </section>
    );
  } else if (gift) {
    screen = (
      <section key={play} className={`${css.screen} ${css.split} ${open ? css.opened : ''}`}>
        {bar()}
        <div className={css.head1}>
          <h1>{open ? gift.occasion || 'For you' : `${gift.to ? `${gift.to}, ` : ''}someone picked you flowers`}</h1>
          {gift.from && <p>From {gift.from}</p>}
        </div>
        <div ref={flowersEl} className={`${css.stage} ${css.bud}`} style={{ '--p': open ? 1 : 0 } as CSSProperties}>
          {art(gift, open ? 'Your bouquet' : 'A bouquet waiting to open')}
          {open && letter(() => setReading(true), !read)}
        </div>
        {open ? (
          <div className={css.after}>
            {!read && <button type="button" className={css.dark} onClick={() => setReading(true)}>Open your card</button>}
            <button type="button" className={read ? css.dark : css.light} onClick={() => start({ to: gift.from, from: gift.to })}>
              Pick some for {gift.from || 'them'}
            </button>
            <div className={css.row}>
              <button type="button" className={css.link} onClick={() => { setOpen(false); setPlay(play + 1); }}>Open again</button>
              <a className={css.link} href={SHOP}>Send real flowers</a>
            </div>
          </div>
        ) : ready ? (
          <Hold label="Hold to open" tap={`Or ${press} here to open`} onProgress={follow} onDone={opened} />
        ) : (
          <p className={css.after} role="status">Gathering your flowers…</p>
        )}
      </section>
    );
  } else if (step === 'home') {
    screen = (
      <section className={`${css.screen} ${css.split}`}>
        {bar()}
        <div className={css.head1}>
          <h1>Send flowers to someone you love</h1>
          <p>Pick them yourself. It takes a minute, and it’s free.</p>
        </div>
        <div className={`${css.stage} ${css.hero}`} aria-hidden="true">{art(HERO, '')}</div>
        <div className={css.after}>
          <button type="button" className={css.dark} onClick={(e) => { petals.current?.burst(e.clientX, e.clientY, 26); go('pick'); }}>Build your own to send</button>
          <p className={css.soon}>Arumbu flower shops in Chennai, coming soon</p>
        </div>
      </section>
    );
  } else if (step === 'pick') {
    screen = (
      <section className={`${css.screen} ${css.picking}`}>
        {bar(() => go('home'), flowers > 0 && <button type="button" className={css.pill} onClick={() => go('wrap')}>Wrap it →</button>)}
        <Picker stems={wish.stems} onChange={change} onUndo={undo} onSurprise={surprise} />
      </section>
    );
  } else if (step === 'wrap') {
    screen = (
      <section className={`${css.screen} ${css.choosing}`}>
        {bar(() => go('pick'))}
        <p className={css.hint}>Choose their paper</p>
        <div className={`${css.stage} ${css.wrapping}`}>{art(wish, 'Your wrapped bouquet')}</div>
        <div className={css.sheet}>
          <div className={css.looks} role="group" aria-label="Wrapping">
            {LOOKS.map(([paper, ribbon]) => (
              <button key={paper} type="button" aria-pressed={wish.paper === paper} onClick={() => setWish({ ...wish, paper, ribbon })}>
                <span>
                  <img src={`${BASE}/wrap/back-${paper.toLowerCase()}.webp`} alt="" />
                  <img src={`${BASE}/wrap/front-${paper.toLowerCase()}-${ribbon.toLowerCase()}.webp`} alt="" />
                </span>
                {paper}
              </button>
            ))}
          </div>
          <button type="button" className={css.dark} onClick={() => go('write')}>Write your card</button>
        </div>
      </section>
    );
  } else if (step === 'write') {
    const next = mood ? mood.lines[(mood.lines.indexOf(wish.note) + 1) % mood.lines.length] : '';
    const starts = [
      ...(mood ? [['Another line', next], ['Poem', mood.poem]] : []),
      ['Confession', CONFESSION],
      ...(wish.note ? [['Blank', '']] : []),
    ];
    screen = (
      <form className={`${css.screen} ${css.writing}`} onSubmit={(e) => { e.preventDefault(); go('tuck'); }}>
        {bar(() => go('wrap'))}
        <div className={css.occasions} role="group" aria-label="What is it for?">
          {MOODS.map((m) => <button key={m.id} type="button" aria-pressed={wish.occasion === m.id} onClick={() => occasion(m.id)}>{m.id}</button>)}
        </div>
        {/* wide screens have room to keep the bunch in view while writing */}
        {desktop && <div className={css.stage}>{art(wish, 'Your wrapped bouquet')}</div>}
        <div className={css.paper}>
          <label>Dear<input value={wish.to} maxLength={LIMITS.name} placeholder="their name" onChange={(e) => set('to', e.target.value)} /></label>
          <textarea
            aria-label="Your message"
            value={wish.note}
            maxLength={LIMITS.note}
            placeholder="Say what you have been wanting to say. A letter, a poem, a confession…"
            onChange={(e) => set('note', e.target.value)}
          />
          <label className={css.sign}>Yours,<input value={wish.from} maxLength={LIMITS.name} placeholder="your name" onChange={(e) => set('from', e.target.value)} /></label>
          {wish.note.length > LIMITS.note - 200 && <p className={css.count} role="status">{LIMITS.note - wish.note.length} letters left</p>}
        </div>
        <div className={css.after}>
          {STARTERS.includes(wish.note) && (
            <div className={css.lines} role="group" aria-label="Ways to start">
              {starts.map(([name, text]) => <button key={name} type="button" onClick={() => set('note', text)}>{name}</button>)}
            </div>
          )}
          <button type="submit" className={css.dark}>Tuck it into the flowers</button>
        </div>
      </form>
    );
  } else if (step === 'tuck') {
    screen = (
      <section className={`${css.screen} ${css.tucking}`}>
        {bar(() => go('write'))}
        <div className={css.head1}>
          <h1>Tucking it in…</h1>
        </div>
        <div className={css.stage}>
          {art(wish, 'Your wrapped bouquet')}
          {letter()}
        </div>
        <div className={css.folding} aria-hidden="true">
          <p>{wish.note || `For ${wish.to || 'you'}`}</p>
        </div>
      </section>
    );
  } else if (step === 'send' || step === 'flying') {
    screen = (
      <section className={`${css.screen} ${step === 'flying' ? css.flying : ''}`}>
        {bar(() => go('write'))}
        <div className={css.head1}>
          <h1>{step === 'flying' ? `Flying to ${wish.to || 'them'}…` : 'Hold them close'}</h1>
          <p>{step === 'flying' ? '' : `Think of ${wish.to || 'them'} while you hold.`}</p>
        </div>
        <div ref={flowersEl} className={`${css.stage} ${css.charging}`} style={{ '--p': 0 } as CSSProperties}>
          {art(wish, 'Your wrapped bouquet')}
          {letter(() => setReading(true))}
        </div>
        {step === 'send' && <Hold label="Hold to send" tap={`Or ${press} here to send`} onProgress={follow} onDone={send} />}
      </section>
    );
  } else {
    screen = (
      <section className={`${css.screen} ${css.split}`}>
        {bar()}
        <div className={css.head1}>
          <h1>Ready for {wish.to || 'them'}</h1>
          <p>One last step: pass them this link.</p>
        </div>
        <div className={css.stage}>
          {art(wish, 'Your wrapped bouquet')}
          {letter(() => setReading(true))}
        </div>
        <div className={css.after}>
          <a className={css.dark} href={`https://wa.me/?text=${encodeURIComponent(`${message}\n${link}`)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
          <div className={css.two}>
            <button type="button" className={css.light} onClick={share}>Share</button>
            <button type="button" className={css.light} onClick={copy}>Copy link</button>
          </div>
          <p role="status">{status}</p>
          <p className={css.small}>Anyone with the link can read your note.</p>
          <div className={css.row}>
            <a className={css.link} href={link} data-testid="preview">See what they see</a>
            <button type="button" className={css.link} onClick={() => start()}>Make another</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <main
      className={css.page}
      // touching the empty wall sheds a few petals
      onClick={(e) => { if (!(e.target as HTMLElement).closest('button, a, input, textarea, label')) petals.current?.burst(e.clientX, e.clientY, 7, 1); }}
    >
      <div className={`studio studio-${mood?.tone ?? 'plain'}`} />
      <div className={css.phone}>{screen}</div>
      {reading && (
        <Card
          wish={shown}
          flower={`${BASE}/flowers/stem-${artOf(shown.stems.find((s) => !isGreen(s))!)}.webp`}
          onOpen={() => { setRead(true); petals.current?.fall(45); }}
          onClose={() => setReading(false)}
        />
      )}
      <Petals ref={petals} colours={colours} />
    </main>
  );
}
