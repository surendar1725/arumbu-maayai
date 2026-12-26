// The narrow paper wrap for one to three flowers, drawn in two layers so the stems sit inside it.
// Sizes are percentages of the square picture: `half` is half the mouth, `foot` half the bottom.
import { useId } from 'react';

export type ConeShape = { half: number; foot: number };
export const MOUTH = 44, FOOT = 97;
const TIE = 75;

// keeps whatever is below the mouth inside the paper
export const inside = ({ half, foot }: ConeShape) =>
  `polygon(0 0, 100% 0, 100% ${MOUTH}%, ${50 + half}% ${MOUTH}%, ${50 + foot}% ${FOOT - 1}%, ${50 - foot}% ${FOOT - 1}%, ${50 - half}% ${MOUTH}%, 0 ${MOUTH}%)`;

export function Cone({ shape: { half, foot }, layer, paper, ribbon }: { shape: ConeShape; layer: 'back' | 'front'; paper: string; ribbon: string }) {
  const id = useId();
  const l = 50 - half, r = 50 + half;
  const back = `M ${l} ${MOUTH + 3} Q ${l - 1} 24 ${50 - half * 0.15} 16 Q ${50 + half * 0.5} 11 ${r + 1} 6 Q ${r + 2} 27 ${r} ${MOUTH + 3} L ${50 + foot} ${FOOT - 4} L ${50 - foot} ${FOOT - 4} Z`;
  const front = `M ${l} ${MOUTH} Q 50 ${MOUTH + 15} ${r} ${MOUTH - 1} L ${50 + foot} ${FOOT} Q 50 ${FOOT + 2} ${50 - foot} ${FOOT} Z`;
  // one side folded over the other
  const flap = `M ${r} ${MOUTH - 1} L ${50 + foot} ${FOOT} L ${50 - foot * 0.4} ${FOOT + 0.8} Q ${50 + half * 0.15} 68 ${50 + half * 0.5} ${MOUTH + 6.5} Z`;
  // half the paper's width where the string goes round
  const at = half + (foot - half) * ((TIE - MOUTH) / (FOOT - MOUTH));
  const d = layer === 'back' ? back : front;

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" data-cone={layer}>
      <defs>
        <linearGradient id={`${id}side`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".26" />
          <stop offset=".34" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".3" />
        </linearGradient>
        {/* paper grain */}
        <filter id={`${id}grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="3" result="noise" />
          <feColorMatrix in="noise" values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .5 -.1" />
          <feComposite in2="SourceGraphic" operator="in" />
          <feBlend in2="SourceGraphic" mode="multiply" />
        </filter>
      </defs>
      <g filter={`url(#${id}grain)`}>
        <path d={d} fill={paper} />
      </g>
      <path d={d} fill={`url(#${id}side)`} />
      {layer === 'back' ? (
        <path d={back} fill="#000" opacity=".12" />
      ) : (
        <>
          <path d={flap} fill="#000" opacity=".07" />
          <path d={`M ${50 + half * 0.5} ${MOUTH + 6.5} Q ${50 + half * 0.15} 68 ${50 - foot * 0.4} ${FOOT + 0.8}`} fill="none" stroke="#000" strokeOpacity=".22" strokeWidth=".45" />
          <path d={`M ${l} ${MOUTH} Q 50 ${MOUTH + 15} ${r} ${MOUTH - 1}`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth=".6" />
          <g fill="none" stroke={ribbon} strokeLinecap="round" style={{ filter: 'drop-shadow(0 .5px .6px rgba(0,0,0,.35))' }}>
            <path d={`M ${50 - at} ${TIE - 1} Q 50 ${TIE + 1.8} ${50 + at} ${TIE - 1}`} strokeWidth="1.5" />
            <path d={`M ${50 - at} ${TIE + 0.8} Q 50 ${TIE + 3.6} ${50 + at} ${TIE + 0.8}`} strokeWidth=".8" />
            <path d={`M 50 ${TIE + 1} C 40 ${TIE - 7} 36 ${TIE + 3} 50 ${TIE + 1} C 64 ${TIE + 3} 60 ${TIE - 7} 50 ${TIE + 1}`} strokeWidth="1.2" />
            <path d={`M 50 ${TIE + 1} Q 46 ${TIE + 7} 43 ${TIE + 14} M 50 ${TIE + 1} Q 53 ${TIE + 8} 57.5 ${TIE + 13}`} strokeWidth="1.2" />
          </g>
          <circle cx="50" cy={TIE + 1} r="1.3" fill={ribbon} />
        </>
      )}
    </svg>
  );
}
