import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Maayai from '@/components/Maayai';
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

const bunch = { stems: [0, 0, 101], paper: 'Sage', ribbon: 'Gold', to: 'அம்மா', from: 'Sam', note: 'Miss you 🌷', occasion: 'I miss you' };
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const wait = (ms = 1000) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('virtual bouquet link', () => {
  it('carries the bouquet and words, Tamil and emoji included', () => {
    expect(decodeWish(encodeWish(bunch))).toEqual(bunch);
  });

  it('refuses nonsense and trims what is too much', () => {
    expect(decodeWish('not-a-bouquet')).toBeNull();
    expect(decodeWish(encodeWish({ ...bunch, stems: [101] }))).toBeNull();
    const big = decodeWish(encodeWish({ ...bunch, stems: [...Array(20).fill(0), 9999], paper: 'Gold leaf', note: 'x'.repeat(500), occasion: 'You won a prize' }))!;
    expect(big.stems).toHaveLength(12);
    expect(big.paper).toBe('Kraft');
    expect(big.note).toHaveLength(160);
    expect(big.occasion).toBe('');
  });
});

describe('maayai journey', () => {
  it('picks, writes, sends and gives a link that opens the same bouquet', async () => {
    vi.useFakeTimers();
    render(<Maayai />);
    expect(screen.queryByRole('button', { name: 'Wrap' })).toBeNull();
    click('Pink rose');
    click('Wrap');
    fireEvent.change(screen.getByLabelText('For'), { target: { value: 'Amma' } });
    fireEvent.change(screen.getByLabelText('Occasion'), { target: { value: 'Thank you' } });
    click('⌃Swipe up to send'.slice(1));
    await wait();
    const link = screen.getByTestId('preview').getAttribute('href')!;
    expect(decodeWish(link.split('#')[1])).toMatchObject({ stems: [4], to: 'Amma', occasion: 'Thank you' });
  });

  it('opens a bouquet from its link and sends one back', async () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', `/#${encodeWish(bunch)}`);
    render(<Maayai />);
    expect(screen.getByText('Opening your flowers…')).toBeTruthy();
    await wait();
    expect(screen.getByText('Miss you 🌷')).toBeTruthy();
    click('Send flowers back to Sam');
    click('Pink rose');
    click('Wrap');
    expect((screen.getByLabelText('For') as HTMLInputElement).value).toBe('Sam');
  });

  it('holds the arrival until the pictures are here, but not for ever', async () => {
    vi.useFakeTimers();
    slow = true;
    window.history.replaceState(null, '', `/#${encodeWish(bunch)}`);
    render(<Maayai />);
    await wait(5000);
    expect(screen.getByText('Opening your flowers…')).toBeTruthy();
    await act(async () => waiting.forEach((arrive) => arrive()));
    expect(screen.getByText('Miss you 🌷')).toBeTruthy();

    click('Play again');
    await wait(12_000);
    expect(screen.getByText('Miss you 🌷')).toBeTruthy();
  });
});
