import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { DAM, GWAT, waterWays, westergaard } from './b3calc.ts';
import { GRAY, GREEN, I, Is, NAVY, SVG_STYLE, Status, given, halo, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.8-2: ウェスターガードの動水圧(水面の ○ を上下に動かす。震度はボタン) */
const HLO = 5;
const HHI = 40;
export function WesterFig() {
  const [H, setH] = useState(20);
  const [kh, setKh] = useState(0.2);
  const svg = useRef<SVGSVGElement>(null);
  const w = westergaard(H, kh);
  const base = 260;
  const km = 5; // 1 m あたりの px
  const sp = 0.9; // 1 kPa あたりの px
  const wall = 70;
  const top = base - H * km;
  const setTo = (v: number) => setH(Math.round(Math.min(HHI, Math.max(HLO, v))));
  const dyn: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const y = (i / 40) * H;
    dyn.push(`${i ? 'L' : 'M'}${(wall + westergaard(H, kh, y).p * sp).toFixed(1)},${(top + y * km).toFixed(1)}`);
  }
  const dp: Derivation = {
    title: `底面の動水圧 p = ${tn(w.p, 1)} kPa`,
    lines: [String.raw`p = \frac{7}{8} k_h \gamma_w \sqrt{H y} = 0.875 \times ${kh} \times ${GWAT} \times \sqrt{${H} \times ${H}} = ${tn(w.p, 1)}\ \mathrm{kPa}`],
    note: '剛な鉛直の壁に、水平の地震動が加わるときの、水面から深さ y の動水圧(ウェスターガードの式)。y = H が底面。',
  };
  const dP: Derivation = {
    title: `動水圧の合力 P = ${tn(w.P, 0)} kN/m`,
    lines: [String.raw`P = \frac{7}{12} k_h \gamma_w H^2 = 0.583 \times ${kh} \times ${GWAT} \times ${H}^2 = ${tn(w.P, 0)}\ \mathrm{kN/m}`],
    note: `作用の位置は底面から 0.4H = ${tn(0.4 * H, 1)} m。`,
  };
  const dPs: Derivation = {
    title: `静水圧の合力 = ${tn(w.Ps, 0)} kN/m`,
    lines: [String.raw`\frac{1}{2}\gamma_w H^2 = 0.5 \times ${GWAT} \times ${H}^2 = ${tn(w.Ps, 0)}\ \mathrm{kN/m}`, String.raw`\frac{P}{\text{静水圧}} = \frac{7}{6} k_h = ${tn(w.ratio, 3)}`],
    note: '比は水深によらず、震度だけで決まる。',
  };
  const dH = given(`水深 H = ${H} m`, String.raw`H = ${H}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '例題は 20 m。');
  return (
    <Fig n="B3.8-2" title="動水圧: 地震のとき、壁には静水圧に加えて、震度に比例する水圧がかかる" caption="剛な鉛直の壁(幅 1 m あたり)。青の放物線が動水圧、薄い三角が静水圧(同じ縮尺)。初めは例題の水深 20 m・水平震度 0.2。">
      <p className="text-[13px] text-ink-dim">水面の ○ をつかんで上下に動かすと、水深が変わる。ボタンで水平震度を切り替える。</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
        <span>水平震度</span>
        <Seg value={kh} options={[[0.1, '0.1'], [0.2, '0.2'], [0.3, '0.3']]} onChange={setKh} />
      </div>
      <svg ref={svg} viewBox="0 30 480 340" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="水深と動水圧">
        <rect x={wall - 30} y={base - HHI * km - 10} width={30} height={HHI * km + 10} fill="#cbd5e1" stroke={GRAY} pointerEvents="none" />
        <rect x={wall} y={top} width={400} height={H * km} fill="#e0f2fe" pointerEvents="none" />
        <line x1={wall} y1={base} x2={470} y2={base} stroke={NAVY} strokeWidth={2} pointerEvents="none" />
        <line x1={wall} y1={top} x2={470} y2={top} stroke="#0284c7" pointerEvents="none" />
        <path d={`M${wall},${top}L${wall + w.ys * sp},${base}L${wall},${base}Z`} fill={GRAY} fillOpacity={0.15} stroke={GRAY} strokeDasharray="3 3" pointerEvents="none" />
        <path d={dyn.join('') + `L${wall},${base}Z`} fill="#0284c7" fillOpacity={0.25} stroke="#0284c7" strokeWidth={2} pointerEvents="none" />
        <DragX svg={svg} axis="y" hit={{ x: 408, y: top - 22, w: 44, h: 44 }} onX={(py) => setTo((base - py) / km)} onStep={(d) => setTo(H + d)} label="水深" valueText={`${H} m`}>
          <Grip x={430} y={top} color="#0284c7" r={9} dir="y" />
        </DragX>
        <Val how={dH} x={400} y={top - 8} textAnchor="end" fontSize={14} fill="#0284c7" style={halo}>
          水深 <I id="s_Hwat">H</I> = {H} m
        </Val>
        <Val how={dp} x={wall + w.p * sp + 6} y={base - 6} fontSize={13} fontWeight={700} fill="#0284c7" style={halo}>
          <I id="s_pdyn">p</I> = {tn(w.p, 1)}
        </Val>
        <Val how={dP} x={wall} y={base + 28} fontSize={14} fontWeight={700} fill="#0284c7" style={halo}>
          動水圧の合力 <I id="s_Pdyn">P</I> = {tn(w.P, 0)} kN/m
        </Val>
        <Val how={dPs} x={wall} y={base + 52} fontSize={13} fill={GRAY} style={halo}>
          静水圧の合力 {tn(w.Ps, 0)} kN/m の {tn(w.ratio * 100, 0)} %
        </Val>
        <Val how={given(`水平震度 kh = ${kh}`, String.raw`k_h = ${kh}\ \ (\text{ボタンで選んだ値})`, '地震の水平の加速度を、重力の加速度に対する比で表した値。')} x={wall} y={base + 74} fontSize={12.5} fill={NAVY} style={halo}>
          <Is id="s_kh" m="k" s="h" /> = {kh}、<Is id="s_gw" m="γ" s="w" /> = {GWAT} kN/m³
        </Val>
      </svg>
      <Status>
        水深 {H} m・震度 {kh} で、動水圧の合力 <ValB how={dP}>{tn(w.P, 0)}</ValB> kN/m(静水圧の <ValB how={dPs}>{tn(w.ratio * 100, 0)} %</ValB>)。底面の動水圧は <ValB how={dp}>{tn(w.p, 1)}</ValB> kPa。
      </Status>
      <HowToRead
        items={[
          <>左が壁、右が水。薄い三角が静水圧、青の放物線が動水圧。</>,
          <>動水圧は水面で 0、深いほど大きいが、静水圧ほどは増えない(√ に比例)。合力は静水圧の 7kh/6。</>,
          <>壁がたわみやすい場合・水域が狭い場合は、この式の前提(剛な壁・無限に広い水)から外れる。前提と、その影響の扱いを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.8-3: 水の影響の入れ方(付加質量・荷重のボタン) */
export function WaterWayFig() {
  const [mass, setMass] = useState(true);
  const [load, setLoad] = useState(true);
  const r = waterWays(mass, load);
  const x0 = 150;
  const W = (v: number) => (v / 1600) * 290;
  const dIn = given(`壁の慣性力 = ${tn(r.inertia, 0)} kN/m`, String.raw`k_h W = ${DAM.kh} \times ${DAM.Wst.toLocaleString()} = ${tn(r.inertia, 0)}\ \mathrm{kN/m}`, '壁そのものの重さ(例の値)による慣性力。');
  const dM: Derivation = {
    title: `付加質量による慣性力 = ${tn(r.P, 0)} kN/m`,
    lines: [String.raw`\text{付加質量} \times \text{加速度} = \frac{7}{12} \gamma_w H^2 \times k_h = ${tn(r.P, 0)}\ \mathrm{kN/m}`],
    note: '壁と一緒に動く水の質量を、壁の節点に加える方法。剛な壁では、慣性力の合計が動水圧の合力と同じになる。',
  };
  const dL: Derivation = {
    title: `動水圧の荷重 = ${tn(r.P, 0)} kN/m`,
    lines: [String.raw`P = \frac{7}{12} k_h \gamma_w H^2 = ${tn(r.P, 0)}\ \mathrm{kN/m}`],
    note: '動水圧を、壁に加える外力として入れる方法。',
  };
  const dT: Derivation = {
    title: `壁にかかる地震の水平力の合計 = ${tn(r.total, 0)} kN/m`,
    lines: [String.raw`${tn(r.inertia, 0)}${mass ? ` + ${tn(r.P, 0)}` : ''}${load ? ` + ${tn(r.P, 0)}` : ''} = ${tn(r.total, 0)}\ \mathrm{kN/m}`],
    note: `正しくは、水の影響を 1 回だけ入れた ${tn(r.right, 0)} kN/m。`,
  };
  const segs: [string, number, string, Derivation, boolean][] = [
    ['壁の慣性力', r.inertia, NAVY, dIn, true],
    ['付加質量', r.P, '#0284c7', dM, mass],
    ['動水圧の荷重', r.P, C.amber, dL, load],
  ];
  let acc = 0;
  const ok = !r.double && !r.none;
  return (
    <Fig n="B3.8-3" title="二重計上: 水の影響は、付加質量か荷重のどちらか一方で入れる" caption={`図B3.8-2 の例題(水深 ${DAM.H} m・震度 ${DAM.kh})の壁に、壁の重さ ${DAM.Wst.toLocaleString()} kN/m(例の値)の慣性力を加えた、幅 1 m あたりの水平力。`}>
      <p className="text-[13px] text-ink-dim">ボタンを押して、水の影響の入れ方を切り替える。初めは両方入っている(二重計上)。</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {[
          ['付加質量として入れる', mass, setMass] as const,
          ['荷重として入れる', load, setLoad] as const,
        ].map(([name, on, set]) => (
          <button key={name} type="button" onClick={() => set(!on)} aria-pressed={on} className={`min-h-[34px] rounded-lg border px-3 text-[13px] font-bold ${on ? 'border-comp bg-comp text-white' : 'border-studio-600 text-ink-dim'}`}>
            {name}: {on ? '入れる' : '入れない'}
          </button>
        ))}
      </div>
      <svg viewBox="0 30 480 150" className="mt-1 w-full select-none" role="group" aria-label="水平力の内訳">
        {segs.map(([name, v, col, d, on]) => {
          const x = x0 + W(acc);
          if (on) acc += v;
          return on ? (
            <g key={name}>
              <rect x={x} y={60} width={W(v)} height={30} fill={col} fillOpacity={0.75} pointerEvents="none" />
              <Val how={d} x={x + W(v) / 2} y={80} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
                {tn(v, 0)}
              </Val>
            </g>
          ) : null;
        })}
        <text x={x0 - 8} y={80} textAnchor="end" fontSize={11.5} fill={C.dim}>
          壁の水平力
        </text>
        <line x1={x0 + W(r.right)} y1={50} x2={x0 + W(r.right)} y2={100} stroke={GREEN} strokeWidth={2} strokeDasharray="4 3" pointerEvents="none" />
        <text x={x0 + W(r.right)} y={46} textAnchor="middle" fontSize={10.5} fill={GREEN}>
          正しい合計 {tn(r.right, 0)}
        </text>
        <Val how={dT} x={x0} y={122} fontSize={12.5} fontWeight={700} fill={ok ? GREEN : C.red} style={halo}>
          合計 {tn(r.total, 0)} kN/m(正しい値の {tn((r.total / r.right) * 100, 0)} %)
        </Val>
        <text x={x0} y={144} fontSize={10.5} fill={C.dim}>
          単位 kN/m。帯の数字を押すと求め方が出る。
        </text>
      </svg>
      <Status>
        {r.double ? '付加質量と荷重の両方で入れていて、水の影響を 2 回数えている。' : r.none ? '水の影響が入っていない。満水の時の地震の力を小さく見積もる。' : '水の影響を 1 回だけ入れている。'}合計 <ValB how={dT}>{tn(r.total, 0)}</ValB> kN/m。
      </Status>
      <HowToRead
        items={[
          <>帯が、壁にかかる地震の水平力の内訳。緑の点線が、水の影響を 1 回だけ入れた正しい合計。</>,
          <>付加質量で入れると、固有周期も長くなる(質量が増える)。荷重で入れると周期は変わらない。どちらで入れたかで、動的解析の結果も変わる。</>,
          <>計算書で、水の質量・水圧の荷重のそれぞれの入れ方を確かめ、同じ影響を二重に入れていないか(地盤ばね・減衰でも同じ)を見る。</>,
        ]}
      />
    </Fig>
  );
}
