import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { EXIST, METHODS, expansion } from './bldglaw.ts';
import type { Joint, Method } from './bldglaw.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const Is = ({ id, m, s }: { id: string; m: string; s: string }) => (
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

// ======================================================================
/** 図3.1-1: 構造計算の方法と、手続きの流れ(方法を選ぶと、通る段が変わる) */
interface FlowStep {
  name: string;
  who: string;
  on: (m: Method) => 'on' | 'off' | 'cond';
  what: (m: Method) => string;
}
const FLOW: FlowStep[] = [
  { name: '構造設計', who: '設計者(建築士)', on: () => 'on', what: (m) => (m === 'spec' ? '小規模の建物で、構造計算をせず、仕様規定(壁の量・部材の寸法など)だけで確かめる。' : '建物の高さ・規模・構造から、法 20 条 1 項の号を決め、その号で使える計算の方法を選んで計算する。') },
  { name: '性能評価・大臣認定', who: '指定性能評価機関・国土交通大臣', on: (m) => (m === 'th' ? 'on' : 'off'), what: (m) => (m === 'th' ? '高さ 60 m を超える建物は、時刻歴応答解析による設計を、指定性能評価機関の評価を経て、国土交通大臣が認定する。確認申請には、その認定書を添える。' : 'この方法では通らない(高さ 60 m を超える建物などで通る)。') },
  { name: '確認申請', who: '建築主事・指定確認検査機関', on: () => 'on', what: () => '工事の前に、計画が建築基準法令に適合するかの確認を受ける。構造の図書(構造図・計算書)もここで審査される。' },
  { name: '構造計算適合性判定', who: '都道府県知事・指定構造計算適合性判定機関', on: (m) => (m === 'r3' ? 'on' : m === 'r2' ? 'cond' : 'off'), what: (m) => (m === 'r3' ? '保有水平耐力計算・限界耐力計算などの高度な計算は、確認とは別の機関が、計算の内容を判定する(適判)。' : m === 'r2' ? 'ルート 2 も原則は適判の対象。ただし、構造計算に関する専門の知識をもつ建築主事・確認検査員が審査する場合は、適判を要しない扱いがある。' : m === 'r1' ? 'ルート 1 は原則として適判の対象外(大臣認定の計算プログラムを使う場合などを除く)。' : m === 'th' ? '大臣認定の建物は、適判の対象外(認定で確かめている)。' : '構造計算をしないので、適判はない。') },
  { name: '確認済証・着工', who: '建築主', on: () => 'on', what: () => '確認済証が交付されてから着工する。計画を変えるときは、変更の確認(または軽微な変更の扱い)が要る。' },
  { name: '中間検査', who: '建築主事・指定確認検査機関', on: () => 'cond', what: () => '階数 3 以上の共同住宅の床・梁の配筋の工程など、法令と特定行政庁が決めた工程(特定工程)で、工事の途中の検査を受ける。' },
  { name: '完了検査・検査済証', who: '建築主事・指定確認検査機関', on: () => 'on', what: () => '工事が終わったら検査を受け、検査済証が交付されてから使い始める。後の増築・用途変更のとき、検査済証の有無が既存不適格の扱いに効く。' },
];

