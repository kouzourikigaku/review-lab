import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { BLD, CTUSD_MIN, F_OPTS, IS0, SDT, cForIs0, isIndex, storyIs, wallsNeeded } from './diag.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const f2 = (v: number) => v.toFixed(2);
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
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
function Markers({ id }: { id: string }) {
  const m = (k: string, c: string) => (
    <marker key={k} id={`${id}${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,0L10,5L0,10z" fill={c} />
    </marker>
  );
  return <defs>{[m('g', GRAY), m('k', C.ink)]}</defs>;
}

// ======================================================================
/** 図3.5-1: 強度と靱性の関係(C–F の図の点を上下につかむ) */
export function CFFig() {
  const [c, setC] = useState(0.8);
  const [fid, setFid] = useState<(typeof F_OPTS)[number]['id']>('shear');
  const svg = useRef<SVGSVGElement>(null);
  const opt = F_OPTS.find((x) => x.id === fid) ?? F_OPTS[0];
  const F = opt.F;
  const r = isIndex(c, F);
  const { SD, T } = SDT;
  const x0 = 70;
  const y0 = 250;
  const kxF = 112.5; // px / F
  const kyC = 160; // px / C
  const X = (f: number) => x0 + kxF * f;
  const Y = (cc: number) => y0 - kyC * cc;
  const setTo = (v: number) => setC(Math.min(1.2, Math.max(0.1, Math.round(v * 50) / 50)));
  const cMin = CTUSD_MIN / SD;
  const fTop = cForIs0(1) / 1.25; // 曲線が図の上端(C = 1.25)に届く F
  const fs = Array.from({ length: 60 }, (_, k) => fTop + ((3.2 - fTop) * k) / 59);
  const pathOf = (cc: (f: number) => number) => fs.map((f, k) => `${k ? 'L' : 'M'}${X(f).toFixed(1)},${Y(cc(f)).toFixed(1)}`).join('');
  const curve = pathOf((f) => cForIs0(f));
  const okArea = `${pathOf((f) => Math.max(cMin, cForIs0(f)))}L${X(3.2)},${Y(1.25)}Z`;
  const px = X(F);
  const py = Y(c);
  const dC = given(`強度指標 C = ${f2(c)}`, String.raw`C = ${f2(c)}\ \ (\text{つかんで動かした値})`, '柱・壁の終局の強さ(水平の耐力)を、建物の重さで割った値(1 階)。');
  const dF = given(`靱性指標 F = ${tn(F, 1)}`, String.raw`F = ${tn(F, 1)}\ \ (${opt.what})`, '壊れるまでにどれだけ変形できるか(粘り)を表す値。せん断で壊れる柱 1.0、曲げで壊れる粘り強い柱で最大 3.2 程度(RC 造)。');
  const dSDT = given(`SD = ${SD}、T = ${T}`, String.raw`S_D = ${SD},\quad T = ${T}`, '形状指標 SD(平面・立面の形の悪さで割り引く)と、経年指標 T(ひび割れ・変形・老朽化で割り引く)。例の値。');
  const dIs: Derivation = {
    title: `構造耐震指標 Is = ${f2(r.Is)}`,
    lines: [String.raw`E_0 = C\,F = ${f2(c)} \times ${tn(F, 1)} = ${f2(r.E0)}`, String.raw`I_s = E_0\,S_D\,T = ${f2(r.E0)} \times ${SD} \times ${T} = ${f2(r.Is)}`],
    note: `1 階(n + 1)/(n + i) = 1 とし、強度と靱性を 1 つの組で代表させた簡単な形。Is0 = ${IS0} 以上が目安(二次診断の例)。`,
  };
  const dCt: Derivation = { title: `CTU·SD = ${f2(r.ctusd)}`, lines: [String.raw`C_{TU}\,S_D = ${f2(c)} \times ${SD} = ${f2(r.ctusd)}\ \ (\ge ${CTUSD_MIN})`], note: '粘りが大きくても、強さが小さすぎると、地震のあと大きく傾いたまま残る。そのため強さの下限も確かめる。この図では CTU = C とした。' };
  const dCurve = given(`Is = ${IS0} の曲線`, String.raw`C = \frac{I_{s0}}{F\,S_D\,T} = \frac{${IS0}}{F \times ${SD} \times ${T}}`, '曲線より上なら Is ≧ Is0。強さ C と粘り F は、掛け算で効く(どちらで稼いでもよい)。');
  const dLine = given(`CTU·SD = ${CTUSD_MIN} の線`, String.raw`C = \frac{${CTUSD_MIN}}{S_D} = \frac{${CTUSD_MIN}}{${SD}} = ${f2(cMin)}`, '線より上なら、強さの下限を満たす。');
  return (
    <Fig n="3.5-1" title="強度と靱性: 強さ C と粘り F の掛け算で耐震性能が決まる。ただし強さには下限がある" caption="RC 造の二次診断の考え方を簡単にした図(1 階、強度と靱性を 1 つの組で代表させた)。SD・T は例の値。">
      <p className="text-[13px] text-ink-dim">図の点の ○ をつかんで上下に動かすと、強さ C が変わる。柱の壊れ方(粘り F)も選べる。</p>
      <Seg value={fid} options={F_OPTS.map((x) => [x.id, `F ${tn(x.F, 1)}`] as [typeof fid, string])} onChange={setFid} />
      <svg ref={svg} viewBox="0 20 480 290" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="強度指標と靱性指標">
        <Markers id="a35c" />
        {/* よい領域 */}
        <path d={okArea} fill="#dcfce7" opacity={0.7} pointerEvents="none" />
        <rect x={X(0)} y={Y(1.25)} width={kxF * 3.2} height={Y(cMin) - Y(1.25)} fill="none" pointerEvents="none" />
        {/* 軸 */}
        <line x1={x0} y1={y0} x2={X(3.2)} y2={y0} stroke={GRAY} pointerEvents="none" />
        <line x1={x0} y1={y0} x2={x0} y2={Y(1.25)} stroke={GRAY} pointerEvents="none" />
        {[1, 2, 3].map((f) => (
          <text key={f} x={X(f)} y={y0 + 14} textAnchor="middle" fontSize={10} fill={C.dim}>
            {f}
          </text>
        ))}
        {[0.5, 1].map((cc) => (
          <text key={cc} x={x0 - 6} y={Y(cc) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {cc}
          </text>
        ))}
        <text x={X(3.2)} y={y0 + 30} textAnchor="end" fontSize={11} fontWeight={700} fill={C.ink}>
          靱性指標 <I id="s_Fduct">F</I>(粘り)
        </text>
        <text x={x0 - 6} y={Y(1.25) - 8} fontSize={11} fontWeight={700} fill={C.ink}>
          強度指標 <I id="s_Cdiag">C</I>
        </text>
        {/* Is0 の曲線と CTU·SD の線 */}
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2} pointerEvents="none" />
        <Val how={dCurve} x={X(2.4)} y={Y(cForIs0(2.4)) - 8} fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_Is" m="I" s="s" />= {IS0}
        </Val>
        <line x1={x0} y1={Y(cMin)} x2={X(3.2)} y2={Y(cMin)} stroke={C.red} strokeDasharray="5 3" pointerEvents="none" />
        <Val how={dLine} x={X(3.2)} y={Y(cMin) + 16} textAnchor="end" fontSize={11} fontWeight={700} fill={C.red} style={halo}>
          <Is id="s_CTU" m="C" s="TU" />
          <Is id="s_SD" m="S" s="D" />= {CTUSD_MIN}
        </Val>
        {/* 補強の向き */}
        {c <= 0.9 && (
          <>
            <line x1={px} y1={py - 26} x2={px} y2={py - 56} stroke={GRAY} strokeWidth={2} markerEnd="url(#a35cg)" pointerEvents="none" />
            <text x={px + 6} y={py - 50} fontSize={10.5} fill={GRAY} fontWeight={700} style={halo}>
              壁・ブレース
            </text>
          </>
        )}
        {F < 3 && (
          <>
            <line x1={px + 26} y1={py} x2={px + 60} y2={py} stroke={GRAY} strokeWidth={2} markerEnd="url(#a35cg)" pointerEvents="none" />
            <text x={px + 64} y={py + 4} fontSize={10.5} fill={GRAY} fontWeight={700} style={halo}>
              柱の巻立て
            </text>
          </>
        )}
        <DragX svg={svg} axis="y" hit={{ x: px - 22, y: py - 22, w: 44, h: 44 }} onX={(v) => setTo((y0 - v) / kyC)} onStep={(d) => setTo(c + d * 0.02)} label="強度指標 C" valueText={f2(c)}>
          <Grip x={px} y={py} color={VIOLET} r={9} dir="y" />
        </DragX>
        <Val how={dC} x={px - 26} y={py + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_Cdiag">C</I> = {f2(c)}
        </Val>
        {/* 数値 */}
        <Val how={dF} x={20} y={292} fontSize={11.5} fontWeight={700} fill={C.ink}>
          <I id="s_Fduct">F</I> = {tn(F, 1)}
        </Val>
        <Val how={dSDT} x={70} y={292} fontSize={11} fontWeight={700} fill={C.dim}>
          <Is id="s_SD" m="S" s="D" />= {SD}、<I id="s_Tage">T</I> = {T}
        </Val>
        <Val how={dIs} x={200} y={292} fontSize={12} fontWeight={700} fill={r.okIs ? C.ink : C.red}>
          <Is id="s_Is" m="I" s="s" />= {f2(r.Is)}
        </Val>
        <Val how={dCt} x={300} y={292} fontSize={12} fontWeight={700} fill={r.okC ? C.ink : C.red}>
          <Is id="s_CTU" m="C" s="TU" />
          <Is id="s_SD" m="S" s="D" />= {f2(r.ctusd)}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>横軸が粘り F、縦軸が強さ C。紺の曲線より上が Is ≧ {IS0}、赤の点線より上が CTU·SD ≧ {CTUSD_MIN}。両方を満たす所が緑。</>,
          <>粘りのない建物(F = 1.0)は強さで稼ぐしかない(壁・ブレースの増設)。粘りを増やす補強(柱の巻立て)は、点を右へ動かす。ただし強さが下限を下回ると、Is が足りても不可。</>,
          <>診断書で、C と F の値が、部材ごとの壊れ方の判定(せん断柱・曲げ柱・壁)から導かれているかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.5-2: 各階の Is と耐震壁の増設(各階の Is の棒の端をつかむ) */
export function StoryFig() {
  const [walls, setWalls] = useState([0, 0, 0, 0]);
  const svg = useRef<SVGSVGElement>(null);
  const rows = storyIs(walls);
  const need = wallsNeeded();
  const { n, F, dC } = BLD;
  const { SD, T } = SDT;
  const yg = 270;
  const fh = 52;
  const bx0 = 20;
  const bw = 130;
  const x0 = 230;
  const ki = 200; // px / Is
  const setOne = (k: number, w: number) => setWalls(walls.map((x, j) => (j === k ? Math.min(6, Math.max(0, Math.round(w))) : x)));
  const wFromX = (k: number, px: number) => {
    const Is = (px - x0) / ki;
    const phi = (n + 1) / (n + k + 1);
    return (Is / (phi * F * SD * T) - BLD.C[k]) / dC;
  };
  const dLine = given(`Is0 = ${IS0}`, String.raw`I_{s0} = ${IS0}`, '構造耐震判定指標(二次・三次診断の例)。地域・地盤・建物の用途で割り増すことがある。');
  return (
    <Fig n="3.5-2" title="耐震補強: 下の階ほど上の重さを受け持つので、多くの補強が要る" caption={`RC 造 4 階建ての例。各階の強度指標 C は例の値、F = ${F}(せん断で壊れる柱)、SD = ${SD}、T = ${T}。耐震壁を 1 枚増やすと、その階の C が ${dC} 増えるとした。`}>
      <p className="text-[13px] text-ink-dim">右の各階の Is の棒の端の ○ をつかんで左右に動かすと、その階に増やす耐震壁の枚数が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 290" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="各階の Is と耐震壁の増設">
        <rect x={10} y={yg} width={160} height={6} fill="#e7e0d4" pointerEvents="none" />
        {/* 建物の立面 */}
        {rows.map((r, k) => {
          const yb = yg - fh * k;
          const yt = yb - fh;
          const bays = [0, 1, 2].map((j) => bx0 + (bw / 3) * j);
          const dCk: Derivation = {
            title: `${k + 1} 階の C = ${f2(r.C)}`,
            lines: [String.raw`C = ${f2(BLD.C[k])} + ${dC} \times ${walls[k]} = ${f2(r.C)}`],
            note: `補強の前の C = ${f2(BLD.C[k])}(例の値)に、増やした耐震壁 ${walls[k]} 枚の分を足した。`,
          };
          return (
            <g key={k}>
              {bays.map((x, j) =>
                j < Math.min(3, walls[k]) ? <rect key={j} x={x + 3} y={yt + 4} width={bw / 3 - 6} height={fh - 8} fill={NAVY} fillOpacity={0.75} pointerEvents="none" /> : null,
              )}
              <rect x={bx0} y={yt} width={bw} height={fh} fill="none" stroke={GRAY} strokeWidth={2} pointerEvents="none" />
              {[1, 2].map((j) => (
                <line key={j} x1={bx0 + (bw / 3) * j} y1={yt} x2={bx0 + (bw / 3) * j} y2={yb} stroke={GRAY} strokeWidth={2} pointerEvents="none" />
              ))}
              <Val how={dCk} x={bx0 + bw / 2} y={yt + fh / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={walls[k] ? '#fff' : C.ink} style={walls[k] ? undefined : halo}>
                <I id="s_Cdiag">C</I> = {f2(r.C)}
              </Val>
              <text x={x0 - 8} y={yt + fh / 2 - 2} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.ink}>
                {k + 1} 階
              </text>
              <text x={x0 - 8} y={yt + fh / 2 + 12} textAnchor="end" fontSize={10.5} fill={walls[k] ? NAVY : C.dim}>
                壁 +{walls[k]}
              </text>
            </g>
          );
        })}
        {/* Is の棒 */}
        <line x1={x0} y1={yg - fh * 4} x2={x0} y2={yg} stroke={GRAY} pointerEvents="none" />
        <line x1={x0 + ki * IS0} y1={yg - fh * 4 - 8} x2={x0 + ki * IS0} y2={yg} stroke={C.red} strokeDasharray="5 3" pointerEvents="none" />
        <Val how={dLine} x={x0 + ki * IS0} y={yg - fh * 4 - 12} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.red} style={halo}>
          <Is id="s_Is0" m="I" s="s0" />= {IS0}
        </Val>
        {rows.map((r, k) => {
          const ym = yg - fh * (k + 0.5);
          const end = x0 + ki * r.Is;
          const dIs: Derivation = {
            title: `${k + 1} 階の Is = ${f2(r.Is)}`,
            lines: [String.raw`E_0 = \frac{n + 1}{n + i}\,C\,F = \frac{${n} + 1}{${n} + ${k + 1}} \times ${f2(r.C)} \times ${F} = ${f2(r.E0)}`, String.raw`I_s = E_0\,S_D\,T = ${f2(r.E0)} \times ${SD} \times ${T} = ${f2(r.Is)}`],
            note: `(n + 1)/(n + i) は、上の階ほど支える重さが小さいことを見込む係数(n = ${n} 階建て、i = ${k + 1} 階)。この階は壁を ${need[k]} 枚以上増やすと Is ≧ ${IS0}。`,
          };
          return (
            <g key={k}>
              <rect x={x0} y={ym - 10} width={ki * r.Is} height={20} fill={r.okIs ? NAVY : C.red} fillOpacity={0.6} pointerEvents="none" />
              <DragX svg={svg} hit={{ x: end - 22, y: ym - 22, w: 44, h: 44 }} onX={(px) => setOne(k, wFromX(k, px))} onStep={(d) => setOne(k, walls[k] + d)} label={`${k + 1} 階の耐震壁の枚数`} valueText={`${walls[k]} 枚`}>
                <Grip x={end} y={ym} color={VIOLET} r={9} />
              </DragX>
              <Val how={dIs} x={end + 26} y={ym + 4} fontSize={11.5} fontWeight={700} fill={r.okIs ? C.ink : C.red} style={halo}>
                {f2(r.Is)}
              </Val>
            </g>
          );
        })}
        <text x={x0} y={yg + 20} fontSize={11} fontWeight={700} fill={C.ink}>
          各階の <Is id="s_Is" m="I" s="s" />
        </text>
        <text x={x0 + 90} y={yg + 20} fontSize={11} fill={rows.every((r) => r.okIs) ? C.ink : C.red} fontWeight={700}>
          {rows.every((r) => r.okIs) ? '全部の階で満たす' : `満たさない階: ${rows.filter((r) => !r.okIs).map((r) => r.i).join('・')} 階`}
        </text>
      </svg>
      <HowToRead
        items={[
          <>左が建物の立面(紺の塗りが増やした耐震壁、3 枚まで描く)。右の棒が各階の Is。赤の点線が Is0 = {IS0}。</>,
          <>同じ C でも、上の階ほど (n + 1)/(n + i) で Is が小さく評価される一方、下の階は C そのものが小さいことが多い。この例では、満たすのに要る壁は下から {need.join('・')} 枚。</>,
          <>補強の設計では、補強後の診断で全部の階・両方向の Is と CTU·SD を確かめる。壁を増やした階だけ硬くなり、ほかの階に弱点が移っていないか(剛性率・偏心率)も見る。</>,
        ]}
      />
    </Fig>
  );
}
