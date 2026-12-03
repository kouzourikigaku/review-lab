import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { CORE, PAVE, RULE_NAME, adopt, paveCompare } from './survey.ts';
import type { Rule } from './survey.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const I = ({ id, children }: { id: string; children: string }) => (
  <tspan fontStyle="italic">
    <SymT id={id}>{children}</SymT>
  </tspan>
);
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

/** ラベルの y を、間が gap 以上あくように押し広げる(上から順に) */
function spread(ys: number[], gap: number) {
  const idx = ys.map((y, i) => [y, i] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out = [...ys];
  let prev = -Infinity;
  for (const [y, i] of idx) {
    const v = Math.max(y, prev + gap);
    out[i] = v;
    prev = v;
  }
  return out;
}

// ======================================================================
/** 図B1.3-2: コアの圧縮強度と、採用する強度(コアの点をつかんで上下に動かす) */
export function CoreFig() {
  const [f, setF] = useState<number[]>([...CORE.f]);
  const [rule, setRule] = useState<Rule>('meanS');
  const svg = useRef<SVGSVGElement>(null);
  const a = adopt(rule, f);
  const x0 = 60;
  const x1 = 450;
  const Y = (v: number) => 260 - (v - 10) * 8;
  const inv = (py: number) => 10 + (260 - py) / 8;
  const xs = [110, 180, 250];
  const set = (i: number, v: number) => setF(f.map((w, j) => (j === i ? Math.round(Math.min(35, Math.max(10, v)) * 10) / 10 : w)));
  const dMean: Derivation = {
    title: `平均 = ${tn(a.mean)} N/mm²`,
    lines: [String.raw`\bar{f} = \frac{\sum f_i}{n} = \frac{${f.join(' + ')}}{${a.n}} = ${tn(a.mean)}\ \mathrm{N/mm^2}`],
    note: 'コアの圧縮強度の平均。',
  };
  const dSd: Derivation = {
    title: `標準偏差 s = ${tn(a.sd)} N/mm²`,
    lines: [String.raw`s = \sqrt{\frac{\sum (f_i - \bar{f})^2}{n - 1}}`, String.raw`= \sqrt{\frac{${f.map((v) => `(${v} - ${tn(a.mean)})^2`).join(' + ')}}{${a.n} - 1}}`, String.raw`= \sqrt{\frac{${tn(a.ss, 3)}}{${a.n - 1}}} = ${tn(a.sd)}\ \mathrm{N/mm^2}`],
    note: '本数が少ないので、n − 1 で割る(不偏分散の平方根)。本数が少ないほど、標準偏差そのものの確からしさも低い。',
  };
  const dMs: Derivation = {
    title: `平均 − 標準偏差/2 = ${tn(a.meanS)} N/mm²`,
    lines: [String.raw`\bar{f} - \frac{s}{2} = ${tn(a.mean)} - \frac{${tn(a.sd)}}{2} = ${tn(a.meanS)}\ \mathrm{N/mm^2}`],
    note: '耐震診断の基準で使われる例のある形(原典での確認はまだ)。ばらつきの分だけ割り引く。',
  };
  const dFck = given(`設計基準強度 = ${CORE.fck} N/mm²`, String.raw`f'_c = ${CORE.fck}\ \mathrm{N/mm^2}\ \ (\text{与えた値})`, '竣工図(当初の設計)に書かれた強度。実際の強度を表すとは限らない。');
  const lines: { v: number; col: string; label: string; how: Derivation; rule: Rule }[] = [
    { v: CORE.fck, col: GRAY, label: '設計基準強度', how: dFck, rule: 'design' },
    { v: a.mean, col: C.teal, label: '平均', how: dMean, rule: 'mean' },
    { v: a.meanS, col: C.amber, label: '平均 − 標準偏差/2', how: dMs, rule: 'meanS' },
  ];
  const ly = spread(lines.map((l) => Y(l.v) + 4), 15);
  return (
    <Fig n="B1.3-2" title="コアの強度から、採用する強度を決める" caption="既設の鉄筋コンクリートから採ったコア 3 本の圧縮強度(初めは例題の値)。採用の決め方は例で、どれを使うかは適用する診断・照査の基準と、本数・採取の位置で確かめること。">
      <p className="text-[13px] text-ink-dim">コアの ○ をつかんで上下に動かすと、強度が変わる。採用の決め方を選ぶと、採用する線が太くなる。</p>
      <Seg value={rule} options={(['design', 'mean', 'meanS'] as Rule[]).map((k) => [k, RULE_NAME[k]] as [Rule, string])} onChange={setRule} />
      <svg ref={svg} viewBox="0 30 480 265" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="コアの強度と採用する強度">
        <line x1={x0} y1={260} x2={x1} y2={260} stroke={C.axis} />
        <line x1={x0} y1={260} x2={x0} y2={Y(35)} stroke={C.axis} />
        {[10, 15, 20, 25, 30, 35].map((v) => (
          <text key={v} x={x0 - 6} y={Y(v) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={x0 + 4} y={Y(35) - 6} fontSize={10} fill={C.dim}>
          圧縮強度(N/mm²)
        </text>
        {lines.map((l, i) => {
          const on = l.rule === rule;
          return (
            <g key={l.label}>
              <line x1={x0} y1={Y(l.v)} x2={300} y2={Y(l.v)} stroke={l.col} strokeWidth={on ? 3 : 1.3} strokeDasharray={l.rule === 'design' ? '5 3' : undefined} pointerEvents="none" />
              <line x1={300} y1={Y(l.v)} x2={310} y2={ly[i] - 4} stroke={l.col} pointerEvents="none" />
              <Val how={l.how} x={314} y={ly[i]} fontSize={11.5} fontWeight={on ? 700 : 400} fill={l.col === GRAY ? NAVY : l.col} style={halo}>
                {on ? '採用 ' : ''}
                {l.label} {tn(l.v, 1)}
              </Val>
            </g>
          );
        })}
        {f.map((v, i) => (
          <g key={i}>
            <text x={xs[i]} y={276} textAnchor="middle" fontSize={10.5} fill={C.dim}>
              コア {i + 1}
            </text>
            <DragX svg={svg} axis="y" hit={{ x: xs[i] - 22, y: Y(v) - 22, w: 44, h: 44 }} onX={(py) => set(i, inv(py))} onStep={(k) => set(i, v + k * 0.5)} label={`コア ${i + 1} の強度`} valueText={`${v} N/mm²`}>
              <Grip x={xs[i]} y={Y(v)} color={NAVY} r={9} dir="y" />
            </DragX>
            <Val how={given(`コア ${i + 1} の強度 = ${v} N/mm²`, String.raw`f_${i + 1} = ${v}\ \mathrm{N/mm^2}\ \ (\text{つかんで動かした値})`, '採ったコアの圧縮強度の試験の結果(初めは例題の値)。')} x={xs[i] + 26} y={Y(v) + 4} fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
              {v}
            </Val>
          </g>
        ))}
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        平均 <ValB how={dMean}>{tn(a.mean)}</ValB>・標準偏差 <ValB how={dSd}>{tn(a.sd)}</ValB>(N/mm²、{a.n} 本)。採用: <b>{RULE_NAME[rule]} = {tn(a.v, 1)} N/mm²</b>。
        {a.unsafe
          ? ' 採用した強度が、実測の平均より大きい。実測を無視した危険側の値になっている。'
          : a.v > a.min + 1e-9
            ? ' 実測の平均以下。ただし最小のコア(' + tn(a.min, 1) + ')を下回る部分があり得ることと、本数が少ないことの扱いを確かめる。'
            : ' 最小のコアの値以下で、安全側。'}
      </div>
      <HowToRead
        items={[
          <>紺の ○ がコア 1 本ずつの強度。横の線が候補の値で、太い線が採用する値。灰の点線は竣工図の設計基準強度(実測ではない)。</>,
          <>実測の平均が設計基準強度を下回るのに、設計基準強度で照査すると危険側になる。採用した値と、その決め方の根拠を書かせる。</>,
          <>1 本だけ低いコアを動かすと、標準偏差が大きくなり、平均 − 標準偏差/2 が下がる。低い値が局所的な劣化か、全体の傾向かを、採取の位置と合わせて確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B1.3-1: 竣工図と現況の舗装の厚さの違い(舗装の上面をつかんで上下に動かす) */
export function PaveFig() {
  const [tmm, setTmm] = useState(150);
  const svg = useRef<SVGSVGElement>(null);
  const t = tmm / 1000;
  const r = paveCompare(t);
  const xl = 120;
  const xr = 360;
  const ys = 150; // 床版の上面
  const kv = 300; // 厚さ 1 m あたりの px(縦は誇張)
  const ytop = ys - t * kv;
  const yd = ys - PAVE.tDraw * kv;
  const setTo = (mm: number) => setTmm(Math.round(Math.min(200, Math.max(40, mm)) / 5) * 5);
  const km = 0.07; // 曲げ 1 kN·m あたりの px
  const col = r.ratio > 1.0001 ? C.yld : '#16a34a';
  const dT = given(`現況の舗装の厚さ t = ${tmm} mm`, String.raw`t = ${tmm}\ \mathrm{mm}\ \ (\text{つかんで動かした値})`, '調査で測った舗装の厚さ(打ち重ねで厚くなっていることがある)。');
  const dTd = given(`竣工図の舗装の厚さ = ${PAVE.tDraw * 1000} mm`, String.raw`t = ${PAVE.tDraw * 1000}\ \mathrm{mm}\ \ (\text{与えた値})`, '竣工図に書かれた舗装の厚さ(例の値)。');
  const dB = given(`1 本の桁が受け持つ幅 b = ${PAVE.b} m`, String.raw`b = ${PAVE.b}\ \mathrm{m}\ \ (\text{与えた値})`, '桁の間隔(例の値)。');
  const dG = given(`舗装の単位体積重量 γ = ${PAVE.gp} kN/m³`, String.raw`\gamma = ${PAVE.gp}\ \mathrm{kN/m^3}\ \ (\text{与えた値})`, 'アスファルト舗装の例の値。');
  const dW0 = given(`舗装以外の死荷重 w0 = ${PAVE.w0} kN/m`, String.raw`w_0 = ${PAVE.w0}\ \mathrm{kN/m}\ \ (\text{与えた値})`, '桁・床版・高欄などの重さ(1 本の桁あたり、例の値)。');
  const dM = (which: string, tt: number, w: number, M: number): Derivation => ({
    title: `${which}の死荷重の曲げ M = ${t0(M)} kN·m`,
    lines: [
      String.raw`w = w_0 + \gamma\, t\, b = ${PAVE.w0} + ${PAVE.gp} \times ${tn(tt, 3)} \times ${PAVE.b} = ${tn(w)}\ \mathrm{kN/m}`,
      String.raw`M = \frac{w L^2}{8} = \frac{${tn(w)} \times ${PAVE.L}^2}{8} = ${t0(M)}\ \mathrm{kN \cdot m}`,
    ],
    note: `単純桁の支間 L = ${PAVE.L} m(例の値)の中央の曲げ。`,
  });
  const dRatio: Derivation = {
    title: `曲げの比 = ${tn(r.ratio, 3)}`,
    lines: [String.raw`\frac{\text{現況の } M}{\text{竣工図の } M} = \frac{${t0(r.now.M)}}{${t0(r.draw.M)}} = ${tn(r.ratio, 3)}`],
    note: '死荷重の曲げだけの比。活荷重を足した全体の曲げでは、比は小さくなるが、余裕が少ない部材では効く。',
  };
  return (
    <Fig n="B1.3-1" title="竣工図と現況の違い: 舗装の打ち重ねで、死荷重が増えている" caption={`単純桁の橋の 1 本の桁(支間 ${PAVE.L} m)の模式。舗装以外の死荷重・単位体積重量・幅は例の値。断面の図は、舗装の厚さを縦に誇張している。曲げの棒の長さは曲げに比例。`}>
      <p className="text-[13px] text-ink-dim">舗装の上面の ○ をつかんで上下に動かすと、現況の舗装の厚さが変わる。</p>
      <svg ref={svg} viewBox="0 30 480 290" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="舗装の厚さと死荷重の曲げ">
        {/* 幅 */}
        <line x1={xl} y1={50} x2={xr} y2={50} stroke={VIOLET} pointerEvents="none" />
        <line x1={xl} y1={44} x2={xl} y2={56} stroke={VIOLET} pointerEvents="none" />
        <line x1={xr} y1={44} x2={xr} y2={56} stroke={VIOLET} pointerEvents="none" />
        <Val how={dB} x={(xl + xr) / 2} y={44} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          受け持つ幅 <I id="s_bshare">b</I> = {PAVE.b} m
        </Val>
        {/* 舗装・床版・桁 */}
        <rect x={xl} y={ytop} width={xr - xl} height={ys - ytop} fill="#475569" fillOpacity={0.35} stroke="#475569" pointerEvents="none" />
        <line x1={xl - 10} y1={yd} x2={xr + 10} y2={yd} stroke={NAVY} strokeDasharray="5 3" pointerEvents="none" />
        <rect x={xl} y={ys} width={xr - xl} height={30} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <rect x={232} y={ys + 30} width={16} height={60} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <rect x={206} y={ys + 90} width={68} height={10} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <text x={(xl + xr) / 2} y={ys + 20} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          床版
        </text>
        <Val how={dTd} x={xl - 14} y={yd + 4} textAnchor="end" fontSize={11} fill={NAVY} style={halo}>
          竣工図 {PAVE.tDraw * 1000} mm
        </Val>
        <Val how={dG} x={xr + 14} y={ys - 2} fontSize={11} fill={NAVY} style={halo}>
          舗装 <I id="s_gpave">γ</I> = {PAVE.gp}
        </Val>
        <Val how={dW0} x={280} y={ys + 70} fontSize={11} fill={NAVY} style={halo}>
          桁・床版 <Is id="s_w0g" m="w" s="0" />= {PAVE.w0} kN/m
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: 218, y: ytop - 22, w: 44, h: 44 }} onX={(py) => setTo(((ys - py) / kv) * 1000)} onStep={(k) => setTo(tmm + k * 5)} label="現況の舗装の厚さ" valueText={`${tmm} mm`}>
          <Grip x={240} y={ytop} color={NAVY} r={9} dir="y" />
        </DragX>
        <Val how={dT} x={xr + 14} y={Math.min(ytop + 4, ys - 18)} fontSize={11.5} fontWeight={700} fill={col} style={halo}>
          現況 <I id="s_tpave">t</I> = {tmm} mm
        </Val>
        {/* 曲げの棒 */}
        <text x={20} y={278} fontSize={11} fill={C.dim}>
          竣工図
        </text>
        <rect x={70} y={268} width={r.draw.M * km} height={12} fill={GRAY} fillOpacity={0.5} pointerEvents="none" />
        <Val how={dM('竣工図', PAVE.tDraw, r.draw.w, r.draw.M)} x={74 + r.draw.M * km} y={278} fontSize={11} fill={NAVY} style={halo}>
          <I id="s_M">M</I> = {t0(r.draw.M)} kN·m
        </Val>
        <text x={20} y={300} fontSize={11} fill={C.dim}>
          現況
        </text>
        <rect x={70} y={290} width={r.now.M * km} height={12} fill={col} fillOpacity={0.5} pointerEvents="none" />
        <Val how={dM('現況', t, r.now.w, r.now.M)} x={74 + r.now.M * km} y={300} fontSize={11} fontWeight={700} fill={col} style={halo}>
          <I id="s_M">M</I> = {t0(r.now.M)}({tn(r.ratio, 3)} 倍)
        </Val>
        <Val how={dRatio} x={20} y={318} fontSize={11.5} fontWeight={700} fill={col} style={halo}>
          死荷重の曲げの比 {tn(r.ratio, 3)}
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        {r.ratio > 1.0001
          ? `現況の舗装は竣工図より ${tmm - PAVE.tDraw * 1000} mm 厚く、死荷重の曲げが ${tn((r.ratio - 1) * 100, 1)} % 増える。計算の入力が竣工図の厚さのままなら、指摘する。`
          : r.ratio < 0.9999
            ? '現況の舗装は竣工図より薄い。計算に竣工図の厚さを使うのは安全側だが、将来の打ち重ね(舗装の補修)の予定を確かめる。'
            : '竣工図と同じ厚さ。'}
      </div>
      <HowToRead
        items={[
          <>上は桁 1 本が受け持つ幅の断面(縦は誇張)。灰の層が現況の舗装、紺の点線が竣工図の舗装の上面。</>,
          <>下の棒は、桁の中央の死荷重の曲げ。舗装の厚さが増えた分だけ長くなる。</>,
          <>舗装の打ち重ね・添架物・増設した設備など、竣工の後に増えた荷重は、竣工図には書かれていない。調査の結果と計算の入力の対応表で、一つずつ確かめる。</>,
        ]}
      />
    </Fig>
  );
}
