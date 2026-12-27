import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Maayai from '@/components/Maayai';
import { artOf, placed, spotOf } from '@/lib/stems';
import { decodeWish, encodeWish } from '@/lib/wish';

// jsdom fetches no pictures, so stand in for them and decide when they arrive
let waiting: (() => void)[] = [];
let slow = false;
beforeEach(() => {
  waiting = [];
  slow = false;
  vi.stubGlobal('Image', class {
    onload = () => {};
    set src(_: string) {
      if (slow) waiting.push(() => this.onload());
      else queueMicrotask(() => this.onload());
    }
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
});

const bunch = { stems: [0, 0, 101], paper: 'Gauze', ribbon: 'Pink', to: 'அம்மா', from: 'Sam', note: 'Miss you 🌷', occasion: 'I miss you' };
// a link written out in full, as the first ones were: anything at all can be put in it
const written = (w: typeof bunch) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([1, w.stems, w.paper, w.ribbon, w.to, w.from, w.note, w.occasion])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const wait = (ms = 1000) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('virtual bouquet link', () => {
  it('carries the bouquet and words, Tamil and emoji included', () => {
    expect(decodeWish(encodeWish(bunch))).toEqual(bunch);
  });

  // written by the first format, and by the packed one: both must open for as long as people keep them
  it('still opens links that were already sent', () => {
    const first = btoa(JSON.stringify([1, [4, 101], 'Gauze', 'Pink', 'Amma', 'Sam', 'It is quieter without you.', 'I miss you'])).replace(/=+$/, '');
    const wish = { stems: [4, 101], paper: 'Gauze', ribbon: 'Pink', to: 'Amma', from: 'Sam', note: 'It is quieter without you.', occasion: 'I miss you' };
    expect(decodeWish(first)).toEqual(wish);
    expect(encodeWish(wish)).toBe('2AgRlCQIEQW1tYQNTYW0F');
    expect(decodeWish('2AgRlCQIEQW1tYQNTYW0F')).toEqual(wish);
  });

  it('carries the longest letter in Tamil', () => {
    const long = { ...bunch, note: 'அ'.repeat(1500) };
    expect(decodeWish(encodeWish(long))).toEqual(long);
  });

  it('keeps the link short, and refuses a cut one', () => {
    const code = encodeWish({ ...bunch, note: 'It is quieter without you.', to: 'Amma' });
    expect(code.length).toBeLessThan(40);
    expect(decodeWish(code.slice(0, 8))).toBeNull();
  });

  it('refuses nonsense and trims what is too much', () => {
    expect(decodeWish('not-a-bouquet')).toBeNull();
    expect(decodeWish(written({ ...bunch, stems: [101] }))).toBeNull();
    const big = decodeWish(written({ ...bunch, stems: [...Array(20).fill(0), 9999], paper: 'Gold leaf', note: 'x'.repeat(500), occasion: 'You won a prize' }))!;
    expect(big.stems).toHaveLength(12);
    expect(big.paper).toBe('Kraft');
    expect(big.note).toHaveLength(500);
    expect(decodeWish(written({ ...bunch, note: 'அ'.repeat(2000) }))!.note).toHaveLength(1500);
    expect(big.occasion).toBe('');
  });
});

describe('plucking', () => {
  const drag = (from: number, to: number) => {
    const flower = screen.getByRole('button', { name: 'Sunflower' });
    fireEvent.pointerDown(flower, { clientY: from });
    fireEvent.pointerMove(flower, { clientY: to });
    fireEvent.pointerUp(flower, { clientY: to });
    fireEvent.click(flower);
  };
  const stems = (n: number) => screen.getByRole('img', { name: `Your bunch of ${n} stems` });

  it('says what the page is for, and adds one flower for one pull', () => {
    vi.stubGlobal('PointerEvent', MouseEvent);
    render(<Maayai />);
    expect(screen.getByRole('heading', { name: 'Send flowers to someone you love' })).toBeTruthy();
    click('Build your own to send');
    drag(700, 300);
    expect(stems(1)).toBeTruthy();
  });

  it('leaves the flower in the garden when it is let go there', () => {
    vi.stubGlobal('PointerEvent', MouseEvent);
    render(<Maayai />);
    click('Build your own to send');
    const flower = screen.getByRole('button', { name: 'Sunflower' });
    fireEvent.pointerDown(flower, { clientY: 700 });
    fireEvent.pointerMove(flower, { clientY: 500 });
    fireEvent.pointerUp(flower, { clientY: 690 });
    fireEvent.click(flower);
    expect(stems(0)).toBeTruthy();
  });
});

describe('changing the bunch', () => {
  it('recolours and removes a flower that is touched', () => {
    render(<Maayai />);
    click('Build your own to send');
    click('Pink rose');
    click('Pink rose in your bunch');
    click('Change to red');
    expect(screen.getByRole('button', { name: 'Red rose in your bunch' })).toBeTruthy();
    click('Remove');
    expect(screen.queryByRole('button', { name: /in your bunch/ })).toBeNull();
  });

  it('offers the other colours of a flower in the garden', () => {
    render(<Maayai />);
    click('Build your own to send');
    click('Pink tulip');
    click('purple tulip in the garden');
    click('Purple tulip');
    expect(screen.getByRole('button', { name: 'Purple tulip in your bunch' })).toBeTruthy();
  });
});

describe('arranging the bunch', () => {
  const bunched = () => screen.getByRole('button', { name: 'Sunflower in your bunch' });
  const begin = () => {
    vi.stubGlobal('PointerEvent', MouseEvent);
    // the bunch is a 300px square at the top left
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 300, height: 300, right: 300, bottom: 300 } as DOMRect);
    render(<Maayai />);
    click('Build your own to send');
    click('Sunflower');
    click('Pink rose');
  };
  const drag = (dx: number, dy: number) => {
    const flower = bunched();
    fireEvent.pointerDown(flower, { clientX: 150, clientY: 100 });
    fireEvent.pointerMove(flower, { clientX: 150 + dx, clientY: 100 + dy });
    fireEvent.pointerUp(flower, { clientX: 150 + dx, clientY: 100 + dy });
    fireEvent.click(flower);
  };
  afterEach(() => vi.restoreAllMocks());

  it('leaves a dragged flower where it was put, and Undo takes the move back', () => {
    begin();
    const before = bunched().style.left;
    drag(45, 0);
    expect(parseFloat(bunched().style.left) - parseFloat(before)).toBeGreaterThan(10);
    expect(screen.getByRole('img', { name: 'Your bunch of 2 stems' })).toBeTruthy();
    click('Undo');
    expect(bunched().style.left).toBe(before);
  });

  it('puts moved flowers back with Auto arrange, which Undo can take back', () => {
    begin();
    const button = () => screen.getByRole('button', { name: 'Auto arrange' }) as HTMLButtonElement;
    const before = bunched().style.left;
    expect(button().disabled).toBe(true);
    drag(45, 0);
    const moved = bunched().style.left;
    click('Auto arrange');
    expect(bunched().style.left).toBe(before);
    expect(button().disabled).toBe(true);
    click('Undo');
    expect(bunched().style.left).toBe(moved);
  });

  it('holds only the flower that was moved, and leaves the rest to arrange themselves', () => {
    begin();
    drag(45, 0);
    // a held flower is layered above the automatic ones
    expect(Number(bunched().style.zIndex)).toBeGreaterThanOrEqual(54);
    expect(Number(screen.getByRole('button', { name: 'Pink rose in your bunch' }).style.zIndex)).toBeLessThan(54);
  });

  it('keeps the place when the colour changes, and takes a flower out when dragged far down', () => {
    begin();
    const rose = () => screen.getByRole('button', { name: /rose in your bunch/ });
    fireEvent.click(rose());
    click('Change to red');
    const at = parseFloat(rose().style.left);
    drag(45, 0);
    // saved in whole percent, so within half of one
    expect(Math.abs(parseFloat(rose().style.left) - at)).toBeLessThanOrEqual(0.5);
    const moved = rose().style.left;
    fireEvent.click(rose());
    click('Change to cream');
    expect(rose().style.left).toBe(moved);
    drag(0, 250);
    expect(screen.queryByRole('button', { name: 'Sunflower in your bunch' })).toBeNull();
  });

  it('sends the arrangement in the link', () => {
    const stems = [placed(2, 30, 40, 1), placed(4, 70, 20, 0), 101];
    const got = decodeWish(encodeWish({ ...bunch, stems }))!.stems;
    expect(got).toEqual(stems);
    expect(got.map(artOf)).toEqual([2, 4, 101]);
    expect(spotOf(got[0])).toEqual({ x: 30, y: 40, layer: 1 });
    expect(decodeWish(written({ ...bunch, stems: [-1, 4.5, 4] }))!.stems).toEqual([4]);
  });
});

