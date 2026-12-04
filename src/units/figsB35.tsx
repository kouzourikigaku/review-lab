import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { TRI, factorPlace, incremental, resist, uOf } from './b3calc.ts';
import { GRAY, GREEN, I, Is, NAVY, SVG_STYLE, Status, given, halo, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.5-2: 荷重増分と不釣り合い力(解き方を切り替え、荷重の段の ○ を上下に動かす) */
type Mode = 'big' | 'small' | 'iter';
const MODES: Record<Mode, { dP: number; it: boolean; name: string }> = {
  big: { dP: 20, it: false, name: '反復なし・増分 20 kN' },
  small: { dP: 4, it: false, name: '反復なし・増分 4 kN' },
  iter: { dP: 20, it: true, name: '反復あり・増分 20 kN' },
};
const PMAX = 180;
export function IncFig() {
  const [mode, setMode] = useState<Mode>('big');
  const [step, setStep] = useState(9);
  const svg = useRef<SVGSVGElement>(null);
  const md = MODES[mode];
  const pts = incremental(md.dP, PMAX, md.it);
  const n = pts.length - 1;
  const st = Math.min(step, PMAX / 20);
  const x0 = 70;
  const x1 = 440;
  const UMAX = 42;
  const X = (u: number) => x0 + (u / UMAX) * (x1 - x0);
  const Y = (P: number) => 260 - (P / 200) * 200;
  const curve: string[] = [];
  for (let i = 0; i <= 84; i++) {
    const u = (i / 84) * UMAX;
    curve.push(`${i ? 'L' : 'M'}${X(u).toFixed(1)},${Y(resist(u)).toFixed(1)}`);
  }
  const path = pts.map((q, i) => `${i ? 'L' : 'M'}${X(q.u).toFixed(1)},${Y(q.P).toFixed(1)}`).join('');
  // 見る段は 20 kN 単位で持つ(増分 4 kN のときは 5 段ごと)
  const setTo = (P: number) => setStep(Math.round(Math.min(PMAX, Math.max(0, P)) / 20));
  const q = pts[Math.min(Math.round((st * 20) / md.dP), n)];
  const F = resist(q.u);
  const uTrue = uOf(q.P);
  const dR: Derivation = {
    title: `不釣り合い力 R = ${tn(q.R, 2)} kN`,
    lines: [String.raw`R = P - F(u) = ${q.P} - ${tn(F, 2)} = ${tn(q.R, 2)}\ \mathrm{kN}`],
    note: '加えた荷重と、その変位で部材が出す内力の差。0 に近いほど釣り合っている。反復なしでは、剛性が落ちた所で R が残り、そのまま次の段へ持ち越される。',
  };
  const dU: Derivation = {
    title: `変位 ${tn(q.u, 2)} mm(正しくは ${tn(uTrue, 2)} mm)`,
    lines: [md.it ? String.raw`\text{反復で}\ R \to 0\ \text{まで直す} \Rightarrow u = ${tn(q.u, 2)}\ \mathrm{mm}` : String.raw`\text{次の変位} = \text{いまの変位} + \frac{\text{荷重の増分}}{\text{段の初めの接線剛性}}\ \ (\text{1 回だけ})`, String.raw`\text{正しい値}\ u(P = ${q.P}) = ${tn(uTrue, 2)}\ \mathrm{mm}`],
    note: `例の荷重-変位の関係: ひび割れ ${TRI.Pc} kN・${TRI.uc} mm、降伏 ${TRI.Py} kN・${TRI.uy} mm、その後の剛性 ${TRI.K3} kN/mm。`,
  };
  const dP = given(`荷重 P = ${q.P} kN`, String.raw`P = ${q.P}\ \mathrm{kN}\ \ (\text{つかんで動かした段})`, `増分 ${md.dP} kN で ${PMAX} kN まで進める。`);
  const last = pts[n];
  return (
    <Fig n="B3.5-2" title="荷重増分と収束: 反復しないと、剛性が落ちた所で不釣り合い力が残り、変位を小さく見積もる" caption="鉄筋コンクリートの梁の荷重-変位の関係を、3 本の直線で表した例(値は例)。黒の線が正しい関係。">
      <p className="text-[13px] text-ink-dim">ボタンで解き方を切り替える。縦の軸の ○ をつかんで上下に動かすと、見る荷重の段が変わる。</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
        <Seg value={mode} options={(Object.keys(MODES) as Mode[]).map((k) => [k, MODES[k].name])} onChange={setMode} />
      </div>
      <svg ref={svg} viewBox="0 30 480 270" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="荷重増分の解の経路">
        <line x1={x0} y1={Y(0)} x2={x1} y2={Y(0)} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={Y(0)} x2={x0} y2={Y(200)} stroke={C.axis} pointerEvents="none" />
        <text x={x1} y={Y(0) + 30} textAnchor="end" fontSize={10} fill={C.dim}>
          変位 u(mm)
        </text>
        {[0, 10, 20, 30, 40].map((u) => (
          <text key={u} x={X(u)} y={Y(0) + 15} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {u}
          </text>
        ))}
        <text x={x0 - 8} y={44} fontSize={10} fill={C.dim}>
          荷重 P(kN)
        </text>
        <path d={curve.join('')} fill="none" stroke={NAVY} strokeWidth={2} pointerEvents="none" />
        <path d={path} fill="none" stroke={md.it ? GREEN : C.red} strokeWidth={2} strokeDasharray={md.it ? '5 3' : undefined} pointerEvents="none" />
        {pts.map((r, i) => (
          <circle key={i} cx={X(r.u)} cy={Y(r.P)} r={md.dP < 10 ? 1.8 : 3} fill={md.it ? GREEN : C.red} pointerEvents="none" />
        ))}
        <line x1={X(q.u)} y1={Y(q.P)} x2={X(q.u)} y2={Y(F)} stroke={C.amber} strokeWidth={3} pointerEvents="none" />
        <line x1={X(q.u)} y1={Y(q.P)} x2={X(uTrue)} y2={Y(q.P)} stroke={GRAY} strokeDasharray="2 3" pointerEvents="none" />
        <circle cx={X(q.u)} cy={Y(q.P)} r={5.5} fill="none" stroke={C.amber} strokeWidth={2} pointerEvents="none" />
        <Val how={dR} x={x1} y={Y(120)} textAnchor="end" fontSize={12} fontWeight={700} fill={C.amber} style={halo}>
          <I id="s_Runb">R</I> = {tn(q.R, 2)} kN
        </Val>
        <Val how={dU} x={x1} y={Y(120) + 20} textAnchor="end" fontSize={11.5} fill={md.it ? GREEN : C.red} style={halo}>
          <I id="s_uload">u</I> = {tn(q.u, 2)}(正 {tn(uTrue, 2)})
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: x0 - 22, y: Y(q.P) - 22, w: 44, h: 44 }} onX={(py) => setTo(((260 - py) / 200) * 200)} onStep={(d) => setStep(Math.min(PMAX / 20, Math.max(0, st + d)))} label="荷重の段" valueText={`${q.P} kN`}>
          <Grip x={x0} y={Y(q.P)} color={C.amber} r={9} dir="y" />
        </DragX>
        <Val how={dP} x={x0 + 26} y={Y(q.P) - 10} fontSize={11.5} fill={C.amber} style={halo}>
          <I id="s_Pext">P</I> = {q.P}
        </Val>
      </svg>
      <Status>
        {md.name}: {PMAX} kN での変位は <ValB how={dU}>{tn(last.u, 2)} mm</ValB>(正しくは {tn(uOf(PMAX), 2)} mm)、残った不釣り合い力は {tn(last.R, 2)} kN。
        {md.it ? ' 各段で反復して釣り合わせれば、増分が大きくても正しい曲線に乗る。' : ' 曲線から外れたまま進む。収束の記録(各段の不釣り合い力・反復の回数)を確かめる。'}
      </Status>
      <HowToRead
        items={[
          <>黒の線が正しい荷重-変位の関係、赤(緑)の点が解析の各段の結果。黄の縦の線がその段の不釣り合い力。</>,
          <>反復なしでは、段の初めの剛性で進むので、剛性が落ちる(ひび割れ・降伏)所を越えると、変位を小さく、内力を大きく見積もる。</>,
          <>非線形の解析では、各段で不釣り合い力が許容値まで下がったか(収束したか)と、許容値の値を確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.5-3: 材料係数を掛ける位置(係数の ○ を左右に動かす) */
export function FactorFig() {
  const [gc, setGc] = useState(1.3);
  const svg = useRef<SVGSVGElement>(null);
  const r = factorPlace(gc);
  const ax0 = 80;
  const ax1 = 420;
  const GX = (g: number) => ax0 + ((g - 1) / 0.5) * (ax1 - ax0);
  const setTo = (v: number) => setGc(Math.round(Math.min(1.5, Math.max(1, v)) * 20) / 20);
  const bx = 150;
  const W = (M: number) => (M / 320) * 280;
  const fcd = 24 / gc;
  const dBase: Derivation = {
    title: `係数なしの曲げ耐力 = ${tn(r.base, 1)} kN·m`,
    lines: [String.raw`a = \frac{A_s f_y}{0.85 f'_c b} = \frac{1520 \times 345}{0.85 \times 24 \times 400} = ${tn(flexA(1), 1)}\ \mathrm{mm}`, String.raw`M_u = A_s f_y \left(d - \frac{a}{2}\right) = ${tn(r.base, 1)}\ \mathrm{kN\cdot m}`],
    note: 'A1-3 の断面(幅 400・有効高さ 600 mm、鉄筋 1,520 mm²・345 N/mm²、コンクリート 24 N/mm²)。',
  };
  const dIn: Derivation = {
    title: `(1) 強度を γc で割って解く = ${tn(r.inMat, 1)} kN·m`,
    lines: [String.raw`\frac{f'_c}{\gamma_c} = \frac{24}{${gc}} = ${tn(fcd, 1)},\quad a = \frac{1520 \times 345}{0.85 \times ${tn(fcd, 1)} \times 400} = ${tn(r.aMat, 1)}\ \mathrm{mm}`, String.raw`M_u = 524.4 \times \left(600 - \frac{${tn(r.aMat, 1)}}{2}\right) / 10^3 = ${tn(r.inMat, 1)}\ \mathrm{kN\cdot m}`],
    note: '鉄筋で決まる断面なので、コンクリートの強度を下げても、応力ブロックが少し深くなるだけ。',
  };
  const dCap: Derivation = {
    title: `(2) 耐力を γc で割る = ${tn(r.onCap, 1)} kN·m`,
    lines: [String.raw`\frac{${tn(r.base, 1)}}{${gc}} = ${tn(r.onCap, 1)}\ \mathrm{kN\cdot m}`],
    note: '材料の係数を、得られた耐力に掛けた場合。',
  };
  const dG = given(`コンクリートの材料係数 γc = ${gc}`, String.raw`\gamma_c = ${gc}\ \ (\text{つかんで動かした値})`, '鉄筋の材料係数は 1.0 とした(例題)。');
  const rows: [string, number, Derivation, string][] = [
    ['係数なし', r.base, dBase, GRAY],
    ['(1) 強度を割って解く', r.inMat, dIn, C.teal],
    ['(2) 耐力を割る', r.onCap, dCap, C.red],
  ];
  return (
    <Fig n="B3.5-3" title="安全係数を掛ける位置: 強度を下げて解くか、得られた耐力を下げるかで、答えが大きく違う" caption="A1-3 の鉄筋コンクリートの断面の曲げ耐力。コンクリートの材料係数だけを変えた場合(鉄筋は 1.0)。">
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、コンクリートの材料係数が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 230" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="材料係数を掛ける位置と曲げ耐力">
        {rows.map(([name, M, d, col], i) => (
          <g key={name}>
            <text x={bx - 8} y={64 + i * 40} textAnchor="end" fontSize={11.5} fill={C.dim}>
              {name}
            </text>
            <rect x={bx} y={50 + i * 40} width={W(M)} height={20} fill={col} fillOpacity={0.8} pointerEvents="none" />
            <Val how={d} x={bx + W(M) + 6} y={65 + i * 40} fontSize={12} fontWeight={700} fill={col} style={halo}>
              {tn(M, 1)}
            </Val>
          </g>
        ))}
        <text x={bx} y={180} fontSize={10} fill={C.dim}>
          曲げ耐力(kN·m)
        </text>
        <line x1={ax0} y1={222} x2={ax1} y2={222} stroke={C.axis} pointerEvents="none" />
        {[1, 1.1, 1.2, 1.3, 1.4, 1.5].map((g) => (
          <text key={g} x={GX(g)} y={246} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {g}
          </text>
        ))}
        <DragX svg={svg} hit={{ x: GX(gc) - 22, y: 200, w: 44, h: 44 }} onX={(px) => setTo(1 + ((px - ax0) / (ax1 - ax0)) * 0.5)} onStep={(d) => setTo(gc + d * 0.05)} label="コンクリートの材料係数" valueText={String(gc)}>
          <Grip x={GX(gc)} y={222} color={C.teal} r={9} />
        </DragX>
        <Val how={dG} x={ax1} y={196} textAnchor="end" fontSize={12} fill={C.teal} style={halo}>
          <Is id="s_gcmat" m="γ" s="c" /> = {gc}
        </Val>
      </svg>
      <Status>
        γc = {gc}: (1) <ValB how={dIn}>{tn(r.inMat, 0)}</ValB> kN·m、(2) <ValB how={dCap}>{tn(r.onCap, 0)}</ValB> kN·m。差は {tn(((r.inMat - r.onCap) / r.onCap) * 100, 0)} %。
        {gc === 1 ? ' 係数 1.0 なら同じ。' : ' 鉄筋で決まる断面では、(1) の耐力がほとんど下がらない。どちらで掛けるかを、解析の前に合意する。'}
      </Status>
      <HowToRead
        items={[
          <>灰の帯が係数なしの耐力、青緑が強度を割って解いた耐力、赤が耐力を割った値。</>,
          <>非線形の FEM では、材料の強度を下げて解くことが多い。そのとき、壊れ方を決めない材料の係数は、耐力にほとんど効かない。</>,
          <>係数を、材料・解析の結果・耐力のどこで掛けたか、二重に掛けたり掛け忘れたりしていないかを、計算書で確かめる。</>,
        ]}
      />
    </Fig>
  );
}
const flexA = (gc: number) => (1520 * 345) / (0.85 * (24 / gc) * 400);
