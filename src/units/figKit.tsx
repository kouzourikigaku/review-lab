// B3 の図で共通に使う小さな部品(色・数値の書き方・記号の書き方・与えた値の求め方)
import type { ReactNode } from 'react';
import { SymT } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';

export const NAVY = '#1f2a44';
export const GRAY = '#64748b';
export const GREEN = '#16a34a';
export const VIOLET = '#6d28d9';
export const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
export const SVG_STYLE = { touchAction: 'pinch-zoom' } as const;
export const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
export const t0 = (v: number) => Math.round(v).toLocaleString();
export const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });

/** 図の中の斜体の記号(押すと説明) */
export const I = ({ id, children }: { id: string; children: string }) => (
  <tspan fontStyle="italic">
    <SymT id={id}>{children}</SymT>
  </tspan>
);
/** 添え字つきの記号(m = 本体、s = 添え字) */
export const Is = ({ id, m, s }: { id: string; m: string; s: string }) => (
  <>
    <tspan fontStyle="italic">
      <SymT id={id}>{m}</SymT>
    </tspan>
    <tspan fontSize="0.72em" dy={3}>
      <SymT id={id}>{s}</SymT>
    </tspan>
    <tspan dy={-3}> </tspan>
  </>
);

/** 図の下の、いまの状態を言葉で言う欄 */
export function Status({ children }: { children: ReactNode }) {
  return (
    <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
      {children}
    </div>
  );
}

/** 対数の軸の位置(v を lo〜hi の間で 0〜1 に) */
export const logPos = (v: number, lo: number, hi: number) => (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));
export const logVal = (f: number, lo: number, hi: number) => Math.exp(Math.log(lo) + f * (Math.log(hi) - Math.log(lo)));
