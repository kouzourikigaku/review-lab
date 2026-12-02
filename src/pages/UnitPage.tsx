import type { Unit } from '../data/units.ts';
import { BUCKLING_URL, Checklist, Example, Foot, H2, Pager, UnitHead, UnitTail } from './parts.tsx';

/** 解説ページがまだない単元の、薄い単元ページ */
export default function UnitPage({ u }: { u: Unit }) {
  return (
    <>
      <UnitHead u={u} />
      <p className="mt-3 rounded-lg border border-dashed border-studio-600 px-3 py-2 text-[13px] text-ink-dim">この単元の解説ページはまだありません。学習項目・チェックリスト・例題だけを載せています。</p>
      <H2>学習項目</H2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] leading-[1.8]">
        {u.items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <H2>演習</H2>
      <p className="mt-2 text-[15px]">{u.ex}</p>
      <UnitTail u={u} />
      <Checklist u={u} />
      <Example u={u} />
      {u.link === 'buckling' && (
        <>
          <H2>関連する教材</H2>
          <p className="mt-2 text-[15px]">
            <a className="font-bold text-comp underline" href={BUCKLING_URL} target="_blank" rel="noopener">
              座屈ラボ
            </a>
            (柱・板の座屈を 3D の映像で学ぶ)
          </p>
        </>
      )}
      <Foot />
      <Pager u={u} />
    </>
  );
}