describe('on a wide screen', () => {
  const wide = () => {
    vi.stubGlobal('PointerEvent', MouseEvent);
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('min-width'), addEventListener() {}, removeEventListener() {} }));
    // the garden starts 800px across
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 800, top: 0, width: 300, height: 300 } as DOMRect);
    render(<Maayai />);
    click('Build your own to send');
    return screen.getByRole('button', { name: 'Sunflower' });
  };
  const carry = (flower: HTMLElement, x: number) => {
    fireEvent.pointerDown(flower, { clientX: 900, clientY: 300 });
    fireEvent.pointerMove(flower, { clientX: x, clientY: 300 });
    fireEvent.pointerUp(flower, { clientX: x, clientY: 300 });
    fireEvent.click(flower);
  };
  afterEach(() => vi.restoreAllMocks());

  it('adds a flower dragged sideways out of the garden', () => {
    carry(wide(), 300);
    expect(screen.getByRole('img', { name: 'Your bunch of 1 stems' })).toBeTruthy();
    expect(screen.getByText(/click to change/)).toBeTruthy();
  });

  it('keeps a flower that is let go over the garden', () => {
    carry(wide(), 850);
    expect(screen.getByRole('img', { name: 'Your bunch of 0 stems' })).toBeTruthy();
  });
});

