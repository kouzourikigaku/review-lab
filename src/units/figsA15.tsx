import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, DRAG_SVG, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { OVER_GEO } from '../ui/symbols.ts';
import { FitTex } from '../ui/Tex.tsx';
import { Arrow } from './figsA11.tsx';
import {
  BORING,
  CLAY,
  CONSOL,
  E0_PER_N,
  GSAT,
  GT,
  GW,
  LIQ,
  PILE_D,
  PILE_LAYERS,
  SAND,
  SAND_CLAY,
  SLOPE,
  bearing,
  consolidation,
  crr,
  csr,
  effStress,
  infiniteSlope,
  meanN,
  pileCapacity,
  slipSurface,
  voidRatio,
} from './geo.ts';
import type { SoilKind } from './geo.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const WATER = '#0b6fc2';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
/** 図の中の数(小数 d 桁まで、末尾の 0 は省く) */
const tn = (v: number, d = 1) => String(Number(v.toFixed(d)));
/** 3桁ごとに , を入れる(画面の文字) */
const cm = (v: number, d = 0) => Number(v.toFixed(d)).toLocaleString('en-US');
/** 3桁ごとに {,} を入れる(式の中) */
const tc = (v: number, d = 0) => cm(v, d).replace(/,/g, '{,}');
/** 縦に動かす図: 図の上ではページを縦にスクロールさせない */
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
/** 与えた値の求め方 */
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const deg = (d: number) => (d * Math.PI) / 180;

/** 土の色 */
const SOILC: Record<SoilKind | 'moist' | 'sat', string> = {
  moist: '#efe6d6',
  sat: '#dfe3e3',
  fill: '#e4ddd0',
  sand: '#f3e7c4',
  clay: '#cdbfa6',
  gravel: '#d8c9a8',
};

