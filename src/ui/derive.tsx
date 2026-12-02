import type { ReactNode, SVGProps } from 'react';
import { useGlossary } from './glossary.tsx';
import type { Derivation } from './glossary.tsx';
import { useSymOver } from './Tex.tsx';

/** 求め方を開く(開いた場所の記号の読み替えを引き継ぐ) */
function useOpenDerive(d: Derivation) {
  const open = useGlossary();
  const over = useSymOver();
  return () => open({ ...d, over: d.over ?? over });
}

/**
 * 図の中の数値(SVG の文字)。押すと、その数値の求め方が出る。
 * 図に出す計算の結果(反力・荷重の合計・圧力・合力・断面力・応力など)は、すべてこれで描く。
 */
export function Val({ how: d, children, ...rest }: { how: Derivation; children: ReactNode } & Omit<SVGProps<SVGTextElement>, 'd'>) {
  const go = useOpenDerive(d);
  return (
    <text
      {...rest}
      className="val"
      role="button"
      tabIndex={0}
      aria-label={`${d.title}の求め方`}
      onClick={(e) => {
        e.stopPropagation();
        go();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      }}
    >
      {children}
    </text>
  );
}

/** 文中・表の中の数値(HTML)。押すと求め方が出る */
export function ValB({ how: d, children, className = '' }: { how: Derivation; children: ReactNode; className?: string }) {
  const go = useOpenDerive(d);
  return (
    <button type="button" className={`val-b num ${className}`} onClick={go} aria-label={`${d.title}の求め方`}>
      {children}
    </button>
  );
}