export function ProcedureFig() {
  const [m, setM] = useState<Method>('r3');
  const [sel, setSel] = useState(3);
  const info = METHODS.find((x) => x.id === m) ?? METHODS[0];
  const cur = FLOW[sel];
  const st = cur.on(m);
  return (
    <Fig n="3.1-1" title="構造計算の方法で、通る手続きが変わる" caption="新築の建物の手続きの流れの模式図。号は RC 造の例。対象の範囲・機関・例外は、建築基準法・同施行令と、特定行政庁の取り扱いで確かめること。">
      <p className="text-[13px] text-ink-dim">計算の方法を選ぶと、通る段が変わる。段の箱を押すと、下に説明が出る。</p>
      <Seg value={m} options={METHODS.map((x) => [x.id, x.name] as [Method, ReactNode])} onChange={setM} />
      <p className="mt-2 text-[13.5px]">
        主に使う号(RC 造の例): <b>法 20 条 1 項 {info.go}</b>
        {info.nintei ? '・大臣認定が要る' : ''}
      </p>
      <ol className="mt-1 space-y-1">
        {FLOW.map((s, i) => {
          const v = s.on(m);
          const on = i === sel;
          return (
            <li key={s.name}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setSel(i)}
                className={`w-full rounded-lg border px-2 py-1 text-left leading-snug ${on ? 'border-[#1f2a44] bg-[#1f2a44] text-white' : v === 'on' ? 'border-studio-600 bg-[#eef1f6]' : v === 'cond' ? 'border-dashed border-[#ea580c] bg-studio-900' : 'border-dashed border-studio-600 bg-studio-900 opacity-50'}`}
              >
                <span className="text-[13.5px] font-bold">{s.name}</span>
                <span className={`ml-2 text-[11.5px] ${on ? 'text-[#dbe3f0]' : 'text-ink-dim'}`}>
                  {s.who}
                  {v === 'cond' ? '(条件による)' : v === 'off' ? '(通らない)' : ''}
                </span>
              </button>
              {i < FLOW.length - 1 && <p className="text-center text-[11px] leading-none text-ink-dim">▼</p>}
            </li>
          );
        })}
      </ol>
      <div className="mt-2 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        <b>{cur.name}</b>
        {st === 'off' ? '(この方法では通らない)' : st === 'cond' ? '(条件による)' : ''}: {cur.what(m)}
      </div>
      <HowToRead
        items={[
          <>濃い箱が通る段、橙の点線が条件で通る段、薄い箱が通らない段。</>,
          <>計算の方法が高度になるほど、確認とは別の審査(適判・大臣認定)が加わる。計算書の表紙の計算の方法と、受けた手続き(適判の有無、認定の番号)が合っているかを確かめる。</>,
          <>完了検査の検査済証は、後の増築・改修のときに、既存の部分の扱いを決める手がかりになる(図3.1-2)。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.1-2: 既存不適格の建物への増築の規模と、既存の部分の扱い(増築の面積をつかんで動かす) */
const TEXT: Record<'small' | 'mid' | 'large', Record<Joint, string>> = {
  small: {
    one: '増築の部分は現行の規定に適合させる。既存の部分は、増築で構造耐力上の危険性が増さないことを確かめれば、現行の規定は遡って適用されない。',
    exp: '増築の部分は現行の規定に適合させる。既存の部分は、エキスパンションジョイントで力を伝えないので、危険性が増さないことを確かめやすい。',
  },
  mid: {
    one: '構造上一体なので、既存の部分を含む建物の全体を、告示の方法(現行の規定に準じた構造計算など)で確かめる。',
    exp: '増築の部分は現行の規定に適合させる。既存の部分は、耐震診断の基準など、告示で定める基準に適合することを確かめる。',
  },
  large: {
    one: '既存の部分を含む建物の全体を、現行の規定に適合させる(既存の部分の大幅な補強が必要になりやすい)。',
    exp: '分離しても、既存の部分にも現行の規定(またはそれと同等の告示の基準)への適合が求められる。',
  },
};
const CLS_NAME = { small: '小さい増築', mid: '1/2 以下の増築', large: '1/2 を超える増築' } as const;

export function ExpansionFig() {
  const [Aadd, setAadd] = useState(300);
  const [joint, setJoint] = useState<Joint>('one');
  const svg = useRef<SVGSVGElement>(null);
  const A0 = EXIST.A0;
  const r = expansion(Aadd);
  const ax0 = 50;
  const ax1 = 430;
  const ya = 230;
  // 平方根の目盛り(小さい面積の区分が見えるように)
  const AX = (a: number) => ax0 + (ax1 - ax0) * Math.sqrt(a / A0);
  const inv = (px: number) => A0 * ((px - ax0) / (ax1 - ax0)) ** 2;
  const setTo = (v: number) => {
    const c = Math.min(A0, Math.max(10, v));
    setAadd(c < 100 ? Math.round(c) : Math.round(c / 10) * 10);
  };
  const step = Aadd < 100 ? 2 : 10;
  const kb = 180 / Math.sqrt(A0); // 建物の幅(面積の平方根に比例)
  const wEx = kb * Math.sqrt(A0);
  const wAd = Math.max(4, kb * Math.sqrt(Aadd));
  const gap = joint === 'exp' ? 10 : 0;
  const xb = 240 - (wEx + gap + wAd) / 2;
  const col = r.cls === 'small' ? '#16a34a' : r.cls === 'mid' ? ORANGE : C.red;
  const dA = given(`増築の面積 A = ${t0(Aadd)} m²`, String.raw`A = ${Aadd}\ \mathrm{m^2}\ \ (\text{つかんで動かした値})`, '増築する部分の床面積の合計。');
  const dA0 = given(`既存の延べ面積 A0 = ${t0(A0)} m²`, String.raw`A_0 = ${A0}\ \mathrm{m^2}\ \ (\text{与えた値})`, '既存不適格の建物の、基準時の延べ面積(例の値)。');
  const dSmall: Derivation = { title: `小さい増築の上限 = ${t0(r.small)} m²`, lines: [String.raw`\min\!\left(50,\ \frac{A_0}{20}\right) = \min\!\left(50,\ \frac{${A0}}{20}\right) = ${t0(r.small)}\ \mathrm{m^2}`], note: '増築の面積が 50 m² 以下で、かつ既存の延べ面積の 1/20 以下(建築基準法施行令 137 条の 2 の区分の要点)。' };
  const dHalf: Derivation = { title: `1/2 の境目 = ${t0(r.half)} m²`, lines: [String.raw`\frac{A_0}{2} = \frac{${A0}}{2} = ${t0(r.half)}\ \mathrm{m^2}`], note: '増築の面積が既存の延べ面積の 1/2 を超えるかどうかで、既存の部分の扱いが大きく変わる。' };
  const dRatio: Derivation = { title: `増築の割合 = ${tn(r.ratio * 100, 1)} %`, lines: [String.raw`\frac{A}{A_0} = \frac{${Aadd}}{${A0}} = ${tn(r.ratio, 3)}`], note: `区分: ${CLS_NAME[r.cls]}。` };
  return (
    <Fig n="3.1-2" title="既存不適格の建物への増築: 増築の大きさと、つなぎ方で、既存の部分の扱いが変わる" caption={`既存の延べ面積 ${t0(A0)} m²(例の値)の建物への増築。区分は建築基準法施行令 137 条の 2 の要点で、号ごとの要件・告示の基準・用途変更などの扱いは、原典と特定行政庁の取り扱いで確かめること(原典での確認はまだ)。`}>
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、増築の面積が変わる。つなぎ方も選べる。</p>
      <Seg
        value={joint}
        options={[
          ['one', '構造上一体'],
          ['exp', 'エキスパンションジョイントで分離'],
        ]}
        onChange={setJoint}
      />
      <svg ref={svg} viewBox="0 10 480 270" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="増築の面積と既存の部分の扱い">
        {/* 建物の平面(面積に比例) */}
        <rect x={xb} y={40} width={wEx} height={110} fill="#e2e8f0" stroke={GRAY} />
        <text x={xb + wEx / 2} y={100} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>
          既存
        </text>
        <rect x={xb + wEx + gap} y={150 - Math.min(110, wAd * 0.9)} width={wAd} height={Math.min(110, wAd * 0.9)} fill={col} fillOpacity={0.25} stroke={col} />
        {joint === 'exp' && <line x1={xb + wEx + gap / 2} y1={30} x2={xb + wEx + gap / 2} y2={160} stroke={VIOLET} strokeDasharray="4 3" />}
        <Val how={dA0} x={xb} y={32} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          既存 <Is id="s_A0ex" m="A" s="0" />= {t0(A0)} m²
        </Val>
        <text x={xb + wEx + gap + wAd} y={168} textAnchor="end" fontSize={11} fill={col} fontWeight={700} style={halo}>
          増築
        </text>
        {/* 区分の帯 */}
        <rect x={ax0} y={ya - 34} width={AX(r.small) - ax0} height={10} fill="#16a34a" fillOpacity={0.5} />
        <rect x={AX(r.small)} y={ya - 34} width={AX(r.half) - AX(r.small)} height={10} fill={ORANGE} fillOpacity={0.5} />
        <rect x={AX(r.half)} y={ya - 34} width={ax1 - AX(r.half)} height={10} fill={C.red} fillOpacity={0.5} />
        <Val how={dSmall} x={AX(r.small)} y={ya - 40} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#16a34a" style={halo}>
          {t0(r.small)}
        </Val>
        <Val how={dHalf} x={AX(r.half)} y={ya - 40} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={C.red} style={halo}>
          {t0(r.half)}(1/2)
        </Val>
        {/* 軸 */}
        <line x1={ax0} y1={ya} x2={ax1} y2={ya} stroke={GRAY} strokeWidth={3} strokeLinecap="round" />
        {[10, 100, 500, 2000].map((v) => (
          <text key={v} x={AX(v)} y={ya + 24} textAnchor="middle" fontSize={10} fill={C.dim}>
            {t0(v)}
          </text>
        ))}
        <text x={ax1 + 6} y={ya + 4} fontSize={10} fill={C.dim}>
          m²
        </text>
        <DragX svg={svg} hit={{ x: AX(Aadd) - 22, y: ya - 22, w: 44, h: 44 }} onX={(px) => setTo(inv(px))} onStep={(dd) => setTo(Aadd + dd * step)} label="増築の面積" valueText={`${Aadd} m²`}>
          <Grip x={AX(Aadd)} y={ya} color={VIOLET} r={9} />
        </DragX>
        <Val how={dA} x={Math.min(Math.max(AX(Aadd), 90), 390)} y={ya + 44} textAnchor="middle" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          増築 <tspan fontStyle="italic"><SymT id="s_Aadd">A</SymT></tspan> = {t0(Aadd)} m²
        </Val>
        <Val how={dRatio} x={470} y={32} textAnchor="end" fontSize={12} fontWeight={700} fill={col} style={halo}>
          {CLS_NAME[r.cls]}({tn(r.ratio * 100, 1)} %)
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        <b>{CLS_NAME[r.cls]}・{joint === 'one' ? '構造上一体' : 'エキスパンションジョイントで分離'}</b>: {TEXT[r.cls][joint]}
      </div>
      <HowToRead
        items={[
          <>上は建物の平面の模式図(面積に比例)。下の軸は増築の面積で、小さい面積が見えるように平方根の目盛りにしている。帯の色が区分(緑: 50 m² 以下かつ 1/20 以下、橙: 1/2 以下、赤: 1/2 超)。</>,
          <>同じ面積でも、構造上一体にするか、エキスパンションジョイントで分けるかで、既存の部分に求められることが変わる。</>,
          <>計算書・申請書の「既存の部分の扱い」が、増築の面積・つなぎ方・既存不適格の根拠(検査済証・調書)と合っているかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}
