import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { COL, PERRY, colAt, perry } from './b3calc.ts';
import { GRAY, GREEN, I, Is, NAVY, SVG_STYLE, Status, VIOLET, given, halo, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.6-1: 固有値(オイラー)と設計曲線(細長比の ○ を左右に動かす) */
const LLO = 20;
const LHI = 200;
export function EigFig() {
  const [lam, setLam] = useState(80);
  const svg = useRef<SVGSVGElement>(null);
  const c = colAt(lam);
  const x0 = 70;
  const x1 = 440;
  const X = (l: number) => x0 + ((l - LLO) / (LHI - LLO)) * (x1 - x0);
  const SMAX = 400;
  const Y = (s: number) => 250 - (Math.min(s, SMAX) / SMAX) * 190;
  const setTo = (v: number) => setLam(Math.round(Math.min(LHI, Math.max(LLO, v)) / 5) * 5);
  const eu: string[] = [];
  const dc: string[] = [];
  for (let l = LLO; l <= LHI; l += 2) {
    const q = colAt(l);
    eu.push(`${eu.length ? 'L' : 'M'}${X(l).toFixed(1)},${Y(q.se).toFixed(1)}`);
    dc.push(`${dc.length ? 'L' : 'M'}${X(l).toFixed(1)},${Y(q.scr).toFixed(1)}`);
  }
  const dSe: Derivation = {
    title: `固有値座屈の応力(オイラー)σe = ${tn(c.se, 1)} N/mm²`,
    lines: [String.raw`\sigma_e = \frac{\pi^2 E}{\lambda^2} = \frac{\pi^2 \times 200000}{${lam}^2} = ${tn(c.se, 1)}\ \mathrm{N/mm^2}`],
    note: 'まっすぐで、弾性のままの理想の柱の値。FEM の固有値座屈解析が出すのはこの値(の倍率)。',
  };
  const dScr: Derivation = {
    title: `設計曲線の耐力 σcr = ${tn(c.scr, 1)} N/mm²`,
    lines: [String.raw`\bar\lambda = \frac{\lambda}{\pi}\sqrt{\frac{\sigma_y}{E}} = ${tn(c.lb, 3)}`, String.raw`\sigma_{cr} = ${tn(c.ratio, 3)} \times ${COL.sy} = ${tn(c.scr, 1)}\ \mathrm{N/mm^2}`],
    note: '初期のたわみ・残留応力・降伏を含んだ、実験にもとづく曲線(道路橋示方書 平成24年版までの形、安全率なし。A1-4 と同じ)。',
  };
  const dF: Derivation = {
    title: `倍率: 固有値 ${tn(c.fEig, 2)}、設計曲線 ${tn(c.fCurve, 2)}`,
    lines: [String.raw`\frac{\sigma_e}{${COL.sd}} = \frac{${tn(c.se, 1)}}{${COL.sd}} = ${tn(c.fEig, 2)},\qquad \frac{\sigma_{cr}}{${COL.sd}} = \frac{${tn(c.scr, 1)}}{${COL.sd}} = ${tn(c.fCurve, 2)}`],
    note: `設計荷重による応力 σd = ${COL.sd} N/mm²(例題)。`,
  };
  const dL = given(`細長比 λ = ${lam}`, String.raw`\lambda = \frac{L}{r} = \frac{${tn(lam * COL.r, 0)}}{${COL.r}} = ${lam}\ \ (\text{つかんで動かした値})`, `断面二次半径 r = ${COL.r} mm(A1-4 と同じ)。`);
  return (
    <Fig n="B3.6-1" title="固有値は耐力ではない: 固有値座屈の応力は、設計曲線の耐力より大きい(中くらいの細長比で 2 倍以上)" caption={`SS400 相当(σy = ${COL.sy} N/mm²)の柱。設計荷重による応力 ${COL.sd} N/mm² に対する倍率を比べる(例題は λ = 80)。`}>
      <p className="text-[13px] text-ink-dim">横の軸の ○ をつかんで左右に動かすと、細長比が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 270" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="固有値座屈と設計曲線">
        <line x1={x0} y1={Y(0)} x2={x1} y2={Y(0)} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={Y(0)} x2={x0} y2={Y(SMAX)} stroke={C.axis} pointerEvents="none" />
        {[100, 200, 300, 400].map((s) => (
          <text key={s} x={x0 - 6} y={Y(s) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
            {s}
          </text>
        ))}
        {[50, 100, 150, 200].map((l) => (
          <text key={l} x={X(l)} y={Y(0) + 34} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {l}
          </text>
        ))}
        <text x={x1} y={Y(0) + 48} textAnchor="end" fontSize={10} fill={C.dim}>
          細長比 λ
        </text>
        <line x1={x0} y1={Y(COL.sd)} x2={x1} y2={Y(COL.sd)} stroke={GRAY} strokeDasharray="5 3" pointerEvents="none" />
        <text x={x1} y={Y(COL.sd) - 5} textAnchor="end" fontSize={10} fill={GRAY}>
          設計荷重の応力 {COL.sd}
        </text>
        <path d={eu.join('')} fill="none" stroke={VIOLET} strokeWidth={2} pointerEvents="none" />
        <path d={dc.join('')} fill="none" stroke={C.teal} strokeWidth={2.2} pointerEvents="none" />
        <line x1={X(lam)} y1={Y(0)} x2={X(lam)} y2={Y(Math.max(c.se, c.scr))} stroke={GRAY} strokeDasharray="2 3" pointerEvents="none" />
        <circle cx={X(lam)} cy={Y(c.se)} r={4.5} fill={VIOLET} pointerEvents="none" />
        <circle cx={X(lam)} cy={Y(c.scr)} r={4.5} fill={C.teal} pointerEvents="none" />
        <Val how={dSe} x={x1} y={54} textAnchor="end" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          固有値 <Is id="s_se" m="σ" s="e" /> = {c.se > SMAX ? `${tn(c.se, 0)}(枠の外)` : tn(c.se, 1)}
        </Val>
        <Val how={dScr} x={x1} y={74} textAnchor="end" fontSize={12} fontWeight={700} fill={C.teal} style={halo}>
          設計曲線 <Is id="s_scr" m="σ" s="cr" /> = {tn(c.scr, 1)}
        </Val>
        <Val how={dF} x={x1} y={94} textAnchor="end" fontSize={11.5} fill={NAVY} style={halo}>
          倍率 {tn(c.fEig, 2)} と {tn(c.fCurve, 2)}
        </Val>
        <DragX svg={svg} hit={{ x: X(lam) - 22, y: Y(0) - 22, w: 44, h: 44 }} onX={(px) => setTo(LLO + ((px - x0) / (x1 - x0)) * (LHI - LLO))} onStep={(d) => setTo(lam + d * 5)} label="細長比" valueText={String(lam)}>
          <Grip x={X(lam)} y={Y(0)} color={NAVY} r={9} />
        </DragX>
        <Val how={dL} x={x0 + 8} y={54} fontSize={12} fill={NAVY} style={halo}>
          <I id="s_lam">λ</I> = {lam}
        </Val>
      </svg>
      <Status>
        固有値の倍率 <ValB how={dF}>{tn(c.fEig, 2)}</ValB> に対し、設計曲線の倍率は {tn(c.fCurve, 2)}。固有値は {tn(c.se / c.scr, 1)} 倍の過大評価。
        {c.fCurve < 1 ? ' 設計曲線では耐力が足りない。固有値で判定すると見逃す。' : ''}
      </Status>
      <HowToRead
        items={[
          <>紫の曲線が固有値座屈(オイラー)の応力、青緑が設計曲線の耐力。灰の点線が設計荷重による応力。</>,
          <>短い柱では降伏で、中くらいの柱では初期のたわみ・残留応力で、耐力が固有値よりずっと小さい。差がいちばん大きいのは中くらいの細長比。</>,
          <>固有値座屈解析の倍率は、座屈の形(モード)と、どの部材が先に座屈するかを見るのに使う。耐力は、設計曲線か、初期不整を入れた弾塑性の解析で求めさせる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.6-2: 初期のたわみの大きさと耐力(初期のたわみの ○ を左右に動かす) */
const EMAX = 30;
export function ImpFig() {
  const [e0, setE0] = useState(6);
  const svg = useRef<SVGSVGElement>(null);
  const r = perry(e0);
  const ref = colAt(PERRY.L / PERRY.r).scr;
  const x0 = 70;
  const x1 = 440;
  const X = (e: number) => x0 + (e / EMAX) * (x1 - x0);
  const Y = (s: number) => 250 - (s / 330) * 190;
  const setTo = (v: number) => setE0(Math.round(Math.min(EMAX, Math.max(0, v))));
  const cur: string[] = [];
  for (let e = 0; e <= EMAX + 1e-9; e += 0.5) cur.push(`${cur.length ? 'L' : 'M'}${X(e).toFixed(1)},${Y(perry(e).su).toFixed(1)}`);
  const dSu: Derivation = {
    title: `初期のたわみ ${e0} mm の柱の耐力 σu = ${tn(r.su, 1)} N/mm²`,
    lines: [
      String.raw`\eta = \frac{e_0\, c}{r^2} = \frac{${e0}}{${PERRY.r}} \times ${PERRY.cr} = ${tn(r.eta, 3)}`,
      String.raw`\sigma_u = \frac{\sigma_y + (1+\eta)\sigma_e - \sqrt{\left(\sigma_y + (1+\eta)\sigma_e\right)^2 - 4 \sigma_y \sigma_e}}{2} = ${tn(r.su, 1)}`,
    ],
    note: `縁が降伏した時を耐力とする目安(エアトン・ペリーの式)。σe = ${tn(r.se, 1)}、σy = ${COL.sy} N/mm²。c/r = ${PERRY.cr} は例の値。残留応力は入れていない。`,
  };
  const dRef: Derivation = {
    title: `設計曲線の耐力 = ${tn(ref, 1)} N/mm²`,
    lines: [String.raw`\lambda = \frac{${PERRY.L}}{${PERRY.r}} = ${PERRY.L / PERRY.r} \Rightarrow \sigma_{cr} = ${tn(ref, 1)}\ \mathrm{N/mm^2}`],
    note: '図B3.6-1 と同じ柱。実験にもとづき、初期不整と残留応力を含む。',
  };
  const dE = given(`初期のたわみ e0 = ${e0} mm(L/${e0 ? tn(PERRY.L / e0, 0) : '∞'})`, String.raw`e_0 = ${e0}\ \mathrm{mm}\ \ (\text{つかんで動かした値})`, `長さ ${PERRY.L.toLocaleString()} mm の柱の、中央の初期のたわみ。L/1000 = 6 mm がよく使われる目安(製作の許容の値)。`);
  return (
    <Fig n="B3.6-2" title="初期不整: 入れる大きさしだいで耐力が変わる。形と大きさの根拠を確かめる" caption={`図B3.6-1 の λ = ${PERRY.L / PERRY.r} の柱に、中央の初期のたわみを入れた場合の耐力の目安。`}>
      <p className="text-[13px] text-ink-dim">横の軸の ○ をつかんで左右に動かすと、初期のたわみの大きさが変わる。</p>
      <svg ref={svg} viewBox="0 30 480 270" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="初期のたわみと耐力">
        <line x1={x0} y1={Y(0)} x2={x1} y2={Y(0)} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={Y(0)} x2={x0} y2={Y(330)} stroke={C.axis} pointerEvents="none" />
        {[100, 200, 300].map((s) => (
          <text key={s} x={x0 - 6} y={Y(s) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
            {s}
          </text>
        ))}
        {[0, 10, 20, 30].map((e) => (
          <text key={e} x={X(e)} y={Y(0) + 34} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {e}
          </text>
        ))}
        <text x={x1} y={Y(0) + 48} textAnchor="end" fontSize={10} fill={C.dim}>
          初期のたわみ(mm)
        </text>
        <line x1={x0} y1={Y(r.se)} x2={x1} y2={Y(r.se)} stroke={VIOLET} strokeDasharray="5 3" pointerEvents="none" />
        <text x={x1} y={Y(r.se) - 5} textAnchor="end" fontSize={10} fill={VIOLET}>
          固有値 σe {tn(r.se, 0)}
        </text>
        <line x1={x0} y1={Y(COL.sy)} x2={x1} y2={Y(COL.sy)} stroke={GRAY} strokeDasharray="2 3" pointerEvents="none" />
        <text x={x1} y={Y(COL.sy) - 5} textAnchor="end" fontSize={10} fill={GRAY}>
          降伏 σy {COL.sy}
        </text>
        <line x1={x0} y1={Y(ref)} x2={x1} y2={Y(ref)} stroke={GREEN} strokeDasharray="6 3" pointerEvents="none" />
        <Val how={dRef} x={x1} y={Y(ref) + 16} textAnchor="end" fontSize={10.5} fill={GREEN} style={halo}>
          設計曲線 {tn(ref, 0)}
        </Val>
        <line x1={X(6)} y1={Y(0)} x2={X(6)} y2={Y(0) - 8} stroke={C.axis} pointerEvents="none" />
        <path d={cur.join('')} fill="none" stroke={C.red} strokeWidth={2.2} pointerEvents="none" />
        <circle cx={X(e0)} cy={Y(r.su)} r={5} fill={C.red} pointerEvents="none" />
        <Val how={dSu} x={x0 + 8} y={54} fontSize={12} fontWeight={700} fill={C.red} style={halo}>
          耐力 <Is id="s_sult" m="σ" s="u" /> = {tn(r.su, 1)} N/mm²
        </Val>
        <DragX svg={svg} hit={{ x: X(e0) - 22, y: Y(0) - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - x0) / (x1 - x0)) * EMAX)} onStep={(d) => setTo(e0 + d)} label="初期のたわみ" valueText={`${e0} mm`}>
          <Grip x={X(e0)} y={Y(0)} color={C.red} r={9} />
        </DragX>
        <Val how={dE} x={x0 + 8} y={74} fontSize={11.5} fill={NAVY} style={halo}>
          <Is id="s_e0imp" m="e" s="0" /> = {e0} mm
        </Val>
      </svg>
      <Status>
        初期のたわみ {e0} mm で耐力 <ValB how={dSu}>{tn(r.su, 1)}</ValB> N/mm²(固有値の {tn((r.su / r.se) * 100, 0)} %)。
        {e0 === 0 ? ' 不整なしでは、降伏か固有値の小さい方まで耐える計算になり、実物より大きい。' : r.su > ref ? ' 設計曲線より大きい。残留応力を入れていない分などで、まだ危険側。' : ' 設計曲線と同じくらいか小さい。'}
      </Status>
      <HowToRead
        items={[
          <>赤の曲線が、初期のたわみの大きさと耐力の関係。紫が固有値、灰が降伏、緑が設計曲線の耐力。</>,
          <>まっすぐな柱(0 mm)の値は理想の値。少しの初期のたわみで耐力が大きく下がる。</>,
          <>FEM で耐力を求めるときは、初期不整の形(どの座屈モードか)と大きさ(製作の許容値など)の根拠と、残留応力の扱いを確かめる。</>,
        ]}
      />
    </Fig>
  );
}
