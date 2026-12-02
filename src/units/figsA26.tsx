import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { CRANE, ERECT, NEAR, SHEET, crane, erect, nearZone, sheet } from './construct.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const t1 = (v: number) => (Math.round(v * 10) / 10).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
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
  return <defs>{[m('n', NAVY), m('g', GRAY), m('o', ORANGE), m('r', C.red), m('v', VIOLET)]}</defs>;
}

// ======================================================================
/** 図2.6-1: 張出し架設の途中と完成時の曲げ(張出しの先をつかんで動かす) */
export function ErectFig() {
  const [a, setA] = useState(25);
  const svg = useRef<SVGSVGElement>(null);
  const r = erect(a);
  const { w, L } = ERECT;
  const x0 = 60; // 張出しの根元の橋脚
  const k = 9; // 1 m あたり
  const X = (m: number) => x0 + k * m;
  const yg = 100; // 桁の上の面
  const kb = 0.0075; // 曲げの棒の長さ(1 kN·m あたり)
  const bx = 150;
  const setTo = (v: number) => setA(Math.min(L, Math.max(2, Math.round(v))));
  const over = r.Mc > r.Mf;
  const dw = given(`死荷重 w = ${w} kN/m`, String.raw`w = ${w}\ \mathrm{kN/m}\ \ (\text{与えた値})`, '桁と床版の死荷重(例の値)。張出しの途中は、架設の機械・資材の重さも加わる(ここでは入れていない)。');
  const da = given(`張出しの長さ a = ${a} m`, String.raw`a = ${a}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '橋脚から、張り出した桁の先までの長さ。');
  const dL = given(`完成時の支間 L = ${L} m`, String.raw`L = ${L}\ \mathrm{m}\ \ (\text{与えた値})`, '向こうの橋脚に載ったあとの、単純桁の支間(例の値)。');
  const dMc: Derivation = { title: `張出しの途中の曲げ Mc = ${t0(r.Mc)} kN·m`, lines: [String.raw`M_c = \frac{w a^2}{2} = \frac{${w} \times ${a}^2}{2} = ${t0(r.Mc)}\ \mathrm{kN\cdot m}`], note: '片持ちの根元(橋脚の上)の曲げ。上の側が引張になる。後ろの径間につないで、釣り合いをとっているとした。' };
  const dMf: Derivation = { title: `完成時の曲げ Mf = ${t0(r.Mf)} kN·m`, lines: [String.raw`M_f = \frac{w L^2}{8} = \frac{${w} \times ${L}^2}{8} = ${t0(r.Mf)}\ \mathrm{kN\cdot m}`], note: '単純桁の支間の中央の曲げ。下の側が引張になる(A1-1)。' };
  const dRatio: Derivation = { title: `途中 ÷ 完成時 = ${tn(r.ratio)}`, lines: [String.raw`\frac{M_c}{M_f} = \frac{${t0(r.Mc)}}{${t0(r.Mf)}} = ${tn(r.ratio)}`], note: `a が L/2 = ${r.aEq} m を超えると、完成時より大きな曲げになる。しかも引張になる側が逆。仮の支点(ベント)を入れて、片持ちを短くする。` };
  return (
    <Fig n="2.6-1" title="施工の途中: 張出し架設の片持ちは、完成時の単純桁より大きく、逆の向きに曲がる" caption={`桁を、橋脚から向こうの橋脚へ張り出して架ける途中の側面の模式図。死荷重 ${w} kN/m・完成時の支間 ${L} m は例の値。棒の長さは曲げの大きさに比例。`}>
      <p className="text-[13px] text-ink-dim">桁の先の ○ をつかんで左右に動かすと、張出しの長さが変わる。</p>
      <svg ref={svg} viewBox="0 30 480 300" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="張出し架設の途中と完成時の曲げ">
        <Markers id="a26e" />
        {/* 地面と橋脚 */}
        <rect x={10} y={200} width={460} height={6} fill="#e7e0d4" pointerEvents="none" />
        <rect x={x0 - 12} y={yg + 14} width={24} height={86} fill="#e2e8f0" stroke={GRAY} />
        <rect x={X(L) - 12} y={yg + 14} width={24} height={86} fill="#e2e8f0" stroke={GRAY} />
        {/* 後ろの径間(架設済み) */}
        <rect x={10} y={yg} width={x0 - 10} height={14} fill="#e2e8f0" stroke={GRAY} strokeDasharray="4 3" />
        {/* 張り出した桁と荷重 */}
        <rect x={x0} y={yg} width={k * a} height={14} fill="#cbd5e1" stroke={GRAY} />
        {Array.from({ length: Math.max(1, Math.floor(a / 3)) }, (_, i) => X(1.5 + i * 3)).map((x) => (
          <line key={x} x1={x} y1={yg - 22} x2={x} y2={yg - 3} stroke={NAVY} strokeWidth={1.4} markerEnd="url(#a26en)" />
        ))}
        <Val how={dw} x={x0} y={yg - 32} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_w">w</I> = {w} kN/m
        </Val>
        {/* 寸法 */}
        <line x1={x0} y1={yg + 30} x2={X(a)} y2={yg + 30} stroke={VIOLET} markerStart="url(#a26ev)" markerEnd="url(#a26ev)" />
        <Val how={da} x={x0 + Math.max(k * a, 80) / 2 + 14} y={yg + 46} textAnchor="middle" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          張出し <I id="s_aov">a</I> = {a} m
        </Val>
        <line x1={x0} y1={yg + 76} x2={X(L)} y2={yg + 76} stroke={VIOLET} strokeDasharray="3 3" markerStart="url(#a26ev)" markerEnd="url(#a26ev)" />
        <Val how={dL} x={X(L / 2)} y={yg + 70} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          完成時の支間 <I id="s_L">L</I> = {L} m
        </Val>
        <line x1={X(r.aEq)} y1={yg - 8} x2={X(r.aEq)} y2={yg + 22} stroke={C.red} strokeDasharray="3 3" pointerEvents="none" />
        <text x={X(r.aEq)} y={yg - 10} textAnchor="middle" fontSize={10} fill={C.red} style={halo}>
          L/2
        </text>
        <DragX svg={svg} hit={{ x: X(a) - 22, y: yg - 15, w: 44, h: 44 }} onX={(x) => setTo((x - x0) / k)} onStep={(dd) => setTo(a + dd)} label="張出しの長さ" valueText={`${a} m`}>
          <Grip x={X(a)} y={yg + 7} color={VIOLET} r={9} />
        </DragX>
        {/* 曲げの比較 */}
        <text x={bx - 8} y={252} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.ink}>
          張出しの途中
        </text>
        <rect x={bx} y={240} width={kb * r.Mc} height={16} fill={over ? C.red : ORANGE} fillOpacity={0.75} />
        <Val how={dMc} x={bx + kb * r.Mc + 6 > 380 ? bx + kb * r.Mc - 6 : bx + kb * r.Mc + 6} y={252} textAnchor={bx + kb * r.Mc + 6 > 380 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={over ? C.red : ORANGE} style={halo}>
          <Is id="s_Mcan" m="M" s="c" />= {t0(r.Mc)} kN·m
        </Val>
        <text x={bx - 8} y={282} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.ink}>
          完成時
        </text>
        <rect x={bx} y={270} width={kb * r.Mf} height={16} fill={ORANGE} fillOpacity={0.75} />
        <Val how={dMf} x={bx + kb * r.Mf + 6} y={282} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          <Is id="s_Mfin" m="M" s="f" />= {t0(r.Mf)} kN·m
        </Val>
        <Val how={dRatio} x={bx} y={314} fontSize={12} fontWeight={700} fill={over ? C.red : C.ink}>
          途中 ÷ 完成時 = {tn(r.ratio)}{over ? '(途中のほうが厳しい)' : ''}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>上は、橋脚から張り出した桁(点線は架設済みの後ろの径間)。下の 2 本の棒が、張出しの途中の根元の曲げと、完成時の支間の中央の曲げ(長さは曲げに比例)。</>,
          <>張出しが支間の半分(赤の点線 L/2)を超えると、途中の曲げが完成時を上回る(赤)。しかも、途中は上の側、完成時は下の側が引張で、効く鉄筋・部材の向きが逆。</>,
          <>計算書に、完成時だけでなく、架設の段階ごとの照査(または仮の支点の位置)があるかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.6-2: 自立式の土留め(掘削の底をつかんで上下に動かす) */
export function SheetFig() {
  const [H, setH] = useState(3);
  const svg = useRef<SVGSVGElement>(null);
  const r = sheet(H);
  const { Ka, gamma, Ma } = SHEET;
  const xw = 240; // 土留め壁
  const y0 = 70; // 地表
  const k = 40; // 1 m あたり
  const Y = (m: number) => y0 + k * m;
  const kp = 4; // 土圧の強さ 1 kN/m² あたり
  const kf = 0.8; // 合力 1 kN/m あたり
  const setTo = (v: number) => setH(Math.min(5, Math.max(1, Math.round(v * 10) / 10)));
  const dH = given(`掘削の深さ H = ${tn(H)} m`, String.raw`H = ${tn(H)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '地表から掘削の底までの深さ。例題は 3 m。');
  const dKa = given(`主働土圧係数 Ka = 1/3`, String.raw`K_a = \frac{1 - \sin 30^\circ}{1 + \sin 30^\circ} = \frac{1}{3}\ \ (\text{与えた値}:\ \phi = 30^\circ)`, 'ランキンの主働土圧係数(A1-5)。例題と同じ。');
  const dg = given(`土の単位体積重量 γ = ${gamma} kN/m³`, String.raw`\gamma = ${gamma}\ \mathrm{kN/m^3}\ \ (\text{与えた値})`, '例題と同じ。地下水はないとした。');
  const dp: Derivation = { title: `掘削の底の高さの土圧の強さ p = ${t1(r.pb)} kN/m²`, lines: [String.raw`p = K_a \gamma H = \frac{1}{3} \times ${gamma} \times ${tn(H)} = ${t1(r.pb)}\ \mathrm{kN/m^2}`], note: '深さに比例して増える三角形の分布。掘削の底より下は、前の側の受働土圧と釣り合う(ここでは描いていない)。' };
  const dPa: Derivation = { title: `土圧の合力 Pa = ${t1(r.Pa)} kN/m`, lines: [String.raw`P_a = \frac{1}{2} K_a \gamma H^2 = \frac{1}{2} \times ${t1(r.pb)} \times ${tn(H)} = ${t1(r.Pa)}\ \mathrm{kN/m}`], note: '幅 1 m あたり。三角形の面積。作用位置は掘削の底から H/3 の高さ。' };
  const dM: Derivation = { title: `掘削の底の高さの曲げ M = ${t1(r.M)} kN·m/m`, lines: [String.raw`M = P_a \times \frac{H}{3} = ${t1(r.Pa)} \times \frac{${tn(H)}}{3} = ${t1(r.M)}\ \mathrm{kN\cdot m/m}`, String.raw`= \frac{K_a \gamma H^3}{6}\ \ (\text{深さの 3 乗に比例})`], note: `土留め壁の許容の曲げ Ma = ${Ma} kN·m/m(例の値)${r.ok ? '以内。' : 'を超える。'}実際の最大の曲げは、掘削の底より少し下に出る(根入れの部分の計算で求める)。` };
  const dMa = given(`許容の曲げ Ma = ${Ma} kN·m/m`, String.raw`M_a = ${Ma}\ \mathrm{kN\cdot m/m}\ \ (\text{与えた値})`, '土留め壁(鋼矢板など)の断面で決まる値(例の値)。');
  const dHl: Derivation = { title: `曲げが Ma に届く深さ = ${tn(r.Hlim)} m`, lines: [String.raw`\frac{K_a \gamma H^3}{6} = M_a \ \Rightarrow\ H = \sqrt[3]{\frac{6 \times ${Ma}}{${tn(Ka * gamma, 1)}}} = ${tn(r.Hlim)}\ \mathrm{m}`], note: 'これより深く掘るなら、壁の断面を大きくするか、切梁・アンカーで支える。' };
  const yH = Y(H);
  const yR = yH - (k * H) / 3;
  return (
    <Fig n="2.6-2" title="自立式の土留め: 掘削を深くするほど、曲げは深さの 3 乗で増える" caption={`土留め壁の断面の模式図(幅 1 m あたり)。土の単位体積重量 ${gamma} kN/m³・Ka = 1/3(例題と同じ)、許容の曲げ ${Ma} kN·m/m は例の値。水圧・上載荷重はなし。`}>
      <p className="text-[13px] text-ink-dim">掘削の底の ○ をつかんで上下に動かすと、掘削の深さが変わる。</p>
      <svg ref={svg} viewBox="0 30 480 340" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="自立式の土留めの土圧と曲げ">
        <Markers id="a26s" />
        {/* 背面の土と掘削の側の土 */}
        <rect x={10} y={y0} width={xw - 10} height={290} fill="#e7e0d4" pointerEvents="none" />
        <rect x={xw} y={yH} width={460 - xw} height={y0 + 290 - yH} fill="#e7e0d4" pointerEvents="none" />
        <line x1={10} y1={y0} x2={xw} y2={y0} stroke={GRAY} />
        <line x1={xw} y1={yH} x2={470} y2={yH} stroke={GRAY} />
        {/* 曲げが許容に届く深さ */}
        <line x1={xw + 6} y1={Y(r.Hlim)} x2={470} y2={Y(r.Hlim)} stroke={C.red} strokeDasharray="4 3" pointerEvents="none" />
        <Val how={dHl} x={466} y={Y(r.Hlim) - 4} textAnchor="end" fontSize={10.5} fontWeight={700} fill={C.red} style={halo}>
          <Is id="s_Ma" m="M" s="a" />に届く深さ {tn(r.Hlim)} m
        </Val>
        {/* 土留め壁 */}
        <rect x={xw - 4} y={y0 - 14} width={8} height={300} fill="#94a3b8" stroke={GRAY} />
        {/* 土圧の三角形 */}
        <path d={`M${xw - 4},${y0}L${xw - 4 - kp * r.pb},${yH}L${xw - 4},${yH}Z`} fill={NAVY} fillOpacity={0.15} stroke={NAVY} />
        <Val how={dp} x={xw - 8 - kp * r.pb} y={yH + 16} textAnchor="middle" fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_pE">p</I> = {t1(r.pb)}
        </Val>
        <line x1={xw - 8 - kf * r.Pa} y1={yR} x2={xw - 6} y2={yR} stroke={NAVY} strokeWidth={3} markerEnd="url(#a26sn)" />
        <Val how={dPa} x={xw - 12 - kf * r.Pa} y={yR + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_PaE" m="P" s="a" />= {t1(r.Pa)} kN/m
        </Val>
        <Val how={dKa} x={20} y={y0 - 10} fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_Ka" m="K" s="a" />= 1/3
        </Val>
        <Val how={dg} x={84} y={y0 - 10} fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_gs">γ</I> = {gamma} kN/m³
        </Val>
        {/* 深さの寸法 */}
        <line x1={448} y1={y0} x2={448} y2={yH} stroke={VIOLET} markerStart="url(#a26sv)" markerEnd="url(#a26sv)" />
        <Val how={dH} x={442} y={(y0 + yH) / 2 + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_Hexc">H</I> = {tn(H)} m
        </Val>
        {/* 曲げ */}
        <Val how={dM} x={xw + 10} y={yH + 38} fontSize={11.5} fontWeight={700} fill={r.ok ? ORANGE : C.red} style={halo}>
          <I id="s_M">M</I> = {t1(r.M)} kN·m/m
        </Val>
        <Val how={dMa} x={xw + 10} y={yH + 54} fontSize={11} fontWeight={700} fill={r.ok ? C.dim : C.red} style={halo}>
          {r.ok ? '許容' : '許容を超える'} <Is id="s_Ma" m="M" s="a" />= {Ma}
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: 268, y: yH - 22, w: 44, h: 44 }} onX={(py) => setTo((py - y0) / k)} onStep={(dd) => setTo(H - dd * 0.1)} label="掘削の深さ" valueText={`${tn(H)} m`}>
          <Grip x={290} y={yH} color={VIOLET} r={9} dir="y" />
        </DragX>
        <text x={20} y={y0 + 20} fontSize={10.5} fill={C.dim}>
          背面の土
        </text>
        <text x={466} y={y0 - 6} textAnchor="end" fontSize={10.5} fill={C.dim}>
          掘削の側
        </text>
      </svg>
      <HowToRead
        items={[
          <>紺の三角形が、背面の土の主働土圧(深さに比例)。紺の矢印が、その合力(長さは力に比例)で、掘削の底から H/3 の高さに働く。</>,
          <>橙(超えると赤)が、掘削の底の高さでの壁の曲げ。深さを 3 m → 4 m にすると、合力は 1.8 倍、曲げは 2.4 倍になる。赤の点線は、曲げが許容に届く深さ。</>,
          <>施工の計画の掘削の深さ(余掘り・床付けを含む)と、計算の深さが同じかを確かめる。いちばん深く掘った段階が、いちばん厳しい。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.6-3: 移動式クレーンのアウトリガーの反力(吊り荷を左右に動かす) */
export function CraneFig() {
  const [R, setR] = useState(8);
  const svg = useRef<SVGSVGElement>(null);
  const r = crane(R);
  const { Wc, xc, W, B, Apad, qa } = CRANE;
  const ec = -xc;
  const px = 130; // 旋回の中心
  const k = 15; // 1 m あたり
  const X = (m: number) => px + k * m;
  const yg = 230; // 地表
  const kf = 0.15; // 1 kN あたり
  const xh = X(R);
  const setTo = (v: number) => setR(Math.min(22, Math.max(4, Math.round(v))));
  const right = R > 15;
  const dR = given(`作業半径 R = ${R} m`, String.raw`R = ${R}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '旋回の中心から、吊り荷までの水平の距離。前のアウトリガーの向きに吊るとした。');
  const dW = given(`吊り荷 W = ${W} kN`, String.raw`W = ${W}\ \mathrm{kN}\ \ (\text{与えた値})`, '吊り荷とフック・吊り具の重量(例の値)。');
  const dWc = given(`クレーン本体 Wc = ${Wc} kN`, String.raw`W_c = ${Wc}\ \mathrm{kN},\ \ e_c = ${ec}\ \mathrm{m}\ \ (\text{与えた値})`, `本体(カウンターウェイトを含む)の重量と、重心の位置(旋回の中心から後ろへ ${ec} m)。例の値。`);
  const dB = given(`アウトリガーの間隔 B = ${B} m`, String.raw`B = ${B}\ \mathrm{m}\ \ (\text{与えた値})`, '前と後ろのアウトリガーの間隔(例の値)。左右は 2 つずつ。');
  const dRf: Derivation = {
    title: `前のアウトリガーの反力 Rf = ${t0(r.Rf)} kN(2 つの合計)`,
    lines: [String.raw`R_f = \frac{W_c (B/2 - e_c) + W (B/2 + R)}{B}`, String.raw`= \frac{${Wc} \times ${tn(B / 2 - ec)} + ${W} \times ${tn(B / 2 + R)}}{${B}} = ${t0(r.Rf)}\ \mathrm{kN}`],
    note: '後ろのアウトリガーまわりの、力の釣合い。吊り荷を遠くへ出すほど、前の反力が増える。',
  };
  const dRb: Derivation = { title: `後ろのアウトリガーの反力 Rb = ${t0(r.Rb)} kN(2 つの合計)`, lines: [String.raw`R_b = W_c + W - R_f = ${Wc} + ${W} - ${t0(r.Rf)} = ${t0(r.Rb)}\ \mathrm{kN}`], note: `0 になると転倒する。この例では R = ${tn(r.Rtip, 1)} m で 0。実際のクレーンは、定格の荷重の表で、転倒に余裕をもった吊れる重さが決まっている。` };
  const dq: Derivation = { title: `敷板の下の地盤の反力 q = ${t1(r.q)} kN/m²`, lines: [String.raw`q = \frac{R_f / 2}{A} = \frac{${t0(r.Rf)} / 2}{${Apad}} = ${t1(r.q)}\ \mathrm{kN/m^2}`], note: `前のアウトリガー 1 つの反力を、敷板の面積 ${Apad} m²(例の値)で割る。地盤の許容の支持力度 ${qa} kN/m²(例の値)${r.ok ? '以内。' : 'を超える。'}` };
  const dqa = given(`地盤の許容の支持力度 qa = ${qa} kN/m²`, String.raw`q_a = ${qa}\ \mathrm{kN/m^2}\ \ (\text{与えた値})`, '据え付ける場所の地盤で決まる値(例の値)。埋戻しの直後・法肩の近くなどは小さい。');
  const dRq: Derivation = { title: `地盤の反力が qa に届く作業半径 = ${tn(r.Rq, 1)} m`, lines: [String.raw`\frac{R_f}{2A} = q_a \ \Rightarrow\ R = ${tn(r.Rq, 1)}\ \mathrm{m}`], note: 'クレーンの性能(定格の荷重)では吊れても、地盤がもたないことがある。敷板を大きくするか、地盤を改良する。' };
  return (
    <Fig n="2.6-3" title="揚重: 吊り荷を遠くへ出すほど、前のアウトリガーの反力と地盤の反力が増える" caption={`移動式クレーンの側面の模式図。本体 ${Wc} kN・吊り荷 ${W} kN・アウトリガーの間隔 ${B} m・敷板 ${Apad} m²・地盤の許容 ${qa} kN/m² は例の値。矢印の長さは力に比例。`}>
      <p className="text-[13px] text-ink-dim">吊り荷の ○ をつかんで左右に動かすと、作業半径が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 320" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="クレーンのアウトリガーの反力">
        <Markers id="a26c" />
        <rect x={10} y={yg} width={460} height={8} fill="#e7e0d4" pointerEvents="none" />
        {/* 地盤の反力が許容に届く半径 */}
        <line x1={X(r.Rq)} y1={46} x2={X(r.Rq)} y2={yg} stroke={C.red} strokeDasharray="4 3" pointerEvents="none" />
        <Val how={dRq} x={X(r.Rq) + 4} y={yg - 6} fontSize={10.5} fontWeight={700} fill={C.red} style={halo}>
          <Is id="s_qa" m="q" s="a" />に届く半径
        </Val>
        {/* 本体・アウトリガー */}
        <line x1={X(-B / 2)} y1={196} x2={X(-B / 2)} y2={yg - 4} stroke={GRAY} strokeWidth={4} />
        <line x1={X(B / 2)} y1={196} x2={X(B / 2)} y2={yg - 4} stroke={GRAY} strokeWidth={4} />
        <rect x={X(-B / 2) - 10} y={yg - 4} width={20} height={4} fill={NAVY} />
        <rect x={X(B / 2) - 10} y={yg - 4} width={20} height={4} fill={NAVY} />
        <rect x={X(-B / 2) + 4} y={150} width={k * B - 8} height={46} rx={4} fill="#cbd5e1" stroke={GRAY} />
        <rect x={X(-B / 2) + 4} y={156} width={18} height={34} fill="#94a3b8" />
        {/* ブームと吊り荷 */}
        <line x1={px + 6} y1={152} x2={xh} y2={56} stroke={ORANGE} strokeWidth={5} strokeLinecap="round" />
        <line x1={xh} y1={56} x2={xh} y2={110} stroke={GRAY} />
        <rect x={xh - 8} y={110} width={16} height={16} fill={NAVY} />
        <line x1={xh} y1={126} x2={xh} y2={128 + kf * W} stroke={NAVY} strokeWidth={3} markerEnd="url(#a26cn)" />
        <Val how={dW} x={right ? xh - 26 : xh + 26} y={124} textAnchor={right ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_Wlift">W</I> = {W} kN
        </Val>
        <DragX svg={svg} hit={{ x: xh - 22, y: 96, w: 44, h: 44 }} onX={(x) => setTo((x - px) / k)} onStep={(dd) => setTo(R + dd)} label="作業半径" valueText={`${R} m`}>
          <Grip x={xh} y={118} color={VIOLET} r={9} />
        </DragX>
        {/* 本体の重量 */}
        <line x1={X(xc)} y1={90} x2={X(xc)} y2={90 + kf * Wc} stroke={NAVY} strokeWidth={3} markerEnd="url(#a26cn)" />
        <Val how={dWc} x={X(xc) - 6} y={100} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_Wc" m="W" s="c" />= {Wc} kN
        </Val>
        {/* 反力 */}
        {r.Rb > 0.5 && <line x1={X(-B / 2)} y1={yg + 8 + kf * r.Rb} x2={X(-B / 2)} y2={yg + 10} stroke={GRAY} strokeWidth={3} markerEnd="url(#a26cg)" />}
        <line x1={X(B / 2)} y1={yg + 8 + kf * r.Rf} x2={X(B / 2)} y2={yg + 10} stroke={r.ok ? GRAY : C.red} strokeWidth={3} markerEnd={`url(#a26c${r.ok ? 'g' : 'r'})`} />
        <Val how={dRb} x={X(-B / 2) - 8} y={yg + 26} textAnchor="end" fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          <Is id="s_Rbk" m="R" s="b" />= {t0(r.Rb)} kN
        </Val>
        <Val how={dRf} x={X(B / 2) + 8} y={yg + 26} fontSize={11.5} fontWeight={700} fill={r.ok ? GRAY : C.red} style={halo}>
          <Is id="s_Rfr" m="R" s="f" />= {t0(r.Rf)} kN
        </Val>
        <Val how={dq} x={X(B / 2) + 8} y={yg + 44} fontSize={11.5} fontWeight={700} fill={r.ok ? ORANGE : C.red} style={halo}>
          敷板の下 <I id="s_qpad">q</I> = {t1(r.q)} kN/m²
        </Val>
        <Val how={dqa} x={X(B / 2) + 8} y={yg + 60} fontSize={11} fontWeight={700} fill={r.ok ? C.dim : C.red} style={halo}>
          {r.ok ? '許容' : '許容を超える'} <Is id="s_qa" m="q" s="a" />= {qa} kN/m²
        </Val>
        {/* 寸法 */}
        <line x1={X(-B / 2)} y1={yg + 90} x2={X(B / 2)} y2={yg + 90} stroke={VIOLET} markerStart="url(#a26cv)" markerEnd="url(#a26cv)" />
        <Val how={dB} x={px} y={yg + 106} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_Bout">B</I> = {B} m
        </Val>
        <line x1={px} y1={40} x2={xh} y2={40} stroke={VIOLET} markerEnd="url(#a26cv)" />
        <line x1={px} y1={36} x2={px} y2={150} stroke={VIOLET} strokeDasharray="2 3" pointerEvents="none" />
        <Val how={dR} x={px + 6} y={54} fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_Rrad">R</I> = {R} m
        </Val>
      </svg>
      <HowToRead
        items={[
          <>紺の矢印が、本体と吊り荷の重量。灰(超えると赤)の上向きの矢印が、前と後ろのアウトリガーの反力(それぞれ 2 つの合計。長さは力に比例)。</>,
          <>吊り荷を遠くへ出すと、前の反力が増え、後ろの反力が減る。後ろが 0 になると転倒する。その前に、前のアウトリガーの下の地盤の反力が、許容(赤の点線の半径)を超える。</>,
          <>施工計画の、クレーンの据付けの位置・作業半径・吊り荷の重さと、敷板・地盤の支持力の検討が対応しているかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.6-4: 近接施工の影響範囲の目安(既設の構造物をつかんで動かす) */
export function NearFig() {
  const [d, setD] = useState(2);
  const svg = useRef<SVGSVGElement>(null);
  const r = nearZone(d);
  const { H, phi, Df } = NEAR;
  const xw = 190; // 土留め壁
  const y0 = 90; // 地表
  const k = 30; // 1 m あたり
  const X = (m: number) => xw + k * m;
  const Y = (m: number) => y0 + k * m;
  const bw = 54; // 既設の基礎の幅
  const setTo = (v: number) => setD(Math.min(7, Math.max(0.5, Math.round(v * 10) / 10)));
  const xs = X(d);
  const dr = d < 5; // 基礎の深さの寸法を右に描くか
  const dd = given(`壁からの距離 d = ${tn(d)} m`, String.raw`d = ${tn(d)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '土留め壁から、既設の構造物の基礎の端までの水平の距離。');
  const dH = given(`掘削の深さ H = ${H} m`, String.raw`H = ${H}\ \mathrm{m}\ \ (\text{与えた値})`, '例の値。');
  const dphi = given(`内部摩擦角 φ = ${phi}°`, String.raw`\phi = ${phi}^\circ\ \ (\text{与えた値})`, '背面の土の内部摩擦角(例の値)。');
  const dDf = given(`既設の基礎の深さ Df = ${Df} m`, String.raw`D_f = ${Df}\ \mathrm{m}\ \ (\text{与えた値})`, '地表から既設の基礎の底までの深さ(例の値)。');
  const dz: Derivation = {
    title: `基礎の底の深さでの影響範囲 = ${tn(r.zoneDf)} m`,
    lines: [String.raw`b = H \tan\!\left(45^\circ - \frac{\phi}{2}\right) = ${H} \times \tan 30^\circ = ${tn(r.zone)}\ \mathrm{m}\ \ (\text{地表})`, String.raw`b\left(1 - \frac{D_f}{H}\right) = ${tn(r.zone)} \times \left(1 - \frac{${Df}}{${H}}\right) = ${tn(r.zoneDf)}\ \mathrm{m}`],
    note: '掘削の底から、水平と 45° + φ/2 の角度で立ち上がる線(主働のすべり面)の内側は、壁の変位とともに土が動きやすい。目安の一つで、実際の判定は、施設の管理者の近接施工の基準(影響の程度の区分)に従う。',
  };
  return (
    <Fig n="2.6-4" title="近接施工: 掘削の影響を受けやすい範囲に、既設の構造物の基礎が入っていないか" caption={`掘削と既設の構造物の断面の模式図。掘削の深さ ${H} m・内部摩擦角 ${phi}°・既設の基礎の深さ ${Df} m は例の値。影響の範囲は、主働のすべり面の線で見る目安。`}>
      <p className="text-[13px] text-ink-dim">既設の構造物の ○ をつかんで左右に動かすと、掘削からの距離が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 306" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="近接施工の影響範囲">
        <Markers id="a26n" />
        <rect x={xw} y={y0} width={470 - xw} height={220} fill="#e7e0d4" pointerEvents="none" />
        <rect x={10} y={Y(H)} width={xw - 10} height={y0 + 220 - Y(H)} fill="#e7e0d4" pointerEvents="none" />
        {/* 影響の範囲 */}
        <path d={`M${xw},${Y(H)}L${X(r.zone)},${y0}L${xw},${y0}Z`} fill={r.inZone ? C.red : ORANGE} fillOpacity={0.14} stroke={r.inZone ? C.red : ORANGE} strokeDasharray="5 3" pointerEvents="none" />
        <Val how={dz} x={xw + 10} y={Y(H) + 26} fontSize={10.5} fontWeight={700} fill={r.inZone ? C.red : ORANGE} style={halo}>
          影響範囲 {tn(r.zone)} m(地表)
        </Val>
        <text x={xw + 8} y={Y(H) - 10} fontSize={10.5} fill={C.dim} style={halo}>
          45° + φ/2
        </text>
        {/* 土留め壁と掘削 */}
        <rect x={xw - 4} y={y0 - 10} width={8} height={k * H + 50} fill="#94a3b8" stroke={GRAY} />
        <text x={130} y={Y(H / 2) + 28} textAnchor="middle" fontSize={11} fill={C.dim}>
          掘削
        </text>
        <line x1={40} y1={y0} x2={40} y2={Y(H)} stroke={VIOLET} markerStart="url(#a26nv)" markerEnd="url(#a26nv)" />
        <Val how={dH} x={46} y={Y(H / 2) + 4} fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_Hexc">H</I> = {H} m
        </Val>
        <Val how={dphi} x={xw + 84} y={Y(H) - 10} fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_phi">φ</I> = {phi}°
        </Val>
        {/* 既設の構造物 */}
        <rect x={xs} y={y0 - 40} width={bw} height={40} fill="#e2e8f0" stroke={GRAY} />
        <rect x={xs} y={y0} width={bw} height={k * Df} fill="#cbd5e1" stroke={r.inZone ? C.red : GRAY} strokeWidth={r.inZone ? 2 : 1} />
        <text x={xs + bw / 2} y={y0 - 8} textAnchor="middle" fontSize={10} fill={C.dim}>
          既設
        </text>
        <line x1={dr ? xs + bw + 10 : xs - 10} y1={y0} x2={dr ? xs + bw + 10 : xs - 10} y2={Y(Df)} stroke={VIOLET} markerStart="url(#a26nv)" markerEnd="url(#a26nv)" />
        <Val how={dDf} x={dr ? xs + bw + 16 : xs - 16} y={Y(Df / 2) + 4} textAnchor={dr ? 'start' : 'end'} fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          <Is id="s_Dfn" m="D" s="f" />= {Df} m
        </Val>
        <DragX svg={svg} hit={{ x: xs + bw / 2 - 22, y: y0 - 62, w: 44, h: 44 }} onX={(x) => setTo((x - bw / 2 - xw) / k)} onStep={(v) => setTo(d + v * 0.1)} label="既設の構造物の位置" valueText={`${tn(d)} m`}>
          <Grip x={xs + bw / 2} y={y0 - 40} color={VIOLET} r={9} />
        </DragX>
        {/* 距離の寸法 */}
        <line x1={xw} y1={Y(Df) + 18} x2={xs} y2={Y(Df) + 18} stroke={VIOLET} markerStart="url(#a26nv)" markerEnd="url(#a26nv)" />
        <Val how={dd} x={xw + Math.max(k * d, 60) / 2 + 4} y={Y(Df) + 34} textAnchor="middle" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_dnear">d</I> = {tn(d)} m
        </Val>
        <Val how={dz} x={300} y={316} textAnchor="middle" fontSize={12} fontWeight={700} fill={r.inZone ? C.red : C.ink}>
          {r.inZone ? `基礎が影響範囲(${tn(r.zoneDf)} m)の内側 → 対策・計測を検討` : `基礎は影響範囲(${tn(r.zoneDf)} m)の外側`}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>斜めの点線が、掘削の底から立ち上がる主働のすべり面の線(目安)。その内側(色の三角形)は、掘削と壁の変位で土が動きやすい。</>,
          <>既設の基礎の底の角が三角形の内側に入ると赤。距離だけでなく、既設の基礎の深さで判定が変わる。</>,
          <>計算書・施工計画で、近接する施設(道路・鉄道・水路・埋設管・建物)が一覧になり、影響の程度の判定と、対策(壁の剛性を上げる、切梁を増やす)・計測の計画があるかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}
