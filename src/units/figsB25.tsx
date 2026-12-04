import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { CALC, QWALL, REBAR, asPerM, rebarQty } from './b2calc.ts';
import type { BarName } from './b2calc.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const GREEN = '#16a34a';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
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
const I = ({ id, children }: { id: string; children: string }) => (
  <tspan fontStyle="italic">
    <SymT id={id}>{children}</SymT>
  </tspan>
);

const BARS: BarName[] = ['D19', 'D22', 'D25'];
const dAs = (who: string, bar: BarName, s: number): Derivation => ({
  title: `${who}の鉄筋量 As = ${t0(asPerM(bar, s))} mm²/m`,
  lines: [String.raw`A_s = \frac{a \times 1000}{s} = \frac{${REBAR[bar].a} \times 1000}{${s}} = ${t0(asPerM(bar, s))}\ \mathrm{mm^2/m}`],
  note: `${bar}@${s}(${bar} の公称の断面積 ${REBAR[bar].a} mm²)。壁の幅 1 m あたり。`,
});

// ======================================================================
/** 図B2.5-2: 計算書と図面の配筋の食い違い(図面の 2 本目の鉄筋の ○ を左右に動かす) */
export function BarFig() {
  const [bar, setBar] = useState<BarName>('D22');
  const [s, setS] = useState(200);
  const svg = useRef<SVGSVGElement>(null);
  const asC = asPerM(CALC.bar, CALC.s);
  const asD = asPerM(bar, s);
  const xw0 = 50;
  const xw1 = 450;
  const kw = (xw1 - xw0) / 1000; // 1 mm あたりの px
  const yw = 92;
  const setTo = (v: number) => setS(Math.round(Math.min(300, Math.max(100, v)) / 5) * 5);
  const dots: number[] = [];
  for (let x = 0; x <= 1000 + 1e-9; x += s) dots.push(x);
  const dotsC: number[] = [];
  for (let x = 0; x <= 1000 + 1e-9; x += CALC.s) dotsC.push(x);
  const x0 = 70;
  const kb = 320 / 5100; // 1 mm²/m あたりの px(D25@100 まで入る)
  const okReq = asD >= CALC.Areq - 1e-9;
  const ratio = asD / asC;
  const dAreq = given(`必要な鉄筋量 Areq = ${t0(CALC.Areq)} mm²/m`, String.raw`A_{req} = ${t0(CALC.Areq)}\ \mathrm{mm^2/m}\ \ (\text{計算書の値の例})`, '計算書で、断面の曲げの照査から求めた必要量(例の値)。');
  const dS = given(`図面の鉄筋の間隔 s = ${s} mm`, String.raw`s = ${s}\ \mathrm{mm}\ \ (\text{つかんで動かした値})`, '例題の図面は D22@200。');
  const dRatio: Derivation = {
    title: `図面 ÷ 計算書 = ${tn(ratio, 3)}`,
    lines: [String.raw`\frac{${t0(asD)}}{${t0(asC)}} = ${tn(ratio, 3)}`],
    note: '1 より小さければ、計算書で照査した鉄筋より図面の鉄筋が少ない。',
  };
  const r = bar === 'D19' ? 5 : bar === 'D22' ? 6 : 7;
  return (
    <Fig n="B2.5-2" title="計算書と図面の配筋の食い違い: 1 m あたりの鉄筋量で比べる" caption={`壁の幅 1 m の断面の主鉄筋(上は計算書の ${CALC.bar}@${CALC.s}、下は図面)。必要な鉄筋量 ${t0(CALC.Areq)} mm²/m は例の値。`}>
      <p className="text-[13px] text-ink-dim">図面の鉄筋の太さを切り替える。図面の 2 本目の鉄筋の ○ をつかんで左右に動かすと、間隔が変わる。</p>
      <Seg value={bar} options={BARS.map((b) => [b, `図面 ${b}`] as [BarName, string])} onChange={setBar} />
      <svg ref={svg} viewBox="0 36 480 250" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="計算書と図面の配筋">
        <text x={xw0} y={50} fontSize={10.5} fill={C.dim}>
          計算書 {CALC.bar}@{CALC.s}
        </text>
        <rect x={xw0} y={56} width={xw1 - xw0} height={16} fill="#e2e8f0" pointerEvents="none" />
        {dotsC.map((x) => (
          <circle key={x} cx={xw0 + x * kw} cy={64} r={6} fill={GRAY} pointerEvents="none" />
        ))}
        <rect x={xw0} y={yw - 8} width={xw1 - xw0} height={16} fill="#e2e8f0" pointerEvents="none" />
        {dots.map((x, i) =>
          i === 1 ? null : <circle key={x} cx={xw0 + x * kw} cy={yw} r={r} fill={NAVY} pointerEvents="none" />,
        )}
        <DragX svg={svg} hit={{ x: xw0 + s * kw - 22, y: yw - 22, w: 44, h: 44 }} onX={(px) => setTo((px - xw0) / kw)} onStep={(k) => setTo(s + k * 5)} label="図面の鉄筋の間隔" valueText={`${s} mm`}>
          <Grip x={xw0 + s * kw} y={yw} color={NAVY} r={9} />
        </DragX>
        <text x={xw1} y={yw + 26} textAnchor="end" fontSize={10} fill={C.dim}>
          壁の幅 1,000 mm
        </text>
        <Val how={dS} x={xw0} y={yw + 30} fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          図面 {bar}@{s}(<I id="s_sbar">s</I> = {s} mm)
        </Val>
        {/* 棒 */}
        <line x1={x0 + CALC.Areq * kb} y1={154} x2={x0 + CALC.Areq * kb} y2={232} stroke={C.red} strokeDasharray="4 3" pointerEvents="none" />
        <Val how={dAreq} x={x0 + CALC.Areq * kb} y={150} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.red} style={halo}>
          必要 <Is id="s_Areq" m="A" s="req" />= {t0(CALC.Areq)}
        </Val>
        <text x={x0 - 6} y={178} textAnchor="end" fontSize={11} fill={C.dim}>
          計算書
        </text>
        <rect x={x0} y={166} width={asC * kb} height={16} fill={GRAY} fillOpacity={0.5} pointerEvents="none" />
        <Val how={dAs('計算書', CALC.bar, CALC.s)} x={x0 + asC * kb + 6} y={179} fontSize={11.5} fill={NAVY} style={halo}>
          {t0(asC)}
        </Val>
        <text x={x0 - 6} y={210} textAnchor="end" fontSize={11} fill={C.dim}>
          図面
        </text>
        <rect x={x0} y={198} width={asD * kb} height={16} fill={okReq ? GREEN : C.red} fillOpacity={0.5} pointerEvents="none" />
        <Val how={dAs('図面', bar, s)} x={x0 + asD * kb + 6} y={211} fontSize={11.5} fontWeight={700} fill={okReq ? GREEN : C.red} style={halo}>
          <Is id="s_Asm" m="A" s="s" />= {t0(asD)}
        </Val>
        <text x={x0} y={248} fontSize={10} fill={C.dim}>
          1 m あたりの鉄筋量(mm²/m)
        </text>
        <Val how={dRatio} x={xw1} y={272} textAnchor="end" fontSize={12} fontWeight={700} fill={ratio < 0.999 ? C.red : GREEN} style={halo}>
          図面 ÷ 計算書 = {tn(ratio, 3)}
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        図面の鉄筋量 <ValB how={dAs('図面', bar, s)}>{t0(asD)}</ValB> mm²/m は、計算書の {t0(asC)} の {tn(ratio * 100, 1)} %。
        {okReq ? ' 必要量は満たす。' : ' 必要量を満たさない。'}
        {Math.abs(ratio - 1) > 0.001
          ? ratio < 1
            ? ' 図面が計算書より少ない。どちらが正しいかを確かめ、図面を直すか、図面の配筋で再照査させる。'
            : ' 図面が計算書より多い。安全側だが、ひび割れ幅・かぶり・コンクリートの充填(間隔が狭すぎないか)と、数量への反映を確かめる。'
          : ' 計算書と一致。'}
      </div>
      <HowToRead
        items={[
          <>上の 2 本の帯が壁の幅 1 m の断面。灰の点が計算書の配筋、紺の点が図面の配筋。</>,
          <>下の棒は 1 m あたりの鉄筋量。赤の点線が計算書の必要量。</>,
          <>計算書 → 図面の向きでは、照査した配筋が図面にあるか。図面 → 計算書の向きでは、図面だけで変えた配筋(照査されていない変更)がないか。両方の向きで追う。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B2.5-3: 数量計算書の数量を図面から再現する(2 本目の鉄筋の ○ を左右に動かす) */
export function QtyFig() {
  const [s, setS] = useState(150);
  const svg = useRef<SVGSVGElement>(null);
  const bar: BarName = 'D22';
  const q = rebarQty(bar, s);
  const qDraw = rebarQty(bar, CALC.s);
  const x0w = 40;
  const x1w = 440;
  const kx = (x1w - x0w) / (QWALL.L * 1000); // 1 mm あたりの px
  const yt = 60;
  const yb2 = 132;
  const setTo = (v: number) => setS(Math.round(Math.min(300, Math.max(100, v)) / 5) * 5);
  const xs: number[] = [];
  for (let i = 0; i < q.n; i++) xs.push(i * s);
  const x0 = 110;
  const kb = 260 / 1850; // 1 kg あたりの px(@100 まで入る)
  const match = Math.abs(q.mass - QWALL.sheet) < 5;
  const dMass = (who: string, ss: number, n: number, mass: number): Derivation => ({
    title: `${who}の鉄筋の質量 W = ${tn(mass, 1)} kg`,
    lines: [String.raw`n = \frac{L}{s} + 1 = \frac{${QWALL.L * 1000}}{${ss}} + 1 \to ${n}\ \text{本}`, String.raw`W = n\, l\, m = ${n} \times ${QWALL.len} \times ${REBAR[bar].m} = ${tn(mass, 1)}\ \mathrm{kg}`],
    note: `${bar}@${ss}。本数は端数を切り捨てて、両端の 1 本を足す。1 本の長さ ${QWALL.len} m(定着・継手を含む)は例の値。`,
  });
  const dSheet = given(`数量計算書の質量 = ${QWALL.sheet} kg`, String.raw`W = ${QWALL.sheet}\ \mathrm{kg}\ \ (\text{数量計算書の値の例})`, '数量計算書に載っている、この壁の主鉄筋(D22)の質量(例の値)。');
  const dL = given(`壁の長さ L = ${QWALL.L} m`, String.raw`L = ${QWALL.L}\ \mathrm{m}\ \ (\text{与えた値})`, '例の値。');
  const dS = given(`間隔 s = ${s} mm`, String.raw`s = ${s}\ \mathrm{mm}\ \ (\text{つかんで動かした値})`, '数量を拾い直すときの鉄筋の間隔。');
  return (
    <Fig n="B2.5-3" title="数量の再現: 数量計算書は、どの配筋で拾われているか" caption={`長さ ${QWALL.L} m の壁の主鉄筋 ${bar}(1 本 ${QWALL.len} m)。直した図面は ${bar}@${CALC.s}。数量計算書の ${QWALL.sheet} kg と 1 本の長さは例の値。立面の図の縦は縮めている。`}>
      <p className="text-[13px] text-ink-dim">2 本目の鉄筋の ○ をつかんで左右に動かすと、間隔が変わり、拾い直した数量が変わる。数量計算書と一致する間隔を探す。</p>
      <svg ref={svg} viewBox="0 36 480 250" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="鉄筋の間隔と数量">
        <rect x={x0w} y={yt} width={x1w - x0w} height={yb2 - yt} fill="#f1f5f9" stroke={GRAY} pointerEvents="none" />
        {xs.map((x, i) =>
          i === 1 ? null : <line key={x} x1={x0w + x * kx} y1={yt + 4} x2={x0w + x * kx} y2={yb2 - 4} stroke={NAVY} strokeWidth={1.2} pointerEvents="none" />,
        )}
        <line x1={x0w + s * kx} y1={yt + 4} x2={x0w + s * kx} y2={yb2 - 4} stroke={NAVY} strokeWidth={2} pointerEvents="none" />
        <DragX svg={svg} hit={{ x: x0w + s * kx - 22, y: (yt + yb2) / 2 - 22, w: 44, h: 44 }} onX={(px) => setTo((px - x0w) / kx)} onStep={(k) => setTo(s + k * 5)} label="鉄筋の間隔" valueText={`${s} mm`}>
          <Grip x={x0w + s * kx} y={(yt + yb2) / 2} color={NAVY} r={9} />
        </DragX>
        <Val how={dL} x={(x0w + x1w) / 2} y={yt - 8} textAnchor="middle" fontSize={11} fill={NAVY} style={halo}>
          <I id="s_Lwall">L</I> = {QWALL.L} m
        </Val>
        <Val how={dS} x={x0w} y={yb2 + 20} fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_sbar">s</I> = {s} mm・<I id="s_nbar">n</I> = {q.n} 本
        </Val>
        {/* 棒 */}
        {[
          { t: `直した図面 @${CALC.s}`, v: qDraw.mass, how: dMass('直した図面', CALC.s, qDraw.n, qDraw.mass), col: GRAY, bold: false },
          { t: '数量計算書', v: QWALL.sheet, how: dSheet, col: C.amber, bold: false },
          { t: `拾い直し @${s}`, v: q.mass, how: dMass('拾い直し', s, q.n, q.mass), col: match ? GREEN : NAVY, bold: true },
        ].map((b, i) => {
          const y = 178 + i * 30;
          return (
            <g key={b.t}>
              <text x={x0 - 6} y={y + 12} textAnchor="end" fontSize={11} fill={C.dim}>
                {b.t}
              </text>
              <rect x={x0} y={y} width={b.v * kb} height={16} fill={b.col} fillOpacity={0.5} pointerEvents="none" />
              <Val how={b.how} x={x0 + b.v * kb + 6} y={y + 13} fontSize={11.5} fontWeight={b.bold ? 700 : 400} fill={b.col === GRAY ? NAVY : b.col} style={halo}>
                {i === 2 ? (
                  <>
                    <I id="s_Wqty">W</I> ={' '}
                  </>
                ) : null}
                {tn(b.v, 1)} kg
              </Val>
            </g>
          );
        })}
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        @{s} で拾い直すと {q.n} 本・<ValB how={dMass('拾い直し', s, q.n, q.mass)}>{tn(q.mass, 1)}</ValB> kg。
        {match
          ? ` 数量計算書(${QWALL.sheet} kg)と一致する。数量計算書は @${s} の配筋で拾われていて、直した図面(@${CALC.s}、${tn(qDraw.mass, 1)} kg)が反映されていない。`
          : ` 数量計算書(${QWALL.sheet} kg)と合わない。`}
      </div>
      <HowToRead
        items={[
          <>上は壁の立面(縦は縮めている)。紺の線が 1 本ずつの鉄筋。</>,
          <>下の棒は、直した図面の配筋で拾った質量、数量計算書の質量、今の間隔で拾い直した質量。</>,
          <>図面を直したのに数量計算書が古い配筋のままだと、工事の費用が合わない。数量が再現できない部材は、どの配筋(古い図面・別の案)で拾われたかを探すと、食い違いの出どころが分かる。</>,
        ]}
      />
    </Fig>
  );
}
