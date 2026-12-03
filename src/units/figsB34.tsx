import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { HOLE, kirsch, kirschAvg, mohr } from './b3calc.ts';
import { GRAY, Is, NAVY, SVG_STYLE, Status, VIOLET, given, halo, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.4-1: モールの円(σx・σy・τxy の ○ をそれぞれ左右に動かす) */
type K = 'sx' | 'sy' | 'txy';
const ROWS: { k: K; lo: number; hi: number; name: string; id: string; m: string; s: string; color: string }[] = [
  { k: 'sx', lo: -150, hi: 150, name: 'x 方向の垂直応力', id: 's_sx34', m: 'σ', s: 'x', color: C.teal },
  { k: 'sy', lo: -150, hi: 150, name: 'y 方向の垂直応力', id: 's_syy', m: 'σ', s: 'y', color: NAVY },
  { k: 'txy', lo: -100, hi: 100, name: 'せん断応力', id: 's_txy', m: 'τ', s: 'xy', color: VIOLET },
];
export function MohrFig() {
  const [v, setV] = useState<Record<K, number>>({ sx: 120, sy: -40, txy: 30 });
  const svg = useRef<SVGSVGElement>(null);
  const m = mohr(v.sx, v.sy, v.txy);
  const k = 0.7;
  const cx0 = 240;
  const cy = 175;
  const X = (s: number) => cx0 + s * k;
  const Y = (t: number) => cy - t * k;
  const ax0 = 80;
  const ax1 = 420;
  const rowY = (i: number) => 350 + i * 58;
  const RX = (r: (typeof ROWS)[number], val: number) => ax0 + ((val - r.lo) / (r.hi - r.lo)) * (ax1 - ax0);
  const setTo = (kk: K, val: number) => {
    const r = ROWS.find((q) => q.k === kk)!;
    setV({ ...v, [kk]: Math.round(Math.min(r.hi, Math.max(r.lo, val)) / 5) * 5 });
  };
  const dC: Derivation = {
    title: `円の中心 ${tn(m.c, 1)}、半径 ${tn(m.R, 1)} N/mm²`,
    lines: [String.raw`\text{中心} = \frac{\sigma_x + \sigma_y}{2} = \frac{${v.sx} + (${v.sy})}{2} = ${tn(m.c, 1)}`, String.raw`\text{半径} = \sqrt{\left(\frac{\sigma_x - \sigma_y}{2}\right)^2 + \tau_{xy}^2} = \sqrt{${tn((v.sx - v.sy) / 2, 1)}^2 + ${v.txy}^2} = ${tn(m.R, 1)}`],
    note: '円の上の点が、向きを変えたときの面の応力。横の軸と交わる 2 点が主応力。',
  };
  const d1: Derivation = { title: `最大主応力 σ1 = ${tn(m.s1, 1)} N/mm²`, lines: [String.raw`\sigma_1 = ${tn(m.c, 1)} + ${tn(m.R, 1)} = ${tn(m.s1, 1)}\ \mathrm{N/mm^2}`], note: `中心 + 半径。主応力の向きは x 軸から ${tn(m.th, 1)}°。` };
  const d2: Derivation = { title: `最小主応力 σ2 = ${tn(m.s2, 1)} N/mm²`, lines: [String.raw`\sigma_2 = ${tn(m.c, 1)} - ${tn(m.R, 1)} = ${tn(m.s2, 1)}\ \mathrm{N/mm^2}`], note: '中心 − 半径。負は圧縮。' };
  const dvm: Derivation = {
    title: `ミーゼス応力 σvm = ${tn(m.vm, 1)} N/mm²`,
    lines: [String.raw`\sigma_{vm} = \sqrt{\sigma_x^2 - \sigma_x \sigma_y + \sigma_y^2 + 3 \tau_{xy}^2}`, String.raw`= \sqrt{${v.sx}^2 - (${v.sx})(${v.sy}) + (${v.sy})^2 + 3 \times ${v.txy}^2} = ${tn(m.vm, 1)}`],
    note: '常に正。引張か圧縮かの情報がない。鋼の降伏の判定に使う。',
  };
  const tens = m.s1 > 0 && m.s2 < 0;
  return (
    <Fig n="B3.4-1" title="モールの円: 同じ応力の状態から、主応力もミーゼス応力も出る。照査式に合う量を選ぶ" caption="平面応力の状態(N/mm²)。初めは例題の σx = 120、σy = −40、τxy = 30。">
      <p className="text-[13px] text-ink-dim">下の 3 本の軸の ○ をつかんで左右に動かすと、応力の成分が変わり、円と主応力・ミーゼス応力が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 480" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="モールの円">
        <line x1={40} y1={cy} x2={460} y2={cy} stroke={C.axis} pointerEvents="none" />
        <line x1={cx0} y1={50} x2={cx0} y2={300} stroke={C.axis} pointerEvents="none" />
        <text x={458} y={cy - 6} textAnchor="end" fontSize={10.5} fill={C.dim}>
          垂直応力 →
        </text>
        <text x={cx0 + 6} y={58} fontSize={10.5} fill={C.dim}>
          せん断応力
        </text>
        <circle cx={X(m.c)} cy={cy} r={m.R * k} fill={C.teal} fillOpacity={0.08} stroke={C.teal} strokeWidth={2} pointerEvents="none" />
        <line x1={X(v.sx)} y1={Y(v.txy)} x2={X(v.sy)} y2={Y(-v.txy)} stroke={GRAY} strokeDasharray="4 3" pointerEvents="none" />
        <circle cx={X(v.sx)} cy={Y(v.txy)} r={4.5} fill={C.teal} pointerEvents="none" />
        <circle cx={X(v.sy)} cy={Y(-v.txy)} r={4.5} fill={NAVY} pointerEvents="none" />
        <circle cx={X(m.s1)} cy={cy} r={4.5} fill={C.red} pointerEvents="none" />
        <circle cx={X(m.s2)} cy={cy} r={4.5} fill={C.red} pointerEvents="none" />
        <Val how={dC} x={X(m.c)} y={cy + 16} textAnchor="middle" fontSize={10.5} fill={GRAY} style={halo}>
          中心
        </Val>
        <Val how={d1} x={X(m.s1) + 6} y={cy - 8} fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          <Is id="s_sp1" m="σ" s="1" />
        </Val>
        <Val how={d2} x={X(m.s2) - 6} y={cy - 8} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          <Is id="s_sp2" m="σ" s="2" />
        </Val>
        {/* 値の欄(位置は固定) */}
        <Val how={d1} x={40} y={48} fontSize={12} fill={C.red} style={halo}>
          σ1 = {tn(m.s1, 1)}
        </Val>
        <Val how={d2} x={40} y={66} fontSize={12} fill={C.red} style={halo}>
          σ2 = {tn(m.s2, 1)}
        </Val>
        <Val how={dvm} x={460} y={48} textAnchor="end" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          <Is id="s_svm" m="σ" s="vm" /> = {tn(m.vm, 1)}
        </Val>
        <Val how={dC} x={460} y={66} textAnchor="end" fontSize={11} fill={GRAY} style={halo}>
          半径 {tn(m.R, 1)}
        </Val>
        {ROWS.map((r, i) => (
          <g key={r.k}>
            <line x1={ax0} y1={rowY(i)} x2={ax1} y2={rowY(i)} stroke={C.axis} pointerEvents="none" />
            <line x1={RX(r, 0)} y1={rowY(i) - 5} x2={RX(r, 0)} y2={rowY(i) + 5} stroke={C.axis} pointerEvents="none" />
            <Val
              how={given(`${r.name} = ${v[r.k]} N/mm²`, String.raw`${r.k === 'txy' ? String.raw`\tau_{xy}` : String.raw`\sigma_${r.s}`} = ${v[r.k]}\ \mathrm{N/mm^2}\ \ (\text{つかんで動かした値})`, '引張を正とする。')}
              x={ax0}
              y={rowY(i) - 26}
              fontSize={12}
              fill={r.color}
              style={halo}
            >
              <Is id={r.id} m={r.m} s={r.s} /> = {v[r.k]}
            </Val>
            <DragX svg={svg} hit={{ x: RX(r, v[r.k]) - 22, y: rowY(i) - 22, w: 44, h: 44 }} onX={(px) => setTo(r.k, r.lo + ((px - ax0) / (ax1 - ax0)) * (r.hi - r.lo))} onStep={(d) => setTo(r.k, v[r.k] + d * 5)} label={r.name} valueText={`${v[r.k]} N/mm²`}>
              <Grip x={RX(r, v[r.k])} y={rowY(i)} color={r.color} r={9} />
            </DragX>
          </g>
        ))}
      </svg>
      <Status>
        主応力 <ValB how={d1}>{tn(m.s1, 1)}</ValB>・<ValB how={d2}>{tn(m.s2, 1)}</ValB>、ミーゼス応力 <ValB how={dvm}>{tn(m.vm, 1)}</ValB> N/mm²。
        {tens ? ' 引張と圧縮が混ざっているが、ミーゼス応力は正の値 1 つだけで、その情報がない。' : m.s1 <= 0 ? ' 両方とも圧縮。ミーゼス応力の値だけでは、圧縮であることが分からない。' : ' 両方とも引張。'}
      </Status>
      <HowToRead
        items={[
          <>上がモールの円。青緑の点が x 面の応力(σx, τxy)、紺の点が y 面の応力。円が横の軸と交わる赤い点が主応力。</>,
          <>ミーゼス応力は、3 つの成分を 1 つの正の値にまとめたもの。鋼の降伏の判定には使えるが、コンクリートのひび割れ・圧壊、座屈の判定には使えない。</>,
          <>コンター図の応力の種類(主応力・ミーゼス・成分)と座標系を確かめ、照査式に合う量で照査させる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.4-2: 円孔の縁の応力集中と、要素で平均した値(要素の寸法の ○ を左右に動かす) */
export function HoleFig() {
  const [e, setE] = useState(25);
  const svg = useRef<SVGSVGElement>(null);
  const a = HOLE.a;
  const x0 = 90;
  const x1 = 440;
  const RMAX = 3; // r/a
  const X = (rho: number) => x0 + ((rho - 1) / (RMAX - 1)) * (x1 - x0);
  const Y = (k: number) => 280 - (k / 3.3) * 200;
  const setTo = (v: number) => setE(Math.round(Math.min(60, Math.max(2, v))));
  const avg = kirschAvg(e);
  const mid = kirsch(1 + e / (2 * a));
  const curve: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const rho = 1 + (i / 80) * (RMAX - 1);
    curve.push(`${i ? 'L' : 'M'}${X(rho).toFixed(1)},${Y(kirsch(rho)).toFixed(1)}`);
  }
  const dPeak: Derivation = {
    title: `孔の縁の応力 = 3 σ0 = ${3 * HOLE.s0} N/mm²`,
    lines: [String.raw`\frac{\sigma}{\sigma_0} = 1 + \frac{1}{2}\left(\frac{a}{r}\right)^2 + \frac{3}{2}\left(\frac{a}{r}\right)^4,\quad r = a \Rightarrow 3`],
    note: '無限に広い板の円孔の、引張と直角の断面の応力(キルシュの解)。縁で遠くの応力の 3 倍になり、半径ほど離れると 1.2 倍程度に下がる。',
  };
  const dAvg: Derivation = {
    title: `要素の平均 = ${tn(avg, 2)} σ0 = ${tn(avg * HOLE.s0, 0)} N/mm²`,
    lines: [String.raw`\frac{\text{縁から ${e} mm の間の平均}}{\sigma_0} = ${tn(avg, 3)}`],
    note: '縁から長さ e の要素で応力を平均した値。要素が大きいほど、ピークを小さく見る。',
  };
  const dMid: Derivation = {
    title: `要素の中央の値 = ${tn(mid, 2)} σ0`,
    lines: [String.raw`r = a + \frac{e}{2} = ${tn(a + e / 2, 1)}\ \mathrm{mm} \Rightarrow \frac{\sigma}{\sigma_0} = ${tn(mid, 3)}`],
    note: '積分点(要素の中)の値を見た場合。節点に外挿・平均した値は、さらに別の値になる。',
  };
  const dE = given(`要素の寸法 e = ${e} mm`, String.raw`e = ${e}\ \mathrm{mm},\quad a = ${a}\ \mathrm{mm}\ \ (\text{つかんで動かした値・例の値})`, '孔の縁に接する 1 つ目の要素の、半径の方向の寸法。');
  return (
    <Fig n="B3.4-2" title="応力集中と平均化: 同じ応力の分布でも、要素の大きさと取り出し方で読む値が変わる" caption={`半径 ${a} mm の円孔のある広い板を、遠くの応力 σ0 = ${HOLE.s0} N/mm² で引っ張った場合(キルシュの解。値は例)。`}>
      <p className="text-[13px] text-ink-dim">横の軸の ○ をつかんで左右に動かすと、孔の縁の要素の寸法が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 300" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="円孔の縁の応力と要素の平均">
        <rect x={20} y={70} width={60} height={200} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <path d={`M80,${Y(0) - 0}A40,40 0 0 0 80,${Y(0) - 80}`} fill="#fff" stroke={GRAY} pointerEvents="none" />
        <text x={50} y={60} textAnchor="middle" fontSize={10} fill={C.dim}>
          孔
        </text>
        <line x1={x0} y1={Y(0)} x2={x1} y2={Y(0)} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={Y(0)} x2={x0} y2={Y(3.3)} stroke={C.axis} pointerEvents="none" />
        {[1, 2, 3].map((q) => (
          <g key={q} pointerEvents="none">
            <line x1={x0} y1={Y(q)} x2={x1} y2={Y(q)} stroke="#e2e8f0" />
            <text x={x0 - 6} y={Y(q) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
              {q}σ0
            </text>
          </g>
        ))}
        {[1, 1.5, 2, 2.5, 3].map((q) => (
          <text key={q} x={X(q)} y={Y(0) + 34} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {q}a
          </text>
        ))}
        <rect x={X(1)} y={Y(avg)} width={X(1 + e / a) - X(1)} height={Y(0) - Y(avg)} fill={C.amber} fillOpacity={0.2} stroke={C.amber} pointerEvents="none" />
        <path d={curve.join('')} fill="none" stroke={C.red} strokeWidth={2.2} pointerEvents="none" />
        <circle cx={X(1)} cy={Y(3)} r={4.5} fill={C.red} pointerEvents="none" />
        <circle cx={X(1 + e / (2 * a))} cy={Y(mid)} r={4} fill={NAVY} pointerEvents="none" />
        <Val how={dPeak} x={X(1) + 8} y={Y(3) - 6} fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          縁のピーク 3σ0
        </Val>
        <Val how={dAvg} x={x1} y={70} textAnchor="end" fontSize={12} fontWeight={700} fill={C.amber} style={halo}>
          要素の平均 {tn(avg, 2)}σ0
        </Val>
        <Val how={dMid} x={x1} y={90} textAnchor="end" fontSize={12} fill={NAVY} style={halo}>
          要素の中央 {tn(mid, 2)}σ0
        </Val>
        <text x={x1} y={Y(0) + 50} textAnchor="end" fontSize={9.5} fill={C.dim}>
          孔の中心からの距離 r
        </text>
        <DragX svg={svg} hit={{ x: X(1 + e / a) - 22, y: Y(0) - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - x0) / (x1 - x0)) * (RMAX - 1) * a)} onStep={(d) => setTo(e + d * 2)} label="要素の寸法" valueText={`${e} mm`}>
          <Grip x={X(1 + e / a)} y={Y(0)} color={C.amber} r={9} />
        </DragX>
        <Val how={dE} x={x1} y={110} textAnchor="end" fontSize={11} fill={GRAY} style={halo}>
          要素の寸法 {e} mm
        </Val>
      </svg>
      <Status>
        縁のピークは <ValB how={dPeak}>{3 * HOLE.s0}</ValB> N/mm²。寸法 {e} mm の要素で平均すると <ValB how={dAvg}>{tn(avg * HOLE.s0, 0)}</ValB> N/mm²(ピークの {tn((avg / 3) * 100, 0)} %)。
        {e >= 25 ? ' 粗い要素では応力集中が見えない。疲労など、ピークで決まる照査に使ってはいけない。' : ' 細かい要素ほどピークに近づく。円孔のように丸い縁なら、特異点と違って収束する。'}
      </Status>
      <HowToRead
        items={[
          <>赤の曲線が理論の応力の分布、黄の帯が縁の 1 つ目の要素で平均した値。紺の点は要素の中央の値。</>,
          <>応力集中(丸い縁)は、細かくすれば一定の値に収束する。入隅のような特異点は収束しない(図B3.2-2)。</>,
          <>局部のピークで判定するのか、断面の平均(膜応力)で判定するのかを、照査式に合わせて確かめる。</>,
        ]}
      />
    </Fig>
  );
}
