import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { COVER_REQ, FREEBOARD, HWL, clearance, coverCheck } from './civil.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const WATER = '#0b6fc2';
const VIOLET = '#6d28d9';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });

export function HowToRead({ items }: { items: ReactNode[] }) {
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
/** 図2.1-1: 施設の種類と、法令・技術基準のつながり(施設を選び、段を押すと説明) */
interface Step {
  lv: string;
  name: string;
  what: string;
}
interface Chain {
  side: string;
  steps: Step[];
}
const LV = ['法律', '政令', '省令・告示', '国の技術基準', '協会・学会の図書', '発注者の要領'];
const ROAD: Chain = {
  side: '道路の側',
  steps: [
    { lv: LV[0], name: '道路法', what: '道路の種類・管理者・管理の義務(点検を含む)の大きな枠を決める。構造の細目は政令に委ねる。' },
    { lv: LV[1], name: '道路構造令', what: '道路の幅・勾配・橋の設計の荷重の考え方など、構造の一般的な技術的基準を決める。' },
    { lv: LV[2], name: '道路構造令施行規則 など', what: '政令から委ねられた細目と、点検などの手続きを決める。' },
    { lv: LV[3], name: '橋、高架の道路等の技術基準', what: '国の通知で示される橋の技術基準(道路橋示方書と呼ばれる本文)。国の道路では、これに従って設計を求める。どの年の版かを確かめる。' },
    { lv: LV[4], name: '道路橋示方書・同解説(日本道路協会)', what: '通知の本文に、解説・参考資料を付けて刊行した図書。解説の部分は規定ではない(A1-9 の本文と解説)。' },
    { lv: LV[5], name: '道路管理者ごとの設計要領', what: '高速道路会社・自治体などが、示方書の上に、細目や独自の決まりを加えたもの。契約で指定されると守る義務が生じる。' },
  ],
};
const RIVER: Chain = {
  side: '河川の側',
  steps: [
    { lv: LV[0], name: '河川法', what: '河川の管理と、河川の区域に工作物を設けるときの許可の枠を決める。' },
    { lv: LV[1], name: '河川管理施設等構造令', what: '堤防・堰・水門・橋などの構造の一般的な技術的基準(堤防の高さの余裕高、橋の桁下の高さ、径間長など)を決める。' },
    { lv: LV[2], name: '河川管理施設等構造令施行規則', what: '政令から委ねられた細目を決める。' },
    { lv: LV[3], name: '河川砂防技術基準 など', what: '国の通知で示される、調査・計画・設計・維持管理の技術基準。工作物の設置の許可の基準も、通知で示されている。' },
    { lv: LV[4], name: '構造令の解説書(協会の図書)', what: '構造令の条文ごとに、考え方と運用を解説した図書。解説は規定ではない。' },
    { lv: LV[5], name: '河川管理者ごとの要領', what: '河川管理者(国・都道府県など)が、許可の審査で使う細目。協議の前に確かめる。' },
  ],
};
const PORT: Chain = {
  side: '港湾',
  steps: [
    { lv: LV[0], name: '港湾法', what: '港湾の施設は、国が定める技術上の基準に適合しなければならない、と定める。' },
    { lv: LV[1], name: '港湾法施行令', what: '技術上の基準に適合させる施設の範囲などを決める。' },
    { lv: LV[2], name: '技術上の基準を定める省令・細目を定める告示', what: '港湾では、省令(性能の規定)と告示(細目)が技術基準そのもの。設計者は、この省令・告示に適合することを示す。' },
    { lv: LV[3], name: '(省令・告示が技術基準)', what: '道路・河川のような通知の技術基準ではなく、省令・告示の形をとる。' },
    { lv: LV[4], name: '港湾の施設の技術上の基準・同解説', what: '省令・告示に、解説と標準的な照査の方法を付けた図書。' },
    { lv: LV[5], name: '港湾管理者ごとの要領', what: '港湾管理者が、設計の条件(潮位・波・地震動など)の細目を決めたもの。' },
  ],
};
const RAIL: Chain = {
  side: '鉄道',
  steps: [
    { lv: LV[0], name: '鉄道営業法・鉄道事業法', what: '鉄道の施設は、国が定める技術上の基準に従う、と定める。' },
    { lv: LV[1], name: '—', what: '鉄道の構造の技術基準は、法律から直接、省令に委ねられている。' },
    { lv: LV[2], name: '鉄道に関する技術上の基準を定める省令', what: '性能の規定の形の省令。具体の数値はあまり書かず、満たすべき性能を書く。' },
    { lv: LV[3], name: '解釈基準(国の通達)', what: '省令の性能を満たす方法の例を示す。設計の標準は、この通達を通して示される。' },
    { lv: LV[4], name: '鉄道構造物等設計標準・同解説', what: '研究機関が編み、通達で示される設計の標準(コンクリート構造物・基礎・耐震など、分冊ごとに版がある)。' },
    { lv: LV[5], name: '鉄道事業者の手引き', what: '鉄道事業者が、設計標準の上に細目を加えたもの。' },
  ],
};
const FACILITIES: { id: string; name: string; chains: Chain[]; note: string }[] = [
  { id: 'road', name: '道路の橋', chains: [ROAD], note: '道路の橋は、道路法の系列だけで足りることが多い。川・鉄道・道路をまたぐなら、またがれる側の決まりも加わる。' },
  { id: 'river', name: '河川の堰・堤防', chains: [RIVER], note: '河川管理施設(堤防・堰・水門など)は、河川法の系列。' },
  { id: 'cross', name: '川を渡る道路の橋', chains: [ROAD, RIVER], note: '道路の側と河川の側の両方の決まりを満たす。河川の側は、河川管理者の許可(協議)で確かめられる。計算書の適用基準の一覧に、片方しか挙がっていないことがある。' },
  { id: 'port', name: '港湾の岸壁', chains: [PORT], note: '港湾の施設は、省令・告示が技術基準そのもの(性能の規定)。' },
  { id: 'rail', name: '鉄道の高架橋', chains: [RAIL], note: '鉄道は、省令が性能を決め、通達で示す設計標準が満たし方の例になる。' },
];

export function FacilityFig() {
  const [fid, setFid] = useState('cross');
  const [sel, setSel] = useState<[number, number]>([0, 3]);
  const f = FACILITIES.find((x) => x.id === fid) ?? FACILITIES[0];
  const ci = Math.min(sel[0], f.chains.length - 1);
  const cur = f.chains[ci].steps[sel[1]];
  return (
    <Fig n="2.1-1" title="施設の種類で、たどる法令・技術基準の系列が違う" caption="主な施設について、法律から発注者の要領までのつながりの模式図。名前は一般的な例で、施設や管理者によって関わる決まりは違う。省令・告示・通知の名前と版は、原典で確かめること。">
      <p className="text-[13px] text-ink-dim">施設を選ぶと系列が変わる。段の箱を押すと、下に説明が出る。</p>
      <Seg
        value={fid}
        options={FACILITIES.map((x) => [x.id, x.name] as [string, ReactNode])}
        onChange={(v) => {
          setFid(v);
          setSel([0, 3]);
        }}
      />
      <div className={`mt-2 grid gap-2 ${f.chains.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {f.chains.map((ch, i) => (
          <div key={ch.side}>
            {f.chains.length > 1 && <p className="mb-1 text-center text-[13px] font-bold">{ch.side}</p>}
            <ol className="space-y-1">
              {ch.steps.map((s, j) => {
                const on = i === ci && j === sel[1];
                return (
                  <li key={j}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSel([i, j])}
                      className={`w-full rounded-lg border px-2 py-1 text-left leading-snug ${on ? 'border-[#1f2a44] bg-[#1f2a44] text-white' : j < 3 ? 'border-studio-600 bg-[#eef1f6]' : 'border-dashed border-studio-600 bg-studio-900'}`}
                    >
                      <span className={`block text-[11px] ${on ? 'text-[#dbe3f0]' : 'text-ink-dim'}`}>{s.lv}</span>
                      <span className="block text-[13.5px] font-bold">{s.name}</span>
                    </button>
                    {j < ch.steps.length - 1 && <p className="text-center text-[11px] leading-none text-ink-dim">▼</p>}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
      <div className="mt-2 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        <p className="font-bold">
          {cur.lv}: {cur.name}
        </p>
        <p>{cur.what}</p>
        <p className="mt-1 text-[13px] text-ink-dim">{f.note}</p>
      </div>
      <HowToRead
        items={[
          <>上の 3 段(実線の箱)は法令で、守る義務がある。下の 3 段(点線の箱)は、法令から委ねられた技術基準・解説の図書・発注者の要領で、契約や許可の条件で指定されて効く。</>,
          <>道路・河川は、国の技術基準が通知の形。港湾は、省令・告示そのものが技術基準。鉄道は、省令が性能を決め、通達で示す設計標準が満たし方の例。同じ「技術基準」でも、効き方が違う。</>,
          <>川を渡る橋のように、施設が二つの系列にまたがると、両方を満たす。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.1-2: 川を渡る橋の桁下の高さ(計画高水流量と、桁の高さをつかんで動かす) */
const QMIN = 50;
const QMAX = 20000;
export function CrossingFig() {
  const [Q, setQ] = useState(1500);
  const [Hb, setHb] = useState(5.2);
  const svg = useRef<SVGSVGElement>(null);
  const r = clearance(Q, Hb);
  const yb = 262; // 川底
  const ky = 24; // 1 m あたりの px
  const Y = (h: number) => yb - ky * h;
  const qx0 = 60;
  const qx1 = 440;
  const qa = 330; // 流量の軸
  const QX = (q: number) => qx0 + ((qx1 - qx0) * Math.log(q / QMIN)) / Math.log(QMAX / QMIN);
  const setQto = (px: number) => {
    const q = QMIN * Math.exp(((px - qx0) / (qx1 - qx0)) * Math.log(QMAX / QMIN));
    const p = 10 ** Math.floor(Math.log10(q));
    setQ(Math.min(QMAX, Math.max(QMIN, Math.round(q / (p / 2)) * (p / 2))));
  };
  const stepQ = (dd: number) => {
    const steps = [QMIN, 100, 150, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 5000, 7000, 10000, 15000, QMAX];
    const next = dd > 0 ? steps.find((e) => e > Q) : [...steps].reverse().find((e) => e < Q);
    setQ(next ?? Q);
  };
  const setHbTo = (v: number) => setHb(Math.min(8.5, Math.max(3, Math.round(v * 10) / 10)));
  const crown = HWL + r.dh;
  const xL = 70; // 左の堤防の川側の裾
  const xR = 410;
  const ok = r.margin >= -1e-9;
  const dQ = given(`計画高水流量 Q = ${Q.toLocaleString()} m³/s`, String.raw`Q = ${Q}\ \mathrm{m^3/s}\ \ (\text{つかんで動かした値})`, '河川整備の計画で決めた、計画の洪水の流量。橋を架ける河川管理者に確かめる。');
  const dH = given(`計画高水位 HWL = ${HWL} m`, String.raw`H_{WL} = ${HWL}\ \mathrm{m}\ \ (\text{与えた値・川底から})`, '計画高水流量が流れるときの水位。河川管理者が河川の区間ごとに決めている。この図では説明用の値。');
  const dDh: Derivation = {
    title: `余裕高 ΔH = ${r.dh} m`,
    lines: [String.raw`${Q}\ \mathrm{m^3/s}\ \text{は「${r.label}」}`, String.raw`\Rightarrow\ \Delta H = ${r.dh}\ \mathrm{m}`],
    note: '計画高水流量の区分ごとに決まる余裕高(河川管理施設等構造令の堤防の余裕高の表の形。原典での確認はまだ)。流量が大きい川ほど大きい。',
  };
  const dNeed: Derivation = {
    title: `必要な桁下の高さ = ${tn(r.need)} m`,
    lines: [String.raw`H_{WL} + \Delta H = ${HWL} + ${r.dh} = ${tn(r.need)}\ \mathrm{m}`],
    note: '橋の桁の下端は、計画高水位に余裕高を加えた高さ以上とする、という考え方(流木などが桁に当たって流れを妨げないため)。条文の細かい条件(堤防の高さとの関係・例外)は原典で確かめる。',
  };
  const dHb = given(`桁下の高さ Hb = ${tn(Hb)} m`, String.raw`H_b = ${tn(Hb)}\ \mathrm{m}\ \ (\text{つかんで動かした値・川底から})`, '道路の計画(取付けの道路の勾配・交差する道路)から決まる、桁の下端の高さ。');
  const dM: Derivation = {
    title: `余り = ${tn(r.margin)} m`,
    lines: [String.raw`H_b - (H_{WL} + \Delta H) = ${tn(Hb)} - ${tn(r.need)} = ${tn(r.margin)}\ \mathrm{m}`],
    note: ok ? '0 以上なので、桁下の高さの決まりを満たす。' : '負なので満たさない。桁を上げると、取付けの道路が長く・高くなる。道路の側の計画と、河川の側の決まりを、設計の早い段階で突き合わせる。',
  };
  return (
    <Fig n="2.1-2" title="川を渡る橋: 道路の計画が決める桁の高さを、河川の決まりで確かめる" caption={`川の横断面の模式図(高さは誇張)。計画高水位 ${HWL} m は説明用の値。余裕高は、河川管理施設等構造令の堤防の余裕高の表の形(原典での確認はまだ)。`}>
      <p className="text-[13px] text-ink-dim">桁の ▲▼ をつかんで上下に動かすと桁下の高さが、下の軸の ○ をつかんで左右に動かすと計画高水流量が変わる。</p>
      <svg ref={svg} viewBox="0 24 480 356" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="川を渡る橋の桁下の高さ">
        {/* 堤防と川底 */}
        <path d={`M10,${Y(crown)}L${xL - 30},${Y(crown)}L${xL},${yb}L${xR},${yb}L${xR + 30},${Y(crown)}L470,${Y(crown)}L470,${yb + 14}L10,${yb + 14}Z`} fill="#e7e0d4" stroke="#a8977c" />
        {/* 橋脚と桁(ラベルより先に描き、押す邪魔をしない) */}
        <g pointerEvents="none">
          <rect x={236} y={Y(Hb)} width={8} height={ky * Hb} fill="#cbd5e1" stroke={GRAY} />
          <rect x={20} y={Y(Hb) - 16} width={440} height={16} fill={ok ? NAVY : C.red} fillOpacity={0.85} />
          <text x={30} y={Y(Hb) - 4.5} fontSize={10.5} fontWeight={700} fill="#fff">
            道路の橋の桁
          </text>
        </g>
        {/* 計画高水位 */}
        <rect x={xL + (30 * HWL) / crown} y={Y(HWL)} width={xR - xL - (60 * HWL) / crown} height={ky * HWL} fill={WATER} fillOpacity={0.14} />
        <line x1={xL - 10} y1={Y(HWL)} x2={xR + 10} y2={Y(HWL)} stroke={WATER} strokeWidth={1.6} strokeDasharray="6 3" />
        <Val how={dH} x={xL + 40} y={Y(HWL) + 16} fontSize={11.5} fontWeight={700} fill={WATER} style={halo}>
          計画高水位 <tspan fontStyle="italic"><SymT id="s_HWL">H</SymT></tspan>
          <tspan fontSize={8} dy={3}><SymT id="s_HWL">WL</SymT></tspan>
          <tspan dy={-3}> = {HWL} m</tspan>
        </Val>
        {/* 余裕高の帯 */}
        <rect x={xL - 6} y={Y(r.need)} width={xR - xL + 12} height={ky * r.dh} fill={VIOLET} fillOpacity={0.1} />
        <line x1={xL - 10} y1={Y(r.need)} x2={xR + 10} y2={Y(r.need)} stroke={VIOLET} strokeWidth={1.4} strokeDasharray="3 3" />
        <line x1={xR - 40} y1={Y(HWL)} x2={xR - 40} y2={Y(r.need)} stroke={VIOLET} strokeWidth={1.2} />
        <Val how={dDh} x={xR - 46} y={Y((HWL + r.need) / 2) + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          余裕高 <tspan fontStyle="italic"><SymT id="s_dHf">ΔH</SymT></tspan> = {r.dh} m
        </Val>
        <Val how={dNeed} x={xL + 40} y={Y(r.need) + 12} fontSize={11} fontWeight={700} fill={VIOLET} style={halo}>
          必要な桁下の高さ {tn(r.need)} m
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: 318, y: Y(Hb) - 30, w: 44, h: 44 }} onX={(py) => setHbTo((yb - py - 8) / ky)} onStep={(dd) => setHbTo(Hb + dd * 0.1)} label="桁下の高さ" valueText={`${tn(Hb)} m`}>
          <Grip x={340} y={Y(Hb) - 8} color={ok ? NAVY : C.red} r={9} dir="y" />
        </DragX>
        <line x1={300} y1={Y(Hb)} x2={300} y2={yb} stroke={GRAY} strokeWidth={1} />
        <Val how={dHb} x={296} y={Y(Hb / 2) + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <tspan fontStyle="italic"><SymT id="s_Hb">H</SymT></tspan>
          <tspan fontSize={8} dy={3}><SymT id="s_Hb">b</SymT></tspan>
          <tspan dy={-3}> = {tn(Hb)} m</tspan>
        </Val>
        <Val how={dM} x={460} y={yb + 32} textAnchor="end" fontSize={12} fontWeight={700} fill={ok ? C.green : C.red} style={halo}>
          余り {r.margin >= 0 ? '+' : ''}
          {tn(r.margin)} m {ok ? '満たす' : '足りない'}
        </Val>
        <text x={xL + 10} y={yb + 11} fontSize={10} fill={C.dim}>
          川底(高さの基準)
        </text>
        {/* 流量の軸 */}
        {FREEBOARD.map((b, i) => {
          const lo = i === 0 ? QMIN : FREEBOARD[i - 1].below;
          const hi = Math.min(b.below, QMAX);
          const on = Q >= lo && Q < b.below;
          return <rect key={i} x={QX(lo)} y={qa - 5} width={QX(hi) - QX(lo)} height={10} fill={on ? VIOLET : i % 2 ? '#e2e8f0' : '#cbd5e1'} fillOpacity={on ? 0.5 : 1} />;
        })}
        {[100, 200, 500, 1000, 2000, 5000, 10000].map((q) => (
          <text key={q} x={QX(q)} y={qa + 22} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {q >= 1000 ? `${q / 1000}千` : q}
          </text>
        ))}
        <text x={qx1} y={qa - 10} textAnchor="end" fontSize={9.5} fill={C.dim}>
          m³/s(対数の目盛り)
        </text>
        <DragX svg={svg} hit={{ x: QX(Q) - 22, y: qa - 22, w: 44, h: 44 }} onX={setQto} onStep={stepQ} label="計画高水流量" valueText={`${Q} m³/s`}>
          <Grip x={QX(Q)} y={qa} color={VIOLET} r={9} />
        </DragX>
        <Val how={dQ} x={Math.min(Math.max(QX(Q), 110), 370)} y={qa + 40} textAnchor="middle" fontSize={12} fontWeight={700} fill={VIOLET}>
          計画高水流量 <tspan fontStyle="italic"><SymT id="s_Qplan">Q</SymT></tspan> = {Q.toLocaleString()} m³/s
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`H_b = ${tn(Hb)}\ ${ok ? '\\ge' : '<'}\ H_{WL} + \Delta H = ${HWL} + ${r.dh} = ${tn(r.need)}\ \mathrm{m}`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>青の破線が計画高水位、紫の帯が余裕高。余裕高は、計画高水流量の区分(下の軸の帯)で段々に決まり、堤防の高さもこれで決まる。</>,
          <>紺の桁の下端が、紫の線(計画高水位 + 余裕高)以上なら、桁下の高さの決まりを満たす。足りないと桁が赤くなる。</>,
          <>桁の高さは道路の計画が決め、満たすべき高さは河川の決まりが決める。二つの系列の決まりが一つの寸法で出会う所が、照査の抜けやすい所。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.1-3: 二つの文書の決まりを両方満たす(計算書のかぶりをつかんで動かす) */
export function CoverFig() {
  const [c, setC] = useState(40);
  const svg = useRef<SVGSVGElement>(null);
  const k = coverCheck(c);
  const x0 = 50;
  const x1 = 440;
  const lo = 20;
  const hi = 80;
  const X = (v: number) => x0 + ((x1 - x0) * (v - lo)) / (hi - lo);
  const ya = 190;
  const setTo = (v: number) => setC(Math.min(hi, Math.max(lo, Math.round(v))));
  const dC = given(`計算書のかぶり c = ${c} mm`, String.raw`c = ${c}\ \mathrm{mm}\ \ (\text{つかんで動かした値})`, '計算書・図面に書かれた、かぶりの値。');
  const dG: Derivation = {
    title: `両方を満たすかぶり = ${k.gov} mm`,
    lines: [String.raw`c \ge \max(${COVER_REQ.map((x) => x.v).join(',\\ ')}) = ${k.gov}\ \mathrm{mm}`],
    note: '二つの文書がどちらも契約で指定されていれば、両方を満たす(厳しい方で決まる)。食い違いの扱いを、仕様書の優先の順位で決めている場合は、それに従う。',
  };
  return (
    <Fig n="2.1-3" title="発注者の要領と学会の示方書: 両方が指定されていれば、厳しい方で決まる" caption="同じ項目(ここでは鉄筋のかぶり)について、二つの文書が違う値を求める例。値は説明用の架空の値。">
      <p className="text-[13px] text-ink-dim">軸の ○ をつかんで左右に動かすと、計算書のかぶりが変わる。</p>
      <svg ref={svg} viewBox="0 0 480 250" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="二つの文書のかぶりの決まり">
        {k.each.map((q, i) => {
          const y = 40 + i * 58;
          const dq = given(`${q.who}の値 ${q.v} mm`, String.raw`c \ge ${q.v}\ \mathrm{mm}\ \ (\text{与えた値})`, q.note);
          return (
            <g key={q.who}>
              <rect x={X(q.v)} y={y} width={x1 - X(q.v)} height={20} fill={q.ok ? C.green : C.red} fillOpacity={0.18} />
              <line x1={X(q.v)} y1={y - 4} x2={X(q.v)} y2={ya} stroke={q.ok ? C.green : C.red} strokeWidth={1.6} strokeDasharray="4 3" />
              <text x={X(q.v) - 6} y={y + 15} textAnchor="end" fontSize={12} fontWeight={700} fill={C.ink}>
                {q.who}
              </text>
              <Val how={dq} x={X(q.v) + 6} y={y + 15} fontSize={12} fontWeight={700} fill={q.ok ? C.green : C.red} style={halo}>
                <tspan fontStyle="italic"><SymT id="s_crc">c</SymT></tspan> ≥ {q.v} mm {q.ok ? '満たす' : '足りない'}
              </Val>
            </g>
          );
        })}
        <Val how={dG} x={x1} y={162} textAnchor="end" fontSize={12} fontWeight={700} fill={k.ok ? C.green : C.red} style={halo}>
          両方を満たすには {k.gov} mm 以上
        </Val>
        <line x1={x0} y1={ya} x2={x1} y2={ya} stroke={GRAY} strokeWidth={3} strokeLinecap="round" />
        {[20, 30, 40, 50, 60, 70, 80].map((v) => (
          <text key={v} x={X(v)} y={ya + 26} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={x1} y={ya + 40} textAnchor="end" fontSize={10} fill={C.dim}>
          かぶり(mm)
        </text>
        <DragX svg={svg} hit={{ x: X(c) - 22, y: ya - 22, w: 44, h: 44 }} onX={(px) => setTo(lo + ((px - x0) * (hi - lo)) / (x1 - x0))} onStep={(dd) => setTo(c + dd)} label="計算書のかぶり" valueText={`${c} mm`}>
          <Grip x={X(c)} y={ya} color={NAVY} r={9} />
        </DragX>
        <Val how={dC} x={Math.min(Math.max(X(c), 110), 330)} y={ya + 40} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={NAVY}>
          計算書 <tspan fontStyle="italic"><SymT id="s_crc">c</SymT></tspan> = {c} mm
        </Val>
      </svg>
      <HowToRead
        items={[
          <>上の 2 本の帯は、それぞれの文書が求める範囲(この値以上)。計算書の値が帯の中にあれば緑、外なら赤。</>,
          <>両方の文書が契約で指定されていれば、両方を満たす。食い違いは「厳しい方」で決まることが多いが、仕様書が優先の順位を決めていればそれに従う。</>,
          <>計算書の適用基準の一覧に要領が挙がっていないと、要領の上乗せの決まりが抜ける。</>,
        ]}
      />
    </Fig>
  );
}
