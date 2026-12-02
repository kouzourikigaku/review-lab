import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { EDITIONS, FACT, T_MAX, T_MIN, need, usable, ym } from './law.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });

function HowToRead({ items }: { items: ReactNode[] }) {
  return (
    <div className="mt-2 rounded-lg border border-studio-600 px-3 py-2 text-[13.5px] leading-relaxed">
      <p className="font-bold">図の読み方</p>
      <ol className="mt-1 list-decimal space-y-1 pl-5">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ol>
    </div>
  );
}

// ======================================================================
/** 図9-1: 法令と基準の体系(箱を押すと説明が出る) */
interface Level {
  id: string;
  name: string;
  who: string;
  ex: string;
  duty: string;
  check: string;
}
const LEVELS: Level[] = [
  { id: 'law', name: '法律', who: '国会', ex: '建築基準法・道路法・河川法 など', duty: 'ある(罰則のあるものも)。大きな枠と義務を決め、細目は下の段に委ねる。', check: '構造物がどの法律の対象か。いくつもの法律にまたがることもある。' },
  { id: 'cabinet', name: '政令', who: '内閣', ex: '建築基準法施行令・道路構造令・河川管理施設等構造令 など', duty: 'ある。法律から委ねられた事柄を決める。', check: '構造の決まりの大きな枠(荷重の種類、構造計算の方法の種類)が、どの条にあるか。' },
  { id: 'ministry', name: '省令', who: '各省の大臣', ex: '施行規則、技術基準を定める省令 など', duty: 'ある。手続き・図書・技術基準の項目などを決める。', check: '求められる図書・計算書の項目がそろっているか。' },
  { id: 'notice', name: '告示', who: '大臣など', ex: '構造計算の方法、材料の強さ、荷重の値などの細目', duty: '法令から委ねられた範囲で、法令と一体になって効く。', check: '計算書の式・係数が、どの告示の、どの号に基づくか。' },
  { id: 'circular', name: '通知・通達', who: '行政機関(局長など)', ex: '法令の解釈・運用の通知、技術基準を示す通知(道路の橋の示方書など)', duty: '行政機関の内部への指示。発注者の側は従う。示された技術基準は、契約で指定されて設計者を縛る。', check: 'どの通知の、どの版か。' },
  { id: 'voluntary', name: '任意の基準', who: '学会・協会・標準化の機関', ex: '学会の設計規準・示方書・指針、JIS、業界の基準', duty: 'それ自体にはない。法令・告示が引用したり、契約で指定したりすると生じる。', check: '法令の規定を満たす方法として使ってよいのか(代わりになるのか)、補う資料なのか。版は何か。' },
  { id: 'contract', name: '契約(仕様書)', who: '発注者と受注者', ex: '共通仕様書・特記仕様書(特記仕様書が優先するのがふつう)', duty: '契約の当事者を縛る。任意の基準も、ここで指定されると守る義務が生じる。', check: '使う基準とその版が指定されているか。計算書が使った基準と合っているか。' },
];

