import type { ReactNode, SVGProps } from 'react';
import { entryTitle, useGlossary } from './glossary.tsx';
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

/**
 * 図の中の記号(SVG の tspan)。押すと記号の説明が出る(式の中の記号と同じ)。
 * 図の文字の、記号の部分だけを包む: <text>…<SymT id="s_ecu">εcu</SymT>…</text>
 */
export function SymT({ id, children }: { id: string; children: ReactNode }) {
  const open = useGlossary();
  return (
    <tspan
      className="sym-t"
      role="button"
      tabIndex={0}
      aria-label={`${entryTitle(id)}の説明`}
      data-symt={id}
      onClick={(e) => {
        e.stopPropagation();
        open(id);
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open(id);
        }
      }}
    >
      {children}
    </tspan>
  );
}

/** 図の下の文(HTML)の中の記号。押すと記号の説明が出る */
export function SymB({ id, children }: { id: string; children: ReactNode }) {
  const open = useGlossary();
  return (
    <button type="button" className="sym-b" data-symt={id} onClick={() => open(id)} aria-label={`${entryTitle(id)}の説明`}>
      {children}
    </button>
  );
}
