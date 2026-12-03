import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { LOAD_ITEMS, PC, REACTIONS, balance, beamAt, beamMax } from './b2calc.ts';
import type { Support } from './b2calc.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const GREEN = '#16a34a';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const I = ({ id, children }: { id: string; children: string }) => (
  <tspan fontStyle="italic">
    <SymT id={id}>{children}</SymT>
  </tspan>
);

const ITEM_COL = ['#475569', '#94a3b8', '#7c3aed', '#c084fc'];

// ======================================================================
/** 図B2.3-3: 荷重の合計と反力の合計の釣り合い(荷重の項目を押して、入れる・外すを切り替える) */
export function BalanceFig() {
  const [on, setOn] = useState<boolean[]>(LOAD_ITEMS.map(() => true));
  const b = balance(on);
  const x0 = 70;
  const k = 0.078; // 1 kN あたりの px
  const toggle = (i: number) => setOn(on.map((v, j) => (j === i ? !v : v)));
  const key = (e: KeyboardEvent, i: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle(i);
    }
  };
  const ok = Math.abs(b.diff) < 1e-9;
  const dLoad: Derivation = {
    title: `入れた荷重の合計 ΣP = ${t0(b.load)} kN`,
    lines: [String.raw`\sum P = ${LOAD_ITEMS.filter((_, i) => on[i]).map((x) => t0(x.v)).join(' + ') || '0'} = ${t0(b.load)}\ \mathrm{kN}`],
    note: '入れた(色のついた)項目だけの合計。例題では、自重 3,200 kN と積載 800 kN の合計 4,000 kN。',
  };
  const dReact: Derivation = {
    title: `出力の反力の合計 ΣR = ${t0(b.react)} kN`,
    lines: [String.raw`\sum R = ${REACTIONS.map((r) => t0(r)).join(' + ')} = ${t0(b.react)}\ \mathrm{kN}`],
    note: '出力の、支点ごとの鉛直反力の合計(架空の出力の例)。',
  };
  const dDiff: Derivation = {
    title: `差 = ${t0(b.diff)} kN`,
    lines: [String.raw`\sum P - \sum R = ${t0(b.load)} - ${t0(b.react)} = ${t0(b.diff)}\ \mathrm{kN}`, String.raw`\frac{\sum R}{\sum P} = ${tn(b.ratio, 3)}`],
    note: '0 でなければ釣り合っていない。差の値が、ある荷重の項目と一致しないかを探す。',
  };
  return (
    <Fig n="B2.3-3" title="荷重の合計と反力の合計: 釣り合わなければ、ほかの出力を信用しない" caption="架空の電算の出力の例(荷重の項目と値は例題に合わせた)。棒の長さは力に比例。">
      <p className="text-[13px] text-ink-dim">荷重の項目(□)を押すと、入れる・外すが切り替わる。どれを外すと反力と釣り合うかを探す。</p>
      <svg viewBox="0 36 480 270" className="mt-1 w-full select-none" role="group" aria-label="荷重の合計と反力の合計">
        {LOAD_ITEMS.map((it, i) => {
          const y = 62 + i * 26;
          return (
            <g key={it.name}>
              <g role="checkbox" tabIndex={0} aria-checked={on[i]} aria-label={`${it.name} ${t0(it.v)} kN を入れる`} style={{ cursor: 'pointer' }} onClick={() => toggle(i)} onKeyDown={(e) => key(e, i)}>
                <rect x={14} y={y - 17} width={250} height={24} fill="transparent" />
                <rect x={20} y={y - 11} width={13} height={13} rx={2} fill={on[i] ? ITEM_COL[i] : '#fff'} stroke={ITEM_COL[i]} strokeWidth={2} />
                <text x={42} y={y} fontSize={12} fill={on[i] ? NAVY : C.dim} textDecoration={on[i] ? undefined : 'line-through'}>
                  {it.name}
                </text>
              </g>
              <Val how={given(`${it.name} = ${t0(it.v)} kN`, String.raw`P = ${t0(it.v)}\ \mathrm{kN}\ \ (\text{入力の値の例})`, '計算の入力の荷重の 1 項目(例題に合わせた値)。')} x={330} y={y} textAnchor="end" fontSize={12} fill={on[i] ? NAVY : C.dim} style={halo}>
                {t0(it.v)} kN
              </Val>
            </g>
          );
        })}
        {/* 荷重の棒 */}
        <text x={x0 - 6} y={190} textAnchor="end" fontSize={11} fill={C.dim}>
          荷重
        </text>
        {(() => {
          let xs = x0;
          return LOAD_ITEMS.map((it, i) => {
            if (!on[i]) return null;
            const w = it.v * k;
            const r = <rect key={it.name} x={xs} y={178} width={w} height={16} fill={ITEM_COL[i]} fillOpacity={0.75} stroke="#fff" pointerEvents="none" />;
            xs += w;
            return r;
          });
        })()}
        <Val how={dLoad} x={x0 + b.load * k + 6} y={191} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <tspan>Σ</tspan>
          <I id="s_Pin">P</I> = {t0(b.load)}
        </Val>
        {/* 反力の棒 */}
        <text x={x0 - 6} y={222} textAnchor="end" fontSize={11} fill={C.dim}>
          反力
        </text>
        {(() => {
          let xs = x0;
          return REACTIONS.map((r, i) => {
            const w = r * k;
            const el = <rect key={i} x={xs} y={210} width={w} height={16} fill={GREEN} fillOpacity={0.35 + 0.2 * i} stroke="#fff" pointerEvents="none" />;
            xs += w;
            return el;
          });
        })()}
        <Val how={dReact} x={x0 + b.react * k + 6} y={223} fontSize={11.5} fontWeight={700} fill={GREEN} style={halo}>
          <tspan>Σ</tspan>
          <I id="s_Rsum">R</I> = {t0(b.react)}
        </Val>
        <Val how={dDiff} x={20} y={262} fontSize={13} fontWeight={700} fill={ok ? GREEN : C.red} style={halo}>
          差 = {t0(b.diff)} kN({ok ? '釣り合う' : `反力は荷重の ${tn(b.ratio * 100, 1)} %`})
        </Val>
        <text x={20} y={284} fontSize={10.5} fill={C.dim}>
          支点ごとの反力: {REACTIONS.map((r) => t0(r)).join('・')} kN
        </text>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        {ok
          ? `外した項目(${LOAD_ITEMS.filter((_, i) => !on[i]).map((x) => x.name).join('・')})を除くと釣り合う。この荷重が、モデルに入っていないか、入っていても支点以外(ばね・拘束)に逃げていないかを、入力のデータで確かめる。`
          : b.diff > 0
            ? `反力が ${t0(b.diff)} kN 足りない。差と同じ大きさの荷重の項目を探す。`
            : `反力が荷重より ${t0(-b.diff)} kN 大きい(外しすぎ)。`}{' '}
        <ValB how={dDiff}>差の求め方</ValB>
      </div>
      <HowToRead
        items={[
          <>上の表が入力した荷重の項目、下の棒が荷重の合計と、出力の反力の合計。</>,
          <>電算の出力を読むときは、まず荷重のケースごとに釣り合いを確かめる。合わないまま断面力・応力度の判定を読んでも意味がない。</>,
          <>差の原因の候補: 荷重の入れ忘れ・向きの誤り・荷重を載せた部材がつながっていない(浮いた節点)・出力されていないばねや拘束への力の逃げ。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B2.3-4: 変形図と曲げの図で、支点の条件の入力の誤りを見つける(縦の線をつかんで左右に動かす) */
export function BeamFig() {
  const [sup, setSup] = useState<Support>('fixpin');
  const [xp, setXp] = useState(3);
  const svg = useRef<SVGSVGElement>(null);
  const { L, w, EI } = PC;
  const EIS = `${tn(EI / 1e5, 1)}×10⁵`;
  const EIT = String.raw`${(EI / 1e5).toFixed(1)} \times 10^5`;
  const x0 = 60;
  const x1 = 420;
  const X = (x: number) => x0 + ((x1 - x0) * x) / L;
  const yBeam = 92;
  const kv = 4.0; // 1 mm あたりの px(誇張)
  const y0 = 205; // 曲げの図の基線
  const km = 0.2; // 1 kN·m あたりの px
  const other: Support = sup === 'fixpin' ? 'pinpin' : 'fixpin';
  const mx = beamMax(sup);
  const at = beamAt(xp, sup);
  const setTo = (x: number) => setXp(Math.round(Math.min(L, Math.max(0, x)) * 10) / 10);
  const curve = (s: Support, f: (x: number) => number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = (L * i) / 80;
      pts.push(`${pts.length ? 'L' : 'M'}${X(x).toFixed(1)},${f(beamAt(x, s).v * 1000).toFixed(1)}`);
    }
    return pts.join('');
  };
  const mcurve = (s: Support) => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = (L * i) / 80;
      pts.push(`${pts.length ? 'L' : 'M'}${X(x).toFixed(1)},${(y0 + beamAt(x, s).M * km).toFixed(1)}`);
    }
    return pts.join('');
  };
  const name = sup === 'fixpin' ? '左端 固定・右端 ピン' : '左端 ピン・右端 ピン';
  const dM: Derivation =
    sup === 'fixpin'
      ? {
          title: `x = ${tn(xp, 1)} m の曲げ M = ${tn(at.M, 1)} kN·m`,
          lines: [String.raw`M = -\frac{w L^2}{8} + \frac{5 w L}{8} x - \frac{w x^2}{2}`, String.raw`= -\frac{${w} \times ${L}^2}{8} + \frac{5 \times ${w} \times ${L}}{8} \times ${tn(xp, 1)} - \frac{${w} \times ${tn(xp, 1)}^2}{2} = ${tn(at.M, 1)}\ \mathrm{kN \cdot m}`],
          note: '一端固定・他端ピンの梁の等分布荷重。固定端で −wL²/8、x = L/4 で 0(反曲点)、x = 5L/8 で最大 9wL²/128。',
        }
      : {
          title: `x = ${tn(xp, 1)} m の曲げ M = ${tn(at.M, 1)} kN·m`,
          lines: [String.raw`M = \frac{w x (L - x)}{2} = \frac{${w} \times ${tn(xp, 1)} \times (${L} - ${tn(xp, 1)})}{2} = ${tn(at.M, 1)}\ \mathrm{kN \cdot m}`],
          note: '単純梁の等分布荷重。両端で 0、中央で最大 wL²/8。',
        };
  const dV: Derivation =
    sup === 'fixpin'
      ? {
          title: `x = ${tn(xp, 1)} m のたわみ v = ${tn(at.v * 1000, 2)} mm`,
          lines: [String.raw`v = \frac{w x^2 (3 L^2 - 5 L x + 2 x^2)}{48 EI} = ${tn(at.v * 1000, 2)}\ \mathrm{mm}`],
          note: `EI = ${EIS} kN·m²(例の値。m で出る値を mm に直した)。固定端では、たわみも傾きも 0。`,
        }
      : {
          title: `x = ${tn(xp, 1)} m のたわみ v = ${tn(at.v * 1000, 2)} mm`,
          lines: [String.raw`v = \frac{w x (L^3 - 2 L x^2 + x^3)}{24 EI} = ${tn(at.v * 1000, 2)}\ \mathrm{mm}`],
          note: `EI = ${EIS} kN·m²(例の値。m で出る値を mm に直した)。両端で傾きは 0 でない(回転できる)。`,
        };
  const dVmax: Derivation = {
    title: `最大のたわみ = ${tn(mx.vmax * 1000, 2)} mm`,
    lines:
      sup === 'fixpin'
        ? [String.raw`\max v \approx \frac{w L^4}{185 EI} = \frac{${w} \times ${L}^4}{185 \times ${EIT}} = ${tn(mx.vmax * 1000, 2)}\ \mathrm{mm}`]
        : [String.raw`\max v = \frac{5 w L^4}{384 EI} = \frac{5 \times ${w} \times ${L}^4}{384 \times ${EIT}} = ${tn(mx.vmax * 1000, 2)}\ \mathrm{mm}`],
    note: `最大の位置は x = ${tn(mx.xv, 2)} m。w は kN/m、L は m、EI は kN·m² で入れると m で出るので、1,000 倍して mm にした。`,
  };
  const dMneg = given(`固定端の曲げ = ${tn(mx.Mneg, 1)} kN·m`, String.raw`-\frac{w L^2}{8} = -\frac{${w} \times ${L}^2}{8} = ${tn(mx.Mneg, 1)}\ \mathrm{kN \cdot m}`, '固定端では上側が引張(負の曲げ)。');
  const dMpos: Derivation = {
    title: `正の曲げの最大 = ${tn(mx.Mpos, 1)} kN·m`,
    lines: sup === 'fixpin' ? [String.raw`\frac{9 w L^2}{128} = \frac{9 \times ${w} \times ${L}^2}{128} = ${tn(mx.Mpos, 1)}\ \mathrm{kN \cdot m}`] : [String.raw`\frac{w L^2}{8} = \frac{${w} \times ${L}^2}{8} = ${tn(mx.Mpos, 1)}\ \mathrm{kN \cdot m}`],
    note: `位置は x = ${tn(mx.xMpos, 2)} m。`,
  };
  const dL = given(`支間 L = ${L} m`, String.raw`L = ${L}\ \mathrm{m}\ \ (\text{与えた値})`, '例の値。');
  const dW = given(`等分布荷重 w = ${w} kN/m`, String.raw`w = ${w}\ \mathrm{kN/m}\ \ (\text{与えた値})`, '例の値。');
  const vy = (v: number) => yBeam + v * kv;
  return (
    <Fig n="B2.3-4" title="変形図と曲げの図: 支点の条件の入力の誤りは、形を見れば分かる" caption={`支間 ${L} m・等分布荷重 ${w} kN/m の梁(例の値)。正しい条件は左端が固定。変形は誇張して描き、薄い点線はもう一方の条件の形。曲げは下側が引張を下に描く。`}>
      <p className="text-[13px] text-ink-dim">支点の条件を切り替える。下の紺の ○ をつかんで左右に動かすと、その位置の曲げとたわみが出る。</p>
      <Seg
        value={sup}
        options={[
          ['fixpin', '正しい入力(左端 固定)'],
          ['pinpin', '誤った入力(左端 ピン)'],
        ]}
        onChange={setSup}
      />
      <svg ref={svg} viewBox="0 36 480 300" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="梁の変形図と曲げの図">
        {/* 支点 */}
        {sup === 'fixpin' ? (
          <g pointerEvents="none">
            <line x1={x0} y1={yBeam - 22} x2={x0} y2={yBeam + 22} stroke={NAVY} strokeWidth={3} />
            {[-18, -9, 0, 9, 18].map((d) => (
              <line key={d} x1={x0} y1={yBeam + d} x2={x0 - 8} y2={yBeam + d + 8} stroke={NAVY} />
            ))}
          </g>
        ) : (
          <path d={`M${x0},${yBeam + 2} l-8,14 h16 z`} fill="#fff" stroke={C.red} strokeWidth={2} pointerEvents="none" />
        )}
        <path d={`M${x1},${yBeam + 2} l-8,14 h16 z`} fill="#fff" stroke={NAVY} pointerEvents="none" />
        {/* 荷重 */}
        <rect x={x0} y={yBeam - 22} width={x1 - x0} height={10} fill="#7c3aed" fillOpacity={0.2} stroke="#7c3aed" pointerEvents="none" />
        <Val how={dW} x={(x0 + x1) / 2} y={yBeam - 28} textAnchor="middle" fontSize={11} fill="#7c3aed" style={halo}>
          <I id="s_w">w</I> = {w} kN/m
        </Val>
        <line x1={x0} y1={yBeam} x2={x1} y2={yBeam} stroke={GRAY} strokeDasharray="3 3" pointerEvents="none" />
        {/* 変形図 */}
        <path d={curve(other, vy)} fill="none" stroke={GRAY} strokeDasharray="4 4" pointerEvents="none" />
        <path d={curve(sup, vy)} fill="none" stroke={sup === 'fixpin' ? NAVY : C.red} strokeWidth={3} pointerEvents="none" />
        <circle cx={X(mx.xv)} cy={vy(mx.vmax * 1000)} r={3.5} fill={sup === 'fixpin' ? NAVY : C.red} pointerEvents="none" />
        <Val how={dVmax} x={X(mx.xv)} y={vy(mx.vmax * 1000) + 18} textAnchor="middle" fontSize={11} fontWeight={700} fill={sup === 'fixpin' ? NAVY : C.red} style={halo}>
          最大 {tn(mx.vmax * 1000, 1)} mm
        </Val>
        <Val how={dL} x={x1 + 6} y={yBeam + 32} fontSize={11} fill={NAVY} style={halo}>
          <I id="s_Lb23">L</I> = {L} m
        </Val>
        {/* 曲げの図 */}
        <line x1={x0} y1={y0} x2={x1} y2={y0} stroke={C.axis} pointerEvents="none" />
        <path d={mcurve(other)} fill="none" stroke={GRAY} strokeDasharray="4 4" pointerEvents="none" />
        <path d={`${mcurve(sup)} L${x1},${y0} L${x0},${y0} Z`} fill={C.teal} fillOpacity={0.15} stroke={C.teal} strokeWidth={2} pointerEvents="none" />
        <text x={x0 - 8} y={y0 + 4} textAnchor="end" fontSize={11} fill={C.dim}>
          <tspan fontStyle="italic">M</tspan>
        </text>
        {sup === 'fixpin' && (
          <>
            <Val how={dMneg} x={x0 + 6} y={y0 + mx.Mneg * km - 6} fontSize={11} fontWeight={700} fill={C.teal} style={halo}>
              {tn(mx.Mneg, 0)}
            </Val>
            <circle cx={X(mx.x0)} cy={y0} r={3.5} fill={C.amber} pointerEvents="none" />
            <text x={X(mx.x0)} y={y0 - 8} textAnchor="middle" fontSize={10.5} fill={C.amber} style={halo}>
              反曲点 L/4
            </text>
          </>
        )}
        <Val how={dMpos} x={X(mx.xMpos)} y={y0 + mx.Mpos * km + 16} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.teal} style={halo}>
          {tn(mx.Mpos, 1)}
        </Val>
        {/* 調べる位置 */}
        <line x1={X(xp)} y1={yBeam - 8} x2={X(xp)} y2={292} stroke={NAVY} strokeDasharray="2 3" pointerEvents="none" />
        <DragX svg={svg} hit={{ x: X(xp) - 22, y: 280, w: 44, h: 38 }} onX={(px) => setTo(((px - x0) / (x1 - x0)) * L)} onStep={(k) => setTo(xp + k * 0.1)} label="調べる位置" valueText={`${tn(xp, 1)} m`}>
          <Grip x={X(xp)} y={299} color={NAVY} r={9} />
        </DragX>
        <text x={20} y={330} fontSize={11.5} fontWeight={700} fill={NAVY}>
          {name}・<tspan fontStyle="italic">x</tspan> = {tn(xp, 1)} m:
        </text>
        <Val how={dM} x={250} y={330} fontSize={11.5} fontWeight={700} fill={C.teal} style={halo}>
          <I id="s_M">M</I> = {tn(at.M, 1)}
        </Val>
        <Val how={dV} x={360} y={330} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_vdef">v</I> = {tn(at.v * 1000, 2)} mm
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        {sup === 'fixpin'
          ? '左端の変形図は水平に出て(傾き 0)、曲げは負(上側が引張)。L/4 で曲げの符号が変わり、変形図の曲がりの向きも変わる。'
          : `左端で変形図が斜めに出ている(回転している)のに、図面は固定。曲げも左端で 0 になり、正の曲げの最大が ${tn(mx.Mpos, 0)} kN·m(正しい条件の ${tn(mx.Mpos / beamMax('fixpin').Mpos, 2)} 倍)、たわみが ${tn(mx.vmax / beamMax('fixpin').vmax, 2)} 倍になる。逆に固定端の負の曲げ(${tn(beamMax('fixpin').Mneg, 0)} kN·m)は照査されない。`}
      </div>
      <HowToRead
        items={[
          <>上が変形図(誇張)、下が曲げの図。薄い点線は、もう一方の支点の条件の形。</>,
          <>固定端では変形図の傾きが 0、曲げは負で最大。ピンでは曲げが 0 で、変形図は斜めに出る。図面の支点の条件と、出力の形が合っているかを見る。</>,
          <>最大値の位置も確かめる。正しい条件なら正の曲げの最大は 5L/8 = {tn((5 * L) / 8, 2)} m(中央ではない)。中央に最大が出ていれば、条件が違う。</>,
        ]}
      />
    </Fig>
  );
}
