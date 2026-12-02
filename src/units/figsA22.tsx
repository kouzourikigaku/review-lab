import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { HowToRead } from './figsA21.tsx';
import { CAP, PIER, Weq, Wp, capacity, dRa, mua, seismicStatic, siteClass, soilColumn } from './seis.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const ORANGE = '#ea580c';
const VIOLET = '#6d28d9';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const I = ({ id, children }: { id: string; children: string }) => (
  <tspan fontStyle="italic">
    <SymT id={id}>{children}</SymT>
  </tspan>
);
/** 添え字つきの記号(SVG) */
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
/** 図2.2-1: 地震動のレベルと耐震性能(升目を押す) */
const PERF = [
  { n: 1, name: '耐震性能 1', short: '健全性を損なわない', body: '地震の後も、補修をしないで、地震の前と同じように使える。部材はおおむね弾性の範囲にとどめる。', check: '震度法などの静的な照査で、応力度や力が許容の範囲にあるかを見る。' },
  { n: 2, name: '耐震性能 2', short: '損傷が限定的で、機能が速やかに戻る', body: '損傷はあっても、どこが壊れるかを決めて(塑性化を許す部材を限定し)、応急の補修で早く機能が戻る。', check: '塑性化を許す部材を決め、塑性率・残留変位が許容の範囲かを見る。ほかの部材は弾性にとどめる。' },
  { n: 3, name: '耐震性能 3', short: '致命的な被害を防ぐ', body: '大きな損傷があっても、落橋・倒壊のような致命的な被害にはならない。', check: '粘り(変形の能力)の範囲で地震のエネルギーを吸収できるかを見る。落橋を防ぐ構造も確かめる。' },
];
const CELLS: { lv: string; note: string; a: number; b: number }[] = [
  { lv: 'レベル 1 地震動', note: '供用の期間中に何度か起こりうる地震の揺れ', a: 1, b: 1 },
  { lv: 'レベル 2(タイプ I)', note: '海の大きな地震(プレートの境界)の、まれで強い揺れ。長く続く', a: 3, b: 2 },
  { lv: 'レベル 2(タイプ II)', note: '陸の直下の地震の、まれで強い揺れ。短く激しい', a: 3, b: 2 },
];
export function PerfFig() {
  const [sel, setSel] = useState<[number, 'a' | 'b']>([1, 'b']);
  const p = PERF[CELLS[sel[0]][sel[1]] - 1];
  const zoneX = [60, 150, 290, 430];
  return (
    <Fig n="2.2-1" title="地震動のレベルと耐震性能: 揺れの強さと、橋の重要度で、求める性能が決まる" caption="道路橋示方書の耐震設計の考え方の形(A 種は標準的な橋、B 種は特に重要な橋)。土木の構造物の多くの基準が、同じような 2 段階の地震動と性能の組で考える。原典での確認はまだ。">
      <p className="text-[13px] text-ink-dim">升目を押すと、求める性能と、照査の考え方が出る。</p>
      <div className="mt-1 overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr>
              <th className="border border-studio-600 bg-ink px-2 py-1 text-left text-white">地震動</th>
              <th className="border border-studio-600 bg-ink px-2 py-1 text-white">A 種の橋</th>
              <th className="border border-studio-600 bg-ink px-2 py-1 text-white">B 種の橋</th>
            </tr>
          </thead>
          <tbody>
            {CELLS.map((c, i) => (
              <tr key={c.lv}>
                <td className="border border-studio-600 px-2 py-1 align-top">
                  <b>{c.lv}</b>
                  <span className="block text-[11.5px] text-ink-dim">{c.note}</span>
                </td>
                {(['a', 'b'] as const).map((k) => {
                  const on = sel[0] === i && sel[1] === k;
                  return (
                    <td key={k} className="border border-studio-600 p-1 text-center">
                      <button type="button" aria-pressed={on} onClick={() => setSel([i, k])} className={`w-full rounded px-1 py-1.5 font-bold ${on ? 'bg-[#1f2a44] text-white' : 'bg-studio-800'}`}>
                        性能 {c[k]}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <svg viewBox="0 0 480 170" className="mt-2 w-full select-none" role="img" aria-label="横の力と変位の関係と、性能の範囲">
        {PERF.map((q, i) => (
          <g key={q.n}>
            <rect x={zoneX[i]} y={22} width={zoneX[i + 1] - zoneX[i]} height={110} fill={q.n === p.n ? ORANGE : '#e2e8f0'} fillOpacity={q.n === p.n ? 0.22 : 0.6} />
            <text x={(zoneX[i] + zoneX[i + 1]) / 2} y={16} textAnchor="middle" fontSize={11} fontWeight={700} fill={q.n === p.n ? ORANGE : C.dim}>
              性能 {q.n} の範囲
            </text>
          </g>
        ))}
        <line x1={60} y1={132} x2={450} y2={132} stroke={C.axis} />
        <line x1={60} y1={132} x2={60} y2={22} stroke={C.axis} />
        <path d="M60,132L150,60L290,52L430,50" fill="none" stroke={NAVY} strokeWidth={2.6} />
        <circle cx={430} cy={50} r={4} fill={C.red} />
        <text x={426} y={42} textAnchor="end" fontSize={10.5} fill={C.red}>
          終局(これ以上は壊れる)
        </text>
        <text x={150} y={78} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          降伏
        </text>
        <text x={450} y={150} textAnchor="end" fontSize={10.5} fill={C.dim}>
          橋脚の頭の横の変位 →
        </text>
        <text x={54} y={80} textAnchor="end" fontSize={10.5} fill={C.dim}>
          横の力
        </text>
      </svg>
      <div className="mt-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        <p className="font-bold">
          {CELLS[sel[0]].lv} × {sel[1] === 'a' ? 'A 種' : 'B 種'} → {p.name}({p.short})
        </p>
        <p>{p.body}</p>
        <p className="mt-1">
          <b>照査:</b> {p.check}
        </p>
      </div>
      <HowToRead
        items={[
          <>表の行が地震動の強さ、列が橋の重要度。レベル 1 は、どの橋も弾性の範囲にとどめる(性能 1)。レベル 2 は、重要な橋ほど損傷を小さくとどめる(性能 2)。</>,
          <>下の図は、橋脚を横に押したときの力と変位の関係(模式)。性能 1 は降伏の前、性能 2 は降伏の後の限られた範囲、性能 3 は終局の手前まで。図2.2-3 で数値の例を見る。</>,
          <>計算書では、地震動ごとに、どの性能を目標にしたかが書かれているかを見る。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.2-2: 震度法(上部構造の慣性力の矢印をつかんで、水平震度を変える) */
export function StaticFig() {
  const [kh, setKh] = useState(0.2);
  const svg = useRef<SVGSVGElement>(null);
  const r = seismicStatic(kh);
  const { W, hg, B, hp, gc } = PIER;
  const yb = 318;
  const ky = 30; // 1 m あたり
  const Y = (z: number) => yb - ky * z;
  const px0 = 120;
  const pw = B * ky;
  const kf = 0.06; // 力の矢印 1 kN あたり px
  const xg = 320; // 桁の右端
  const setTo = (v: number) => setKh(Math.min(0.35, Math.max(0.05, Math.round(v * 100) / 100)));
  const wq = B * B * gc; // 柱 1 m あたりの重さ
  const Mz = (z: number) => kh * W * (hg - z) + (kh * wq * (hp - z) ** 2) / 2;
  const mx0 = 360;
  const km = 0.006; // 1 kN·m あたり px
  const mPath = Array.from({ length: 29 }, (_, i) => {
    const z = (hp * i) / 28;
    return `${i ? 'L' : 'M'}${mx0 + km * Mz(z)},${Y(z)}`;
  }).join('') + `L${mx0},${Y(hp)}L${mx0},${Y(0)}Z`;
  const dW = given(`上部構造の重量 WU = ${t0(W)} kN`, String.raw`W_U = ${W}\ \mathrm{kN}\ \ (\text{与えた値})`, '桁・床版・舗装・付属物の重量。例題と同じ値。');
  const dWp: Derivation = { title: `柱の重量 WP = ${t0(Wp)} kN`, lines: [String.raw`W_P = B^2\,h_p\,\gamma_c = ${B}^2 \times ${hp} \times ${gc} = ${t0(Wp)}\ \mathrm{kN}`], note: `柱は ${B} m 角・高さ ${hp} m、鉄筋コンクリートの単位体積重量 ${gc} kN/m³(例の値)。` };
  const dKh = given(`水平震度 kh = ${tn(kh)}`, String.raw`k_h = ${tn(kh)}\ \ (\text{つかんで動かした値})`, '震度法の設計水平震度。実際の値は、基準が地域・地盤の種別・固有周期から決める。例題では 0.2(説明用の仮の値)。');
  const dHs: Derivation = { title: `上部構造の慣性力 = ${t0(r.Hs)} kN`, lines: [String.raw`k_h W_U = ${tn(kh)} \times ${W} = ${t0(r.Hs)}\ \mathrm{kN}`], note: `上部構造の重心(基部から ${hg} m)に働く。` };
  const dHp: Derivation = { title: `柱の慣性力 = ${t0(r.Hp)} kN`, lines: [String.raw`k_h W_P = ${tn(kh)} \times ${t0(Wp)} = ${t0(r.Hp)}\ \mathrm{kN}`], note: `柱の高さの中ほど(基部から ${hp / 2} m)に働くとした(柱の重さは高さに一様)。` };
  const dH: Derivation = { title: `基部の水平力 H = ${t0(r.H)} kN`, lines: [String.raw`H = k_h(W_U + W_P) = ${t0(r.Hs)} + ${t0(r.Hp)} = ${t0(r.H)}\ \mathrm{kN}`], note: '基礎が受け止める横の力。上部構造だけなら ' + t0(r.Hs) + ' kN。' };
  const dM: Derivation = {
    title: `基部の曲げモーメント M = ${t0(r.M)} kN·m`,
    lines: [String.raw`M = k_h W_U\,h_g + k_h W_P\,\frac{h_p}{2}`, String.raw`= ${t0(r.Hs)} \times ${hg} + ${t0(r.Hp)} \times ${hp / 2} = ${t0(r.M)}\ \mathrm{kN\cdot m}`],
    note: `上部構造だけなら ${t0(r.Ms)} kN·m(例題の答え)。柱自身の慣性力で ${tn((r.Mp / r.Ms) * 100, 1)}% 増える。`,
  };
  return (
    <Fig n="2.2-2" title="震度法: 重さに水平震度を掛けた横の力を、静かにかける" caption={`橋脚の側面の模式図(例題の橋脚。柱 ${B} m 角・高さ ${hp} m、上部構造の重心は基部から ${hg} m)。力の矢印の長さは、力に比例(同じ縮尺)。右は柱の曲げモーメント図。`}>
      <p className="text-[13px] text-ink-dim">上の紺の矢印の先の ○ をつかんで左右に動かすと、水平震度が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 350" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="震度法の橋脚">
        <defs>
          <marker id="a22n" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0L10,5L0,10z" fill={NAVY} />
          </marker>
          <marker id="a22g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0L10,5L0,10z" fill={GRAY} />
          </marker>
        </defs>
        {/* 地盤・フーチング */}
        <rect x={10} y={yb} width={330} height={50} fill="#e7e0d4" />
        <rect x={px0 + pw / 2 - 75} y={yb} width={150} height={34} fill="#cbd5e1" stroke={GRAY} />
        <text x={px0 + pw / 2} y={yb + 22} textAnchor="middle" fontSize={10} fill={C.dim}>
          フーチング
        </text>
        {/* 柱 */}
        <rect x={px0} y={Y(hp)} width={pw} height={ky * hp} fill="#e2e8f0" stroke={GRAY} />
        {/* 支承と桁 */}
        <rect x={px0 + 10} y={Y(hp) - 8} width={pw - 20} height={8} fill={GRAY} />
        <rect x={40} y={Y(hg + 0.7)} width={xg - 40} height={ky * 1.4} fill="#cbd5e1" stroke={GRAY} />
        <text x={50} y={Y(hg) + 4} fontSize={10.5} fill={C.dim}>
          上部構造
        </text>
        <Val how={dW} x={112} y={Y(hg) + 4} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_WU" m="W" s="U" />= {t0(W)} kN
        </Val>
        <Val how={dWp} x={px0 + pw + 6} y={Y(hp) + 16} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_WP" m="W" s="P" />= {t0(Wp)} kN
        </Val>
        {/* 慣性力 */}
        <line x1={xg} y1={Y(hg)} x2={xg + kf * r.Hs} y2={Y(hg)} stroke={NAVY} strokeWidth={3} markerEnd="url(#a22n)" />
        <Val how={dHs} x={xg + 4} y={Y(hg) - 22} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_kh">k</I>
          <tspan fontSize="0.72em" dy={3}>
            <SymT id="s_kh">h</SymT>
          </tspan>
          <tspan dy={-3}> </tspan>
          <Is id="s_WU" m="W" s="U" />= {t0(r.Hs)} kN
        </Val>
        <DragX svg={svg} hit={{ x: xg + kf * r.Hs - 22, y: Y(hg) - 22, w: 44, h: 44 }} onX={(px) => setTo((px - xg) / (kf * W))} onStep={(dd) => setTo(kh + dd * 0.01)} label="水平震度" valueText={tn(kh)}>
          <Grip x={xg + kf * r.Hs + 6} y={Y(hg)} color={NAVY} r={9} />
        </DragX>
        <line x1={px0 + pw} y1={Y(hp / 2)} x2={px0 + pw + kf * r.Hp} y2={Y(hp / 2)} stroke={NAVY} strokeWidth={3} markerEnd="url(#a22n)" />
        <Val how={dHp} x={px0 + pw + kf * r.Hp + 4} y={Y(hp / 2) + 4} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_kh">k</I>
          <tspan fontSize="0.72em" dy={3}>
            <SymT id="s_kh">h</SymT>
          </tspan>
          <tspan dy={-3}> </tspan>
          <Is id="s_WP" m="W" s="P" />= {t0(r.Hp)} kN
        </Val>
        {/* 基部の反力 */}
        <line x1={px0} y1={Y(0) - 6} x2={px0 - kf * r.H} y2={Y(0) - 6} stroke={GRAY} strokeWidth={3} markerEnd="url(#a22g)" />
        <Val how={dH} x={px0 - 4} y={Y(0) - 14} textAnchor="end" fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          <I id="s_Hf">H</I> = {t0(r.H)} kN
        </Val>
        <line x1={px0 - 20} y1={yb} x2={px0 + pw + 20} y2={yb} stroke={VIOLET} strokeDasharray="5 3" />
        <text x={px0 + pw + 22} y={yb - 3} fontSize={10} fill={VIOLET}>
          基部(柱の付け根)
        </text>
        {/* 曲げモーメント図 */}
        <path d={mPath} fill={ORANGE} fillOpacity={0.2} stroke={ORANGE} strokeWidth={1.6} />
        <line x1={mx0} y1={Y(hp)} x2={mx0} y2={yb} stroke={C.axis} />
        <Val how={dM} x={472} y={yb + 18} textAnchor="end" fontSize={12} fontWeight={700} fill={ORANGE} style={halo}>
          <I id="s_M">M</I> = {t0(r.M)} kN·m
        </Val>
        <text x={mx0 + 4} y={Y(hp) + 14} fontSize={10.5} fill={ORANGE}>
          柱の曲げ
        </text>
        <Val how={dKh} x={20} y={48} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_kh">k</I>
          <tspan fontSize="0.72em" dy={3}>
            <SymT id="s_kh">h</SymT>
          </tspan>
          <tspan dy={-3}> = {tn(kh)}</tspan>
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`H = k_h(W_U + W_P) = ${t0(r.H)}\ \mathrm{kN},\quad M = ${t0(r.M)}\ \mathrm{kN\cdot m}`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>紺の矢印が慣性力(重さ × 水平震度)。上部構造の分は重心の高さに、柱の分は柱の中ほどに働く。灰の矢印が、基部で受け止める水平力。</>,
          <>橙の図が柱の曲げモーメント。上から下へ大きくなり、基部で最大。基部の曲げは、腕の長い上部構造の慣性力で大半が決まる。</>,
          <>震度法は、力を静かにかけて弾性で照査する。レベル 1 地震動の照査に使う。レベル 2 では、塑性化を考える照査(図2.2-3)が要る。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.2-3: 地震時保有水平耐力法(弾性の応答の点をつかんで、設計水平震度を変える) */
export function CapacityFig() {
  const [khc, setKhc] = useState(0.9);
  const svg = useRef<SVGSVGElement>(null);
  const r = capacity(khc);
  const { Pa, dy, du, alpha, cR, cP, h } = CAP;
  const x0 = 60;
  const kx = 1.5; // 1 mm あたり
  const yb = 300;
  const kf = 0.04; // 1 kN あたり
  const X = (d: number) => x0 + kx * d;
  const Y = (f: number) => yb - kf * f;
  const da = mua * dy;
  const setTo = (v: number) => setKhc(Math.min(1.2, Math.max(0.2, Math.round(v * 20) / 20)));
  const dmaxC = Math.min(r.dmax, 260);
  const ok = r.okP && r.okD;
  const dKhc = given(`設計水平震度 khc = ${tn(khc)}`, String.raw`k_{hc} = ${tn(khc)}\ \ (\text{つかんで動かした値})`, 'レベル 2 地震動の設計水平震度(橋脚が弾性のままなら受ける力 ÷ 重量)。実際は、地震動のタイプ・地盤の種別・固有周期・地域で基準が決める(タイプ II で 1 を超えることがある)。');
  const dW: Derivation = { title: `等価重量 W = ${t0(Weq)} kN`, lines: [String.raw`W = W_U + c_P W_P = ${PIER.W} + ${cP} \times ${t0(Wp)} = ${t0(Weq)}\ \mathrm{kN}`], note: `柱の重量の一部(曲げで壊れる橋脚では cP = ${cP})を、上部構造の重量に足す。図2.2-2 と同じ橋脚。` };
  const dFe: Derivation = { title: `弾性のままなら受ける力 = ${t0(r.Fe)} kN`, lines: [String.raw`k_{hc} W = ${tn(khc)} \times ${t0(Weq)} = ${t0(r.Fe)}\ \mathrm{kN}`], note: `保有水平耐力 Pa = ${Pa} kN の ${tn(r.ratio)} 倍。` };
  const dPa = given(`保有水平耐力 Pa = ${Pa} kN`, String.raw`P_a = ${Pa}\ \mathrm{kN}\ \ (\text{与えた値})`, '橋脚が出せる横の力の最大。柱の断面・鉄筋から、断面の曲げ耐力を求めて決める(A1-3)。例の値。');
  const dDy = given(`降伏変位 δy = ${dy} mm`, String.raw`\delta_y = ${dy}\ \mathrm{mm}\ \ (\text{与えた値})`, '橋脚の頭の、降伏したときの横の変位。例の値。');
  const dDa: Derivation = {
    title: `許容塑性率 μa = ${tn(mua, 3)}(変位 ${t0(da)} mm)`,
    lines: [String.raw`\mu_a = 1 + \frac{\delta_u - \delta_y}{\alpha\,\delta_y} = 1 + \frac{${du} - ${dy}}{${alpha} \times ${dy}} = ${tn(mua, 3)}`, String.raw`\mu_a \delta_y = ${tn(mua, 3)} \times ${dy} = ${t0(da)}\ \mathrm{mm}`],
    note: `終局変位 δu = ${du} mm は例の値。α は安全係数(性能・地震動のタイプで基準が決める。ここでは ${alpha} の例)。`,
  };
  const dMu: Derivation = r.elastic
    ? { title: '弾性の範囲', lines: [String.raw`k_{hc} W = ${t0(r.Fe)} \le P_a = ${Pa}`], note: '降伏しないので、塑性率は 1 以下・残留変位は 0。' }
    : {
        title: `応答の塑性率 μR = ${tn(r.muR, 3)}(変位 ${t0(r.dmax)} mm)`,
        lines: [String.raw`\mu_R = \frac{1}{2}\left\{\left(\frac{k_{hc} W}{P_a}\right)^2 + 1\right\} = \frac{1}{2}\left\{\left(\frac{${t0(r.Fe)}}{${Pa}}\right)^2 + 1\right\}`, String.raw`= ${tn(r.muR, 3)},\qquad \mu_R \delta_y = ${t0(r.dmax)}\ \mathrm{mm}`],
        note: 'エネルギー一定則: 弾性のままなら蓄えるエネルギー(橙の三角形)と、降伏した後に吸収するエネルギー(橙の長方形)が等しいとして、最大の変位を求める(A1-6 の図6-6)。',
      };
  const dKhe: Derivation = {
    title: `等価水平震度 khe = ${tn(r.khe, 3)}`,
    lines: [String.raw`k_{he} = \frac{k_{hc}}{\sqrt{2\mu_a - 1}} = \frac{${tn(khc)}}{\sqrt{2 \times ${tn(mua, 3)} - 1}} = ${tn(r.khe, 3)}`, String.raw`k_{he} W = ${tn(r.khe, 3)} \times ${t0(Weq)} = ${t0(r.khe * Weq)}\ ${r.okP ? '\\le' : '>'}\ P_a = ${Pa}\ \mathrm{kN}`],
    note: '許容塑性率まで粘れるとして、弾性の力を割り引いた震度。khe W ≤ Pa は、μR ≤ μa と同じ条件。',
  };
  const dDR: Derivation = {
    title: `残留変位 δR = ${tn(r.dR, 1)} mm`,
    lines: r.elastic ? [String.raw`\delta_R = 0\ \ (\text{弾性の範囲})`] : [String.raw`\delta_R = c_R(\mu_R - 1)\,\delta_y = ${cR} \times (${tn(r.muR, 3)} - 1) \times ${dy}`, String.raw`= ${tn(r.dR, 1)}\ \mathrm{mm}\ ${r.okD ? '\\le' : '>'}\ \delta_{Ra} = ${dRa}\ \mathrm{mm}`],
    note: `地震の後に残る傾き。許容値は高さ ${h} m の 1/100(= ${dRa} mm)とした。cR = ${cR}、降伏の後の剛性は 0 とした(例の値)。`,
  };
  const tri = `M${X(dy)},${Y(Pa)}L${X(r.de)},${Y(r.Fe)}L${X(r.de)},${Y(Pa)}Z`;
  const rect = `M${X(r.de)},${Y(Pa)}L${X(dmaxC)},${Y(Pa)}L${X(dmaxC)},${yb}L${X(r.de)},${yb}Z`;
  return (
    <Fig n="2.2-3" title="塑性化を許す照査: 強さが足りない分を、粘り(変形)で補う" caption={`図2.2-2 の橋脚の、横の力と変位の関係(完全弾塑性の模式)。Pa = ${Pa} kN、δy = ${dy} mm、δu = ${du} mm、α = ${alpha}、cR = ${cR} は例の値。道路橋示方書 V(平成 24 年版)の地震時保有水平耐力法の形(平成 29 年版からは部分係数の形)。`}>
      <p className="text-[13px] text-ink-dim">青い ○(弾性のままなら受ける力)をつかんで上下に動かすと、設計水平震度が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 330" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="保有水平耐力と塑性率">
        <line x1={x0} y1={yb} x2={460} y2={yb} stroke={C.axis} />
        <line x1={x0} y1={yb} x2={x0} y2={30} stroke={C.axis} />
        {[0, 50, 100, 150, 200, 250].map((d) => (
          <text key={d} x={X(d)} y={yb + 15} textAnchor="middle" fontSize={10} fill={C.dim}>
            {d}
          </text>
        ))}
        <text x={460} y={yb + 30} textAnchor="end" fontSize={10.5} fill={C.dim}>
          橋脚の頭の横の変位(mm)
        </text>
        {[2000, 4000, 6000].map((f) => (
          <text key={f} x={x0 - 4} y={Y(f) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {f / 1000}千
          </text>
        ))}
        <text x={x0 - 4} y={38} textAnchor="end" fontSize={10} fill={C.dim}>
          kN
        </text>
        {/* エネルギー */}
        {!r.elastic && (
          <>
            <path d={tri} fill={ORANGE} fillOpacity={0.25} />
            <path d={rect} fill={ORANGE} fillOpacity={0.25} />
          </>
        )}
        {/* 許容の変位 */}
        <line x1={X(da)} y1={Y(Pa) - 30} x2={X(da)} y2={yb} stroke={C.green} strokeDasharray="4 3" />
        <Val how={dDa} x={X(da) + 3} y={Y(Pa) - 34} fontSize={11} fontWeight={700} fill={C.green} style={halo}>
          許容 <Is id="s_mua" m="μ" s="a" />
        </Val>
        {/* 弾性 */}
        <line x1={x0} y1={yb} x2={X(r.de)} y2={Y(r.Fe)} stroke={C.blue} strokeWidth={1.6} strokeDasharray="6 3" />
        {/* 骨格 */}
        <path d={`M${x0},${yb}L${X(dy)},${Y(Pa)}L${X(du)},${Y(Pa)}`} fill="none" stroke={NAVY} strokeWidth={2.6} />
        <circle cx={X(du)} cy={Y(Pa)} r={3.5} fill={C.red} />
        <Val how={dPa} x={X(du) - 4} y={Y(Pa) - 8} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_Pa" m="P" s="a" />= {Pa}
        </Val>
        <Val how={dDy} x={X(dy)} y={yb - 6} textAnchor="middle" fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_dy" m="δ" s="y" />
        </Val>
        {/* 応答 */}
        {!r.elastic && (
          <>
            <line x1={X(dmaxC)} y1={Y(Pa)} x2={X(dmaxC)} y2={yb} stroke={r.okMu ? ORANGE : C.red} strokeWidth={2} />
            <circle cx={X(dmaxC)} cy={Y(Pa)} r={5} fill={r.okMu ? ORANGE : C.red} />
          </>
        )}
        <Val how={dMu} x={Math.min(Math.max(X(dmaxC), 200), 420)} y={Y(Pa) + 20} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={r.okMu ? ORANGE : C.red} style={halo}>
          {r.elastic ? '弾性' : '応答'} <Is id="s_muR" m="μ" s="R" />= {tn(r.muR)}
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: X(r.de) - 22, y: Y(r.Fe) - 22, w: 44, h: 44 }} onX={(py) => setTo((yb - py) / kf / Weq)} onStep={(dd) => setTo(khc + dd * 0.05)} label="設計水平震度" valueText={tn(khc)}>
          <Grip x={X(r.de)} y={Y(r.Fe)} color={C.blue} r={9} dir="y" />
        </DragX>
        <Val how={dFe} x={X(r.de) + 14} y={Y(r.Fe) + 4} fontSize={11.5} fontWeight={700} fill={C.blue} style={halo}>
          <Is id="s_khc" m="k" s="hc" />
          <I id="s_Weq">W</I> = {t0(r.Fe)}
        </Val>
        <Val how={dKhc} x={72} y={44} fontSize={12.5} fontWeight={700} fill={C.blue} style={halo}>
          <Is id="s_khc" m="k" s="hc" />= {tn(khc)}
        </Val>
        <Val how={dW} x={72} y={62} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_Weq">W</I> = {t0(Weq)} kN
        </Val>
      </svg>
      <div className={`mt-1 rounded-lg px-3 py-2 text-[14px] leading-relaxed ${ok ? 'bg-studio-800' : 'bg-rose-50'}`}>
        <p>
          耐力: <SymB id="s_khe">
            k<sub>he</sub>
          </SymB>
          <SymB id="s_Weq">W</SymB> = <ValB how={dKhe}>{t0(r.khe * Weq)} kN</ValB> {r.okP ? '≤' : '>'} <SymB id="s_Pa">
            P<sub>a</sub>
          </SymB> = {Pa} kN{' '}
          <b className={r.okP ? 'text-green-700' : 'text-rose-700'}>{r.okP ? '満たす' : '足りない'}</b>
        </p>
        <p>
          残留変位: <SymB id="s_dR">
            δ<sub>R</sub>
          </SymB> = <ValB how={dDR}>{tn(r.dR, 1)} mm</ValB> {r.okD ? '≤' : '>'} <SymB id="s_dRa">
            δ<sub>Ra</sub>
          </SymB> = {dRa} mm{' '}
          <b className={r.okD ? 'text-green-700' : 'text-rose-700'}>{r.okD ? '満たす' : '超える'}</b>
        </p>
      </div>
      <HowToRead
        items={[
          <>紺の線が橋脚の強さと粘り(降伏の後は力が増えないとした)。青の破線は、弾性のままならたどる線で、○ が受ける力。</>,
          <>弾性の力が強さを超えた分は、粘って変形することで吸収する(橙の三角形と長方形の面積が等しい)。変形が許容の値(緑の線)を超えると足りない。</>,
          <>耐力が足りても、地震の後に残る傾き(残留変位)が大きいと、橋として使い続けられない。両方を確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.2-4: 耐震設計上の地盤種別(粘土の層の下の端をつかんで、厚さを変える) */
export function SiteFig() {
  const [Hc, setHc] = useState(5);
  const svg = useRef<SVGSVGElement>(null);
  const L = soilColumn(Hc);
  const s = siteClass(L);
  const top = 40;
  const ky = 9; // 1 m あたり
  const cx0 = 30;
  const cw = 80;
  const setTo = (v: number) => setHc(Math.min(20, Math.max(0, Math.round(v))));
  const colors: Record<string, string> = { 砂: '#f4e3b5', 粘土: '#c7b9a3', 砂礫: '#d9c9a0' };
  let z = 0;
  const ys = L.map((l) => {
    const a = z;
    z += l.H;
    return [a, z];
  });
  const Ytot = top + ky * z;
  const clayBottom = top + ky * ys[1][1];
  const tx0 = 270;
  const tx1 = 460;
  const TX = (t: number) => tx0 + ((tx1 - tx0) * Math.min(t, 1)) / 1;
  const dTG: Derivation = {
    title: `地盤の特性値 TG = ${tn(s.TG, 3)} s`,
    lines: [String.raw`T_G = 4 \sum \frac{H_i}{V_{si}} = 4 \times (${s.rows.map((r) => tn(r.t, 4)).join(' + ')})`, String.raw`= ${tn(s.TG, 3)}\ \mathrm{s}\ \Rightarrow\ \text{${s.cls}の地盤}`],
    note: 'TG は、表層の地盤の固有周期の目安(せん断波が表層を 4 回渡る時間)。I 種(TG < 0.2 s、硬い)、II 種(0.2 以上 0.6 s 未満)、III 種(0.6 s 以上、軟らかい)。道路橋示方書 V の形(原典での確認はまだ)。',
  };
  return (
    <Fig n="2.2-4" title="耐震設計上の地盤種別: 軟らかい層が厚いほど、地盤がゆっくり揺れる" caption="仮の柱状図(上から砂 N = 10・3 m、粘土 N = 2、砂礫 N = 30・4 m、その下は工学的な基盤)。せん断波の速さは N 値からの推定の式(粘性土 100 N^(1/3)、砂質土 80 N^(1/3)、道路橋示方書 V の形)。">
      <p className="text-[13px] text-ink-dim">粘土の層の下の端の ▲▼ をつかんで上下に動かすと、粘土の層の厚さが変わる。</p>
      <svg ref={svg} viewBox="0 20 480 300" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="地盤種別と地盤の特性値">
        {L.map((l, i) => {
          const [a, b] = ys[i];
          if (l.H <= 0) return null;
          const r = s.rows.find((q) => q.name === l.name)!;
          const ym = top + (ky * (a + b)) / 2;
          const dV: Derivation = {
            title: `${l.name}の層のせん断波の速さ Vs = ${t0(r.Vs)} m/s`,
            lines: [String.raw`V_{si} = ${l.soil === 'clay' ? 100 : 80}\,N_i^{1/3} = ${l.soil === 'clay' ? 100 : 80} \times ${l.N}^{1/3} = ${t0(r.Vs)}\ \mathrm{m/s}`, String.raw`\frac{H_i}{V_{si}} = \frac{${l.H}}{${t0(r.Vs)}} = ${tn(r.t, 4)}\ \mathrm{s}`],
            note: `${l.soil === 'clay' ? '粘性土' : '砂質土'}の推定の式。N 値 ${l.N}・厚さ ${l.H} m は仮の柱状図の値。PS 検層で測った値があれば、それを使う。`,
          };
          return (
            <g key={l.name}>
              <rect x={cx0} y={top + ky * a} width={cw} height={ky * l.H} fill={colors[l.name]} stroke="#a8977c" />
              <text x={cx0 + cw / 2} y={ym + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.ink}>
                {l.H >= 2 ? l.name : ''}
              </text>
              <text x={cx0 + cw + 8} y={ym - 2} fontSize={10.5} fill={C.dim}>
                <I id="s_Ni">N</I> = {l.N}・{l.H} m
              </text>
              <Val how={dV} x={cx0 + cw + 8} y={ym + 12} fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
                <Is id="s_Vsi" m="V" s="s" />= {t0(r.Vs)} m/s
              </Val>
            </g>
          );
        })}
        <rect x={cx0} y={Ytot} width={cw} height={14} fill="#94a3b8" />
        <text x={cx0 + cw + 8} y={Ytot + 11} fontSize={10.5} fill={C.dim}>
          工学的な基盤(Vs 300 m/s 程度以上)
        </text>
        <DragX svg={svg} axis="y" hit={{ x: cx0 + cw / 2 - 22, y: clayBottom - 22, w: 44, h: 44 }} onX={(py) => setTo((py - top) / ky - 3)} onStep={(dd) => setTo(Hc - dd)} label="粘土の層の厚さ" valueText={`${Hc} m`}>
          <Grip x={cx0 + cw / 2} y={clayBottom} color={VIOLET} r={9} dir="y" />
        </DragX>
        <text x={cx0 - 4} y={top + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
          0
        </text>
        <text x={cx0 - 4} y={Ytot + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
          {z}
        </text>
        <text x={cx0 - 4} y={Ytot + 16} textAnchor="end" fontSize={9.5} fill={C.dim}>
          m
        </text>
        {/* TG の軸 */}
        {[
          ['I 種', 0, 0.2],
          ['II 種', 0.2, 0.6],
          ['III 種', 0.6, 1],
        ].map(([nm, a, b]) => {
          const on = s.cls === String(nm).replace(' ', '');
          return (
            <g key={String(nm)}>
              <rect x={TX(Number(a))} y={150} width={TX(Number(b)) - TX(Number(a))} height={16} fill={on ? VIOLET : '#e2e8f0'} fillOpacity={on ? 0.4 : 1} stroke="#fff" />
              <text x={(TX(Number(a)) + TX(Number(b))) / 2} y={162} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={C.ink}>
                {nm}
              </text>
            </g>
          );
        })}
        {[0, 0.2, 0.6, 1].map((t) => (
          <text key={t} x={TX(t)} y={180} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {t}
          </text>
        ))}
        <text x={tx1} y={194} textAnchor="end" fontSize={10} fill={C.dim}>
          秒(1 以上は右端)
        </text>
        <path d={`M${TX(s.TG)},146L${TX(s.TG) - 6},136L${TX(s.TG) + 6},136Z`} fill={VIOLET} />
        <Val how={dTG} x={Math.min(Math.max(TX(s.TG), 330), 420)} y={128} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={VIOLET} style={halo}>
          <Is id="s_TG" m="T" s="G" />= {tn(s.TG, 3)} s → {s.cls}
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`T_G = 4 \sum \frac{H_i}{V_{si}} = ${tn(s.TG, 3)}\ \mathrm{s}\ \ (\text{${s.cls}})`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>左は仮の柱状図。層ごとに、N 値からせん断波の速さ Vs を推定し、厚さ ÷ Vs(波が層を渡る時間)を足して 4 倍したのが TG。</>,
          <>軟らかい粘土の層(Vs が小さい)が厚いほど TG が大きく、地盤種別は I → II → III 種と変わる。種別が変わると、設計の地震動(設計水平震度)が変わる。</>,
          <>計算書では、地盤種別を決めた柱状図・層の区切り・N 値(または測った Vs)と、基盤の深さを確かめる。液状化する層があれば、その影響も考える(A1-5)。</>,
        ]}
      />
    </Fig>
  );
}
