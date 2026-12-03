import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { CARB, CL, CRACK, RCB, carbB, carbDepth, carbYears, chloride, chlorideYears, crackAt, crackCycles, cyclesToYears, deltaK, erfinv, etaLimit, rcResidual } from './deg.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const RUST = '#a16207';
const PINK = '#d9468f'; // フェノールフタレインで赤く染まる色
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 1) => String(Number(v.toFixed(d)));
const cm = (v: number, d = 0) => Number(v.toFixed(d)).toLocaleString('en-US');
const tc = (v: number, d = 0) => cm(v, d).replace(/,/g, '{,}');
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
/** 10 の何乗 × 仮数 の形(×10ⁿ) */
const sci = (v: number, d = 2) => {
  const e = Math.floor(Math.log10(v));
  return { m: tn(v / 10 ** e, d), e };
};
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (e: number) => (e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map((c) => SUP[Number(c)]).join('');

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
/** 図8-1: 中性化(調査の値から係数を逆算し、かぶりに届く年数を見積もる。時間の印をつかんで動かす) */
export function CarbonationFig() {
  const [t, setT] = useState(20);
  const [thin, setThin] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const b = carbB();
  const x = carbDepth(t, b);
  const c = thin ? CARB.coverMin : CARB.cover;
  const tc1 = carbYears(c, b);
  const y0 = 64; // 表面
  const ky = 4; // 1 mm あたりの px
  const Y = (mm: number) => y0 + ky * mm;
  const gx0 = 120;
  const kx = 2.2; // 1 年あたりの px
  const X = (yr: number) => gx0 + kx * yr;
  const yAx = Y(52);
  const setTo = (v: number) => setT(Math.min(150, Math.max(0, Math.round(v))));
  const curve = Array.from({ length: 61 }, (_, i) => (i * 150) / 60)
    .map((yr, i) => `${i ? 'L' : 'M'}${X(yr).toFixed(1)},${Y(carbDepth(yr, b)).toFixed(1)}`)
    .join('');
  const dT0 = given(`調査した時の年数 t0 = ${CARB.t0} 年`, String.raw`t_0 = ${CARB.t0}\ \text{年}\ \ (\text{与えた値})`, '供用を始めてから、中性化深さを測るまでの年数。');
  const dX0 = given(`調査で測った中性化深さ x0 = ${CARB.x0} mm`, String.raw`x_0 = ${CARB.x0}\ \text{mm}\ \ (\text{与えた値})`, 'コアの割った面にフェノールフタレインの液を吹きつけ、赤く染まらない部分の深さを測った値(何か所かの平均とする)。');
  const dB: Derivation = {
    title: `中性化の速さの係数 b = ${tn(b, 2)} mm/√年`,
    lines: [String.raw`b = \frac{x_0}{\sqrt{t_0}} = \frac{${CARB.x0}}{\sqrt{${CARB.t0}}} = ${tn(b, 3)}\ \text{mm}/\sqrt{\text{年}}`],
    note: '中性化深さが年数の平方根に比例する(x = b√t)とし、調査の値を通るように係数を決めた。',
  };
  const dT = given(`年数 t = ${t} 年`, String.raw`t = ${t}\ \text{年}\ \ (\text{つかんで動かした値})`, '供用を始めてからの年数。');
  const dX: Derivation = {
    title: `${t} 年の中性化深さ x = ${tn(x, 1)} mm`,
    lines: [String.raw`x = b\sqrt{t} = ${tn(b, 3)} \times \sqrt{${t}} = ${tn(x, 1)}\ \text{mm}`],
  };
  const dC = given(`かぶり c = ${c} mm`, String.raw`c = ${c}\ \text{mm}\ \ (\text{与えた値})`, thin ? '調査(電磁波レーダなど)で分かった、最も薄い所のかぶり(例の値)。施工のばらつきで、設計の値より薄い所がある。' : '設計図のかぶり(例の値)。');
  const dTc: Derivation = {
    title: `中性化がかぶり ${c} mm に届く年数 ≈ ${tn(tc1, 0)} 年`,
    lines: [String.raw`t = \left(\frac{c}{b}\right)^2 = \left(\frac{${c}}{${tn(b, 3)}}\right)^2 = ${tn(tc1, 1)}\ \text{年}`],
    note: thin ? `年数はかぶりの 2 乗に比例する。かぶりが ${CARB.cover} mm から ${CARB.coverMin} mm になると、年数は (${CARB.coverMin}/${CARB.cover})² = ${tn((CARB.coverMin / CARB.cover) ** 2, 2)} 倍。` : '単元の例題の答え。平均的な見積もりで、かぶりの薄い所ではもっと早い。',
  };
  return (
    <Fig n="8-1" title="中性化: 調査の値から進み方を見積もり、薄いかぶりで確かめる" caption={`供用 ${CARB.t0} 年の調査で中性化深さ ${CARB.x0} mm(例の値)。中性化深さが年数の平方根に比例する(√t 則)と仮定した。左の帯は、t 年の時点のコンクリートを表面から見た断面(フェノールフタレインで赤く染まる所が、まだアルカリ性の部分)。`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">かぶり</span>
        <Seg value={thin} options={[[false, '設計の値 40 mm'], [true, '最も薄い所 30 mm']]} onChange={setThin} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">下の時間の軸の ○ をつかんで左右に動かすと、年数が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 360" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="中性化深さと年数の関係">
        {/* 左の帯: コンクリートの断面 */}
        <text x={20} y={y0 - 26} fontSize={11.5} fontWeight={700} fill={C.ink}>
          {t} 年の断面
        </text>
        <rect x={24} y={y0} width={56} height={ky * 52} fill={PINK} fillOpacity={0.55} />
        <rect x={24} y={y0} width={56} height={ky * Math.min(52, x)} fill="#d6d3cd" />
        <line x1={20} y1={y0} x2={84} y2={y0} stroke={NAVY} strokeWidth={2} />
        <text x={52} y={y0 - 6} textAnchor="middle" fontSize={10} fill={C.dim}>
          表面
        </text>
        <circle cx={52} cy={Y(c) + 6} r={6} fill={x >= c ? RUST : '#4b5563'} />
        {x >= c && <circle cx={52} cy={Y(c) + 6} r={9} fill="none" stroke={RUST} strokeWidth={2} strokeDasharray="2 2" />}
        {/* グラフの軸 */}
        <line x1={gx0} y1={y0} x2={X(150)} y2={y0} stroke={C.axis} />
        <line x1={gx0} y1={y0} x2={gx0} y2={yAx} stroke={C.axis} />
        <line x1={gx0} y1={yAx} x2={X(150)} y2={yAx} stroke={C.axis} />
        {[0, 10, 20, 30, 40, 50].map((mm) => (
          <text key={mm} x={X(150) + 5} y={Y(mm) + 4} fontSize={10} fill={C.dim}>
            {mm}
          </text>
        ))}
        <text x={X(150) + 8} y={y0 - 8} textAnchor="end" fontSize={10.5} fill={C.dim}>
          深さ(mm)
        </text>
        {[0, 50, 100, 150].map((yr) => (
          <text key={yr} x={X(yr)} y={yAx + 30} textAnchor="middle" fontSize={10} fill={C.dim}>
            {yr}
          </text>
        ))}
        <text x={X(150)} y={yAx + 44} textAnchor="end" fontSize={10.5} fill={C.dim}>
          供用の年数(年)
        </text>
        {/* かぶり(鉄筋の表面) */}
        <line x1={gx0} y1={Y(c)} x2={X(150)} y2={Y(c)} stroke="#4b5563" strokeWidth={2} />
        <line x1={92} y1={y0} x2={92} y2={Y(c)} stroke={C.violet} strokeWidth={1.2} />
        <Val how={dC} x={96} y={Y(c) - 6} fontSize={11.5} fontWeight={700} fill={C.violet} style={halo}>
          <tspan fontStyle="italic"><SymT id="s_crc">c</SymT></tspan> = {c}
        </Val>
        <text x={gx0 + 4} y={Y(c) + 14} fontSize={10} fill={C.dim}>
          鉄筋の表面
        </text>
        {/* 中性化の曲線 */}
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2.2} />
        <circle cx={X(CARB.t0)} cy={Y(CARB.x0)} r={5} fill="#fff" stroke={NAVY} strokeWidth={2} />
        <text x={X(CARB.t0) + 8} y={Y(CARB.x0) - 8} fontSize={10.5} fill={NAVY}>
          調査の値
        </text>
        {tc1 <= 150 && (
          <g>
            <circle cx={X(tc1)} cy={Y(c)} r={5} fill={RUST} />
            <line x1={X(tc1)} y1={Y(c)} x2={X(tc1)} y2={yAx} stroke={RUST} strokeDasharray="3 3" />
            <Val how={dTc} x={X(tc1) - 6} y={Y(c) + 16} textAnchor="end" fontSize={12} fontWeight={700} fill={RUST} style={halo}>
              届くまで {tn(tc1, 0)} 年
            </Val>
          </g>
        )}
        {/* いまの年数 */}
        <line x1={X(t)} y1={y0} x2={X(t)} y2={yAx} stroke={GRAY} strokeWidth={1} strokeDasharray="4 3" />
        <circle cx={X(t)} cy={Y(x)} r={4} fill={NAVY} />
        <Val how={dX} x={X(t) + (t > 110 ? -8 : 8)} y={Y(x) + (t > 110 ? -10 : 18)} textAnchor={t > 110 ? 'end' : 'start'} fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          <tspan fontStyle="italic"><SymT id="s_xcarb">x</SymT></tspan> = {tn(x, 1)} mm
        </Val>
        <DragX svg={svg} hit={{ x: X(t) - 22, y: yAx - 22, w: 44, h: 44 }} onX={(px) => setTo((px - gx0) / kx)} onStep={(dd) => setTo(t + dd * 5)} label="年数" valueText={`${t} 年`}>
          <Grip x={X(t)} y={yAx} color={NAVY} r={9} />
        </DragX>
        {/* 値 */}
        <Val how={dT} x={20} y={yAx + 70} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <tspan fontStyle="italic"><SymT id="s_tyr">t</SymT></tspan> = {t} 年
        </Val>
        <Val how={dT0} x={100} y={yAx + 70} fontSize={12} fontWeight={700} fill={C.dim}>
          <SymT id="s_t0">t0</SymT> = {CARB.t0}
        </Val>
        <Val how={dX0} x={170} y={yAx + 70} fontSize={12} fontWeight={700} fill={C.dim}>
          <SymT id="s_x0">x0</SymT> = {CARB.x0} mm
        </Val>
        <Val how={dB} x={270} y={yAx + 70} fontSize={12.5} fontWeight={700} fill={NAVY}>
          <tspan fontStyle="italic"><SymT id="s_bcarb">b</SymT></tspan> = {tn(b, 2)} mm/√年
        </Val>
      </svg>
      <HowToRead
        items={[
          <>紺の曲線が中性化深さ。調査の値(○)を通る √t の曲線で、はじめは速く、だんだん遅くなる。</>,
          <>曲線が鉄筋の表面(かぶりの線)に届く年数が、鉄筋がさび始めうる時期の目安。左の帯で、灰色(中性化した部分)が鉄筋まで届くと、鉄筋が錆色になる。</>,
          <>かぶりを「最も薄い所」に切り替えると、届く年数が大きく縮む(かぶりの 2 乗に比例)。平均のかぶりではなく、薄い所で確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図8-2: 塩害(深さごとの塩化物イオン濃度。時間の軸をつかんで年数を変える) */
export function ChlorideFig() {
  const [t, setT] = useState(30);
  const [rough, setRough] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const D = rough ? CL.Dhigh : CL.Dlow;
  const gx0 = 70;
  const kx = 3.7; // 1 mm あたりの px
  const X = (mm: number) => gx0 + kx * mm;
  const yb = 250;
  const ky = 36; // 1 kg/m³ あたりの px
  const Y = (cc: number) => yb - ky * cc;
  const tx0 = 70; // 時間の軸
  const tkx = 3.7; // 1 年あたりの px
  const TX = (yr: number) => tx0 + tkx * yr;
  const ty = 316;
  const setTo = (v: number) => setT(Math.min(100, Math.max(0, Math.round(v))));
  const cAt = chloride(CL.cover, t, D);
  const tReach = chlorideYears(CL.cover, D);
  const curve = Array.from({ length: 81 }, (_, i) => (i * 100) / 80)
    .map((mm, i) => `${i ? 'L' : 'M'}${X(mm).toFixed(1)},${Y(chloride(mm, t, D)).toFixed(1)}`)
    .join('');
  const z = erfinv(1 - CL.Clim / CL.C0);
  const dC0 = given(`表面の塩化物イオン濃度 C0 = ${CL.C0} kg/m³`, String.raw`C_0 = ${CL.C0}\ \text{kg/m}^3\ \ (\text{与えた値})`, '海からの距離・風・凍結防止剤の使い方で決まる(例の値)。');
  const dClim = given(`腐食が始まるとする濃度 Clim = ${CL.Clim} kg/m³`, String.raw`C_{\lim} = ${CL.Clim}\ \text{kg/m}^3\ \ (\text{与えた値})`, '例の値。実際の値は、適用する基準と、コンクリートの材料で決まる。');
  const dD = given(`見かけの拡散係数 D = ${D} cm²/年`, String.raw`D = ${D}\ \text{cm}^2/\text{年}\ \ (\text{与えた値})`, rough ? '水セメント比の大きい、粗いコンクリートの例。' : '水セメント比の小さい、緻密なコンクリートの例。');
  const dT = given(`年数 t = ${t} 年`, String.raw`t = ${t}\ \text{年}\ \ (\text{つかんで動かした値})`, '塩分を受け始めてからの年数。');
  const dCov = given(`鉄筋の位置(かぶり) c = ${CL.cover} mm`, String.raw`c = ${CL.cover}\ \text{mm}\ \ (\text{与えた値})`, '表面から鉄筋の表面までの深さ。');
  const dCat: Derivation = {
    title: `鉄筋の位置の濃度 = ${tn(cAt, 2)} kg/m³`,
    lines: t > 0 ? [String.raw`C(x, t) = C_0\left\{1 - \mathrm{erf}\left(\frac{x}{2\sqrt{D\,t}}\right)\right\}`, String.raw`= ${CL.C0} \times \left\{1 - \mathrm{erf}\left(\frac{${CL.cover / 10}}{2\sqrt{${D} \times ${t}}}\right)\right\} = ${tn(cAt, 2)}\ \text{kg/m}^3`] : [String.raw`t = 0:\ \ C = 0`],
    note: '表面の濃度が一定のときの、拡散の式(フィックの第 2 法則)の解。x は cm に直して入れた(50 mm = 5 cm)。erf は誤差関数。',
  };
  const dReach: Derivation = {
    title: `鉄筋の位置で Clim に達する年数 ≈ ${tn(tReach, 0)} 年`,
    lines: [
      String.raw`\mathrm{erf}\left(\frac{x}{2\sqrt{D\,t}}\right) = 1 - \frac{C_{\lim}}{C_0}`,
      String.raw`= 1 - \frac{${CL.Clim}}{${CL.C0}} = ${tn(1 - CL.Clim / CL.C0, 3)}`,
      String.raw`\frac{x}{2\sqrt{D\,t}} = ${tn(z, 3)}\ \Rightarrow\ t = \frac{1}{D}\left(\frac{x}{2 \times ${tn(z, 3)}}\right)^2`,
      String.raw`= \frac{1}{${D}}\left(\frac{${CL.cover / 10}}{${tn(2 * z, 3)}}\right)^2 = ${tn(tReach, 1)}\ \text{年}`,
    ],
    note: '年数は、かぶりの 2 乗に比例し、拡散係数に反比例する。',
  };
  return (
    <Fig n="8-2" title="塩害: 塩化物イオンが鉄筋の位置まで入ると、さび始める" caption={`表面の濃度 C0 = ${CL.C0} kg/m³、腐食が始まるとする濃度 Clim = ${CL.Clim} kg/m³、かぶり ${CL.cover} mm(どれも例の値)。表面の濃度は一定とした。`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">コンクリート</span>
        <Seg value={rough} options={[[false, '緻密(D = 0.2)'], [true, '粗い(D = 0.6)']]} onChange={setRough} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">下の時間の軸の ○ をつかんで左右に動かすと、年数が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 340" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="深さごとの塩化物イオン濃度">
        {/* 軸 */}
        <line x1={gx0} y1={yb} x2={X(100)} y2={yb} stroke={C.axis} />
        <line x1={gx0} y1={yb} x2={gx0} y2={Y(5)} stroke={C.axis} />
        {[0, 1, 2, 3, 4, 5].map((v) => (
          <text key={v} x={gx0 - 5} y={Y(v) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={gx0 - 30} y={Y(5) - 10} fontSize={10.5} fill={C.dim}>
          濃度(kg/m³)
        </text>
        {[0, 25, 50, 75, 100].map((mm) => (
          <text key={mm} x={X(mm)} y={yb + 15} textAnchor="middle" fontSize={10} fill={C.dim}>
            {mm}
          </text>
        ))}
        <text x={X(100)} y={yb + 29} textAnchor="end" fontSize={10.5} fill={C.dim}>
          表面からの深さ(mm)
        </text>
        {/* 鉄筋の位置 */}
        <line x1={X(CL.cover)} y1={yb} x2={X(CL.cover)} y2={Y(5)} stroke="#4b5563" strokeWidth={2} />
        <Val how={dCov} x={X(CL.cover) + 6} y={Y(5) + 4} fontSize={11.5} fontWeight={700} fill={C.violet}>
          鉄筋の位置 <tspan fontStyle="italic"><SymT id="s_crc">c</SymT></tspan> = {CL.cover} mm
        </Val>
        {/* 腐食が始まるとする濃度 */}
        <line x1={gx0} y1={Y(CL.Clim)} x2={X(100)} y2={Y(CL.Clim)} stroke={RUST} strokeDasharray="5 3" />
        <Val how={dClim} x={X(100)} y={Y(CL.Clim) - 6} textAnchor="end" fontSize={11.5} fontWeight={700} fill={RUST} style={halo}>
          <SymT id="s_Clim">Clim</SymT> = {CL.Clim}
        </Val>
        {/* 濃度の分布 */}
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2.4} />
        <Val how={dC0} x={gx0 + 6} y={Y(CL.C0) - 6} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_C0">C0</SymT> = {CL.C0}
        </Val>
        <circle cx={X(CL.cover)} cy={Y(cAt)} r={5} fill={cAt >= CL.Clim ? RUST : NAVY} />
        <Val how={dCat} x={X(CL.cover) + 8} y={Y(cAt) + (cAt > 0.6 ? -8 : -14)} fontSize={12.5} fontWeight={700} fill={cAt >= CL.Clim ? RUST : NAVY} style={halo}>
          {tn(cAt, 2)}
        </Val>
        {/* 時間の軸 */}
        <line x1={TX(0)} y1={ty} x2={TX(100)} y2={ty} stroke={GRAY} strokeWidth={3} strokeLinecap="round" />
        {[0, 25, 50, 75, 100].map((yr) => (
          <text key={yr} x={TX(yr)} y={ty + 30} textAnchor="middle" fontSize={10} fill={C.dim}>
            {yr}
          </text>
        ))}
        <text x={TX(100)} y={ty + 44} textAnchor="end" fontSize={10.5} fill={C.dim}>
          年数(年)
        </text>
        {tReach <= 100 && (
          <g>
            <path d={`M${TX(tReach)},${ty - 6}l-6,-10h12z`} fill={RUST} />
            <Val how={dReach} x={TX(tReach) + (tReach > 70 ? -10 : 10)} y={ty - 10} textAnchor={tReach > 70 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={RUST} style={halo}>
              さび始める ≈ {tn(tReach, 0)} 年
            </Val>
          </g>
        )}
        <DragX svg={svg} hit={{ x: TX(t) - 22, y: ty - 22, w: 44, h: 44 }} onX={(px) => setTo((px - tx0) / tkx)} onStep={(dd) => setTo(t + dd * 5)} label="年数" valueText={`${t} 年`}>
          <Grip x={TX(t)} y={ty} color={NAVY} r={9} />
        </DragX>
        <Val how={dT} x={20} y={ty + 4} textAnchor="start" fontSize={12} fontWeight={700} fill={C.ink}>
          <tspan fontStyle="italic"><SymT id="s_tyr">t</SymT></tspan> = {t}
        </Val>
        <Val how={dD} x={X(100)} y={Y(5) + 22} textAnchor="end" fontSize={12} fontWeight={700} fill={C.dim}>
          <tspan fontStyle="italic"><SymT id="s_Dcl">D</SymT></tspan> = {D} cm²/年
        </Val>
      </svg>
      <p className={`mt-1 rounded-lg px-3 py-2 text-[14px] ${cAt >= CL.Clim ? 'bg-rose-50' : 'bg-studio-800'}`}>
        <b>{cAt >= CL.Clim ? `鉄筋の位置の濃度が ${CL.Clim} kg/m³ を超えた。鉄筋がさび始めるとする状態。` : `鉄筋の位置の濃度は ${CL.Clim} kg/m³ より小さい。`}</b>
      </p>
      <HowToRead
        items={[
          <>横が表面からの深さ、縦が塩化物イオンの濃度。紺の曲線が、ある年数の濃度の分布。表面で大きく、深いほど小さい。</>,
          <>年数が経つと、曲線が深い方へ広がる。鉄筋の位置(灰色の縦線)の濃度が、錆色の点線(Clim)を超えると、鉄筋がさび始めるとする。</>,
          <>粗いコンクリート(拡散係数が 3 倍)では、さび始める年数が 1/3 になる。調査では、深さごとの濃度を測り、この曲線に合わせて拡散係数を求める。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図8-3: 疲労き裂の進展(パリス則。応力範囲の棒をつかんで変える) */
export function CrackFig() {
  const [ds, setDs] = useState(50);
  const svg = useRef<SVGSVGElement>(null);
  const N = crackCycles(ds);
  const yrs = cyclesToYears(N);
  const N10 = crackCycles(ds, CRACK.ai, 10);
  const share = N10 / N;
  // 応力範囲の棒
  const sx = 46;
  const sb = 270;
  const sk = 2; // 1 N/mm² あたりの px
  const setTo = (v: number) => setDs(Math.min(100, Math.max(20, Math.round(v / 5) * 5)));
  // グラフ
  const gx0 = 130;
  const gx1 = 460;
  const nice = [0.5, 1, 2, 3, 5, 10, 20, 30, 50];
  const tmax = nice.find((v) => v >= yrs * 1.15) ?? 50;
  const X = (yr: number) => gx0 + ((gx1 - gx0) * yr) / tmax;
  const yb = 270;
  const ka = 3.8; // 1 mm あたりの px
  const Y = (a: number) => yb - ka * a;
  const pts = Array.from({ length: 81 }, (_, i) => (i * N) / 80).map((n) => [cyclesToYears(n), Math.min(CRACK.ac, crackAt(ds, n))]);
  const curve = pts.map(([yr, a], i) => `${i ? 'L' : 'M'}${X(yr).toFixed(1)},${Y(a).toFixed(1)}`).join('');
  const ticks = [0, tmax / 2, tmax];
  const Ns = sci(N);
  const dDs = given(`応力範囲 Δσ = ${ds} N/mm²`, String.raw`\Delta\sigma = ${ds}\ \text{N/mm}^2\ \ (\text{つかんで動かした値})`, 'き裂のある所の、1 回の繰り返しの応力の振れ幅。');
  const dAi = given(`見つけられる長さ ai = ${CRACK.ai} mm`, String.raw`a_i = ${CRACK.ai}\ \text{mm}\ \ (\text{与えた値})`, '点検で見つけられるとした、き裂の長さ(例の値)。点検の方法で変わる。');
  const dAc = given(`限界の長さ ac = ${CRACK.ac} mm`, String.raw`a_c = ${CRACK.ac}\ \text{mm}\ \ (\text{与えた値})`, 'これ以上で部材が急に壊れるとした長さ(例の値)。実際は、残りの断面の強さと、鋼のねばり強さで決まる。');
  const dN: Derivation = {
    title: `ai から ac まで進む回数 N = ${Ns.m}×10${sup(Ns.e)} 回`,
    lines: [
      String.raw`\frac{\mathrm{d}a}{\mathrm{d}N} = C\,\Delta K^{m},\quad \Delta K = \Delta\sigma\sqrt{\pi a}\quad (m = 3)`,
      String.raw`N = \frac{2}{C\,(\Delta\sigma\sqrt{\pi})^3}\left(\frac{1}{\sqrt{a_i}} - \frac{1}{\sqrt{a_c}}\right)`,
      String.raw`= \frac{2}{${tn(CRACK.C * 1e13, 2)} \times 10^{-13} \times (${ds}\sqrt{\pi})^3}\left(\frac{1}{\sqrt{${CRACK.ai}}} - \frac{1}{\sqrt{${CRACK.ac}}}\right) = ${Ns.m} \times 10^{${Ns.e}}\ \text{回}`,
    ],
    note: 'パリス則を、き裂の長さで積分した。C = 5.21×10⁻¹³(a は mm、ΔK は N/mm^(3/2))と m = 3 は、鋼の大気中の例の値。き裂の形の係数は 1 とした。',
  };
  const dY: Derivation = {
    title: `その期間 ≈ ${tn(yrs, yrs < 10 ? 1 : 0)} 年`,
    lines: [String.raw`\frac{N}{${tc(CRACK.perDay)} \times 365} = \frac{${Ns.m} \times 10^{${Ns.e}}}{${tc(CRACK.perDay * 365)}} = ${tn(yrs, 2)}\ \text{年}`],
    note: `1 日 ${cm(CRACK.perDay)} 回、同じ応力範囲で繰り返すとした(例の値)。見つけられる長さから限界の長さまでの期間なので、この間に少なくとも 1 回はき裂を見つけられるよう、点検の間隔を決める。`,
  };
  const dShare: Derivation = {
    title: `5 mm から 10 mm までに使う割合 = ${tn(share * 100, 0)}%`,
    lines: [String.raw`\frac{N(${CRACK.ai} \to 10)}{N(${CRACK.ai} \to ${CRACK.ac})} = \frac{1/\sqrt{${CRACK.ai}} - 1/\sqrt{10}}{1/\sqrt{${CRACK.ai}} - 1/\sqrt{${CRACK.ac}}} = ${tn(share, 3)}`],
    note: '応力範囲によらない。き裂が短いうちに、期間の多くを使う。長くなると急に速く進むので、早く見つけることが大事。',
  };
  const dK: Derivation = {
    title: `限界の長さでの ΔK = ${tn(deltaK(ds, CRACK.ac), 0)} N/mm^(3/2)`,
    lines: [String.raw`\Delta K = \Delta\sigma\sqrt{\pi a_c} = ${ds} \times \sqrt{\pi \times ${CRACK.ac}} = ${tn(deltaK(ds, CRACK.ac), 0)}\ \text{N/mm}^{3/2}`, String.raw`\Delta K(a_i) = ${ds} \times \sqrt{\pi \times ${CRACK.ai}} = ${tn(deltaK(ds, CRACK.ai), 0)}\ \text{N/mm}^{3/2}`],
    note: `き裂が 10 倍に伸びると ΔK は √10 ≈ 3.2 倍、進む速さは その 3 乗で約 ${tn(10 ** 1.5, 0)} 倍。`,
  };
  return (
    <Fig n="8-3" title="疲労き裂: 短いうちはゆっくり、長くなると急に速く進む" caption={`鋼の部材のき裂が、見つけられる長さ ${CRACK.ai} mm から、限界の長さ ${CRACK.ac} mm まで進む様子(パリス則、係数は鋼の大気中の例の値、形の係数は 1)。1 日 ${cm(CRACK.perDay)} 回の繰り返しとした。横軸の目盛りは、応力範囲に合わせて変わる。`}>
      <p className="text-[13px] text-ink-dim">左の応力範囲の棒の先(○)をつかんで上下に動かすと、応力範囲が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 330" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="疲労き裂の長さと年数の関係">
        {/* 応力範囲の棒 */}
        <text x={sx} y={44} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>
          応力範囲
        </text>
        <line x1={sx} y1={sb} x2={sx} y2={sb - sk * 100} stroke={C.axis} strokeWidth={6} strokeLinecap="round" />
        <rect x={sx - 7} y={sb - sk * ds} width={14} height={sk * ds} fill={C.orange} fillOpacity={0.85} />
        {[20, 60, 100].map((v) => (
          <text key={v} x={sx - 14} y={sb - sk * v + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <DragX svg={svg} axis="y" hit={{ x: sx - 22, y: sb - sk * ds - 22, w: 44, h: 44 }} onX={(py) => setTo((sb - py) / sk)} onStep={(dd) => setTo(ds + dd * 5)} label="応力範囲" valueText={`${ds} N/mm²`}>
          <Grip x={sx} y={sb - sk * ds} color={C.orange} r={9} dir="y" />
        </DragX>
        <Val how={dDs} x={sx} y={sb + 20} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.orange}>
          <SymT id="s_ds">Δσ</SymT> = {ds}
        </Val>
        <text x={sx} y={sb + 34} textAnchor="middle" fontSize={10} fill={C.dim}>
          N/mm²
        </text>
        {/* グラフ */}
        <line x1={gx0} y1={yb} x2={gx1} y2={yb} stroke={C.axis} />
        <line x1={gx0} y1={yb} x2={gx0} y2={Y(56)} stroke={C.axis} />
        {[0, 10, 20, 30, 40, 50].map((a) => (
          <text key={a} x={gx0 - 5} y={Y(a) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {a}
          </text>
        ))}
        <text x={gx0 - 34} y={Y(56) - 6} fontSize={10.5} fill={C.dim}>
          き裂の長さ(mm)
        </text>
        {ticks.map((v) => (
          <text key={v} x={X(v)} y={yb + 15} textAnchor="middle" fontSize={10} fill={C.dim}>
            {tn(v, 2)}
          </text>
        ))}
        <text x={gx1} y={yb + 29} textAnchor="end" fontSize={10.5} fill={C.dim}>
          年数(年)
        </text>
        <line x1={gx0} y1={Y(CRACK.ac)} x2={gx1} y2={Y(CRACK.ac)} stroke={C.red} strokeDasharray="5 3" />
        <Val how={dAc} x={gx0 + 6} y={Y(CRACK.ac) - 6} fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          限界 <SymT id="s_ac">ac</SymT> = {CRACK.ac}
        </Val>
        <line x1={gx0} y1={Y(CRACK.ai)} x2={gx1} y2={Y(CRACK.ai)} stroke={GRAY} strokeDasharray="5 3" />
        <Val how={dAi} x={gx1} y={Y(CRACK.ai) - 6} textAnchor="end" fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          見つけられる <SymT id="s_ai">ai</SymT> = {CRACK.ai}
        </Val>
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2.4} />
        {/* 10 mm の点 */}
        <line x1={X(cyclesToYears(N10))} y1={Y(10)} x2={X(cyclesToYears(N10))} y2={yb} stroke={NAVY} strokeDasharray="2 3" />
        <circle cx={X(cyclesToYears(N10))} cy={Y(10)} r={4} fill={NAVY} />
        <Val how={dShare} x={X(cyclesToYears(N10)) - 6} y={Y(10) - 22} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          10 mm まで {tn(share * 100, 0)}%
        </Val>
        <circle cx={X(yrs)} cy={Y(CRACK.ac)} r={5} fill={C.red} />
        <Val how={dY} x={X(yrs) - 8} y={Y(CRACK.ac) + 18} textAnchor="end" fontSize={12.5} fontWeight={700} fill={C.red} style={halo}>
          ≈ {tn(yrs, yrs < 10 ? 1 : 0)} 年
        </Val>
        <Val how={dK} x={X(yrs) - 8} y={Y(CRACK.ac) + 36} textAnchor="end" fontSize={11} fontWeight={700} fill={C.dim} style={halo}>
          そこで <SymT id="s_dK">ΔK</SymT> = {tn(deltaK(ds, CRACK.ac), 0)}
        </Val>
        <Val how={dN} x={gx0} y={yb + 50} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_ai">ai</SymT> → <SymT id="s_ac">ac</SymT> の回数 <tspan fontStyle="italic"><SymT id="s_Ncyc">N</SymT></tspan> = {Ns.m}×10{sup(Ns.e)} 回
        </Val>
      </svg>
      <HowToRead
        items={[
          <>紺の曲線が、き裂の長さと年数の関係。はじめは横に寝ていて(ゆっくり)、最後は立ち上がる(急に速い)。</>,
          <>見つけられる長さから 10 mm までで、全体の期間の約 4 割を使う。長くなってから見つけても、残りの期間は短い。</>,
          <>応力範囲を 2 倍にすると、期間は 1/8(3 乗に反比例)。応力範囲を下げる補強(当て板・構造の改良)は、き裂の進みを大きく遅らせる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図8-4: 鉄筋の腐食と曲げ耐力(拡大した鉄筋の円の端をつかんで、断面の減少を変える) */
export function ResidualFig() {
  const [eta, setEta] = useState(0.1);
  const svg = useRef<SVGSVGElement>(null);
  const r = rcResidual(eta);
  const r0 = rcResidual(0);
  const eL = etaLimit();
  const ks = 0.34; // 断面: 1 mm あたりの px
  const sx0 = 26;
  const sy0 = 60;
  const hsec = 650;
  const cx = 320;
  const cy = 120;
  const R0 = 50; // 拡大した鉄筋の半径(腐食前)
  const Rr = R0 * Math.sqrt(1 - eta);
  const setTo = (v: number) => setEta(Math.min(0.5, Math.max(0, Math.round(v * 100) / 100)));
  const bx0 = 236;
  const kb = 0.62; // 1 kN·m あたりの px
  const dEta = given(`鉄筋の断面の減少率 η = ${tn(eta * 100, 0)}%`, String.raw`\eta = ${tn(eta, 2)}\ \ (\text{つかんで動かした値})`, 'はつり出した鉄筋の径や重さから求める(3 本とも同じだけ減ったとした)。');
  const dAs = given(`腐食前の鉄筋の断面積 As = ${cm(RCB.As)} mm²`, String.raw`A_s = ${tc(RCB.As)}\ \text{mm}^2\ \ (\text{与えた値、3-D25})`, 'A1-3 と同じ断面(幅 400 mm、有効高さ 600 mm、SD345、24 N/mm²)。');
  const dAs1: Derivation = { title: `腐食した後の鉄筋の断面積 As' = ${cm(r.As1)} mm²`, lines: [String.raw`A_s(1 - \eta) = ${tc(RCB.As)} \times (1 - ${tn(eta, 2)}) = ${tc(r.As1)}\ \text{mm}^2`] };
  const dMu: Derivation = {
    title: `腐食した後の曲げ耐力 Mu = ${tn(r.Mu, 1)} kN·m`,
    lines: [
      String.raw`a = \frac{A_s(1 - \eta)\,f_y}{0.85\,f'_c\,b} = \frac{${tc(r.As1)} \times ${RCB.fy}}{0.85 \times ${RCB.fc} \times ${RCB.b}} = ${tn(r.a, 1)}\ \text{mm}`,
      String.raw`M_u = A_s(1 - \eta)\,f_y\left(d - \frac{a}{2}\right) = ${tc(r.As1)} \times ${RCB.fy} \times \left(${RCB.d} - \frac{${tn(r.a, 1)}}{2}\right)`,
      String.raw`= ${tn(r.Mu, 1)}\ \text{kN}\cdot\text{m}\ \ (\text{腐食前は}\ ${tn(r0.Mu, 1)})`,
    ],
    note: 'A1-3 の等価応力ブロックの式に、減った鉄筋の断面積を入れた。付着の低下・かぶりの剥がれ・局部的な深い腐食(孔食)は考えていないので、実際の耐力はこれより下がることがある。',
  };
  const dMd = given(`必要な曲げ耐力 Md = ${RCB.Mreq} kN·m`, String.raw`M_d = ${RCB.Mreq}\ \text{kN}\cdot\text{m}\ \ (\text{与えた値})`, '部材に求められる曲げの強さ(例の値)。');
  const dRatio: Derivation = {
    title: `Mu ÷ Md = ${tn(r.ratio, 2)}`,
    lines: [String.raw`\frac{M_u}{M_d} = \frac{${tn(r.Mu, 1)}}{${RCB.Mreq}} = ${tn(r.ratio, 3)}`],
    note: `η ≈ ${tn(eL * 100, 1)}% で 1 を下回る(必要な耐力を満たさなくなる)。`,
  };
  const ok = r.Mu >= RCB.Mreq;
  return (
    <Fig n="8-4" title="残存性能: 鉄筋がさびて細ると、曲げ耐力が下がる" caption={`A1-3 と同じ梁の断面(幅 ${RCB.b} mm、有効高さ ${RCB.d} mm、3-D25、SD345、${RCB.fc} N/mm²)。腐食で、3 本の鉄筋の断面積が同じ割合で減るとした。必要な曲げ耐力 ${RCB.Mreq} kN·m は例の値。`}>
      <p className="text-[13px] text-ink-dim">右の拡大した鉄筋の円の端(○)をつかんで左右に動かすと、腐食で減った断面の割合が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 282" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="鉄筋の腐食と曲げ耐力">
        {/* 断面 */}
        <text x={sx0} y={sy0 - 12} fontSize={11.5} fontWeight={700} fill={C.ink}>
          梁の断面
        </text>
        <rect x={sx0} y={sy0} width={ks * RCB.b} height={ks * hsec} fill="#e5e7eb" stroke={GRAY} strokeWidth={1.5} />
        <rect x={sx0} y={sy0} width={ks * RCB.b} height={ks * r.a} fill={C.comp} fillOpacity={0.25} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <circle cx={sx0 + ks * (80 + 120 * i)} cy={sy0 + ks * RCB.d} r={ks * 12.7 * 1.8} fill={RUST} fillOpacity={eta > 0 ? 0.35 : 0} />
            <circle cx={sx0 + ks * (80 + 120 * i)} cy={sy0 + ks * RCB.d} r={ks * 12.7 * 1.8 * Math.sqrt(1 - eta)} fill="#374151" />
          </g>
        ))}
        {eta >= 0.03 && <path d={`M${sx0 + ks * 80},${sy0 + ks * hsec}l-4,-10l5,-6M${sx0 + ks * 320},${sy0 + ks * hsec}l3,-12l-4,-6`} fill="none" stroke={RUST} strokeWidth={1.4} />}
        <text x={sx0 + (ks * RCB.b) / 2} y={sy0 + ks * hsec + 16} textAnchor="middle" fontSize={10} fill={C.dim}>
          (鉄筋は大きく描いた)
        </text>
        {/* 拡大した鉄筋 */}
        <text x={cx} y={cy - R0 - 14} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>
          鉄筋 1 本(拡大)
        </text>
        <circle cx={cx} cy={cy} r={R0} fill={RUST} fillOpacity={0.3} stroke={GRAY} strokeDasharray="4 3" />
        <circle cx={cx} cy={cy} r={Rr} fill="#374151" />
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={10.5} fill="#fff">
          残った断面
        </text>
        <DragX svg={svg} hit={{ x: cx + Rr - 22, y: cy - 22, w: 44, h: 44 }} onX={(px) => setTo(1 - ((px - cx) / R0) ** 2)} onStep={(dd) => setTo(eta - dd * 0.02)} label="鉄筋の断面の減少率" valueText={`${tn(eta * 100, 0)}%`}>
          <Grip x={cx + Rr} y={cy} color={RUST} r={9} />
        </DragX>
        <Val how={dEta} x={cx + R0 + 14} y={cy - 26} fontSize={12.5} fontWeight={700} fill={RUST} style={halo}>
          <SymT id="s_eta">η</SymT> = {tn(eta * 100, 0)}%
        </Val>
        <Val how={dAs1} x={cx} y={cy + R0 + 20} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>
          <SymT id="s_As1">As'</SymT> = {cm(r.As1)} mm²
        </Val>
        <Val how={dAs} x={cx} y={cy + R0 + 38} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.dim}>
          腐食前 <SymT id="s_As">As</SymT> = {cm(RCB.As)}
        </Val>
        {/* 曲げ耐力の棒 */}
        <text x={bx0 - 66} y={262} fontSize={11.5} fontWeight={700} fill={C.ink}>
          曲げ耐力
        </text>
        <rect x={bx0} y={250} width={kb * r0.Mu} height={14} fill="none" stroke={GRAY} strokeDasharray="3 3" />
        <rect x={bx0} y={250} width={kb * r.Mu} height={14} fill={ok ? NAVY : C.red} />
        <Val how={dMu} x={bx0 + 4} y={282} fontSize={12.5} fontWeight={700} fill={ok ? NAVY : C.red}>
          <SymT id="s_Mu">Mu</SymT> = {tn(r.Mu, 1)}
        </Val>
        <line x1={bx0 + kb * RCB.Mreq} y1={240} x2={bx0 + kb * RCB.Mreq} y2={272} stroke={C.ink} strokeWidth={2} />
        <Val how={dMd} x={bx0 + kb * RCB.Mreq + 4} y={236} fontSize={11.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_Md">Md</SymT> = {RCB.Mreq}
        </Val>
        <Val how={dRatio} x={bx0 + 110} y={282} fontSize={12.5} fontWeight={700} fill={ok ? NAVY : C.red}>
          <SymT id="s_Mu">Mu</SymT> ÷ <SymT id="s_Md">Md</SymT> = {tn(r.ratio, 2)}
        </Val>
        <text x={bx0} y={300} fontSize={10} fill={C.dim}>
          点線の枠は腐食前({tn(r0.Mu, 1)} kN·m)
        </text>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`M_u = A_s(1 - \eta)\,f_y\left(d - \frac{a}{2}\right) = ${tn(r.Mu, 1)}\ \text{kN}\cdot\text{m}`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>右の円が、鉄筋 1 本の断面。錆色の輪が、さびて失われた部分。左の断面の紺の帯は、圧縮側の等価応力ブロック。</>,
          <>曲げ耐力は、鉄筋の断面積にほぼ比例して下がる。この例では、断面が約 {tn(eL * 100, 0)}% 減ると、必要な耐力を下回る。</>,
          <>さびは体積が増えるので、断面が数 % 減っただけで、かぶりにひび割れ(錆汁)が出る。ひび割れの段階で見つけて直す(予防保全)と、耐力が下がる前に止められる。</>,
        ]}
      />
    </Fig>
  );
}
