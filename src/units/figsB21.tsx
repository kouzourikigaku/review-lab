import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { BOX, WALL, boxCheck, wallP } from './b2calc.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const WATER = '#0b6fc2';
const SOIL = '#b45309';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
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

// ======================================================================
/** 図B2.1-1: 地下水位より下の土圧と水圧(地下水面をつかんで上下に動かす) */
export function WaterFig() {
  const [hw, setHw] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const r = wallP(hw);
  const ys = 70; // 地表
  const kd = 42; // 深さ 1 m あたりの px
  const yb = ys + WALL.H * kd;
  const yw = ys + hw * kd;
  const setTo = (v: number) => setHw(Math.round(Math.min(WALL.H, Math.max(0, v)) * 10) / 10);
  // 右の棒(深さ H の点の圧力)
  const base = 262;
  const kp = 2.0; // 1 kPa あたりの px
  const bars = [
    { x: 268, soil: r.soilOk, label: '正しい', col: '#16a34a' },
    { x: 378, soil: r.soilNg, label: 'よくある誤り', col: C.red },
  ];
  const a = hw;
  const b = r.below;
  const dSoil = (ok: boolean): Derivation => ({
    title: `${ok ? '正しい' : '誤った'}土圧 = ${tn(ok ? r.soilOk : r.soilNg)} kPa`,
    lines: ok
      ? [String.raw`\gamma' = \gamma_{sat} - \gamma_w = ${WALL.gsat} - ${WALL.gw} = ${tn(r.gsub)}\ \mathrm{kN/m^3}`, String.raw`K_0 (\gamma_t \times ${tn(a, 1)} + \gamma' \times ${tn(b, 1)}) = ${WALL.K0} \times (${WALL.gt} \times ${tn(a, 1)} + ${tn(r.gsub)} \times ${tn(b, 1)}) = ${tn(r.soilOk)}\ \mathrm{kPa}`]
      : [String.raw`K_0 (\gamma_t \times ${tn(a, 1)} + \gamma_{sat} \times ${tn(b, 1)}) = ${WALL.K0} \times (${WALL.gt} \times ${tn(a, 1)} + ${WALL.gsat} \times ${tn(b, 1)}) = ${tn(r.soilNg)}\ \mathrm{kPa}`],
    note: ok
      ? `深さ ${WALL.H} m の点。地下水面より上(${tn(a, 1)} m)は湿潤単位体積重量、下(${tn(b, 1)} m)は水中単位体積重量で土の重さを数える。`
      : '地下水面より下も、飽和単位体積重量(水の重さを含む)で土圧を出している。このうえ水圧を足すと、水の重さを二度数える。',
  });
  const dWater: Derivation = {
    title: `水圧 = ${tn(r.water)} kPa`,
    lines: [String.raw`\gamma_w \times ${tn(b, 1)} = ${WALL.gw} \times ${tn(b, 1)} = ${tn(r.water)}\ \mathrm{kPa}`],
    note: '地下水面から深さ H の点までの水の重さ。土圧とは別に、全部の向きに同じ強さで働く。',
  };
  const dTot = (ok: boolean): Derivation => ({
    title: `${ok ? '正しい' : '誤った'}合計 p = ${tn(ok ? r.ok : r.ng)} kPa`,
    lines: [String.raw`p = ${tn(ok ? r.soilOk : r.soilNg)} + ${tn(r.water)} = ${tn(ok ? r.ok : r.ng)}\ \mathrm{kPa}`],
    note: ok ? '土圧(水中単位体積重量)+ 水圧。' : `土圧(飽和単位体積重量)+ 水圧。正しい値の ${tn(r.ratio, 3)} 倍。`,
  });
  const dRatio: Derivation = {
    title: `誤り ÷ 正しい = ${tn(r.ratio, 3)}`,
    lines: [String.raw`\frac{${tn(r.ng)}}{${tn(r.ok)}} = ${tn(r.ratio, 3)}`],
    note: '二重に数えた水の重さ(K0 × γw × 水面からの深さ)の分だけ大きい。地下水位が低いほど差は小さい。',
  };
  const dH = given(`壁の深さ H = ${WALL.H} m`, String.raw`H = ${WALL.H}\ \mathrm{m}\ \ (\text{与えた値})`, '例題の値。この深さの点の圧力を比べる。');
  const dHw = given(`地下水面の深さ = ${tn(hw, 1)} m`, String.raw`${tn(hw, 1)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '地表から地下水面までの深さ。例題は 0 m(地表まで水がある)。');
  const dK0 = given(`静止土圧係数 K0 = ${WALL.K0}`, String.raw`K_0 = ${WALL.K0}\ \ (\text{与えた値})`, '例題の値。');
  return (
    <Fig n="B2.1-1" title="土圧と水圧の二重計上: 飽和単位体積重量で土圧を出して、水圧も足していないか" caption={`深さ ${WALL.H} m の壁の下端に働く土圧と水圧(例題の値。地下水面より上の土は 18 kN/m³ とした)。棒の高さは圧力に比例。`}>
      <p className="text-[13px] text-ink-dim">地下水面の ○ をつかんで上下に動かすと、地下水位が変わる。</p>
      <svg ref={svg} viewBox="0 40 480 274" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="地下水位と、壁に働く土圧と水圧">
        {/* 地盤と壁 */}
        <rect x={62} y={ys} width={150} height={yb - ys} fill={SOIL} fillOpacity={0.12} pointerEvents="none" />
        <rect x={62} y={yw} width={150} height={yb - yw} fill={WATER} fillOpacity={0.12} pointerEvents="none" />
        <line x1={50} y1={ys} x2={212} y2={ys} stroke={GRAY} pointerEvents="none" />
        <rect x={50} y={ys - 6} width={12} height={yb - ys + 14} fill="#cbd5e1" stroke={GRAY} pointerEvents="none" />
        <text x={137} y={ys - 8} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          地表
        </text>
        <line x1={30} y1={ys} x2={30} y2={yb} stroke={NAVY} pointerEvents="none" />
        <line x1={24} y1={yb} x2={36} y2={yb} stroke={NAVY} pointerEvents="none" />
        <line x1={24} y1={ys} x2={36} y2={ys} stroke={NAVY} pointerEvents="none" />
        <Val how={dH} x={26} y={(ys + yb) / 2 + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_Hwb">H</I>
        </Val>
        <Val how={dK0} x={137} y={yb + 18} textAnchor="middle" fontSize={11} fill={NAVY} style={halo}>
          <Is id="s_K0" m="K" s="0" />= {WALL.K0}
        </Val>
        <line x1={62} y1={yw} x2={212} y2={yw} stroke={WATER} strokeWidth={2} strokeDasharray="6 3" pointerEvents="none" />
        <DragX svg={svg} axis="y" hit={{ x: 78, y: yw - 22, w: 44, h: 44 }} onX={(py) => setTo((py - ys) / kd)} onStep={(k) => setTo(hw - k * 0.1)} label="地下水面の深さ" valueText={`${tn(hw, 1)} m`}>
          <Grip x={100} y={yw} color={WATER} r={9} dir="y" />
        </DragX>
        <Val how={dHw} x={126} y={Math.min(yw + 16, yb - 6)} fontSize={11} fontWeight={700} fill={WATER} style={halo}>
          地下水面 {tn(hw, 1)} m
        </Val>
        {/* 棒 */}
        <line x1={240} y1={base} x2={470} y2={base} stroke={C.axis} pointerEvents="none" />
        {bars.map((bar, i) => {
          const hs = bar.soil * kp;
          const hwp = r.water * kp;
          const ok = i === 0;
          return (
            <g key={bar.label}>
              <rect x={bar.x} y={base - hs} width={56} height={hs} fill={SOIL} fillOpacity={ok ? 0.45 : 0.7} pointerEvents="none" />
              <rect x={bar.x} y={base - hs - hwp} width={56} height={hwp} fill={WATER} fillOpacity={0.4} pointerEvents="none" />
              {hs > 15 && (
                <Val how={dSoil(ok)} x={bar.x + 28} y={base - hs / 2 + 4} textAnchor="middle" fontSize={10.5} fill={NAVY} style={halo}>
                  土 {tn(bar.soil, 1)}
                </Val>
              )}
              {hwp > 15 && (
                <Val how={dWater} x={bar.x + 28} y={base - hs - hwp / 2 + 4} textAnchor="middle" fontSize={10.5} fill={NAVY} style={halo}>
                  水 {tn(r.water, 1)}
                </Val>
              )}
              <Val how={dTot(ok)} x={bar.x + 28} y={base - hs - hwp - 8} textAnchor="middle" fontSize={12} fontWeight={700} fill={bar.col} style={halo}>
                <I id="s_pwall">p</I> = {tn(ok ? r.ok : r.ng, 1)}
              </Val>
              <text x={bar.x + 28} y={base + 16} textAnchor="middle" fontSize={11} fill={bar.col} fontWeight={700}>
                {bar.label}
              </text>
            </g>
          );
        })}
        <text x={240} y={58} fontSize={10.5} fill={C.dim}>
          深さ <tspan fontStyle="italic">H</tspan> の点の圧力(kPa)
        </text>
        <Val how={dRatio} x={470} y={base + 42} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          誤り ÷ 正しい = {tn(r.ratio, 3)}
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        正しい <SymB id="s_pwall">p</SymB> = <ValB how={dTot(true)}>{tn(r.ok, 1)}</ValB> kPa、よくある誤り <ValB how={dTot(false)}>{tn(r.ng, 1)}</ValB> kPa。
        {r.ratio > 1.0001 ? ` 誤りは ${tn((r.ratio - 1) * 100, 1)} % 大きい(水の重さを二度数えている)。` : ' 地下水面が壁の下端より下なので、違いはない。'}
      </div>
      <HowToRead
        items={[
          <>左は壁と地盤の断面。青い点線が地下水面で、その下の土は水に浸かっている。</>,
          <>右の棒は、壁の下端(深さ H)の点の圧力。茶が土圧、青が水圧。</>,
          <>誤りは安全側に見えるが、浮き上がり・滑動などで土の重さを抵抗に数える照査では、同じ取り違いが危険側になる。荷重の一覧で、土の単位体積重量がどれか(湿潤・飽和・水中)と、水圧を別に足したかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B2.1-2: 地中の水槽。照査ごとに支配的な水位が違う(地下水面をつかんで上下に動かす) */
export function BoxFig() {
  const [hw, setHw] = useState(BOX.HWL);
  const svg = useRef<SVGSVGElement>(null);
  const r = boxCheck(hw);
  const ys = 70; // 地表(= 水槽の上面)
  const kd = 34; // 1 m あたりの px
  const yb = ys + BOX.D * kd;
  const xl = 150;
  const xr = xl + BOX.B * 34;
  const yw = ys + hw * kd;
  const setTo = (v: number) => setHw(Math.round(Math.min(BOX.D, Math.max(0, v)) * 10) / 10);
  const dU: Derivation = {
    title: `揚圧力 U = ${tn(r.U, 1)} kN/m`,
    lines: [String.raw`U = \gamma_w B h_w = ${BOX.gw} \times ${BOX.B} \times ${tn(r.hs, 1)} = ${tn(r.U, 1)}\ \mathrm{kN/m}`],
    note: `底面から地下水面までの高さ hw = ${BOX.D} − ${tn(hw, 1)} = ${tn(r.hs, 1)} m。奥行き 1 m あたり。`,
  };
  const dFs: Derivation = {
    title: `浮き上がりの安全率 Fs = ${r.U > 0 ? tn(r.Fs, 2) : '∞'}`,
    lines: r.U > 0 ? [String.raw`F_s = \frac{W}{U} = \frac{${BOX.W}}{${tn(r.U, 1)}} = ${tn(r.Fs, 2)}\ ${r.upOk ? '\\ge' : '<'}\ ${BOX.FsReq}`] : [String.raw`U = 0\ \ (\text{浮き上がらない})`],
    note: '中が空のとき(中の水の重さを抵抗に数えない)。地下水位が高いほど厳しい。必要な安全率 1.2 は例の値。',
  };
  const dQ: Derivation = {
    title: `底面の地盤の反力 q = ${tn(r.q, 1)} kN/m²`,
    lines: [String.raw`q = \frac{W + W_c - U}{B} = \frac{${BOX.W} + ${BOX.Wc} - ${tn(r.U, 1)}}{${BOX.B}} = ${tn(r.q, 1)}\ ${r.qOk ? '\\le' : '>'}\ q_a = ${BOX.qa}`],
    note: '中が満水のとき。揚圧力は重さを打ち消すので、地下水位が低いほど反力は大きい。許容の支持力度 80 kN/m² は例の値。',
  };
  const dW = given(`水槽の重さ W = ${BOX.W} kN/m`, String.raw`W = ${BOX.W}\ \mathrm{kN/m}\ \ (\text{与えた値})`, '躯体と上に載る土の重さ(奥行き 1 m あたり、例の値)。');
  const dWc = given(`中の水の重さ Wc = ${BOX.Wc} kN/m`, String.raw`W_c = ${BOX.Wc}\ \mathrm{kN/m}\ \ (\text{与えた値})`, '満水のときの中の水(例の値)。');
  const dB = given(`底面の幅 B = ${BOX.B} m`, String.raw`B = ${BOX.B}\ \mathrm{m}\ \ (\text{与えた値})`, '例の値。');
  const dHWL = given(`高い水位(HWL)= 地表から ${BOX.HWL} m`, String.raw`${BOX.HWL}\ \mathrm{m}\ \ (\text{調査報告の値の例})`, '調査報告・設計条件の、設計で使う高い地下水位(例の値)。');
  const dLWL = given(`低い水位(LWL)= 地表から ${BOX.LWL} m`, String.raw`${BOX.LWL}\ \mathrm{m}\ \ (\text{調査報告の値の例})`, '渇水期などの低い地下水位(例の値)。');
  const ua = r.U / 294; // 0〜1
  const arrows = [0.15, 0.35, 0.55, 0.75, 0.95].map((f) => xl + (xr - xl) * (f - 0.05));
  return (
    <Fig n="B2.1-2" title="支配的な水位は、照査ごとに違う: 浮き上がりは高い水位、地盤の反力は低い水位" caption={`地中の水槽の断面(幅 ${BOX.B} m・深さ ${BOX.D} m。重さ・水の重さ・必要な安全率・許容の支持力度は例の値)。奥行き 1 m あたり。`}>
      <p className="text-[13px] text-ink-dim">右の ○ をつかんで上下に動かすと、地下水位が変わる。浮き上がり(中が空)と地盤の反力(中が満水)の判定を見比べる。</p>
      <svg ref={svg} viewBox="0 36 480 300" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="地下水位と、浮き上がり・地盤の反力">
        <rect x={20} y={ys} width={450} height={yb - ys + 40} fill={SOIL} fillOpacity={0.1} pointerEvents="none" />
        <rect x={20} y={yw} width={450} height={Math.max(0, yb + 40 - yw)} fill={WATER} fillOpacity={0.1} pointerEvents="none" />
        <line x1={20} y1={ys} x2={470} y2={ys} stroke={GRAY} pointerEvents="none" />
        {/* 水槽 */}
        <rect x={xl} y={ys} width={xr - xl} height={yb - ys} fill="#fff" stroke={NAVY} strokeWidth={8} pointerEvents="none" />
        <rect x={xl + 4} y={ys + 22} width={xr - xl - 8} height={yb - ys - 26} fill={WATER} fillOpacity={0.15} pointerEvents="none" />
        <Val how={dW} x={(xl + xr) / 2} y={ys + 18} textAnchor="middle" fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_W">W</I> = {BOX.W} kN/m
        </Val>
        <Val how={dWc} x={(xl + xr) / 2} y={(ys + yb) / 2 + 4} textAnchor="middle" fontSize={11} fill={WATER} style={halo}>
          満水の時 <Is id="s_Wcont" m="W" s="c" />= {BOX.Wc}
        </Val>
        <Val how={dB} x={(xl + xr) / 2} y={ys - 8} textAnchor="middle" fontSize={11} fill={NAVY} style={halo}>
          <I id="s_B">B</I> = {BOX.B} m
        </Val>
        {/* 設計の水位 */}
        {[
          { v: BOX.HWL, how: dHWL, t: 'HWL' },
          { v: BOX.LWL, how: dLWL, t: 'LWL' },
        ].map((w) => (
          <g key={w.t}>
            <line x1={24} y1={ys + w.v * kd} x2={xl - 8} y2={ys + w.v * kd} stroke={WATER} strokeDasharray="2 3" pointerEvents="none" />
            <Val how={w.how} x={26} y={ys + w.v * kd + (w.t === 'HWL' ? 14 : -5)} fontSize={10.5} fill={WATER} style={halo}>
              {w.t} {w.v} m
            </Val>
          </g>
        ))}
        {/* 地下水面 */}
        <line x1={xr + 4} y1={yw} x2={470} y2={yw} stroke={WATER} strokeWidth={2} strokeDasharray="6 3" pointerEvents="none" />
        <line x1={20} y1={yw} x2={xl - 4} y2={yw} stroke={WATER} strokeWidth={2} strokeDasharray="6 3" pointerEvents="none" />
        <DragX svg={svg} axis="y" hit={{ x: 368, y: yw - 22, w: 44, h: 44 }} onX={(py) => setTo((py - ys) / kd)} onStep={(k) => setTo(hw - k * 0.1)} label="地下水面の深さ" valueText={`${tn(hw, 1)} m`}>
          <Grip x={390} y={yw} color={WATER} r={9} dir="y" />
        </DragX>
        <Val how={given(`地下水面の深さ = ${tn(hw, 1)} m`, String.raw`${tn(hw, 1)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '地表から地下水面までの深さ。')} x={416} y={Math.min(yw + 4, yb + 30)} fontSize={11} fontWeight={700} fill={WATER} style={halo}>
          {tn(hw, 1)} m
        </Val>
        {/* 揚圧力 */}
        {r.U > 0 &&
          arrows.map((x) => (
            <g key={x} pointerEvents="none">
              <line x1={x} y1={yb + 6 + 30 * ua} x2={x} y2={yb + 8} stroke={WATER} strokeWidth={2} />
              <path d={`M${x - 4},${yb + 13} L${x},${yb + 6} L${x + 4},${yb + 13}`} fill="none" stroke={WATER} strokeWidth={2} />
            </g>
          ))}
        {r.U > 0 && (
          <Val how={dU} x={xr + 6} y={yb + 26} fontSize={11} fontWeight={700} fill={WATER} style={halo}>
            <I id="s_U">U</I> = {tn(r.U, 0)}
          </Val>
        )}
        {/* 判定 */}
        <Val how={dFs} x={20} y={yb + 62} fontSize={12} fontWeight={700} fill={r.upOk ? '#16a34a' : C.red} style={halo}>
          浮き上がり(空): <Is id="s_Fs" m="F" s="s" />= {r.U > 0 ? tn(r.Fs, 2) : '∞'} {r.upOk ? '≥' : '<'} {BOX.FsReq} {r.upOk ? 'OK' : 'NG'}
        </Val>
        <Val how={dQ} x={20} y={yb + 84} fontSize={12} fontWeight={700} fill={r.qOk ? '#16a34a' : C.red} style={halo}>
          地盤の反力(満水): <I id="s_qbox">q</I> = {tn(r.q, 1)} {r.qOk ? '≤' : '>'} {BOX.qa} {r.qOk ? 'OK' : 'NG'}
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        {!r.upOk && !r.qOk
          ? '両方 NG。'
          : !r.upOk
            ? '浮き上がりが NG(高い水位で厳しい)。地盤の反力だけを高い水位で照査していると、この NG に気づかない。'
            : !r.qOk
              ? '地盤の反力が NG(低い水位で厳しい)。浮き上がりだけを見て「水位は高い方が厳しい」とすると、この NG に気づかない。'
              : '両方 OK。HWL と LWL の両方で判定を見ること。'}
      </div>
      <HowToRead
        items={[
          <>中が空のときの浮き上がりは、揚圧力が大きい(水位が高い)ほど厳しい。中が満水のときの地盤の反力は、揚圧力が重さを打ち消さない(水位が低い)ほど厳しい。</>,
          <>だから 1 つの「設計の水位」では足りない。照査ごとに、厳しい側の水位と、中の水の状態(空・満水)を組み合わせたケースの表を作らせる。</>,
          <>水位の値は調査報告と照合する。複数の観測値から、照査ごとに都合のよい値(浮き上がりに低い水位など)を選んでいないかも見る。</>,
        ]}
      />
    </Fig>
  );
}
