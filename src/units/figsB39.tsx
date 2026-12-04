import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { SENS, TORNADO, sensFit, sensLimit } from './b3calc.ts';
import { GRAY, GREEN, NAVY, SVG_STYLE, Status, given, halo, logPos, logVal, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.9-1: 地盤ばねの感度(ばねの倍率の ○ を左右に動かす。対数の軸) */
const tx = (s: string) => s.replace(/%/g, String.raw`\%`);
const KLO = 0.25;
const KHI = 4;
export function SensFig() {
  const [kf, setKf] = useState(1);
  const svg = useRef<SVGSVGElement>(null);
  const v = sensFit(kf);
  const lim = sensLimit();
  const x0 = 70;
  const x1 = 440;
  const X = (k: number) => x0 + logPos(k, KLO, KHI) * (x1 - x0);
  const Y = (r: number) => 250 - ((r - 0.6) / 0.7) * 190;
  const setTo = (k: number) => setKf(Number(Math.min(KHI, Math.max(KLO, k)).toPrecision(2)));
  const cur: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const k = logVal(i / 60, KLO, KHI);
    cur.push(`${i ? 'L' : 'M'}${X(k).toFixed(1)},${Y(Math.min(1.3, sensFit(k))).toFixed(1)}`);
  }
  const [a1, c, b1] = SENS.v;
  const A = (a1 + b1) / 2 - c;
  const B = (b1 - a1) / 2;
  const dFit: Derivation = {
    title: `ばねの倍率 ${kf} の照査値(当てはめ)= ${tn(v, 3)}`,
    lines: [String.raw`\log_2(\text{倍率}) = \log_2 ${kf} = ${tn(Math.log2(kf), 3)}`, String.raw`\text{照査値} = ${tn(A, 3)} \times ${tn(Math.log2(kf), 3)}^2 ${B < 0 ? '-' : '+'} ${tn(Math.abs(B), 3)} \times ${tn(Math.log2(kf), 3)} + ${c} = ${tn(v, 3)}`],
    note: '3 つの解析の結果(倍率 0.5・1・2)を通る、倍率の対数の 2 次式。3 点の間の目安で、外側は当てはめの外挿。',
  };
  const dLim: Derivation = {
    title: `照査値が 1.0 になるばねの倍率 = ${tn(lim, 3)}`,
    lines: [String.raw`\text{照査値} = 1 \Rightarrow \log_2(\text{倍率}) = ${tn(Math.log2(lim), 3)}`, String.raw`\text{倍率} = 2^{${tn(Math.log2(lim), 3)}} = ${tn(lim, 3)}`],
    note: 'ばねが基本値の約 0.57 倍より小さいと、合否が入れ替わる。地盤の定数のばらつきが、この幅に入るかを確かめる。',
  };
  const pt = (i: number) => given(`ばねの倍率 ${SENS.k[i]} の照査値 = ${SENS.v[i]}`, String.raw`\text{照査値} = ${SENS.v[i]}\ \ (\text{例題の値})`, '例題の、説明用の仮の数値(作用 ÷ 耐力)。');
  return (
    <Fig n="B3.9-1" title="感度: 基本値で合格でも、パラメータの幅の中で合否が入れ替わることがある" caption="例題の 3 つの解析の結果(説明用の仮の数値)と、それを通る当てはめの曲線。横軸は地盤ばねの倍率(対数)。">
      <p className="text-[13px] text-ink-dim">横の軸の ○ をつかんで左右に動かすと、地盤ばねの倍率が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 270" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="地盤ばねの倍率と照査値">
        <rect x={x0} y={Y(1.3)} width={x1 - x0} height={Y(1) - Y(1.3)} fill={C.red} fillOpacity={0.06} pointerEvents="none" />
        <line x1={x0} y1={Y(1)} x2={x1} y2={Y(1)} stroke={C.red} strokeDasharray="5 3" pointerEvents="none" />
        <text x={x1} y={Y(1) - 6} textAnchor="end" fontSize={10.5} fill={C.red}>
          照査値 1.0(超えると不合格)
        </text>
        <line x1={x0} y1={Y(0.6)} x2={x1} y2={Y(0.6)} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={Y(0.6)} x2={x0} y2={Y(1.3)} stroke={C.axis} pointerEvents="none" />
        {[0.7, 0.8, 0.9, 1, 1.1, 1.2].map((r) => (
          <text key={r} x={x0 - 6} y={Y(r) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
            {r.toFixed(1)}
          </text>
        ))}
        {[0.25, 0.5, 1, 2, 4].map((k) => (
          <text key={k} x={X(k)} y={Y(0.6) + 34} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {k}
          </text>
        ))}
        <text x={x1} y={Y(0.6) + 48} textAnchor="end" fontSize={10} fill={C.dim}>
          地盤ばねの倍率(基本値 = 1)
        </text>
        <line x1={X(lim)} y1={Y(0.6)} x2={X(lim)} y2={Y(1)} stroke={C.red} strokeDasharray="2 3" pointerEvents="none" />
        <Val how={dLim} x={X(lim) - 6} y={Y(0.66)} textAnchor="end" fontSize={11} fill={C.red} style={halo}>
          {tn(lim, 2)} 倍
        </Val>
        <path d={cur.join('')} fill="none" stroke={NAVY} strokeWidth={2} strokeDasharray="5 3" pointerEvents="none" />
        {SENS.k.map((k, i) => (
          <g key={k}>
            <circle cx={X(k)} cy={Y(SENS.v[i])} r={5} fill={NAVY} pointerEvents="none" />
            <Val how={pt(i)} x={X(k) + 8} y={Y(SENS.v[i]) - 8} fontSize={11} fill={NAVY} style={halo}>
              {SENS.v[i]}
            </Val>
          </g>
        ))}
        <circle cx={X(kf)} cy={Y(Math.min(1.3, v))} r={6} fill="none" stroke={v > 1 ? C.red : GREEN} strokeWidth={2.5} pointerEvents="none" />
        <Val how={dFit} x={x0 + 8} y={54} fontSize={12.5} fontWeight={700} fill={v > 1 ? C.red : GREEN} style={halo}>
          倍率 {kf}: 照査値 {tn(v, 2)}{v > 1 ? '(不合格)' : '(合格)'}
        </Val>
        <DragX svg={svg} hit={{ x: X(kf) - 22, y: Y(0.6) - 22, w: 44, h: 44 }} onX={(px) => setTo(logVal((px - x0) / (x1 - x0), KLO, KHI))} onStep={(d) => setTo(kf * (d > 0 ? 1.1 : 1 / 1.1))} label="地盤ばねの倍率" valueText={String(kf)}>
          <Grip x={X(kf)} y={Y(0.6)} color={NAVY} r={9} />
        </DragX>
      </svg>
      <Status>
        基本値では 0.85 で合格だが、ばねが <ValB how={dLim}>{tn(lim, 2)}</ValB> 倍より小さいと 1.0 を超える。
        {v > 1 ? ` 倍率 ${kf} では照査値 ${tn(v, 2)} で不合格。` : ''}「基本値で 0.85、OK」とだけ報告させず、ばねの値の根拠と幅を確かめる。
      </Status>
      <HowToRead
        items={[
          <>紺の点が例題の 3 つの解析の結果、点線がそれを通る当てはめ。赤の点線が照査値 1.0。</>,
          <>照査値がばねの値に敏感なほど、ばねの値の根拠(地盤調査・算定式)が結論を左右する。</>,
          <>根拠を詳しく確かめる、追加の調査で幅を狭める、低い側の値で照査する、のいずれかを求める。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.9-2: パラメータごとの照査値の幅(トルネード図。帯を押すと説明) */
export function TornadoFig() {
  const [pick, setPick] = useState(0);
  const rows = [...TORNADO].sort((a, b) => Math.abs(b.vLo - b.vHi) - Math.abs(a.vLo - a.vHi));
  const base = SENS.v[1];
  const x0 = 170;
  const x1 = 450;
  const X = (r: number) => x0 + ((r - 0.7) / 0.4) * (x1 - x0);
  const sel = rows[pick];
  const dSel = (t: (typeof TORNADO)[number]): Derivation => ({
    title: `${t.name}: 照査値 ${Math.min(t.vLo, t.vHi)}〜${Math.max(t.vLo, t.vHi)}`,
    lines: [String.raw`\text{${tx(t.lo)}} \to ${t.vLo},\qquad \text{${tx(t.hi)}} \to ${t.vHi},\qquad \text{幅} = ${tn(Math.abs(t.vLo - t.vHi), 2)}`],
    note: 'ほかのパラメータは基本値のまま、1 つだけを低い側・高い側に振った結果(説明用の仮の数値)。',
  });
  return (
    <Fig n="B3.9-2" title="トルネード図: どのパラメータが結論を左右するかを並べて見る" caption={`基本の照査値 ${base}。各パラメータを 1 つずつ振ったときの照査値の幅(説明用の仮の数値)。幅の大きい順に並べた。`}>
      <p className="text-[13px] text-ink-dim">帯を押すと、そのパラメータの振り方と結果が下に出る。</p>
      <svg viewBox="0 30 480 250" className="mt-1 w-full select-none" role="group" aria-label="パラメータごとの照査値の幅">
        <line x1={X(base)} y1={44} x2={X(base)} y2={240} stroke={GRAY} pointerEvents="none" />
        <line x1={X(1)} y1={44} x2={X(1)} y2={240} stroke={C.red} strokeDasharray="5 3" pointerEvents="none" />
        <text x={X(1) + 4} y={252} fontSize={10} fill={C.red}>
          1.0
        </text>
        <text x={X(base)} y={252} textAnchor="middle" fontSize={10} fill={GRAY}>
          基本 {base}
        </text>
        {[0.7, 0.8, 0.9, 1.1].map((r) => (
          <text key={r} x={X(r)} y={268} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {r}
          </text>
        ))}
        {rows.map((t, i) => {
          const lo = Math.min(t.vLo, t.vHi);
          const hi = Math.max(t.vLo, t.vHi);
          const y = 56 + i * 38;
          const over = hi > 1;
          return (
            <g key={t.name} role="button" tabIndex={0} aria-pressed={pick === i} aria-label={t.name} onClick={() => setPick(i)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setPick(i))} style={{ cursor: 'pointer' }}>
              <rect x={0} y={y - 6} width={480} height={34} fill={pick === i ? '#f1f5f9' : 'transparent'} />
              <text x={x0 - 8} y={y + 15} textAnchor="end" fontSize={12} fontWeight={pick === i ? 700 : 400} fill={NAVY}>
                {t.name}
              </text>
              <rect x={X(lo)} y={y} width={Math.max(2, X(hi) - X(lo))} height={22} fill={over ? C.red : C.teal} fillOpacity={0.75} />
            </g>
          );
        })}
      </svg>
      <Status>
        <ValB how={dSel(sel)}>{sel.name}</ValB>: {sel.lo} で {sel.vLo}、{sel.hi} で {sel.vHi}。
        {Math.max(sel.vLo, sel.vHi) > 1 ? ' 幅の中で 1.0 を超え、合否が入れ替わる。このパラメータの根拠を重点的に確かめる。' : Math.abs(sel.vLo - sel.vHi) < 0.05 ? ' 幅が小さく、結論にほとんど効かない。' : ' 幅はあるが、1.0 は超えない。'}
      </Status>
      <HowToRead
        items={[
          <>帯の長さが、そのパラメータを振ったときの照査値の幅。赤の帯は 1.0 を超える範囲がある。</>,
          <>上にあるパラメータほど結論を左右する。レビューの手間は、上のパラメータの根拠に集中させる。</>,
          <>メッシュの帯が短いのは、収束が確かめられているから(図B3.2-3)。振る幅そのものの根拠(地盤調査のばらつき・材料の規格の幅)も確かめる。</>,
        ]}
      />
    </Fig>
  );
}
