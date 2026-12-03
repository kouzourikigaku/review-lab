import type { ReactNode } from 'react';
import { BLOCKS, UNITS } from '../data/units.ts';
import type { Unit } from '../data/units.ts';

export const BUCKLING_URL = 'https://kouzourikigaku.github.io/buckling-lab/';
export const byId = Object.fromEntries(UNITS.map((u) => [u.id, u]));
export const blockOf = (u: Unit) => BLOCKS.find((b) => b[0] === u.b)!;
export const partColor = { A: 'border-comp', B: 'border-emerald-600', C: 'border-rose-600' } as const;
export const partText = { A: 'text-comp', B: 'text-emerald-700', C: 'text-rose-700' } as const;
export const partBg = { A: 'bg-comp/10', B: 'bg-emerald-600/10', C: 'bg-rose-600/10' } as const;
/** 解説ページがある単元 */
export const HAS_LESSON = new Set(['A1-1', 'A1-2', 'A1-3', 'A1-4', 'A1-5', 'A1-6', 'A1-7', 'A1-8', 'A1-9', 'A2-1', 'A2-2', 'A2-3', 'A2-4', 'A2-5', 'A2-6', 'A3-1', 'A3-2', 'A3-3', 'A3-4', 'A3-5', 'A3-6', 'B1-1', 'B1-2', 'B1-3', 'B1-4', 'B2-1', 'B2-2', 'B2-3', 'B2-4', 'B2-5', 'B3-1', 'B3-2', 'B3-3', 'B3-4', 'B3-5', 'B3-6', 'B3-7', 'B3-8', 'B3-9']);

export const unitHref = (id: string) => `#${id}`;

export function UnitLink({ id }: { id: string }) {
  const u = byId[id];
  return (
    <a href={unitHref(id)} className="font-bold text-comp underline decoration-comp/30 underline-offset-4">
      {id} {u.t}
    </a>
  );
}

/** 単元の見出し(解説ページと薄い単元ページで共通) */
export function UnitHead({ u }: { u: Unit }) {
  const b = blockOf(u);
  return (
    <header className={`rounded-2xl border-t-[6px] ${partColor[b[1]]} bg-studio-900 px-4 py-4 shadow-sm`}>
      <p className="text-xs text-ink-dim">
        {u.b} {b[2]}
      </p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={`rounded-md px-2 py-0.5 text-sm font-bold ${partBg[b[1]]} ${partText[b[1]]}`}>{u.id}</span>
        <h1 className="jp flex-1 text-[22px] font-bold leading-snug sm:text-2xl">{u.t}</h1>
        <span className="text-sm text-ink-dim">標準 {u.h} 時間</span>
      </div>
      <p className="mt-3 rounded-lg bg-studio-800 px-3 py-2 text-[15px] leading-relaxed">
        <span className="mr-2 text-xs font-bold text-ink-dim">到達目標</span>
        {u.goal}
      </p>
    </header>
  );
}

export function H2({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="mt-10 scroll-mt-6 border-l-4 border-comp pl-3 text-xl font-bold">
      {children}
    </h2>
  );
}

/** 照査での使用先・確認ポイント・成果物 */
export function UnitTail({ u }: { u: Unit }) {
  if (u.use)
    return (
      <>
        <H2>照査での使用先</H2>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
          {u.use.map(([id]) => (
            <UnitLink key={id} id={id} />
          ))}
        </p>
      </>
    );
  if (u.check)
    return (
      <>
        <H2>確認ポイント</H2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] leading-[1.8]">
          {u.check.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </>
    );
  return (
    <>
      <H2>成果物</H2>
      <p className="mt-2 text-[15px]">{u.out}</p>
    </>
  );
}

export function Checklist({ u, id }: { u: Unit; id?: string }) {
  return (
    <>
      <H2 id={id}>チェックリスト(成果物で確かめること)</H2>
      <ul className="mt-3 space-y-2">
        {u.cl.map((s) => (
          <li key={s} className="flex gap-2.5 text-[15px] leading-relaxed">
            <span className="mt-1 h-4 w-4 shrink-0 rounded border-[1.5px] border-ink-dim" aria-hidden />
            {s}
          </li>
        ))}
      </ul>
    </>
  );
}

export function Example({ u, id }: { u: Unit; id?: string }) {
  return (
    <>
      <H2 id={id}>例題</H2>
      <p className="mt-3 rounded-xl bg-studio-800 px-4 py-3 text-[15px] leading-[1.85]">{u.q}</p>
      <details className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-[15px] leading-[1.85]">
        <summary className="cursor-pointer font-bold">解答と解説</summary>
        <div className="answer" dangerouslySetInnerHTML={{ __html: u.a }} />
      </details>
    </>
  );
}

export function Foot() {
  return <p className="mt-10 text-xs leading-relaxed text-ink-dim">例題と図の数値は説明のためのものです。実際の照査は、適用する基準の版と条文に従ってください。</p>;
}

export function Pager({ u }: { u: Unit }) {
  const i = UNITS.indexOf(u);
  const prev = UNITS[i - 1];
  const next = UNITS[i + 1];
  const cls = 'rounded-full border border-studio-600 bg-studio-900 px-3 py-1.5 text-sm hover:border-ink';
  return (
    <nav className="mt-8 flex flex-wrap justify-between gap-2">
      {prev ? (
        <a className={cls} href={unitHref(prev.id)}>
          ‹ {prev.id} {prev.t}
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a className={cls} href={unitHref(next.id)}>
          {next.id} {next.t} ›
        </a>
      ) : (
        <span />
      )}
    </nav>
  );
}