export function HierarchyFig() {
  const [sel, setSel] = useState('notice');
  const cur = LEVELS.find((l) => l.id === sel) ?? LEVELS[0];
  const cx = 150;
  const top = 30;
  const hh = 40;
  const w0 = 70;
  const dw = 46;
  const box = (l: Level, d: string, tx: number, ty: number, sub: string) => {
    const on = l.id === sel;
    return (
      <g
        key={l.id}
        role="button"
        tabIndex={0}
        aria-label={`${l.name}の説明`}
        aria-pressed={on}
        className="cursor-pointer"
        onClick={() => setSel(l.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSel(l.id);
          }
        }}
      >
        <path d={d} fill={on ? NAVY : '#eef1f6'} stroke={on ? NAVY : GRAY} strokeWidth={1.4} />
        <text x={tx} y={ty} textAnchor="middle" fontSize={13} fontWeight={700} fill={on ? '#fff' : C.ink}>
          {l.name}
        </text>
        <text x={tx} y={ty + 14} textAnchor="middle" fontSize={10} fill={on ? '#dbe3f0' : C.dim}>
          {sub}
        </text>
      </g>
    );
  };
  return (
    <Fig n="9-1" title="法令と基準の体系: どこから来た決まりかで、守る義務の強さが違う" caption="日本の法令と技術基準の、一般的な関係の模式図。箱を押すと、決める所・例・守る義務・レビューで見ることが出る。法令の名前は例で、構造物の種類によって関わる法令は違う。">
      <p className="text-[13px] text-ink-dim">箱を押す(またはキーボードで選んで Enter)と、下に説明が出る。</p>
      <svg viewBox="0 0 480 330" className="mt-1 w-full select-none" role="group" aria-label="法令と基準の体系">
        <text x={cx} y={18} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>
          法令(守る義務がある)
        </text>
        {LEVELS.slice(0, 4).map((l, i) => {
          const y = top + i * hh;
          const a = w0 + dw * i;
          const b = w0 + dw * (i + 1);
          const d = i === 0 ? `M${cx},${y}L${cx + b / 2},${y + hh - 2}L${cx - b / 2},${y + hh - 2}Z` : `M${cx - a / 2},${y}L${cx + a / 2},${y}L${cx + b / 2},${y + hh - 2}L${cx - b / 2},${y + hh - 2}Z`;
          return box(l, d, cx, y + (i === 0 ? 24 : 18), l.who);
        })}
        {/* 上ほど強い */}
        <path d={`M${cx + 150},${top + 4 * hh - 6}L${cx + 150},${top + 8}`} stroke={GRAY} strokeWidth={1.4} markerEnd="url(#a19up)" />
        <defs>
          <marker id="a19up" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0L10,5L0,10z" fill={GRAY} />
          </marker>
        </defs>
        <text x={cx + 158} y={top + 2 * hh} fontSize={10.5} fill={C.dim}>
          上ほど優先
        </text>
        <text x={cx + 158} y={top + 2 * hh + 14} fontSize={10.5} fill={C.dim}>
          (下は上に反せない)
        </text>
        {/* 通知 */}
        {box(LEVELS[4], `M${cx - 104},${top + 4 * hh + 10}h208v36h-208z`, cx, top + 4 * hh + 26, '行政の内部の指示')}
        {/* 任意の基準・契約 */}
        {box(LEVELS[5], `M20,272h200v44h-200z`, 120, 290, '学会の規準・示方書・JIS')}
        {box(LEVELS[6], `M260,272h200v44h-200z`, 360, 290, '共通・特記仕様書')}
        <path d={`M30,${top + 4 * hh}L30,268`} fill="none" stroke={GRAY} strokeDasharray="4 3" markerEnd="url(#a19up)" />
        <text x={36} y={258} fontSize={10.5} fill={C.dim}>
          引用すると義務に
        </text>
        <path d="M258,294L224,294" stroke={GRAY} strokeDasharray="4 3" markerEnd="url(#a19up)" />
        <text x={241} y={266} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          指定すると
        </text>
        <text x={241} y={279} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          義務に
        </text>
      </svg>
      <div className="mt-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        <p className="font-bold">{cur.name}</p>
        <p>
          <b>決める所:</b> {cur.who}
        </p>
        <p>
          <b>例:</b> {cur.ex}
        </p>
        <p>
          <b>守る義務:</b> {cur.duty}
        </p>
        <p>
          <b>レビューで見ること:</b> {cur.check}
        </p>
      </div>
      <HowToRead
        items={[
          <>上の三角形が法令。法律が大きな枠を決め、細目を政令・省令・告示に順に委ねる。上の段に反する下の段の決まりは効力をもたない。</>,
          <>通知・通達は行政機関の内部への指示で、法令ではない。ただし、技術基準が通知の形で示され、発注者の側がそれに従って設計を求めることがある。</>,
          <>学会の規準などの任意の基準は、それ自体には守る義務がない。法令・告示が引用したり、契約の仕様書で指定したりすると、守る義務が生じる(点線の矢印)。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図9-2: 版と経過措置(設計を始めた時期の印をつかんで動かす) */
export function EditionFig() {
  const [t, setT] = useState(2017.5);
  const svg = useRef<SVGSVGElement>(null);
  const x0 = 40;
  const x1 = 452;
  const kx = (x1 - x0) / (T_MAX - T_MIN);
  const X = (yr: number) => x0 + kx * (yr - T_MIN);
  const ya = 212;
  const setTo = (v: number) => setT(Math.min(T_MAX, Math.max(T_MIN, Math.round(v * 12) / 12)));
  const use = usable(t);
  const dT = given(`設計を始めた時期 ${ym(t)}`, String.raw`t = \text{${ym(t)}}\ \ (\text{つかんで動かした値})`, 'どの時点で版を判断するか(契約の日・設計を始めた日・申請の日など)は、基準の附則や、契約の仕様書で決まる。ここでは設計を始めた時期とした。');
  return (
    <Fig n="9-2" title="版と経過措置: いつの時点で、どの版を使うか" caption="ある技術基準の版と施行の時期、経過措置の期間(どれも説明用の架空の例)。施行の後 1 年は、前の版で設計してもよいとした。">
      <p className="text-[13px] text-ink-dim">下の時間の軸の ○ をつかんで左右に動かすと、設計を始めた時期が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 270" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="技術基準の版と経過措置の時期">
        <rect x={x0} y={8} width={18} height={10} fill={NAVY} fillOpacity={0.45} />
        <text x={x0 + 24} y={17} fontSize={10.5} fill={C.dim}>
          薄い部分 = 経過措置(前の版も使える期間)
        </text>
        {EDITIONS.map((e, i) => {
          const next = EDITIONS[i + 1];
          const end = next ? next.from : T_MAX;
          const tEnd = next ? next.from + next.trans : T_MAX;
          const y = 46 + i * 52;
          const on = use.includes(e.name);
          const dE = given(`${e.name}の施行 ${ym(e.from)}`, String.raw`\text{${e.name}}:\ \text{${ym(e.from)}}\ \text{施行}\ \ (\text{与えた値})`, i > 0 ? `施行の後 ${e.trans} 年は、前の版(${EDITIONS[i - 1].name})も使ってよいとした(経過措置。例の値)。` : 'この図でいちばん古い版。');
          return (
            <g key={e.name}>
              <rect x={X(e.from)} y={y} width={X(end) - X(e.from)} height={22} fill={on ? NAVY : '#cbd5e1'} />
              {next && tEnd > end && <rect x={X(end)} y={y} width={X(tEnd) - X(end)} height={22} fill={on ? NAVY : '#cbd5e1'} fillOpacity={0.45} />}
              <Val how={dE} x={Math.min(X(e.from) + 4, x1 - 150)} y={y - 6} fontSize={12} fontWeight={700} fill={on ? NAVY : GRAY} style={halo}>
                {e.name}({ym(e.from)} 施行)
              </Val>
            </g>
          );
        })}
        {/* 時間の軸 */}
        <line x1={x0} y1={ya} x2={x1} y2={ya} stroke={GRAY} strokeWidth={3} strokeLinecap="round" />
        {[2013, 2015, 2017, 2019, 2021, 2023, 2025, 2027].map((yr) => (
          <text key={yr} x={X(yr)} y={ya + 30} textAnchor="middle" fontSize={10} fill={C.dim}>
            {yr}
          </text>
        ))}
        <line x1={X(t)} y1={26} x2={X(t)} y2={ya} stroke={C.orange} strokeWidth={1.5} strokeDasharray="4 3" />
        <DragX svg={svg} hit={{ x: X(t) - 22, y: ya - 22, w: 44, h: 44 }} onX={(px) => setTo(T_MIN + (px - x0) / kx)} onStep={(dd) => setTo(t + dd / 12)} label="設計を始めた時期" valueText={ym(t)}>
          <Grip x={X(t)} y={ya} color={C.orange} r={9} />
        </DragX>
        <Val how={dT} x={Math.min(Math.max(X(t), 90), x1 - 60)} y={ya + 50} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.orange}>
          設計を始めた時期 {ym(t)}
        </Val>
      </svg>
      <p className={`mt-1 rounded-lg px-3 py-2 text-[14px] ${use.length > 1 ? 'bg-amber-50' : 'bg-studio-800'}`}>
        <b>使える版: {use[0]}</b>
        {use.length > 1 && (
          <>
            (経過措置の間なので、<b>{use[1]}</b> も使える。前の版を使うなら、その理由と、新しい版との違いの影響を確かめる)
          </>
        )}
      </p>
      <HowToRead
        items={[
          <>横棒が、それぞれの版を使う期間。濃い色が、いま(橙の線の時期)使える版。</>,
          <>新しい版が施行されると、原則はその版を使う。経過措置の間(薄い色)は、前の版で設計してもよい。</>,
          <>計算書に書かれた版が、この判断と合っているか、契約の仕様書の指定と合っているかを確かめる。版が違うと、荷重・係数・式が変わっていることがある。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図9-3: 二つの基準を混ぜたときの食い違い(活荷重の割合の印をつかんで動かす) */
export function MixFig() {
  const [r, setR] = useState(0.3);
  const svg = useRef<SVGSVGElement>(null);
  const n = need(r);
  const { Fs, gD, gL, gm } = FACT;
  const gx0 = 60;
  const gx1 = 330;
  const X = (v: number) => gx0 + (gx1 - gx0) * v;
  const yb = 250;
  const ky = 200; // 倍率 1 あたりの px
  const Y = (v: number) => yb - ky * (v - 1.0);
  const setTo = (v: number) => setR(Math.min(1, Math.max(0, Math.round(v * 20) / 20)));
  const lines: { k: 'asd' | 'lsd' | 'double' | 'short'; color: string; dash?: string; name: string }[] = [
    { k: 'double', color: C.red, dash: '6 3', name: '混ぜた例①' },
    { k: 'lsd', color: NAVY, name: '基準 B だけ' },
    { k: 'asd', color: C.blue, name: '基準 A だけ' },
    { k: 'short', color: C.red, dash: '2 3', name: '混ぜた例②' },
  ];
  const at = (k: 'asd' | 'lsd' | 'double' | 'short', v: number) => need(v)[k];
  const dR = given(`活荷重の割合 r = ${tn(r)}`, String.raw`r = \frac{L}{D + L} = ${tn(r)}\ \ (\text{つかんで動かした値})`, '荷重の合計のうち、活荷重が占める割合。');
  const dv: Record<string, Derivation> = {
    asd: { title: `基準 A だけ(許容応力度設計法): n = ${tn(n.asd)}`, lines: [String.raw`R \ge F_s\,(D + L)\ \ \Rightarrow\ \ n = \frac{R}{D + L} = F_s = ${Fs}`], note: '安全率は例の値(A1-2 と同じ)。活荷重の割合によらない。' },
    lsd: {
      title: `基準 B だけ(限界状態設計法): n = ${tn(n.lsd)}`,
      lines: [String.raw`\frac{R}{\gamma_m} \ge \gamma_D D + \gamma_L L\ \ \Rightarrow\ \ n = \gamma_m\{\gamma_D(1 - r) + \gamma_L r\}`, String.raw`= ${gm} \times \{${gD} \times (1 - ${tn(r)}) + ${gL} \times ${tn(r)}\} = ${tn(n.lsd, 3)}`],
      note: '荷重係数・材料係数は例の値(A1-2 と同じ)。ばらつきの大きい活荷重が多いほど、大きな強さを求める。',
    },
    double: {
      title: `混ぜた例① 余裕を二重に見込む: n = ${tn(n.double)}`,
      lines: [String.raw`R \ge F_s\,(\gamma_D D + \gamma_L L)\ \ \Rightarrow\ \ n = F_s\{\gamma_D(1 - r) + \gamma_L r\}`, String.raw`= ${Fs} \times \{${gD} \times (1 - ${tn(r)}) + ${gL} \times ${tn(r)}\} = ${tn(n.double, 3)}`],
      note: '基準 B の荷重係数を掛けた荷重を、基準 A の許容応力度(安全率で割り引いた強さ)で照査した。余裕を荷重の側と材料の側で二重に見込むので、必要以上に大きな部材になる。',
    },
    short: {
      title: `混ぜた例② 荷重の側の余裕が抜ける: n = ${tn(n.short)}`,
      lines: [String.raw`\frac{R}{\gamma_m} \ge D + L\ \ \Rightarrow\ \ n = \gamma_m = ${gm}`],
      note: '基準 A の荷重(係数を掛けない)を、基準 B の設計耐力(材料係数で割り引いただけ)で照査した。基準 B が荷重の側に持たせている余裕が抜け、どちらの基準よりも小さな強さで足りることになってしまう。',
    },
  };
  return (
    <Fig n="9-3" title="基準の組み合わせ: 係数を別の基準から取ると、余裕が二重になったり、抜けたりする" caption={`同じ荷重(固定荷重 D と活荷重 L)に対して、部材に必要な強さ R を、係数を掛けない荷重 D + L で割った倍率 n。基準 A は許容応力度設計法(安全率 ${Fs})、基準 B は限界状態設計法(γD = ${gD}、γL = ${gL}、γm = ${gm})。係数は A1-2 と同じ例の値。`}>
      <p className="text-[13px] text-ink-dim">下の横軸の ○ をつかんで左右に動かすと、活荷重の割合が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 322" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="基準を混ぜたときの、必要な強さの倍率">
        <line x1={gx0} y1={yb} x2={gx1} y2={yb} stroke={C.axis} />
        <line x1={gx0} y1={yb} x2={gx0} y2={Y(2.05)} stroke={C.axis} />
        {[1.0, 1.2, 1.4, 1.6, 1.8, 2.0].map((v) => (
          <g key={v}>
            <line x1={gx0} y1={Y(v)} x2={gx1} y2={Y(v)} stroke={C.grid} />
            <text x={gx0 - 5} y={Y(v) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
              {v.toFixed(1)}
            </text>
          </g>
        ))}
        <text x={gx0 - 40} y={Y(2.05) - 8} fontSize={10.5} fill={C.dim}>
          必要な強さの倍率 <tspan fontStyle="italic"><SymT id="s_nreq">n</SymT></tspan>
        </text>
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={X(v)} y={yb + 30} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={gx1} y={yb + 44} textAnchor="end" fontSize={10.5} fill={C.dim}>
          活荷重の割合 <tspan fontStyle="italic"><SymT id="s_rL">r</SymT></tspan>
        </text>
        {lines.map((l) => (
          <g key={l.k}>
            <line x1={X(0)} y1={Y(at(l.k, 0))} x2={X(1)} y2={Y(at(l.k, 1))} stroke={l.color} strokeWidth={2.4} strokeDasharray={l.dash} />
            <circle cx={X(r)} cy={Y(n[l.k])} r={4.5} fill={l.color} />
          </g>
        ))}
        <line x1={X(r)} y1={Y(2.05)} x2={X(r)} y2={yb} stroke={GRAY} strokeDasharray="3 3" />
        <DragX svg={svg} hit={{ x: X(r) - 22, y: yb - 22, w: 44, h: 44 }} onX={(px) => setTo((px - gx0) / (gx1 - gx0))} onStep={(dd) => setTo(r + dd * 0.05)} label="活荷重の割合" valueText={tn(r)}>
          <Grip x={X(r)} y={yb} color={NAVY} r={9} />
        </DragX>
        {/* 右の凡例と値 */}
        {lines.map((l, i) => (
          <g key={l.k}>
            <line x1={346} y1={Y(at(l.k, 1)) + (i === 1 ? 6 : i === 2 ? -2 : 0)} x2={366} y2={Y(at(l.k, 1)) + (i === 1 ? 6 : i === 2 ? -2 : 0)} stroke={l.color} strokeWidth={2.4} strokeDasharray={l.dash} />
            <text x={370} y={Y(at(l.k, 1)) + (i === 1 ? 6 : i === 2 ? -2 : 0) - 3} fontSize={11} fontWeight={700} fill={l.color}>
              {l.name}
            </text>
            <Val how={dv[l.k]} x={370} y={Y(at(l.k, 1)) + (i === 1 ? 6 : i === 2 ? -2 : 0) + 12} fontSize={12} fontWeight={700} fill={l.color} style={halo}>
              <tspan fontStyle="italic"><SymT id="s_nreq">n</SymT></tspan> = {tn(n[l.k])}
            </Val>
          </g>
        ))}
        <Val how={dR} x={X(r)} y={yb + 60} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={NAVY}>
          <tspan fontStyle="italic"><SymT id="s_rL">r</SymT></tspan> = {tn(r)}
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`n = \frac{R}{D + L}:\ \ ${Fs}\ (\text{A}),\ \ ${tn(n.lsd)}\ (\text{B}),\ \ ${tn(n.double)}\ (①),\ \ ${tn(n.short)}\ (②)`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>縦軸は、部材に必要な強さが、係数を掛けない荷重の何倍か。基準 A だけ(青)と基準 B だけ(紺)は、考え方は違うが、ほぼ同じ大きさの余裕を求める。</>,
          <>混ぜた例①(赤の破線)は、荷重係数を掛けた荷重を許容応力度で照査したもの。余裕を二重に見込み、大きすぎる。</>,
          <>混ぜた例②(赤の点線)は、係数を掛けない荷重を、材料係数だけで割り引いた耐力で照査したもの。荷重の側の余裕が抜け、どちらの基準よりも小さい(危険側)。</>,
        ]}
      />
    </Fig>
  );
}