/** 地下水面の印(▽) */
function WaterMark({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 6},${y - 9}L${x + 6},${y - 9}L${x},${y - 1}Z`} fill="none" stroke={WATER} strokeWidth={1.5} />;
}

/** 図の読み方 */
function HowToRead({ items }: { items: React.ReactNode[] }) {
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
/** 図5-1: 有効応力(地下水位をつかんで上下に動かす) */
export function EffStressFig() {
  const [zw, setZw] = useState(2);
  const svg = useRef<SVGSVGElement>(null);
  const top = 60;
  const k = 30; // 1 m あたりの px
  const Y = (z: number) => top + k * z;
  const x0 = 172;
  const kx = 1.88; // 1 kPa あたりの px
  const X = (s: number) => x0 + kx * s;
  const ZP = 6;
  const ZB = 8;
  const e = effStress(ZP, zw);
  const zs = [0, ...(zw > 0 && zw < ZB ? [zw] : []), ZB];
  const line = (f: (z: number) => number, zz = zs) => zz.map((z, i) => `${i ? 'L' : 'M'}${X(f(z)).toFixed(1)},${Y(z).toFixed(1)}`).join('');
  const fsv = (z: number) => effStress(z, zw).sv;
  const fs = (z: number) => effStress(z, zw).s;
  const uArea = `${line(fs)}${[...zs].reverse().map((z) => `L${X(fsv(z)).toFixed(1)},${Y(z).toFixed(1)}`).join('')}Z`;
  const setTo = (v: number) => setZw(Math.min(ZB, Math.max(0, Math.round(v * 2) / 2)));
  const dZw = given(`地下水位 GL−${tn(zw)} m`, String.raw`z_w = ${tn(zw)}\ \text{m}\ \ (\text{つかんで動かした値})`, '地表から地下水面までの深さ。季節・雨・工事で上下するので、設計では「どの水位を使うか」の根拠を確かめる。');
  const dGt = given(`湿潤単位体積重量 γt = ${GT} kN/m³`, String.raw`\gamma_t = ${GT}\ \text{kN/m}^3\ \ (\text{与えた値})`, '地下水位より上の土の重さ(例題と同じ例の値)。');
  const dGsat = given(`飽和単位体積重量 γsat = ${GSAT} kN/m³`, String.raw`\gamma_{sat} = ${GSAT}\ \text{kN/m}^3\ \ (\text{与えた値})`, '地下水位より下の土の重さ(粒の間が水で満たされている。例題と同じ例の値)。');
  const dSv: Derivation = {
    title: `GL−${ZP} m の全応力 σv = ${tn(e.sv)} kPa`,
    lines:
      zw >= ZP
        ? [String.raw`\sigma_v = \gamma_t z = ${GT} \times ${ZP} = ${tn(e.sv)}\ \text{kPa}`]
        : [String.raw`\sigma_v = \gamma_t z_w + \gamma_{sat}(z - z_w) = ${GT} \times ${tn(zw)} + ${GSAT} \times ${tn(ZP - zw)} = ${tn(e.sv)}\ \text{kPa}`],
    note: zw >= ZP ? '地下水位が GL−6 m より深いので、上に載っているのは湿った土だけ。' : `上に載っている土の重さの合計。地下水位より上の ${tn(zw)} m は γt、下の ${tn(ZP - zw)} m は γsat で数える(水の重さも含む)。`,
  };
  const dU: Derivation = {
    title: `GL−${ZP} m の間隙水圧 u = ${tn(e.u)} kPa`,
    lines: zw >= ZP ? [String.raw`u = 0\ \ (\text{地下水位より上})`] : [String.raw`u = \gamma_w (z - z_w) = ${GW} \times ${tn(ZP - zw)} = ${tn(e.u)}\ \text{kPa}`],
    note: '水が流れていないとき、間隙水圧は地下水面からの深さに比例する静水圧。',
  };
  const dS: Derivation = {
    title: `GL−${ZP} m の有効応力 σ'v = ${tn(e.s)} kPa`,
    lines: [String.raw`\sigma'_v = \sigma_v - u = ${tn(e.sv)} - ${tn(e.u)} = ${tn(e.s)}\ \text{kPa}`],
    note: '土の粒どうしが押し合う応力。土の強さ(ずれにくさ)と縮み方は、この値で決まる。地下水位より下では、深さ 1 m ごとに γ\' = γsat − γw = 9.2 kN/m³ ずつしか増えない。',
  };
  return (
    <Fig
      n="5-1"
      title="有効応力: 地下水位が上がると、土の粒どうしが押し合う力が減る"
      caption={`地表から GL−${ZB} m まで同じ土とした(γt = ${GT}、γsat = ${GSAT} kN/m³、γw = ${GW} kN/m³)。水は流れていない(静水圧)。GL−6 m は、単元の例題と同じ深さ。`}
    >
      <p className="text-[13px] text-ink-dim">左の地下水面(○)をつかんで上下に動かす。点線の下線の数値と記号は、押すと求め方・説明が出る。</p>
      <svg ref={svg} viewBox="0 0 480 344" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="地下水位と、深さごとの全応力・間隙水圧・有効応力">
        {/* 凡例 */}
        <line x1={x0} y1={20} x2={x0 + 18} y2={20} stroke={NAVY} strokeWidth={2.5} />
        <text x={x0 + 22} y={24} fontSize={12} fill={NAVY}>
          全応力 <SymT id="s_sigvT">σv</SymT>
        </text>
        <line x1={x0 + 104} y1={20} x2={x0 + 122} y2={20} stroke={C.orange} strokeWidth={2.5} />
        <text x={x0 + 126} y={24} fontSize={12} fill={C.orange}>
          有効応力 <SymT id="s_sigvE">σ'v</SymT>
        </text>
        <rect x={x0 + 220} y={14} width={16} height={11} fill={WATER} fillOpacity={0.18} stroke={WATER} strokeWidth={1} />
        <text x={x0 + 240} y={24} fontSize={12} fill={WATER}>
          水圧 <SymT id="s_uw">u</SymT>
        </text>
        {/* 土の柱 */}
        <text x={30} y={46} fontSize={12.5} fontWeight={700} fill={C.ink}>
          地盤
        </text>
        <rect x={30} y={Y(0)} width={90} height={k * Math.min(zw, ZB)} fill={SOILC.moist} />
        {zw < ZB && <rect x={30} y={Y(zw)} width={90} height={k * (ZB - zw)} fill={SOILC.sat} />}
        {zw < ZB &&
          Array.from({ length: Math.floor((ZB - zw) * 2) }, (_, i) => (
            <line key={i} x1={36} y1={Y(zw) + 10 + i * 15} x2={52} y2={Y(zw) + 10 + i * 15} stroke={WATER} strokeOpacity={0.35} />
          ))}
        <rect x={30} y={Y(0)} width={90} height={k * ZB} fill="none" stroke={GRAY} />
        <line x1={20} y1={Y(0)} x2={130} y2={Y(0)} stroke="#8a7a5c" strokeWidth={2} />
        {[0, 2, 4, 6, 8].map((z) => (
          <text key={z} x={26} y={Y(z) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
            {z}
          </text>
        ))}
        <text x={26} y={Y(ZB) + 18} textAnchor="end" fontSize={10.5} fill={C.dim}>
          GL−m
        </text>
        {/* GL−6 m の印 */}
        <rect x={68} y={Y(ZP) - 6} width={12} height={12} fill="#fff" stroke={C.ink} strokeWidth={1.3} />
        <line x1={80} y1={Y(ZP)} x2={X(e.sv)} y2={Y(ZP)} stroke={C.violet} strokeDasharray="3 3" />
        {/* グラフ */}
        <line x1={x0} y1={Y(0)} x2={X(152)} y2={Y(0)} stroke={C.axis} />
        <line x1={x0} y1={Y(0)} x2={x0} y2={Y(ZB)} stroke={C.axis} />
        {[0, 50, 100, 150].map((v) => (
          <text key={v} x={X(v)} y={Y(0) - 6} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={X(150) + 6} y={Y(0) + 14} textAnchor="end" fontSize={10.5} fill={C.dim}>
          kPa
        </text>
        <path d={uArea} fill={WATER} fillOpacity={0.16} />
        <path d={line(fsv)} fill="none" stroke={NAVY} strokeWidth={2.5} />
        <path d={line(fs)} fill="none" stroke={C.orange} strokeWidth={2.5} />
        <circle cx={X(e.sv)} cy={Y(ZP)} r={4} fill={NAVY} />
        <circle cx={X(e.s)} cy={Y(ZP)} r={4} fill={C.orange} />
        {/* 地下水面(つかむ) */}
        <line x1={20} y1={Y(zw)} x2={X(152)} y2={Y(zw)} stroke={WATER} strokeWidth={1.2} strokeDasharray="5 4" />
        <DragX svg={svg} axis="y" hit={{ x: 26, y: Y(zw) - 22, w: 112, h: 44 }} onX={(py) => setTo((py - top) / k)} onStep={(dd) => setTo(zw - dd * 0.5)} label="地下水位" valueText={`GL−${tn(zw)} m`}>
          <line x1={30} y1={Y(zw)} x2={120} y2={Y(zw)} stroke={WATER} strokeWidth={2.5} />
          <Grip x={120} y={Y(zw)} color={WATER} r={10} dir="y" />
        </DragX>
        <WaterMark x={46} y={Y(zw)} />
        <Val how={dZw} x={144} y={Y(zw) + (zw < 1 ? 16 : -6)} fontSize={12} fontWeight={700} fill={WATER} style={halo}>
          地下水位 {zw === 0 ? '地表' : `GL−${tn(zw)} m`}
        </Val>
        {zw >= 1 && (
          <Val how={dGt} x={75} y={Y(zw / 2) + 4} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink} style={halo}>
            <SymT id="s_gt">γt</SymT> = {GT}
          </Val>
        )}
        {zw <= 7 && (
          <Val how={dGsat} x={75} y={Y((zw + ZB) / 2) + (ZB - zw >= 3 && zw + (ZB - zw) / 2 > ZP - 0.7 && zw + (ZB - zw) / 2 < ZP + 0.7 ? -16 : 4)} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink} style={halo}>
            <SymT id="s_gsat">γsat</SymT> = {GSAT}
          </Val>
        )}
        {/* GL−6 m の値 */}
        <text x={30} y={Y(ZB) + 34} fontSize={12.5} fontWeight={700} fill={C.violet}>
          GL−{ZP} m(□)で:
        </text>
        <Val how={dSv} x={146} y={Y(ZB) + 34} fontSize={13} fontWeight={700} fill={NAVY}>
          <SymT id="s_sigvT">σv</SymT> = {tn(e.sv)}
        </Val>
        <Val how={dU} x={250} y={Y(ZB) + 34} fontSize={13} fontWeight={700} fill={WATER}>
          <SymT id="s_uw">u</SymT> = {tn(e.u)}
        </Val>
        <Val how={dS} x={346} y={Y(ZB) + 34} fontSize={13} fontWeight={700} fill={C.orange}>
          <SymT id="s_sigvE">σ'v</SymT> = {tn(e.s)}
        </Val>
      </svg>
      <div className="mt-1.5 space-y-0.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{dSv.lines[0]}</FitTex>
        <FitTex>{dU.lines[0]}</FitTex>
        <FitTex>{dS.lines[0]}</FitTex>
      </div>
      <HowToRead
        items={[
          <>左の柱は地盤を縦に切った断面。灰色がかった所が地下水位より下(粒の間が水で満たされた土)。</>,
          <>
            右のグラフは、深さごとの応力。紺の線が上に載る土と水の重さ(全応力 <SymB id="s_sigvT">σv</SymB>)、橙の線が粒どうしが押し合う分(有効応力 <SymB id="s_sigvE">σ'v</SymB>)。二つの線の間の青い部分が、水が受け持つ分(間隙水圧 <SymB id="s_uw">u</SymB>)。
          </>,
          <>地下水位を上げると、紺の線はほとんど動かない(γt が γsat に変わる分だけ増える)のに、橙の線は大きく左へ動く。土が弱くなるのは、この橙の線が減るから。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図5-2: 柱状図と、設計の地層モデル(層の境界をつかんで上下に動かす) */
export function BoringFig() {
  const [b, setB] = useState(SAND_CLAY);
  const svg = useRef<SVGSVGElement>(null);
  const top = 46;
  const k = 21;
  const Y = (z: number) => top + k * z;
  const ZB = 14.5;
  const nx0 = 116;
  const kN = 3.5;
  const NX = (n: number) => nx0 + kN * n;
  const mx0 = 352;
  const mx1 = 472;
  const setTo = (v: number) => setB(Math.min(12.5, Math.max(3.5, Math.round(v - 0.5) + 0.5)));
  const soilSeg: [number, number, SoilKind][] = [
    [0, 2.5, 'fill'],
    [2.5, SAND_CLAY, 'sand'],
    [SAND_CLAY, 12.5, 'clay'],
    [12.5, ZB, 'gravel'],
  ];
  const model: { t: number; bt: number; name: string; kind: SoilKind }[] = [
    { t: 0, bt: 2.5, name: '埋土', kind: 'fill' },
    { t: 2.5, bt: b, name: '砂', kind: 'sand' },
    { t: b, bt: 12.5, name: '粘土', kind: 'clay' },
    { t: 12.5, bt: ZB, name: '砂礫', kind: 'gravel' },
  ];
  const ok = b === SAND_CLAY;
  const sandM = meanN(2.5, b);
  const clayM = meanN(b, 12.5);
  const E0 = E0_PER_N * sandM.mean;
  const dN = (n: number, z: number): Derivation =>
    given(`GL−${z} m の N 値 = ${n}`, String.raw`N = ${n}\ \ (\text{柱状図の値。与えた値})`, `標準貫入試験で、サンプラーを 30 cm 打ち込むのに要した回数。説明用の仮の柱状図の値。${z === 6 ? '砂の層の中で、ここだけ小さい(ゆるい部分か、細かい粒の多い薄い層)。' : ''}`);
  const dMean = (m: ReturnType<typeof meanN>, name: string, t: number, bt: number): Derivation => ({
    title: `${name}の層(GL−${t}〜−${bt} m)の N 値の平均 N̄ = ${tn(m.mean)}`,
    lines: [String.raw`\bar{N} = \frac{${m.pts.map((p) => p.N).join(' + ')}}{${m.pts.length}} = \frac{${m.sum}}{${m.pts.length}} = ${tn(m.mean, 2)}`],
    note: `設計の層の中にある N 値(深さ 1 m ごと)を平均した。${name === '砂' || name === '粘土' ? (ok ? '層の境界は、柱状図の土質の境界(GL−8.5 m)に合わせてある。' : '層の境界が柱状図の土質の境界(GL−8.5 m)とずれているので、別の土の N 値が混ざっている。') : ''}`,
  });
  const dE0: Derivation = {
    title: `砂の層の変形係数の目安 E0 = ${cm(E0)} kN/m²`,
    lines: [String.raw`E_0 = ${E0_PER_N}\,\bar{N} = ${E0_PER_N} \times ${tn(sandM.mean, 2)} = ${tc(E0)}\ \text{kN/m}^2`],
    note: 'N 値から変形係数を換算する目安の式で、国内の設計で広く使われる(道路橋示方書の解説などに載っている形。適用する条件と係数は、使う基準の版で確かめる)。N 値と変形係数の関係はばらつきが大きく、変形が大事な構造では、孔内水平載荷試験などで直接測る。',
  };
  return (
    <Fig
      n="5-2"
      title="柱状図から、設計の地層モデルを作る"
      caption="説明用の仮の柱状図(深さ 1 m ごとの N 値)。N 値の横軸は 50 まで。設計の層の境界は、N 値の測点の間(0.5 m 刻み)で動かせる。"
    >
      <p className="text-[13px] text-ink-dim">右の「設計の地層」の、砂と粘土の境界(○)をつかんで上下に動かす。数値は押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 384" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="柱状図・N 値と、設計の地層モデル">
        <text x={22} y={22} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ① 柱状図
        </text>
        <text x={nx0} y={22} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ② <SymT id="s_Nspt">N</SymT> 値
        </text>
        <text x={mx0} y={22} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ③ 設計の地層
        </text>
        {/* 柱状図 */}
        {soilSeg.map(([t, bt, kd]) => (
          <g key={t}>
            <rect x={22} y={Y(t)} width={52} height={k * (bt - t)} fill={SOILC[kd]} stroke={GRAY} strokeWidth={0.8} />
            <text x={48} y={(Y(t) + Y(bt)) / 2 + 4} textAnchor="middle" fontSize={11.5} fill={C.ink}>
              {kd === 'fill' ? '埋土' : kd === 'sand' ? '砂' : kd === 'clay' ? '粘土' : '砂礫'}
            </text>
          </g>
        ))}
        {[0, 5, 10, 14].map((z) => (
          <text key={z} x={18} y={Y(z) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {z}
          </text>
        ))}
        <text x={78} y={Y(ZB) + 16} textAnchor="end" fontSize={10.5} fill={C.dim}>
          GL−m
        </text>
        <line x1={74} y1={Y(SAND_CLAY)} x2={NX(50)} y2={Y(SAND_CLAY)} stroke={C.ink} strokeWidth={0.8} strokeOpacity={0.5} />
        {/* N 値 */}
        <line x1={nx0} y1={Y(0)} x2={NX(50)} y2={Y(0)} stroke={C.axis} />
        <line x1={nx0} y1={Y(0)} x2={nx0} y2={Y(ZB)} stroke={C.axis} />
        {[0, 10, 30, 50].map((n) => (
          <g key={n}>
            <line x1={NX(n)} y1={Y(0)} x2={NX(n)} y2={Y(ZB)} stroke={C.grid} strokeWidth={0.8} />
            <text x={NX(n)} y={Y(0) - 5} textAnchor="middle" fontSize={10} fill={C.dim}>
              {n}
            </text>
          </g>
        ))}
        <path d={BORING.map((p, i) => `${i ? 'L' : 'M'}${NX(p.N)},${Y(p.z)}`).join('')} fill="none" stroke={NAVY} strokeWidth={1.4} />
        {BORING.map((p) => {
          const weak = p.z === 6;
          return (
            <g key={p.z}>
              <circle cx={NX(p.N)} cy={Y(p.z)} r={3.5} fill={weak ? C.red : NAVY} />
              <Val how={dN(p.N, p.z)} x={NX(p.N) + 7} y={Y(p.z) + 4} fontSize={11} fontWeight={700} fill={weak ? C.red : NAVY}>
                {p.N}
              </Val>
            </g>
          );
        })}
        {/* 設計の地層 */}
        {model.map((m) => {
          const mean = meanN(m.t, m.bt);
          const h = k * (m.bt - m.t);
          return (
            <g key={m.name}>
              <rect x={mx0} y={Y(m.t)} width={mx1 - mx0} height={h} fill={SOILC[m.kind]} stroke={GRAY} strokeWidth={0.8} />
              {h > 12 && (
                <Val how={dMean(mean, m.name, m.t, m.bt)} x={(mx0 + mx1) / 2} y={(Y(m.t) + Y(m.bt)) / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink} style={halo}>
                  {m.name} <SymT id="s_Nbar">N̄</SymT> = {tn(mean.mean)}
                </Val>
              )}
            </g>
          );
        })}
        <line x1={nx0} y1={Y(b)} x2={mx1} y2={Y(b)} stroke={C.violet} strokeWidth={1.6} strokeDasharray="6 4" />
        <DragX svg={svg} axis="y" hit={{ x: 300, y: Y(b) - 22, w: 50, h: 44 }} onX={(py) => setTo((py - top) / k)} onStep={(dd) => setTo(b - dd)} label="設計の砂と粘土の境界" valueText={`GL−${tn(b)} m`}>
          <Grip x={326} y={Y(b)} color={C.violet} r={10} dir="y" />
        </DragX>
        {!ok && (
          <text x={mx1} y={Y(b) + (b < SAND_CLAY ? 14 : -6)} textAnchor="end" fontSize={11} fontWeight={700} fill={C.red} style={halo}>
            土質の境界とずれている
          </text>
        )}
      </svg>
      <p className={`mt-1 rounded-lg px-3 py-2 text-[14px] leading-relaxed ${ok ? 'bg-studio-800' : 'bg-rose-50'}`}>
        {ok ? (
          <b>境界が柱状図の土質の境界(GL−8.5 m)と合っている。それでも砂の層の平均は、GL−6 m の小さい N 値(赤)をならしている。</b>
        ) : b > SAND_CLAY ? (
          <b>境界を下げすぎ: 粘土の小さい N 値が砂の層の平均に混ざって砂が弱く、粘土の層は薄く見える。沈下を受け持つ粘土の厚さを少なく見積もる。</b>
        ) : (
          <b>境界を上げすぎ: 砂の一部が粘土の層に入り、粘土の層の平均が大きく(強く)見える。N 値の折れ目ではなく、土質の記載で区切る。</b>
        )}
      </p>
      <p className="mt-1.5 text-[14px]">
        砂の層の変形係数の目安: <ValB how={dE0}>E0 = {cm(E0)} kN/m²</ValB>(平均 <SymB id="s_Nbar">N̄</SymB> = {tn(sandM.mean)} から換算)。粘土の層の平均は <ValB how={dMean(clayM, '粘土', b, 12.5)}>N̄ = {tn(clayM.mean)}</ValB>。
      </p>
      <HowToRead
        items={[
          <>① 柱状図: ボーリングで掘った土を、深さごとに見て記録したもの(土質の名前)。</>,
          <>② 同じ孔で 1 m ごとに測った N 値。赤い点は、砂の層の中で 1 か所だけ小さい値。</>,
          <>③ 設計の計算に使うために、地盤を 4 枚の層に分けたもの。層ごとに N 値を平均して、定数を決める。紫の点線が、動かせる砂と粘土の境界。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図5-3: 帯状の基礎の支持力(基礎の右の端をつかんで、幅を変える) */
export function BearingFig() {
  const [B, setBw] = useState(2);
  const [kind, setKind] = useState<'sand' | 'clay'>('sand');
  const svg = useRef<SVGSVGElement>(null);
  const gr = kind === 'sand' ? SAND : CLAY;
  const r = bearing(gr, B);
  const s = 16; // 1 m あたりの px
  const cx = 240;
  const gy = 150; // 地表
  const by = gy + s; // 基礎の底(根入れ 1 m)
  const b = B / 2;
  const pts = slipSurface(gr.phi, B);
  const P = ([x, y]: [number, number], side: 1 | -1) => `${(cx + side * s * (b + x)).toFixed(1)},${(by - s * y).toFixed(1)}`;
  const right = pts.map((p) => P(p, 1));
  const left = pts.map((p) => P(p, -1)).reverse();
  const poly = `M${left.join('L')}L${right.join('L')}Z`;
  const fr = pts[pts.length - 1];
  const setTo = (v: number) => setBw(Math.min(3, Math.max(1, Math.round(v * 10) / 10)));
  const kQ = 0.04; // 1 kN あたりの px
  const qLen = r.Qu * kQ;
  const dB = given(`基礎の幅 B = ${tn(B)} m`, String.raw`B = ${tn(B)}\ \text{m}\ \ (\text{つかんで動かした値})`, '奥行き方向に長い帯状の基礎の幅。');
  const factors =
    gr.phi === 0
      ? [String.raw`N_c = \pi + 2 = ${tn(r.Nc, 2)},\quad N_q = 1,\quad N_\gamma = 0\ \ (\varphi = 0)`]
      : [
          String.raw`N_q = \exp(\pi\tan\varphi)\tan^2\!\left(45^\circ + \frac{\varphi}{2}\right) = ${tn(r.Nq, 2)}`,
          String.raw`N_c = \frac{N_q - 1}{\tan\varphi} = ${tn(r.Nc, 2)},\quad N_\gamma = 2(N_q + 1)\tan\varphi = ${tn(r.Ng, 2)}`,
        ];
  const dQu: Derivation = {
    title: `極限支持力度 qu = ${tn(r.qu)} kPa`,
    lines: [
      ...factors,
      String.raw`q_u = c N_c + q N_q + \frac{1}{2}\gamma B N_\gamma`,
      String.raw`= ${tn(r.tc)} + ${tn(r.tq)} + ${tn(r.tg)} = ${tn(r.qu)}\ \text{kPa}`,
    ],
    note: `テルツァギの支持力の式の形(帯状の基礎、鉛直で中心にかかる荷重、地下水は深い)。${gr.name}: φ = ${gr.phi}°、c = ${gr.c} kPa、γ = ${gr.g} kN/m³(例の値)。Nc・Nq はプラントルとライスナーの式、Nγ はヴェシックの式(Nγ は提案者で値に幅がある)。基準では、基礎の形・荷重の傾き・偏心・根入れの効果の係数を掛け、安全率で割って使う。`,
  };
  const dTc: Derivation = { title: `粘着力の項 c Nc = ${tn(r.tc)} kPa`, lines: [String.raw`c N_c = ${gr.c} \times ${tn(r.Nc, 2)} = ${tn(r.tc)}\ \text{kPa}`], note: gr.c === 0 ? '砂は粘着力がない(c = 0)ので、この項は 0。' : 'すべり面に沿って粘着力が抵抗する分。' };
  const dTq: Derivation = { title: `根入れの項 q Nq = ${tn(r.tq)} kPa`, lines: [String.raw`q = \gamma D_f = ${gr.g} \times 1 = ${tn(r.q)}\ \text{kPa}`, String.raw`q N_q = ${tn(r.q)} \times ${tn(r.Nq, 2)} = ${tn(r.tq)}\ \text{kPa}`], note: '基礎の底より上の土(根入れ 1 m)の重さが、すべり面の外側を押さえる分。その土のずれにくさは数えない(安全側)。' };
  const dTg: Derivation = { title: `幅の項 ½γB Nγ = ${tn(r.tg)} kPa`, lines: [String.raw`\frac{1}{2}\gamma B N_\gamma = \frac{1}{2} \times ${gr.g} \times ${tn(B)} \times ${tn(r.Ng, 2)} = ${tn(r.tg)}\ \text{kPa}`], note: gr.phi === 0 ? 'φ = 0 では Nγ = 0 なので、基礎の幅を広げても 1 m² あたりの支持力は増えない。' : '基礎の下の土の重さが、すべり面の摩擦を増やす分。幅に比例する(幅が広いほどすべり面が大きく深い)。' };
  const dQ: Derivation = { title: `極限支持力 Qu = ${cm(r.Qu)} kN/m`, lines: [String.raw`Q_u = q_u B = ${tn(r.qu)} \times ${tn(B)} = ${tc(r.Qu)}\ \text{kN/m}`], note: '奥行き 1 m あたり、基礎全体で支えられる力。図の紺の矢印の長さはこれに比例する。' };
  return (
    <Fig
      n="5-3"
      title="支持力: 基礎の下の土が、すべり面に沿って押しのけられる"
      caption="帯状の基礎(奥行き方向に長い)、根入れ Df = 1 m、地下水は深い。すべり面はプラントルの形(基礎の下のくさび → 対数らせん → 受働のくさび)で、縦横とも同じ縮尺。土の値は例の値で、安全率は掛けていない。"
    >
      <Seg
        value={kind}
        options={[
          ['sand', '砂(φ = 30°、c = 0)'],
          ['clay', '粘土(φ = 0、c = 40 kPa)'],
        ]}
        onChange={setKind}
      />
      <p className="mt-1 text-[13px] text-ink-dim">基礎の右の端(○)をつかんで左右に動かすと、基礎の幅が変わる。数値は押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 320" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="帯状の基礎と、支持力のすべり面">
        {/* 地盤 */}
        <rect x={8} y={gy} width={464} height={by - gy} fill="#f4eee2" />
        <rect x={8} y={by} width={464} height={262 - by} fill={kind === 'sand' ? SOILC.sand : SOILC.clay} />
        <line x1={8} y1={gy} x2={472} y2={gy} stroke="#8a7a5c" strokeWidth={2} />
        <line x1={8} y1={by} x2={472} y2={by} stroke={C.dim} strokeDasharray="2 3" strokeOpacity={0.6} />
        <text x={12} y={gy + 12} fontSize={10.5} fill={C.dim}>
          根入れの土(重さ <SymT id="s_q">q</SymT> だけ数える)
        </text>
        {/* すべる土 */}
        <path d={poly} fill={C.red} fillOpacity={0.12} stroke={C.red} strokeWidth={2} strokeDasharray="6 4" />
        {/* 基礎の下のくさび(基礎と一緒に沈む) */}
        <path d={`M${cx - s * b},${by}L${right[0]}L${cx + s * b},${by}`} fill={C.red} fillOpacity={0.12} stroke={C.red} strokeWidth={1.2} strokeDasharray="3 3" />
        <text x={cx + s * (b + fr[0]) + (cx + s * (b + fr[0]) > 360 ? -4 : 4)} y={by + 16} textAnchor={cx + s * (b + fr[0]) > 360 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          すべり面
        </text>
        {/* 基礎 */}
        <rect x={cx - s * b} y={gy - 20} width={s * B} height={by - gy + 20} fill="#cbd5e3" stroke={C.ink} strokeWidth={1.5} />
        {qLen > 1 && <Arrow x1={cx} y1={gy - 20 - qLen} x2={cx} y2={gy - 20} color={NAVY} w={3} />}
        <Val how={dQ} x={cx + 10} y={gy - 26 - Math.min(qLen, 90) / 2} fontSize={13} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_Qu">Qu</SymT> = {cm(r.Qu)} kN/m
        </Val>
        <Val how={dB} x={cx - s * b - 8} y={gy - 6} textAnchor="end" fontSize={12.5} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_Bf">B</SymT> = {tn(B)} m
        </Val>
        <DragX svg={svg} hit={{ x: cx + s * b - 22, y: gy - 30, w: 44, h: 44 }} onX={(px) => setTo((2 * (px - cx)) / s)} onStep={(dd) => setTo(B + dd * 0.1)} label="基礎の幅" valueText={`${tn(B)} m`}>
          <Grip x={cx + s * b} y={gy - 8} color={C.violet} r={10} />
        </DragX>
        {/* 値 */}
        <Val how={dQu} x={20} y={286} fontSize={14.5} fontWeight={700} fill={C.ink}>
          極限支持力度 <SymT id="s_qu">qu</SymT> = {tn(r.qu, 0)} kPa
        </Val>
        <text x={20} y={310} fontSize={12} fill={C.dim}>
          =
        </text>
        <Val how={dTc} x={34} y={310} fontSize={12.5} fontWeight={700} fill={C.dim}>
          <SymT id="s_coh">c</SymT>
          <SymT id="s_Nc">Nc</SymT> {tn(r.tc, 0)}
        </Val>
        <Val how={dTq} x={128} y={310} fontSize={12.5} fontWeight={700} fill={C.dim}>
          + <SymT id="s_q">q</SymT>
          <SymT id="s_Nq">Nq</SymT> {tn(r.tq, 0)}
        </Val>
        <Val how={dTg} x={230} y={310} fontSize={12.5} fontWeight={700} fill={C.dim}>
          + ½<SymT id="s_gs">γ</SymT>
          <SymT id="s_Bf">B</SymT>
          <SymT id="s_Ng">Nγ</SymT> {tn(r.tg, 0)}
        </Val>
      </svg>
      <p className="mt-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed">
        <b>
          {kind === 'sand'
            ? '砂: 幅を広げると、すべり面が大きく深くなり、1 m² あたりの支持力 qu も増える(幅の項)。'
            : '粘土(φ = 0): すべり面は円弧。幅を広げても 1 m² あたりの支持力 qu は変わらない。基礎全体の力 Qu は、幅に比例して増えるだけ。'}
        </b>
      </p>
      <HowToRead
        items={[
          <>地盤を、基礎の幅の方向に縦に切った断面。灰色の四角が基礎(上から構造物の重さを受ける)。紺の矢印は、基礎が支えられる力の上限 Qu(長さは力に比例)。</>,
          <>赤の点線で囲んだ土が、壊れるときに動く土。基礎の真下のくさびが沈み、両側の土を斜め上へ押しのける。</>,
          <>基礎の底より上の土(薄い色)は、重さ q として押さえる働きだけを数える。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図5-4: 粘土の圧密沈下(e–log p のグラフの点をつかんで、増える応力を変える) */
export function ConsolFig() {
  const [dp, setDp] = useState(60);
  const [oc, setOc] = useState(true);
  const svg = useRef<SVGSVGElement>(null);
  const pc = oc ? 80 : CONSOL.p0;
  const r = consolidation(dp, pc);
  // ① 地盤
  const ks = 20; // 1 m あたりの px(沈下も同じ縮尺)
  const sPx = r.S * ks;
  const g0 = 132; // 地表(沈下前)
  const ct = g0 + 20; // 粘土の上面(沈下前)
  const cb = ct + CONSOL.H * ks; // 粘土の下面(動かない)
  const kA = 0.4; // 1 kPa あたりの px(上からの応力の矢印)
  // ② e–log p
  const gx0 = 226;
  const gx1 = 462;
  const pmin = 25;
  const LX = (p: number) => gx0 + (Math.log10(p / pmin) / 1) * (gx1 - gx0);
  const gy0 = 46;
  const gy1 = 226;
  const emin = 0.85;
  const emax = 1.25;
  const EY = (e: number) => gy0 + ((emax - e) / (emax - emin)) * (gy1 - gy0);
  const curve = Array.from({ length: 121 }, (_, i) => pmin * 10 ** (i / 120))
    .map((p, i) => `${i ? 'L' : 'M'}${LX(p).toFixed(1)},${EY(voidRatio(p, pc)).toFixed(1)}`)
    .join('');
  const e1 = voidRatio(r.p1, pc);
  const setTo = (p: number) => setDp(Math.min(150, Math.max(0, Math.round((p - CONSOL.p0) / 5) * 5)));
  const dDp = given(`増える応力 Δp = ${dp} kPa`, String.raw`\Delta p = ${dp}\ \text{kPa}\ \ (\text{つかんで動かした値})`, '建物・盛土などで、粘土層の中央に増える鉛直の応力。');
  const dP0 = given(`初めの有効応力 p'0 = ${CONSOL.p0} kPa`, String.raw`p'_0 = ${CONSOL.p0}\ \text{kPa}\ \ (\text{与えた値})`, '粘土層の中央の、いまの鉛直の有効応力(例の値)。');
  const dPc = given(
    `圧密降伏応力 p'c = ${pc} kPa`,
    String.raw`p'_c = ${pc}\ \text{kPa}\ \ (\text{与えた値})`,
    oc ? '圧密試験の e–log p の曲線の折れ点から求めた値の例。p\'0 より大きいので、この粘土は過圧密(過去にもっと大きな応力を受けた)。' : 'p\'0 と同じ(正規圧密)とした場合。過去に今より大きな応力を受けたことがない粘土。',
  );
  const dP1: Derivation = { title: `荷重の後の有効応力 p'1 = ${r.p1} kPa`, lines: [String.raw`p'_1 = p'_0 + \Delta p = ${CONSOL.p0} + ${dp} = ${r.p1}\ \text{kPa}`], note: '水が抜けきった後(圧密が終わった後)の有効応力。' };
  const lines: string[] = [];
  if (r.de1 > 0) lines.push(String.raw`C_s \log\frac{${Math.min(r.p1, pc)}}{${CONSOL.p0}} = ${CONSOL.Cs} \times ${tn(Math.log10(Math.min(r.p1, pc) / CONSOL.p0), 4)} = ${tn(r.de1, 4)}`);
  if (r.de2 > 0) lines.push(String.raw`C_c \log\frac{${r.p1}}{${pc}} = ${CONSOL.Cc} \times ${tn(Math.log10(r.p1 / pc), 4)} = ${tn(r.de2, 4)}`);
  const dDe: Derivation = {
    title: `間隙比の減り Δe = ${tn(r.de, 4)}`,
    lines: [...lines, String.raw`\Delta e = ${tn(r.de, 4)}`],
    note: oc ? `p'c = ${pc} kPa までは膨潤指数 Cs = ${CONSOL.Cs}(ゆるい傾き)、超えた分は圧縮指数 Cc = ${CONSOL.Cc}(急な傾き)で縮む。` : `正規圧密なので、はじめから圧縮指数 Cc = ${CONSOL.Cc} で縮む。`,
  };
  const dS: Derivation = {
    title: `圧密沈下量 S = ${tn(r.S * 1000, 0)} mm`,
    lines: [String.raw`S = \frac{H}{1 + e_0}\,\Delta e = \frac{${CONSOL.H}}{1 + ${CONSOL.e0}} \times ${tn(r.de, 4)} = ${tn(r.S, 3)}\ \text{m}`],
    note: `厚さ H = ${CONSOL.H} m の粘土層を、中央の応力で代表させて 1 層で計算した(e0 = ${CONSOL.e0}、例の値)。粘土は水が抜けにくいので、この沈下は何か月〜何年もかけて進む。`,
  };
  return (
    <Fig
      n="5-4"
      title="圧密沈下: 粘土は、過去に受けた応力を超えると急に縮む"
      caption={`粘土層: 厚さ ${CONSOL.H} m、e0 = ${CONSOL.e0}、Cc = ${CONSOL.Cc}、Cs = ${CONSOL.Cs}、層の中央の p'0 = ${CONSOL.p0} kPa(どれも例の値)。上下の砂の層は縮まないとした。左の図の沈下は、地盤と同じ縮尺。右のグラフの横軸は対数目盛。`}
    >
      <Seg
        value={oc}
        options={[
          [true, '過圧密(p\'c = 80 kPa)'],
          [false, '正規圧密(p\'c = p\'0)'],
        ]}
        onChange={setOc}
      />
      <p className="mt-1 text-[13px] text-ink-dim">右のグラフの点(○)をつかんで左右に動かすと、上から増える応力 Δp が変わる。数値と記号は押すと求め方・説明が出る。</p>
      <svg ref={svg} viewBox="0 0 480 330" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="粘土層の沈下と、間隙比と有効応力の関係">
        <text x={14} y={22} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ① 地盤
        </text>
        <text x={gx0 - 34} y={22} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ② 間隙比 <SymT id="s_evoid">e</SymT> と有効応力
        </text>
        {/* 地盤 */}
        <rect x={14} y={g0 + sPx} width={170} height={ct - g0} fill={SOILC.sand} />
        <rect x={14} y={ct + sPx} width={170} height={cb - ct - sPx} fill={SOILC.clay} />
        <rect x={14} y={cb} width={170} height={20} fill={SOILC.sand} />
        <line x1={14} y1={g0} x2={184} y2={g0} stroke={C.dim} strokeDasharray="3 3" />
        <line x1={14} y1={g0 + sPx} x2={184} y2={g0 + sPx} stroke="#8a7a5c" strokeWidth={2} />
        <text x={99} y={(ct + sPx + cb) / 2 + 4} textAnchor="middle" fontSize={12} fill={C.ink}>
          粘土 <SymT id="s_Hlay">H</SymT> = {CONSOL.H} m
        </text>
        <text x={99} y={(g0 + ct) / 2 + 4 + sPx} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          砂
        </text>
        <text x={99} y={cb + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          砂(縮まない)
        </text>
        {dp > 0 &&
          [34, 66, 99, 132, 164].map((x) => <Arrow key={x} x1={x} y1={g0 + sPx - 8 - dp * kA} x2={x} y2={g0 + sPx - 2} color={NAVY} w={2} />)}
        <Val how={dDp} x={99} y={Math.max(36, g0 + sPx - 14 - dp * kA)} textAnchor="middle" fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_dp">Δp</SymT> = {dp} kPa
        </Val>
        {sPx > 0.5 && (
          <>
            <line x1={190} y1={g0} x2={190} y2={g0 + sPx} stroke={C.violet} strokeWidth={2} />
            <line x1={186} y1={g0} x2={194} y2={g0} stroke={C.violet} />
            <line x1={186} y1={g0 + sPx} x2={194} y2={g0 + sPx} stroke={C.violet} />
          </>
        )}
        {/* グラフ */}
        <line x1={gx0} y1={gy1} x2={gx1} y2={gy1} stroke={C.axis} />
        <line x1={gx0} y1={gy0} x2={gx0} y2={gy1} stroke={C.axis} />
        {[1.2, 1.0, 0.9].map((e) => (
          <text key={e} x={gx0 - 4} y={EY(e) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
            {e.toFixed(1)}
          </text>
        ))}
        {[100, 200].map((p) => (
          <text key={p} x={LX(p)} y={gy1 + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {p}
          </text>
        ))}
        <text x={gx1} y={gy1 + 42} textAnchor="end" fontSize={10.5} fill={C.dim}>
          kPa(対数目盛)
        </text>
        <line x1={LX(pc)} y1={gy0} x2={LX(pc)} y2={gy1} stroke={C.violet} strokeDasharray="4 3" />
        <line x1={LX(CONSOL.p0)} y1={EY(CONSOL.e0)} x2={LX(CONSOL.p0)} y2={gy1} stroke={C.dim} strokeDasharray="2 3" />
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2.2} />
        {/* Δe */}
        <line x1={LX(CONSOL.p0)} y1={EY(CONSOL.e0)} x2={LX(r.p1)} y2={EY(CONSOL.e0)} stroke={C.orange} strokeDasharray="3 2" />
        <line x1={LX(r.p1)} y1={EY(CONSOL.e0)} x2={LX(r.p1)} y2={EY(e1)} stroke={C.orange} strokeWidth={2.5} />
        <circle cx={LX(CONSOL.p0)} cy={EY(CONSOL.e0)} r={4} fill={C.dim} />
        <Val how={dP0} x={LX(CONSOL.p0)} y={gy1 + 14} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.dim}>
          <SymT id="s_p0">p'0</SymT>
          {oc ? '' : ' = '}
          {oc ? '' : <SymT id="s_pc">p'c</SymT>}
        </Val>
        {oc && (
          <Val how={dPc} x={LX(pc) + 2} y={gy1 + 28} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.violet}>
            <SymT id="s_pc">p'c</SymT> = {pc}
          </Val>
        )}
        {!oc && (
          <Val how={dPc} x={LX(pc)} y={gy1 + 28} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.violet}>
            = {pc}
          </Val>
        )}
        <DragX svg={svg} hit={{ x: LX(r.p1) - 22, y: EY(e1) - 22, w: 44, h: 44 }} onX={(px) => setTo(pmin * 10 ** ((px - gx0) / (gx1 - gx0)))} onStep={(dd) => setTo(r.p1 + dd * 5)} label="増える応力 Δp" valueText={`${dp} kPa`}>
          <Grip x={LX(r.p1)} y={EY(e1)} color={C.orange} r={9} />
        </DragX>
        <text x={gx0 + 6} y={gy0 + 12} fontSize={11} fill={C.dim}>
          {oc ? '← ゆるい傾き Cs' : ''}
        </text>
        {/* 値 */}
        <Val how={dS} x={14} y={290} fontSize={14.5} fontWeight={700} fill={C.violet}>
          沈下 <SymT id="s_Sset">S</SymT> = {tn(r.S * 1000, 0)} mm
        </Val>
        <Val how={dDe} x={14} y={314} fontSize={12.5} fontWeight={700} fill={C.orange}>
          <SymT id="s_de">Δe</SymT> = {tn(r.de, 3)}
        </Val>
        <Val how={dP1} x={120} y={314} fontSize={12.5} fontWeight={700} fill={NAVY}>
          <SymT id="s_p1">p'1</SymT> = {r.p1} kPa
        </Val>
      </svg>
      <p className="mt-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed">
        <b>
          {oc
            ? r.p1 <= pc
              ? `p'1 が p'c(${pc} kPa)を超えないので、ほとんど縮まない(ゆるい傾き Cs だけ)。`
              : `p'1 が p'c を超えた分は、急な傾き Cc で縮む。同じ粘土を正規圧密とみなすと、沈下はもっと大きくなる(上の切り替えで比べられる)。`
            : '正規圧密: 荷重をかけたとたんに急な傾き Cc で縮む。過圧密の粘土をこれで計算すると、沈下を大きく見積もる。逆に、正規圧密の粘土を過圧密とみなすと危険側。'}
        </b>
      </p>
      <HowToRead
        items={[
          <>① 地盤を縦に切った断面。紺の矢印は、上から増える応力(長さは応力に比例)。紫の線が、地表の沈下(地盤と同じ縮尺)。点線が沈下前の地表。</>,
          <>② 圧密試験の結果の形。土の隙間の量(間隙比 e)が、有効応力が増えるとどれだけ減るか。紫の点線の p'c が、過去に受けた最大の応力の目安で、ここで傾きが急に変わる。</>,
          <>橙の縦の線が、間隙比の減り Δe。沈下量は、層の厚さ × Δe ÷ (1 + e0)。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図5-6: 無限長斜面の安定(斜面の上の端をつかんで、傾きを変える) */
export function SlopeFig() {
  const [beta, setBeta] = useState(25);
  const [wet, setWet] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const r = infiniteSlope(beta, wet);
  const br = deg(beta);
  const toe = { x: 34, y: 276 };
  const Ls = 400;
  const cs = Math.cos(br);
  const sn = Math.sin(br);
  const along = (d: number, depth = 0) => ({ x: toe.x + d * cs, y: toe.y - d * sn + depth });
  const topP = along(Ls);
  const zpx = 46; // すべり面までの鉛直の深さ 2 m
  const d1 = 190;
  const d2 = 250;
  const a1 = along(d1);
  const a2 = along(d2);
  const b1 = along(d1, zpx);
  const b2 = along(d2, zpx);
  const cen = along((d1 + d2) / 2, zpx / 2);
  const base = along((d1 + d2) / 2, zpx);
  const W = SLOPE.gsat * 2 * 1;
  const T = W * sn;
  const U = wet ? GW * 2 * cs : 0;
  const Np = W * cs - U;
  const R = Np * r.tp;
  const kF = 2.0; // 1 kN あたりの px
  const dn = { x: -cs, y: sn }; // 斜面を下る向き
  const nn = { x: sn, y: cs }; // 斜面に直角で、地盤の中へ向かう向き
  const setTo = (py: number) => {
    const v = Math.asin(Math.min(1, Math.max(0, (toe.y - py) / Ls))) * (180 / Math.PI);
    setBeta(Math.min(40, Math.max(10, Math.round(v))));
  };
  const over = { ...OVER_GEO, W: 's_Wsoil', T: 's_Tsl', Rr: 's_Rsl', U: 's_Uwat' };
  const dBeta = given(`斜面の傾き β = ${beta}°`, String.raw`\beta = ${beta}^\circ\ \ (\text{つかんで動かした値})`, '斜面が水平となす角度。');
  const dW: Derivation = { title: `土の柱の重さ W = ${tn(W)} kN`, lines: [String.raw`W = \gamma_{sat} \times 2 \times 1 = ${SLOPE.gsat} \times 2 \times 1 = ${tn(W)}\ \text{kN}`], note: 'すべり面までの鉛直の深さ 2 m、水平の幅 1 m、奥行き 1 m の土の柱(γsat = 19 kN/m³、例の値)。乾いた場合も同じ重さとした(乾いた斜面の安全率は、重さによらない)。', over };
  const dT: Derivation = { title: `すべらせる力 T = ${tn(T)} kN`, lines: [String.raw`T = W \sin\beta = ${tn(W)} \times \sin ${beta}^\circ = ${tn(T)}\ \text{kN}`], note: '重さのうち、すべり面に沿って下へ向かう成分。', over };
  const dU: Derivation = { title: `すべり面の水圧の合力 U = ${tn(U)} kN`, lines: [String.raw`U = \gamma_w \times 2\cos^2\beta \times \frac{1}{\cos\beta} = ${GW} \times 2 \times \cos ${beta}^\circ = ${tn(U)}\ \text{kN}`], note: '地表まで水で満たされ、斜面に平行に流れるとき、すべり面の間隙水圧は γw × 2 cos²β。これに、すべり面の長さ 1/cos β(水平の幅 1 m)を掛けた。', over };
  const dR: Derivation = {
    title: `すべりに抵抗する力 R = ${tn(R)} kN`,
    lines: wet
      ? [String.raw`R = (W\cos\beta - U)\tan\varphi`, String.raw`= (${tn(W)} \times \cos ${beta}^\circ - ${tn(U)}) \times \tan ${SLOPE.phi}^\circ = ${tn(R)}\ \text{kN}`]
      : [String.raw`R = W\cos\beta\,\tan\varphi = ${tn(W)} \times \cos ${beta}^\circ \times \tan ${SLOPE.phi}^\circ = ${tn(R)}\ \text{kN}`],
    note: `すべり面を押す力(重さの直角の成分)のうち、粒どうしが押し合う分に tan φ(φ = ${SLOPE.phi}°、粘着力なし、例の値)を掛けた摩擦。${wet ? '水圧 U の分だけ、粒どうしが押し合う力が減る。' : ''}`,
    over,
  };
  const dFs: Derivation = {
    title: `安全率 Fs = ${tn(r.Fs, 2)}`,
    lines: wet
      ? [String.raw`F_s = \frac{R}{T} = \frac{\gamma'}{\gamma_{sat}}\,\frac{\tan\varphi}{\tan\beta} = \frac{${tn(r.gsub)}}{${SLOPE.gsat}} \times \frac{\tan ${SLOPE.phi}^\circ}{\tan ${beta}^\circ} = ${tn(r.Fs, 2)}`]
      : [String.raw`F_s = \frac{R}{T} = \frac{\tan\varphi}{\tan\beta} = \frac{\tan ${SLOPE.phi}^\circ}{\tan ${beta}^\circ} = ${tn(r.Fs, 2)}`],
    note: wet ? '水が流れると、安全率は乾いたときの γ\'/γsat ≈ 0.48 倍(約半分)になる。重さ・深さによらない。' : '粘着力のない乾いた斜面では、安全率は傾きと φ だけで決まる(深さによらない)。β = φ で 1。',
    over,
  };
  const fsCol = r.Fs < 1 ? C.red : r.Fs < 1.2 ? C.orange : C.green;
  return (
    <Fig
      n="5-6"
      title="斜面安定: すべらせる力と、すべりに抵抗する力の比"
      caption={`無限に長い一様な斜面で、地表に平行なすべり面(深さ 2 m)を考えた。砂(φ = ${SLOPE.phi}°、c = 0、γsat = ${SLOPE.gsat} kN/m³、例の値)。矢印の長さは力に比例(どれも同じ縮尺)。`}
    >
      <Seg
        value={wet}
        options={[
          [false, '乾いた斜面'],
          [true, '雨で地表まで水が満ち、斜面に平行に流れる'],
        ]}
        onChange={setWet}
      />
      <p className="mt-1 text-[13px] text-ink-dim">斜面の上の端(○)をつかんで上下に動かすと、傾きが変わる。数値は押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 350" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="斜面と、すべり面の上の土に働く力">
        <path d={`M8,${toe.y}L${toe.x},${toe.y}L${topP.x},${topP.y}L474,${topP.y}L474,296L8,296Z`} fill={wet ? SOILC.sat : SOILC.sand} />
        <path d={`M8,${toe.y}L${toe.x},${toe.y}L${topP.x},${topP.y}L474,${topP.y}`} fill="none" stroke="#8a7a5c" strokeWidth={2} />
        {wet &&
          [14, 32].map((dd) => {
            const p = along(110, dd);
            const q = along(70, dd);
            return <Arrow key={dd} x1={p.x} y1={p.y} x2={q.x} y2={q.y} color={WATER} w={1.5} />;
          })}
        {wet && (
          <text x={14} y={40} fontSize={11.5} fill={WATER}>
            青い細い矢印: 水の流れ(斜面に平行)
          </text>
        )}
        {/* すべり面 */}
        {(() => {
          const p = along(70, zpx);
          const q = along(Ls - 20, zpx);
          return <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={C.red} strokeWidth={1.8} strokeDasharray="6 4" />;
        })()}
        <text x={along(Ls - 20, zpx).x + 6} y={along(Ls - 20, zpx).y + 4} fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          すべり面
        </text>
        <path d={`M${a1.x},${a1.y}L${a2.x},${a2.y}L${b2.x},${b2.y}L${b1.x},${b1.y}Z`} fill="#fff" fillOpacity={0.55} stroke={C.ink} strokeWidth={1.4} />
        {/* 力 */}
        <Arrow x1={cen.x} y1={cen.y} x2={cen.x} y2={cen.y + W * kF} color={NAVY} w={3} />
        <Arrow x1={cen.x} y1={cen.y} x2={cen.x + dn.x * T * kF} y2={cen.y + dn.y * T * kF} color={C.orange} w={2.5} />
        <Arrow x1={base.x} y1={base.y} x2={base.x - dn.x * R * kF} y2={base.y - dn.y * R * kF} color={GRAY} w={2.5} />
        {wet && <Arrow x1={base.x + nn.x * U * kF} y1={base.y + nn.y * U * kF} x2={base.x} y2={base.y} color={WATER} w={2.5} />}
        <Val how={dW} x={cen.x + 6} y={cen.y + W * kF + 2} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_Wsoil">W</SymT> = {tn(W)}
        </Val>
        <Val how={dT} x={cen.x + dn.x * T * kF - 6} y={cen.y + dn.y * T * kF + 16} textAnchor="end" fontSize={12.5} fontWeight={700} fill={C.orange} style={halo}>
          <SymT id="s_Tsl">T</SymT> = {tn(T)}
        </Val>
        <Val how={dR} x={base.x - dn.x * R * kF + 4} y={base.y - dn.y * R * kF - 8} fontSize={12.5} fontWeight={700} fill={GRAY} style={halo}>
          <SymT id="s_Rsl">R</SymT> = {tn(R)}
        </Val>
        {wet && (
          <Val how={dU} x={base.x + nn.x * U * kF + 6} y={base.y + nn.y * U * kF + 4} fontSize={12.5} fontWeight={700} fill={WATER} style={halo}>
            <SymT id="s_Uwat">U</SymT> = {tn(U)}
          </Val>
        )}
        {/* 傾き */}
        <path d={`M${toe.x + 50},${toe.y}A50,50 0 0 0 ${toe.x + 50 * cs},${toe.y - 50 * sn}`} fill="none" stroke={C.violet} strokeWidth={1.5} />
        <Val how={dBeta} x={toe.x + 56} y={toe.y - 6} fontSize={12.5} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_slope">β</SymT> = {beta}°
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: topP.x - 22, y: topP.y - 22, w: 44, h: 44 }} onX={setTo} onStep={(dd) => setBeta(Math.min(40, Math.max(10, beta + dd)))} label="斜面の傾き" valueText={`${beta} 度`}>
          <Grip x={topP.x} y={topP.y} color={C.violet} r={10} dir="y" />
        </DragX>
        <Val how={dFs} x={14} y={330} fontSize={15} fontWeight={700} fill={fsCol}>
          安全率 <SymT id="s_Fs">Fs</SymT> = <SymT id="s_Rsl">R</SymT>/<SymT id="s_Tsl">T</SymT> = {tn(r.Fs, 2)}
        </Val>
        <text x={466} y={330} textAnchor="end" fontSize={12.5} fontWeight={700} fill={fsCol}>
          {r.Fs < 1 ? 'すべる' : r.Fs < 1.2 ? '余裕が少ない' : 'すべらない'}
        </text>
      </svg>
      <HowToRead
        items={[
          <>斜面を縦に切った断面。白い四角は、すべり面より上の土を幅 1 m で切り出したもの。</>,
          <>紺の矢印が土の重さ W、橙がそのうちすべり面に沿って下へ向かう成分 T(すべらせる力)。灰色が、すべり面の摩擦で出せる抵抗 R(上向き)。</>,
          <>雨で水が満ちると、すべり面を下から押す水圧(青、U)の分だけ、粒どうしが押し合う力が減り、R が小さくなる。重さは同じなのに安全率が約半分になる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図5-7: 液状化の判定(作用 CSR の線をつかんで、地震の揺れの強さを変える) */
export function LiqFig() {
  const [a, setA] = useState(0.25);
  const svg = useRef<SVGSVGElement>(null);
  const top = 50;
  const k = 23;
  const Y = (z: number) => top + k * z;
  const ZB = 13;
  const x0 = 160;
  const kx = 500;
  const X = (v: number) => x0 + kx * v;
  const ZG = 5; // つかむ点の深さ
  const c1 = csr(ZG, 1).CSR;
  const g = csr(ZG, a);
  const zs = Array.from({ length: 43 }, (_, i) => LIQ.zw + ((LIQ.z2 - LIQ.zw) * i) / 42);
  const curve = zs.map((z, i) => `${i ? 'L' : 'M'}${X(csr(z, a).CSR).toFixed(1)},${Y(z).toFixed(1)}`).join('');
  const checks = Array.from({ length: 11 }, (_, i) => 2 + i).map((z) => ({ z, FL: crr(z) / csr(z, a).CSR }));
  const liq = checks.filter((c) => c.FL <= 1);
  const setTo = (v: number) => setA(Math.min(0.5, Math.max(0.05, Math.round(v * 100) / 100)));
  const FL = crr(ZG) / g.CSR;
  const dA = given(`地表の最大加速度 amax = ${a.toFixed(2)} g`, String.raw`\frac{a_{\max}}{g} = ${a.toFixed(2)}\ \ (\text{つかんで動かした値})`, '地震の強さを、地表の加速度の最大値で表した。g は重力の加速度。');
  const dCrr1 = given(`ゆるい砂の液状化強度比 CRR = ${LIQ.crrLoose}`, String.raw`\mathrm{CRR} = ${LIQ.crrLoose}\ \ (\text{与えた値})`, 'ゆるい砂の例の値。実際は、繰返し三軸試験か、N 値・細粒分の量からの換算で求める。');
  const dCrr2 = given(`締まった砂の液状化強度比 CRR = ${LIQ.crrDense}`, String.raw`\mathrm{CRR} = ${LIQ.crrDense}\ \ (\text{与えた値})`, '締まった砂の例の値。');
  const dCsr: Derivation = {
    title: `GL−${ZG} m の繰返しせん断応力比 CSR = ${tn(g.CSR, 3)}`,
    lines: [
      String.raw`\sigma_v = ${GT} \times ${LIQ.zw} + ${GSAT} \times ${tn(ZG - LIQ.zw)} = ${tn(g.sv)}\ \text{kPa}`,
      String.raw`\sigma'_v = ${tn(g.sv)} - ${GW} \times ${tn(ZG - LIQ.zw)} = ${tn(g.s)}\ \text{kPa}`,
      String.raw`r_d = 1 - 0.00765 \times ${ZG} = ${tn(g.rd, 4)}`,
      String.raw`\mathrm{CSR} = 0.65\,\frac{a_{\max}}{g}\,\frac{\sigma_v}{\sigma'_v}\,r_d`,
      String.raw`= 0.65 \times ${a.toFixed(2)} \times \frac{${tn(g.sv)}}{${tn(g.s)}} \times ${tn(g.rd, 3)} = ${tn(g.CSR, 3)}`,
    ],
    note: 'シードとイドリスの簡易法の形(係数 0.65 は、不規則な地震の揺れを、一様な繰り返しに置きかえる係数)。rd はリャオとホイットマンの近似。国内の基準は、地震動の強さの表し方・係数・rd の形が違う。σv/σ\'v は、地下水位より下で 1 より大きい(有効応力が小さいほど、同じ揺れでも影響が大きい)。',
  };
  const dFL: Derivation = {
    title: `GL−${ZG} m の FL = ${tn(FL, 2)}`,
    lines: [String.raw`F_L = \frac{\mathrm{CRR}}{\mathrm{CSR}} = \frac{${crr(ZG)}}{${tn(g.CSR, 3)}} = ${tn(FL, 2)}`],
    note: 'FL ≦ 1 なら、その深さは液状化すると判定する。',
  };
  return (
    <Fig
      n="5-7"
      title="液状化の判定: 地震の作用(CSR)と、土の抵抗(CRR)を深さごとに比べる"
      caption={`地下水位 GL−${LIQ.zw} m、GL−${LIQ.zw}〜−${LIQ.z1} m はゆるい砂、−${LIQ.z1}〜−${LIQ.z2} m は締まった砂、その下は粘土(判定の対象外)。CRR は例の値。CSR はシードとイドリスの簡易法の形で、国内の基準の式とは係数が違う。`}
    >
      <p className="text-[13px] text-ink-dim">紺の線の上の点(○)をつかんで左右に動かすと、地震の揺れの強さ(地表の最大加速度)が変わる。数値は押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 376" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="深さごとの、地震のせん断応力比と液状化強度比">
        <line x1={x0} y1={18} x2={x0 + 18} y2={18} stroke={NAVY} strokeWidth={2.5} />
        <text x={x0 + 22} y={22} fontSize={12} fill={NAVY}>
          作用 <SymT id="s_CSR">CSR</SymT>(地震)
        </text>
        <line x1={x0 + 150} y1={18} x2={x0 + 168} y2={18} stroke={GRAY} strokeWidth={2.5} />
        <text x={x0 + 172} y={22} fontSize={12} fill={GRAY}>
          抵抗 <SymT id="s_CRR">CRR</SymT>(土)
        </text>
        {/* 地盤の柱 */}
        <rect x={24} y={Y(0)} width={84} height={k * LIQ.zw} fill={SOILC.sand} />
        <rect x={24} y={Y(LIQ.zw)} width={84} height={k * (LIQ.z1 - LIQ.zw)} fill={SOILC.sat} />
        <rect x={24} y={Y(LIQ.z1)} width={84} height={k * (LIQ.z2 - LIQ.z1)} fill="#cfd5d4" />
        <rect x={24} y={Y(LIQ.z2)} width={84} height={k * (ZB - LIQ.z2)} fill={SOILC.clay} />
        <rect x={24} y={Y(0)} width={84} height={k * ZB} fill="none" stroke={GRAY} />
        {liq.map((c) => {
          // 塗る範囲は、その点が代表する深さ(前後 0.5 m)を、同じ層の中に限る
          const t = Math.max(c.z - 0.5, c.z <= LIQ.z1 ? LIQ.zw : LIQ.z1);
          const bt = Math.min(c.z + 0.5, c.z <= LIQ.z1 ? LIQ.z1 : LIQ.z2);
          return <rect key={c.z} x={24} y={Y(t)} width={84} height={k * (bt - t)} fill={C.red} fillOpacity={0.18} />;
        })}
        <text x={66} y={Y((LIQ.zw + LIQ.z1) / 2) + 4} textAnchor="middle" fontSize={11.5} fill={C.ink} style={halo}>
          ゆるい砂
        </text>
        <text x={66} y={Y((LIQ.z1 + LIQ.z2) / 2) + 4} textAnchor="middle" fontSize={11.5} fill={C.ink} style={halo}>
          締まった砂
        </text>
        <text x={66} y={Y((LIQ.z2 + ZB) / 2) + 4} textAnchor="middle" fontSize={11} fill={C.ink}>
          粘土
        </text>
        <line x1={24} y1={Y(LIQ.zw)} x2={X(0.6)} y2={Y(LIQ.zw)} stroke={WATER} strokeWidth={1.2} strokeDasharray="5 4" />
        <WaterMark x={40} y={Y(LIQ.zw)} />
        {[0, 4, 8, 12].map((z) => (
          <text key={z} x={20} y={Y(z) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {z}
          </text>
        ))}
        <text x={20} y={Y(ZB) + 16} textAnchor="end" fontSize={10} fill={C.dim}>
          GL−m
        </text>
        {checks.map((c) => (
          <circle key={c.z} cx={116} cy={Y(c.z)} r={4} fill={c.FL <= 1 ? C.red : '#fff'} stroke={c.FL <= 1 ? C.red : GRAY} strokeWidth={1.5} />
        ))}
        {/* グラフ */}
        <line x1={x0} y1={Y(0)} x2={X(0.6)} y2={Y(0)} stroke={C.axis} />
        <line x1={x0} y1={Y(0)} x2={x0} y2={Y(ZB)} stroke={C.axis} />
        {[0, 0.2, 0.4, 0.6].map((v) => (
          <text key={v} x={X(v)} y={Y(0) - 5} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <path d={`M${X(LIQ.crrLoose)},${Y(LIQ.zw)}L${X(LIQ.crrLoose)},${Y(LIQ.z1)}L${X(LIQ.crrDense)},${Y(LIQ.z1)}L${X(LIQ.crrDense)},${Y(LIQ.z2)}`} fill="none" stroke={GRAY} strokeWidth={2.5} />
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2.5} />
        {checks.map((c) => (
          <circle key={c.z} cx={X(csr(c.z, a).CSR)} cy={Y(c.z)} r={2.6} fill={c.FL <= 1 ? C.red : NAVY} />
        ))}
        <Val how={dCrr1} x={X(LIQ.crrLoose) + 4} y={Y(LIQ.zw + 0.6) + 4} fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          <SymT id="s_CRR">CRR</SymT> = {LIQ.crrLoose}
        </Val>
        <Val how={dCrr2} x={X(LIQ.crrDense) + 4} y={Y(LIQ.z2 - 0.4) + 4} fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          <SymT id="s_CRR">CRR</SymT> = {LIQ.crrDense}
        </Val>
        <DragX svg={svg} hit={{ x: X(g.CSR) - 22, y: Y(ZG) - 22, w: 44, h: 44 }} onX={(px) => setTo((px - x0) / kx / c1)} onStep={(dd) => setTo(a + dd * 0.01)} label="地表の最大加速度" valueText={`${a.toFixed(2)} g`}>
          <Grip x={X(g.CSR)} y={Y(ZG)} color={NAVY} r={9} />
        </DragX>
        <Val how={dCsr} x={X(g.CSR) + (g.CSR > 0.42 ? -16 : 16)} y={Y(ZG) - 4} textAnchor={g.CSR > 0.42 ? 'end' : 'start'} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_CSR">CSR</SymT> = {tn(g.CSR, 2)}
        </Val>
        <Val how={dFL} x={X(g.CSR) + (g.CSR > 0.42 ? -16 : 16)} y={Y(ZG) + 14} textAnchor={g.CSR > 0.42 ? 'end' : 'start'} fontSize={12.5} fontWeight={700} fill={FL <= 1 ? C.red : C.dim} style={halo}>
          <SymT id="s_FL">FL</SymT> = {tn(FL, 2)}
        </Val>
        <Val how={dA} x={x0} y={Y(ZB) + 18} fontSize={13} fontWeight={700} fill={NAVY}>
          地表の揺れ <SymT id="s_amax">amax</SymT> = {a.toFixed(2)} <SymT id="s_grav">g</SymT>
        </Val>
      </svg>
      <p className={`mt-1 rounded-lg px-3 py-2 text-[14px] leading-relaxed ${liq.length ? 'bg-rose-50' : 'bg-studio-800'}`}>
        <b>
          {liq.length
            ? `液状化すると判定(FL ≦ 1)する深さ: GL−${liq[0].z}〜−${liq[liq.length - 1].z} m(赤)。${liq.some((c) => c.z > LIQ.z1) ? '締まった砂まで液状化する強い揺れ。' : 'ゆるい砂の層だけ。締まった砂は持ちこたえる。'}`
            : 'どの深さも FL > 1 で、液状化しないと判定。'}
        </b>
      </p>
      <HowToRead
        items={[
          <>左の柱は地盤を縦に切った断面。灰色がかった所が地下水位より下。赤く塗った深さ(と右の赤い丸)が、液状化すると判定した所。</>,
          <>右のグラフの紺の線は、地震が土に起こすせん断応力を有効応力で割った値(作用)。灰色の線は、その土が液状化するのに要る値(抵抗)。紺が灰色を超えた深さが液状化する。</>,
          <>地表に近い所は有効応力が小さいので、同じ揺れでも比 CSR が大きい。締まった砂は抵抗が大きいので、強い揺れでないと液状化しない。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図5-8: 杭の支持力(杭の先端をつかんで、長さを変える) */
export function PileFig() {
  const [Lp, setLp] = useState(12);
  const svg = useRef<SVGSVGElement>(null);
  const r = pileCapacity(Lp);
  const top = 100;
  const k = 13;
  const Y = (z: number) => top + k * z;
  const ZB = 22;
  const px = 118;
  const pw = 16;
  const kR = 0.012; // 頭と先端の矢印: 1 kN あたりの px
  const kf = 0.2; // 周面の矢印: 1 kPa あたりの px(縮尺が違う)
  const bx = 320;
  const bw = 40;
  const kB = 0.042; // 棒グラフ: 1 kN あたりの px
  const bBase = Y(ZB);
  const setTo = (v: number) => setLp(Math.min(20, Math.max(6, Math.round(v * 2) / 2)));
  const inBearing = Lp > PILE_LAYERS[1].bottom;
  const dL = given(`杭の長さ ${tn(Lp)} m`, String.raw`${tn(Lp)}\ \text{m}\ \ (\text{つかんで動かした値})`, '地表から杭の先端までの長さ。');
  const dLayer = (ly: (typeof PILE_LAYERS)[number]) =>
    given(`${ly.name}の周面摩擦力度 f = ${ly.f} kPa、先端の極限支持力度 qd = ${ly.qd} kPa`, String.raw`f_i = ${ly.f}\ \text{kPa},\quad q_d = ${tc(ly.qd)}\ \text{kPa}\ \ (\text{与えた値})`, '説明用の例の値。実際は、杭の工法(打込み・場所打ち・埋込み)ごとに、基準の式(砂は N 値、粘土は粘着力から)で決める。先端の値は、杭の先端がその層にあるときに使う。');
  const dRf: Derivation = {
    title: `周面の摩擦 = ${cm(r.Rf)} kN`,
    lines: [
      String.raw`U = \pi D = \pi \times ${PILE_D} = ${tn(r.U, 3)}\ \text{m}`,
      String.raw`\sum f_i l_i = ${r.parts.map((p) => String.raw`${p.f} \times ${tn(p.l)}`).join(' + ')} = ${tc(r.fl)}\ \text{kN/m}`,
      String.raw`U \sum f_i l_i = ${tn(r.U, 3)} \times ${tc(r.fl)} = ${tc(r.Rf)}\ \text{kN}`,
    ],
    note: '杭の側面と土の間の摩擦の合計。層ごとに、摩擦の強さ × その層の中の杭の長さを足して、周の長さを掛けた。',
  };
  const dRp: Derivation = {
    title: `先端の支持 = ${cm(r.Rp)} kN`,
    lines: [String.raw`A = \frac{\pi D^2}{4} = \frac{\pi \times ${PILE_D}^2}{4} = ${tn(r.A, 4)}\ \text{m}^2`, String.raw`q_d A = ${tc(r.tipLayer.qd)} \times ${tn(r.A, 4)} = ${tc(r.Rp)}\ \text{kN}`],
    note: `杭の先端がある層(${r.tipLayer.name})の、先端の極限支持力度を使った。`,
  };
  const dRu: Derivation = {
    title: `杭の極限支持力 Ru = ${cm(r.Ru)} kN`,
    lines: [String.raw`R_u = q_d A + U \sum f_i l_i`, String.raw`= ${tc(r.Rp)} + ${tc(r.Rf)} = ${tc(r.Ru)}\ \text{kN}`],
    note: '安全率は掛けていない。基準では、安全率(または抵抗係数)で割った値と、杭 1 本に働く力を比べる。',
  };
  let acc = 0;
  const bars = [
    { name: '先端', v: r.Rp, fill: '#475569' },
    ...r.parts.map((p, i) => ({ name: p.name, v: r.U * p.f * p.l, fill: ['#cdbfa6', '#f3e7c4', '#d8c9a8'][PILE_LAYERS.findIndex((l) => l.name === p.name)] ?? `#ccc${i}` })),
  ].map((b) => {
    const y1 = bBase - acc * kB;
    acc += b.v;
    return { ...b, y0: bBase - acc * kB, y1 };
  });
  const tipLabelY = Math.min(bBase - 18, (bars[0].y0 + bars[0].y1) / 2 + 4);
  const skinLabelY = Math.min(tipLabelY - 16, (bars[0].y0 + bars[bars.length - 1].y0) / 2 + 4);
  return (
    <Fig
      n="5-8"
      title="杭基礎: 先端の支持と、側面の摩擦で支える"
      caption={`杭の直径 D = ${PILE_D} m(横は誇張して太く描いた)。地盤の値(周面摩擦力度・先端の極限支持力度)は例の値で、安全率は掛けていない。杭の頭と先端の矢印は同じ縮尺。側面の小さな矢印は摩擦の強さ(kPa)で、縮尺が違う。`}
    >
      <p className="text-[13px] text-ink-dim">杭の先端(○)をつかんで上下に動かすと、杭の長さが変わる。数値は押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 404" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="地盤の層と杭、杭の支持力の内訳">
        {/* 地盤 */}
        {PILE_LAYERS.map((ly, i) => {
          const t = i ? PILE_LAYERS[i - 1].bottom : 0;
          const bt = Math.min(ly.bottom, ZB);
          return (
            <g key={ly.name}>
              <rect x={14} y={Y(t)} width={250} height={k * (bt - t)} fill={['#cdbfa6', '#f3e7c4', '#d8c9a8'][i]} stroke={GRAY} strokeWidth={0.6} />
              <text x={20} y={Y(t) + 16} fontSize={11.5} fontWeight={700} fill={C.ink}>
                {ly.name}
              </text>
              <Val how={dLayer(ly)} x={176} y={Y(t) + 16} fontSize={11} fontWeight={700} fill={C.ink} style={halo}>
                <SymT id="s_fi">f</SymT> = {ly.f}
              </Val>
              <Val how={dLayer(ly)} x={176} y={Y(t) + 31} fontSize={11} fontWeight={700} fill={C.ink} style={halo}>
                <SymT id="s_qd">qd</SymT> = {cm(ly.qd)}
              </Val>
              {i > 0 && (
                <text x={262} y={Y(t) - 3} textAnchor="end" fontSize={10} fill={C.dim}>
                  GL−{t} m
                </text>
              )}
            </g>
          );
        })}
        <line x1={8} y1={top} x2={270} y2={top} stroke="#8a7a5c" strokeWidth={2} />
        {/* 杭 */}
        <rect x={px - pw / 2} y={top - 12} width={pw} height={k * Lp + 12} fill="#94a3b8" stroke={C.ink} strokeWidth={1.3} />
        <rect x={px - 22} y={top - 22} width={44} height={12} fill="#cbd5e3" stroke={C.ink} strokeWidth={1.2} />
        <Arrow x1={px} y1={top - 22 - r.Ru * kR} x2={px} y2={top - 22} color={NAVY} w={3} />
        <Val how={dRu} x={px + 10} y={Math.max(16, top - 26 - (r.Ru * kR) / 2)} fontSize={13} fontWeight={700} fill={NAVY} style={halo}>
          支える力 <SymT id="s_Ru">Ru</SymT> = {cm(r.Ru)} kN
        </Val>
        {Array.from({ length: Math.floor(Lp) }, (_, i) => i + 0.5).map((z) => {
          const f = (PILE_LAYERS.find((l) => z < l.bottom) ?? PILE_LAYERS[2]).f;
          return (
            <g key={z}>
              <Arrow x1={px - pw / 2 - 4} y1={Y(z) + (f * kf) / 2} x2={px - pw / 2 - 4} y2={Y(z) - (f * kf) / 2} color={GRAY} w={1.5} />
              <Arrow x1={px + pw / 2 + 4} y1={Y(z) + (f * kf) / 2} x2={px + pw / 2 + 4} y2={Y(z) - (f * kf) / 2} color={GRAY} w={1.5} />
            </g>
          );
        })}
        <Arrow x1={px} y1={Y(Lp) + r.Rp * kR + 2} x2={px} y2={Y(Lp) + 2} color={GRAY} w={3} />
        <DragX svg={svg} axis="y" hit={{ x: px - 22, y: Y(Lp) - 22, w: 44, h: 44 }} onX={(py) => setTo((py - top) / k)} onStep={(dd) => setTo(Lp - dd * 0.5)} label="杭の長さ" valueText={`${tn(Lp)} m`}>
          <Grip x={px} y={Y(Lp)} color={C.violet} r={10} dir="y" />
        </DragX>
        <Val how={dL} x={px - 16} y={Y(Lp) + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={C.violet} style={halo}>
          {tn(Lp)} m
        </Val>
        {/* 棒グラフ */}
        <text x={bx - 6} y={top - 4 - 0} fontSize={12} fontWeight={700} fill={C.ink}>
          支える力の内訳
        </text>
        <line x1={bx - 6} y1={bBase} x2={bx + bw + 6} y2={bBase} stroke={C.axis} />
        {bars.map((b) => (
          <rect key={b.name} x={bx} y={b.y0} width={bw} height={Math.max(0, b.y1 - b.y0)} fill={b.fill} stroke={C.ink} strokeWidth={0.8} />
        ))}
        <Val how={dRp} x={bx + bw + 6} y={tipLabelY} fontSize={12} fontWeight={700} fill="#475569" style={halo}>
          先端 {cm(r.Rp)}
        </Val>
        <Val how={dRf} x={bx + bw + 6} y={skinLabelY} fontSize={12} fontWeight={700} fill={C.dim} style={halo}>
          周面 {cm(r.Rf)}
        </Val>
        <text x={bx + bw + 6} y={bBase - 4} fontSize={10.5} fill={C.dim}>
          kN
        </text>
      </svg>
      <p className={`mt-1 rounded-lg px-3 py-2 text-[14px] leading-relaxed ${inBearing ? 'bg-studio-800' : 'bg-rose-50'}`}>
        <b>
          {inBearing
            ? `先端が支持層(砂礫)に入っている。先端の支持が大きく、支える力の多くを先端が受け持つ。`
            : Lp > PILE_LAYERS[0].bottom
              ? '先端が中間の砂の層にある。支持層まであと少しで、支える力は約半分。'
              : '先端が軟らかい粘土の中にある(摩擦杭)。支える力は小さく、粘土が沈下すると杭も一緒に沈む。'}
        </b>
      </p>
      <HowToRead
        items={[
          <>地盤を縦に切った断面と杭。紺の矢印は、杭の頭で支えられる力の上限 Ru。灰色の矢印は地盤が杭を支える力(下の太い矢印が先端、側面の小さな矢印が摩擦の強さ)。</>,
          <>右の棒グラフは、Ru の内訳(下が先端の支持、その上が層ごとの側面の摩擦)。</>,
          <>杭の先端が支持層に入ると、先端の支持が大きく増える。支持層の深さが場所で違えば、杭の長さも変わる。</>,
        ]}
      />
    </Fig>
  );
}