describe('a mouse that loses its release', () => {
  it('drops the flower instead of keeping it stuck to the pointer', () => {
    vi.stubGlobal('PointerEvent', class extends MouseEvent {
      pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerType = init.pointerType ?? ''; }
    });
    const { container } = render(<Maayai />);
    click('Build your own to send');
    const flower = screen.getByRole('button', { name: 'Sunflower' });
    const held = () => container.querySelectorAll('img[style*="rotate"][style*="translate"]').length;
    fireEvent.pointerDown(flower, { pointerType: 'mouse', clientY: 700, buttons: 1 });
    fireEvent.pointerMove(flower, { pointerType: 'mouse', clientY: 400, buttons: 1 });
    expect(held()).toBe(1);
    fireEvent.pointerMove(flower, { pointerType: 'mouse', clientY: 300, buttons: 0 });
    expect(held()).toBe(0);
    expect(screen.getByRole('img', { name: 'Your bunch of 0 stems' })).toBeTruthy();
  });
});

describe('plucking with a thumb', () => {
  // a finger moving from one point to another on a flower in the garden
  const swipe = (dx: number, dy: number) => {
    vi.stubGlobal('PointerEvent', MouseEvent);
    render(<Maayai />);
    click('Build your own to send');
    const flower = screen.getByRole('button', { name: 'Sunflower' });
    fireEvent.pointerDown(flower, { clientX: 200, clientY: 700 });
    fireEvent.pointerMove(flower, { clientX: 200 + dx / 2, clientY: 700 + dy / 2 });
    fireEvent.pointerMove(flower, { clientX: 200 + dx, clientY: 700 + dy });
    fireEvent.pointerUp(flower, { clientX: 200 + dx, clientY: 700 + dy });
    fireEvent.click(flower);
    return flower.closest('ul')!;
  };

  it('plucks when the thumb sets off sideways and then rises', () => {
    vi.stubGlobal('PointerEvent', MouseEvent);
    render(<Maayai />);
    click('Build your own to send');
    const flower = screen.getByRole('button', { name: 'Sunflower' });
    fireEvent.pointerDown(flower, { clientX: 200, clientY: 700 });
    for (const [x, y] of [[215, 697], [238, 690], [255, 670], [262, 640]]) fireEvent.pointerMove(flower, { clientX: x, clientY: y });
    fireEvent.pointerUp(flower, { clientX: 262, clientY: 640 });
    expect(screen.getByRole('img', { name: 'Your bunch of 1 stems' })).toBeTruthy();
  });

  it('plucks on a short, slanted pull', () => {
    swipe(50, -40);
    expect(screen.getByRole('img', { name: 'Your bunch of 1 stems' })).toBeTruthy();
  });

  it('slides the garden on a sideways swipe, without plucking', () => {
    const garden = swipe(-120, -10);
    expect(garden.scrollLeft).toBeGreaterThan(0);
    expect(screen.getByRole('img', { name: 'Your bunch of 0 stems' })).toBeTruthy();
  });
});

