import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { SPR, THERM, rotSpring, thermal } from './b3calc.ts';
import { GRAY, I, Is, NAVY, SVG_STYLE, Status, VIOLET, given, halo, logPos, logVal, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.3-1: 支点の回転ばね(ばねの ○ を左右に動かす。対数の軸) */
const KLO = 100;
const KHI = 1e7;
export function SpringFig() {
  const [f, setF] = useState(0.5); // 対数の軸の位置(0〜1)
  const svg = useRef<SVGSVGElement>(null);
  const atPin = f <= 0.001;
  const atFix = f >= 0.999;
  const k = atPin ? 0 : atFix ? Infinity : logVal(f, KLO, KHI);
  const r = rotSpring(k);
  const ax0 = 60;
  const ax1 = 440;
  const X = (ff: number) => ax0 + (ax1 - ax0) * ff;
  const setTo = (v: number) => setF(Math.round(Math.min(1, Math.max(0, v)) * 50) / 50);
  // 梁の曲げの図(上が負の曲げ)
  const bx0 = 70;
  const bx1 = 410;
  const by = 135;
  const sc = 1.9; // kN·m あたりの px
  const mAt = (t: number) => (SPR.w * SPR.L * SPR.L * t * (1 - t)) / 2 - r.Me;
  const pts: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    pts.push(`${i ? 'L' : 'M'}${(bx0 + (bx1 - bx0) * t).toFixed(1)},${(by + mAt(t) * sc).toFixed(1)}`);
  }
  const kLabel = atPin ? '0(ピン)' : atFix ? '∞(固定)' : `${tn(k / 1000, k < 1e4 ? 2 : 0)}×10³`;
  const dMe: Derivation = {
    title: `端の曲げ Me = ${tn(r.Me, 1)} kN·m`,
    lines: [
      String.raw`M_e = \frac{w L^2}{12}\cdot\frac{k L}{k L + 2 EI}`,
      atFix ? String.raw`= ${tn(r.MF, 0)} \times 1 = ${tn(r.Me, 1)}\ \mathrm{kN\cdot m}` : String.raw`= ${tn(r.MF, 0)} \times \frac{${tn(k * SPR.L, 0)}}{${tn(k * SPR.L, 0)} + ${tn(2 * SPR.EI, 0)}} = ${tn(r.Me, 1)}\ \mathrm{kN\cdot m}`,
    ],
    note: `wL²/12 = ${tn(r.MF, 0)} kN·m は両端固定の端の曲げ。EI = ${SPR.EI.toLocaleString()} kN·m²(例の値)。ばねの剛さ k が梁の EI/L と同じくらいのとき、ちょうど中間になる。`,
  };
  const dMid: Derivation = {
    title: `中央の曲げ = ${tn(r.Mmid, 1)} kN·m`,
    lines: [String.raw`\frac{w L^2}{8} - M_e = ${tn((SPR.w * SPR.L ** 2) / 8, 0)} - ${tn(r.Me, 1)} = ${tn(r.Mmid, 1)}\ \mathrm{kN\cdot m}`],
    note: '単純梁の中央の曲げ wL²/8 から、端の曲げを引く。ピンなら 45、固定なら 15(例題)。',
  };
  const dK = given(`回転ばね k = ${kLabel} kN·m/rad`, atPin ? String.raw`k = 0\ \ (\text{ピン})` : atFix ? String.raw`k = \infty\ \ (\text{固定})` : String.raw`k = ${tn(k, 0)}\ \mathrm{kN\cdot m/rad}\ \ (\text{つかんで動かした値})`, '支点が 1 rad 回るのに要る曲げ。ボルト接合・支承・基礎の回転のしにくさ。');
  return (
    <Fig n="B3.3-1" title="支点の回転ばね: 固定とピンの間で、中央の曲げは 15〜45 kN·m の間を動く" caption="例題のスパン 6 m・等分布荷重 10 kN/m の梁の両端に、同じ回転ばねを入れた場合。EI は例の値。">
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、両端の回転ばねの剛さが変わる(対数の軸。左の端がピン、右の端が固定)。</p>
      <svg ref={svg} viewBox="0 30 480 290" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="支点の回転ばねと曲げ">
        <text x={bx0} y={48} fontSize={12} fill={C.dim}>
          曲げモーメント図(下が正の曲げ)
        </text>
        <line x1={bx0} y1={by} x2={bx1} y2={by} stroke={NAVY} strokeWidth={3} pointerEvents="none" />
        <path d={pts.join('') + `L${bx1},${by}L${bx0},${by}Z`} fill={C.teal} fillOpacity={0.15} stroke={C.teal} strokeWidth={2} pointerEvents="none" />
        {[bx0, bx1].map((x) => (
          <g key={x} pointerEvents="none">
            <path d={`M${x},${by}l-8,14h16z`} fill="#fff" stroke={NAVY} />
            <circle cx={x} cy={by} r={9} fill="none" stroke={VIOLET} strokeWidth={2} strokeDasharray={atPin ? '2 3' : undefined} />
          </g>
        ))}
        <Val how={dMe} x={bx0} y={70} fontSize={13} fontWeight={700} fill={C.red} style={halo}>
          端 <Is id="s_Mend" m="M" s="e" /> = −{tn(r.Me, 1)}
        </Val>
        <Val how={dMid} x={bx1} y={70} textAnchor="end" fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
          中央 {tn(r.Mmid, 1)} kN·m
        </Val>
        <line x1={ax0} y1={270} x2={ax1} y2={270} stroke={C.axis} pointerEvents="none" />
        <text x={ax0} y={292} textAnchor="middle" fontSize={11.5} fill={C.dim}>
          ピン
        </text>
        <text x={ax1} y={292} textAnchor="middle" fontSize={11.5} fill={C.dim}>
          固定
        </text>
        <text x={X(logPos(SPR.EI / SPR.L, KLO, KHI))} y={292} textAnchor="middle" fontSize={11.5} fill={C.dim}>
          k = EI/L
        </text>
        <line x1={X(logPos(SPR.EI / SPR.L, KLO, KHI))} y1={262} x2={X(logPos(SPR.EI / SPR.L, KLO, KHI))} y2={278} stroke={C.axis} pointerEvents="none" />
        <DragX svg={svg} hit={{ x: X(f) - 22, y: 248, w: 44, h: 44 }} onX={(px) => setTo((px - ax0) / (ax1 - ax0))} onStep={(d) => setTo(f + d * 0.02)} label="支点の回転ばね" valueText={`${kLabel} kN·m/rad`}>
          <Grip x={X(f)} y={270} color={VIOLET} r={9} />
        </DragX>
        <Val how={dK} x={ax0} y={240} fontSize={13.5} fill={VIOLET} style={halo}>
          回転ばね <I id="s_krot">k</I> = {kLabel} kN·m/rad
        </Val>
      </svg>
      <Status>
        端の曲げは両端固定の <ValB how={dMe}>{tn(r.fix * 100, 0)} %</ValB>、中央の曲げは <ValB how={dMid}>{tn(r.Mmid, 1)}</ValB> kN·m。
        {atPin || atFix ? ' 片方の極端だけで解くと、もう片方の側で危険側になる部位が出る。' : ' 実物の支えが中間なら、ばねの値の根拠を示させるか、両方の極端で解いて結果を挟ませる。'}
      </Status>
      <HowToRead
        items={[
          <>上が曲げモーメント図、下の軸が両端の回転ばねの剛さ(対数)。紫の丸が回転ばね。</>,
          <>ばねが梁の剛さ EI/L より十分小さければピン、十分大きければ固定とみなせる。その間では、結果がばねの値で大きく変わる。</>,
          <>固定で解くと中央の曲げを、ピンで解くと端の曲げを小さく見積もる。どちらの値で照査したかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.3-2: 拘束のしすぎ(温度の伸びを止める水平ばね。ばねの ○ を動かす) */
const KH_LO = 1e3;
const KH_HI = 1e8;
export function ThermFig() {
  const [f, setF] = useState(1);
  const [dT, setDT] = useState(30);
  const svg = useRef<SVGSVGElement>(null);
  const atFree = f <= 0.001;
  const atFix = f >= 0.999;
  const K = atFree ? 0 : atFix ? Infinity : logVal(f, KH_LO, KH_HI);
  const r = thermal(dT, K);
  const rMax = thermal(dT, Infinity);
  const ax0 = 60;
  const ax1 = 440;
  const X = (ff: number) => ax0 + (ax1 - ax0) * ff;
  const setTo = (v: number) => setF(Math.round(Math.min(1, Math.max(0, v)) * 50) / 50);
  const Klabel = atFree ? '0(動く)' : atFix ? '∞(止める)' : `${tn(K / 1000, K < 1e4 ? 1 : 0)}×10³`;
  const dN: Derivation = {
    title: `温度による軸力 N = ${tn(r.N, 0)} kN`,
    lines: [
      String.raw`N = \frac{E A\,\alpha\,\Delta T}{1 + 2 E A/(K L)}`,
      atFix
        ? String.raw`= ${THERM.EA.toLocaleString()} \times ${THERM.alpha} \times ${dT} = ${tn(r.N, 0)}\ \mathrm{kN}`
        : atFree
          ? String.raw`K = 0 \Rightarrow N = 0`
          : String.raw`= \frac{${THERM.EA.toLocaleString()} \times ${THERM.alpha} \times ${dT}}{1 + 2 \times ${THERM.EA.toLocaleString()}/(${tn(K, 0)} \times ${THERM.L})} = ${tn(r.N, 0)}\ \mathrm{kN}`,
    ],
    note: `EA = ${THERM.EA.toLocaleString()} kN、L = ${THERM.L} m、α = ${THERM.alpha}/℃(例の値)。両端の水平ばね K が直列に入る。K = ∞ は、両端の水平の移動を固定した場合。`,
  };
  const dSig: Derivation = {
    title: `軸方向の応力 = ${tn(r.sig, 1)} N/mm²`,
    lines: [String.raw`\sigma = \frac{N}{A} = \frac{${tn(r.N, 0)} \times 10^3}{${THERM.A.toLocaleString()}} = ${tn(r.sig, 1)}\ \mathrm{N/mm^2}`],
    note: '荷重ではなく、拘束で生じる応力。拘束の条件を変えると消える。',
  };
  const dd = given(`自由に伸びる量 = ${tn(r.d0 * 1000, 1)} mm`, String.raw`\alpha\,\Delta T\,L = ${THERM.alpha} \times ${dT} \times ${THERM.L} \times 10^3 = ${tn(r.d0 * 1000, 1)}\ \mathrm{mm}`, '拘束がなければ、この長さだけ伸びて応力は生じない。');
  const wN = 300 * (r.N / 800);
  return (
    <Fig n="B3.3-2" title="拘束のしすぎ: 両端の水平の移動を止めると、温度の変化だけで大きな軸力が出る" caption="長さ 20 m の梁(軸の剛性 EA・断面積・線膨張係数は例の値)の両端に、同じ水平ばねを入れた模式。">
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、支点の水平ばねの剛さが変わる(対数の軸)。ボタンで温度の変化を切り替える。</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
        <span>温度の変化</span>
        <Seg value={dT} options={[[15, '15 ℃'], [30, '30 ℃'], [45, '45 ℃']]} onChange={setDT} />
      </div>
      <svg ref={svg} viewBox="0 30 480 270" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="支点の水平ばねと温度の軸力">
        <line x1={110} y1={90} x2={370} y2={90} stroke={NAVY} strokeWidth={8} pointerEvents="none" />
        <line x1={370} y1={90} x2={370 + Math.min(40, r.d0 * 1000 * 4 * (1 - r.N / Math.max(1e-9, rMax.N)))} y2={90} stroke={GRAY} strokeWidth={8} strokeOpacity={0.4} pointerEvents="none" />
        {[
          [110, -1],
          [370, 1],
        ].map(([x, s]) => (
          <g key={x} pointerEvents="none">
            <path d={`M${x + s * 4},90 l${s * 8},-6 l${s * 6},12 l${s * 6},-12 l${s * 6},12 l${s * 6},-6`} fill="none" stroke={VIOLET} strokeWidth={2} strokeOpacity={atFree ? 0.25 : 1} />
            <line x1={x + s * 42} y1={74} x2={x + s * 42} y2={106} stroke={NAVY} strokeWidth={3} />
          </g>
        ))}
        <Val how={dd} x={240} y={64} textAnchor="middle" fontSize={12.5} fill={GRAY} style={halo}>
          自由なら {tn(r.d0 * 1000, 1)} mm 伸びる
        </Val>
        <text x={60} y={150} fontSize={12} fill={C.dim}>
          軸力(0〜{tn(rMax.N, 0)} kN)
        </text>
        <rect x={110} y={160} width={300} height={16} fill="#f1f5f9" stroke={C.axis} pointerEvents="none" />
        <rect x={110} y={160} width={Math.max(0, wN)} height={16} fill={r.sig > 40 ? C.red : C.amber} pointerEvents="none" />
        <Val how={dN} x={110} y={196} fontSize={14} fontWeight={700} fill={r.sig > 40 ? C.red : NAVY} style={halo}>
          <I id="s_N">N</I> = {tn(r.N, 0)} kN
        </Val>
        <Val how={dSig} x={410} y={196} textAnchor="end" fontSize={14} fontWeight={700} fill={r.sig > 40 ? C.red : NAVY} style={halo}>
          σ = {tn(r.sig, 1)} N/mm²
        </Val>
        <line x1={ax0} y1={250} x2={ax1} y2={250} stroke={C.axis} pointerEvents="none" />
        <text x={ax0} y={272} textAnchor="middle" fontSize={11.5} fill={C.dim}>
          動く
        </text>
        <text x={ax1} y={272} textAnchor="middle" fontSize={11.5} fill={C.dim}>
          止める
        </text>
        <DragX svg={svg} hit={{ x: X(f) - 22, y: 228, w: 44, h: 44 }} onX={(px) => setTo((px - ax0) / (ax1 - ax0))} onStep={(d) => setTo(f + d * 0.02)} label="支点の水平ばね" valueText={`${Klabel} kN/m`}>
          <Grip x={X(f)} y={250} color={VIOLET} r={9} />
        </DragX>
        <Val how={given(`水平ばね K = ${Klabel} kN/m`, atFree ? String.raw`K = 0` : atFix ? String.raw`K = \infty` : String.raw`K = ${tn(K, 0)}\ \mathrm{kN/m}\ \ (\text{つかんで動かした値})`, '支点が 1 m 動くのに要る水平の力。可動の支承なら小さく、固定の支承・剛な基礎なら大きい。')} x={240} y={226} textAnchor="middle" fontSize={13.5} fill={VIOLET} style={halo}>
          水平ばね <I id="s_Kh33">K</I> = {Klabel} kN/m
        </Val>
      </svg>
      <Status>
        <ValB how={dN}>{tn(r.N, 0)} kN</ValB>(<ValB how={dSig}>{tn(r.sig, 1)} N/mm²</ValB>)の軸力が、温度の変化 {dT} ℃ だけで出る。
        {atFix ? ' 実物の支承が動けるのに、モデルで両端を止めると、この応力は解析の中にしかない。' : atFree ? ' 拘束がなければ伸びるだけで、応力は出ない。' : ' 支承・基礎の水平のばねの値の根拠を確かめる。'}
      </Status>
      <HowToRead
        items={[
          <>上が梁と両端の水平ばね(紫)、下の帯が温度による軸力。</>,
          <>両端を止めると(右の端)、伸びがすべて押し戻されて軸力になる。可動の支承・地盤のばねなら、ほとんど出ない。</>,
          <>支点の近くに大きな応力・反力があるときは、拘束のしすぎを疑い、拘束を変えた感度を求める。</>,
        ]}
      />
    </Fig>
  );
}