describe('maayai journey', () => {
  it('says who it is for, picks, writes, sends and gives a link that opens the same bouquet', async () => {
    vi.useFakeTimers();
    render(<Maayai />);
    click('Build your own to send');
    expect(screen.queryByRole('button', { name: 'Wrap it →' })).toBeNull();
    click('Pink rose');
    click('Wrap it →');
    click('Write your card');
    const note = () => (screen.getByLabelText('Your message') as HTMLTextAreaElement).value;
    click('I miss you');
    expect(note()).toBe('It is quieter without you.');
    click('Thank you');
    expect(note()).toBe('You made it easier.');
    click('I miss you');
    fireEvent.change(screen.getByLabelText('Dear'), { target: { value: 'Amma' } });
    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Line one\nLine two' } });
    click('With love');
    expect(note()).toBe('Line one\nLine two');
    click('I miss you');
    click('Tuck it into the flowers');
    await wait(3000);
    click('Or tap here to send');
    await wait(2000);
    const link = screen.getByTestId('preview').getAttribute('href')!;
    expect(decodeWish(link.split('#')[1])).toMatchObject({ stems: [4], to: 'Amma', occasion: 'I miss you', note: 'Line one\nLine two' });
  });

  it('opens a bouquet from its link and picks some back', async () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', `/#${encodeWish(bunch)}`);
    render(<Maayai />);
    await wait();
    expect(screen.queryByText('Miss you 🌷')).toBeNull();
    click('Or tap here to open');
    click('Open your card');
    click('Break the seal');
    expect(screen.queryByText('Miss you 🌷')).toBeNull();
    click('Open the card');
    expect(screen.getByText('Miss you 🌷')).toBeTruthy();
    click('Close the card');
    click('Pick some for Sam');
    click('Pink rose');
    click('Wrap it →');
    click('Write your card');
    expect((screen.getByLabelText('Dear') as HTMLInputElement).value).toBe('Sam');
  });

  it('cannot be opened until the pictures are here, but does not wait for ever', async () => {
    vi.useFakeTimers();
    slow = true;
    window.history.replaceState(null, '', `/#${encodeWish(bunch)}`);
    render(<Maayai />);
    await wait(5000);
    expect(screen.queryByRole('button', { name: 'Or tap here to open' })).toBeNull();
    await act(async () => waiting.forEach((arrive) => arrive()));
    expect(screen.getByRole('button', { name: 'Or tap here to open' })).toBeTruthy();
  });

  it('holding sends, and letting go early does not', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    vi.stubGlobal('PointerEvent', MouseEvent);
    render(<Maayai />);
    click('Build your own to send');
    click('Pink rose');
    click('Wrap it →');
    click('Write your card');
    click('With love');
    click('Poem');
    click('Tuck it into the flowers');
    await wait(3000);
    const hold = screen.getByRole('button', { name: 'Hold to send' });
    fireEvent.pointerDown(hold);
    await wait(500);
    fireEvent.pointerUp(hold);
    await wait(2000);
    expect(screen.queryByTestId('preview')).toBeNull();
    fireEvent.pointerDown(hold);
    await wait(2500);
    await wait(2000);
    expect(screen.getByTestId('preview')).toBeTruthy();
  });
});
