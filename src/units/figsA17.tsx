import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { Arrow } from './figsA11.tsx';
import { CHANNEL, GG, GW, PIPELINE, SEEP, VENTURI, WEIR, pd, pipeline, seepage, uplift, venturi, wallPressure } from './hyd.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const WATER = '#0b6fc2';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 1) => String(Number(v.toFixed(d)));
const cm = (v: number, d = 0) => Number(v.toFixed(d)).toLocaleString('en-US');
const tc = (v: number, d = 0) => cm(v, d).replace(/,/g, '{,}');
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });

function HowToRead({ items }: { items: ReactNode[] }) {
  return (
    <div className="mt-2 rounded-lg border border-studio-600 px-3 py-2 text-[13.5px] leading-relaxed">
      <p className="font-bold">図の読み方</p>
      <ol className="mt-1 list-decimal space-y-1 pl-5">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ol>
    </div>
  );
}

/** 水面の印(▽) */
function WaterMark({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 6},${y - 9}L${x + 6},${y - 9}L${x},${y - 1}Z`} fill="none" stroke={WATER} strokeWidth={1.5} />;
}

const dQ = given(`流量 Q = ${VENTURI.Q} m³/s`, String.raw`Q = ${VENTURI.Q}\ \text{m}^3\text{/s}\ \ (\text{与えた値})`, '単元の例題と同じ流量。');

// ======================================================================
/** 図7-1: 連続式とベルヌーイの式(しぼった所の管の壁をつかんで、内径を変える) */
export function VenturiFig() {
  const [D2, setD2] = useState(0.6);
  const svg = useRef<SVGSVGElement>(null);
  const r = venturi(D2);
  const yc = 286;
  const kd = 50; // 直径 1 m あたりの px
  const kh = 15; // 水頭 1 m あたりの px
  const Y = (head: number) => yc - kh * head;
  const x1 = 86;
  const x2 = 262;
  const r1 = (kd * VENTURI.D1) / 2;
  const r2 = (kd * D2) / 2;
  const wall = (sgn: 1 | -1) => {
    const a = r1 * sgn;
    const b = r2 * sgn;
    return `M16,${yc - a}L150,${yc - a}L210,${yc - b}L314,${yc - b}L394,${yc - a}L466,${yc - a}`;
  };
  const setTo = (v: number) => setD2(Math.min(1.2, Math.max(0.5, Math.round(v * 20) / 20)));
  const dD1 = given(`断面 1 の内径 D1 = ${VENTURI.D1} m`, String.raw`D_1 = ${VENTURI.D1}\ \text{m}\ \ (\text{与えた値})`, '単元の例題と同じ管。');
  const dD2 = given(`断面 2 の内径 D2 = ${tn(D2, 2)} m`, String.raw`D_2 = ${tn(D2, 2)}\ \text{m}\ \ (\text{つかんで動かした値})`, 'しぼった所の内径。');
  const dV1: Derivation = {
    title: `断面 1 の平均流速 v1 = ${tn(r.v1, 2)} m/s`,
    lines: [String.raw`A_1 = \frac{\pi D_1^2}{4} = \frac{\pi \times ${VENTURI.D1}^2}{4} = ${tn(r.A1, 3)}\ \text{m}^2`, String.raw`v_1 = \frac{Q}{A_1} = \frac{${VENTURI.Q}}{${tn(r.A1, 3)}} = ${tn(r.v1, 2)}\ \text{m/s}`],
    note: '単元の例題 (2) の答え。',
  };
  const dV2: Derivation = {
    title: `断面 2 の平均流速 v2 = ${tn(r.v2, 2)} m/s`,
    lines: [String.raw`A_2 = \frac{\pi \times ${tn(D2, 2)}^2}{4} = ${tn(r.A2, 3)}\ \text{m}^2`, String.raw`v_2 = \frac{Q}{A_2} = \frac{${VENTURI.Q}}{${tn(r.A2, 3)}} = ${tn(r.v2, 2)}\ \text{m/s}`],
    note: `連続式: 流量はどの断面でも同じなので、断面積が小さい所ほど速い。内径が ${tn(VENTURI.D1 / D2, 2)} 分の 1 なら、流速は ${tn((VENTURI.D1 / D2) ** 2, 2)} 倍(内径の比の 2 乗)。`,
  };
  const dP1 = given(`断面 1 の圧力水頭 p1/γw = ${VENTURI.p1} m`, String.raw`\frac{p_1}{\gamma_w} = ${VENTURI.p1}\ \text{m}\ \ (\text{与えた値})`, `管の中心の水の圧力を、水の柱の高さで表した値(圧力 ${tn(VENTURI.p1 * GW)} kPa)。管に立てた細い管(ピエゾメーター)の水面の高さにあたる。`);
  const dH: Derivation = {
    title: `全水頭 H = ${tn(r.H, 2)} m`,
    lines: [String.raw`H = z + \frac{p_1}{\gamma_w} + \frac{v_1^2}{2g} = 0 + ${VENTURI.p1} + \frac{${tn(r.v1, 2)}^2}{2 \times ${GG}} = ${tn(r.H, 2)}\ \text{m}`],
    note: '管の中心の高さを基準(z = 0)にした。損失を考えないので、全水頭は流れに沿って変わらない(エネルギー線は水平)。',
  };
  const dHv2: Derivation = {
    title: `断面 2 の速度水頭 = ${tn(r.hv2, 2)} m`,
    lines: [String.raw`\frac{v_2^2}{2g} = \frac{${tn(r.v2, 2)}^2}{2 \times ${GG}} = ${tn(r.hv2, 2)}\ \text{m}`],
    note: '流速を、水の柱の高さに直した値。エネルギー線と動水勾配線の差。',
  };
  const dP2: Derivation = {
    title: `断面 2 の圧力水頭 p2/γw = ${tn(r.p2, 2)} m`,
    lines: [String.raw`\frac{p_2}{\gamma_w} = H - \frac{v_2^2}{2g} = ${tn(r.H, 2)} - ${tn(r.hv2, 2)} = ${tn(r.p2, 2)}\ \text{m}`],
    note: 'ベルヌーイの式: 流速が上がった分だけ、圧力が下がる。圧力が大気圧より大きく下がる(負圧)と、水の中の空気が出たり、水が沸いて(キャビテーション)管や機械を傷めたりする。',
  };
  return (
    <Fig n="7-1" title="連続式とベルヌーイの式: 管をしぼると速くなり、圧力が下がる" caption="水平な管の途中をしぼった所(損失は無視)。上の線は、断面 1 と断面 2 に立てた細い管(ピエゾメーター)の水面と、全水頭の高さ。管の太さと水頭は別の縮尺。">
      <p className="text-[13px] text-ink-dim">しぼった所の管の壁(○)をつかんで上下に動かすと、内径が変わる。数値と記号は押すと求め方・説明が出る。</p>
      <svg ref={svg} viewBox="0 108 480 268" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="しぼった管の流速と水頭">
        {/* エネルギー線 */}
        <line x1={16} y1={Y(r.H)} x2={466} y2={Y(r.H)} stroke={NAVY} strokeWidth={1.6} strokeDasharray="7 4" />
        <Val how={dH} x={466} y={Y(r.H) - 8} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          全水頭 <SymT id="s_Hhead">H</SymT> = {tn(r.H, 2)} m(エネルギー線)
        </Val>
        {/* 動水勾配線 */}
        <path d={`M16,${Y(VENTURI.p1)}L150,${Y(VENTURI.p1)}L210,${Y(r.p2)}L314,${Y(r.p2)}L394,${Y(VENTURI.p1)}L466,${Y(VENTURI.p1)}`} fill="none" stroke={WATER} strokeWidth={1.3} strokeDasharray="3 3" />
        <text x={400} y={Y(VENTURI.p1) + 14} fontSize={10.5} fill={WATER}>
          動水勾配線
        </text>
        {/* ピエゾメーター */}
        {[
          { x: x1, p: VENTURI.p1, rr: r1 },
          { x: x2, p: r.p2, rr: r2 },
        ].map((t) => (
          <g key={t.x}>
            <rect x={t.x - 5} y={Y(t.p + 0.6)} width={10} height={yc - t.rr - Y(t.p + 0.6)} fill="none" stroke={GRAY} strokeWidth={1.2} />
            <rect x={t.x - 4} y={Y(t.p)} width={8} height={yc - t.rr - Y(t.p)} fill={WATER} fillOpacity={0.35} />
            <WaterMark x={t.x} y={Y(t.p)} />
          </g>
        ))}
        <Val how={dP1} x={x1 + 10} y={(Y(VENTURI.p1) + yc - r1) / 2 + 4} fontSize={12} fontWeight={700} fill={WATER} style={halo}>
          <SymT id="s_p12">p1</SymT>/<SymT id="s_gw">γw</SymT> = {VENTURI.p1} m
        </Val>
        <Val how={dP2} x={x2 + 10} y={(Y(r.p2) + yc - r2) / 2 + 4} fontSize={12} fontWeight={700} fill={WATER} style={halo}>
          <SymT id="s_p12">p2</SymT>/<SymT id="s_gw">γw</SymT> = {tn(r.p2, 2)} m
        </Val>
        {/* 速度水頭 */}
        <line x1={x2 + 30} y1={Y(r.H)} x2={x2 + 30} y2={Y(r.p2)} stroke={C.violet} strokeWidth={1.2} />
        <line x1={x2 + 25} y1={Y(r.H)} x2={x2 + 35} y2={Y(r.H)} stroke={C.violet} />
        <line x1={x2 + 25} y1={Y(r.p2)} x2={x2 + 35} y2={Y(r.p2)} stroke={C.violet} />
        <Val how={dHv2} x={x2 + 40} y={Math.max((Y(r.H) + Y(r.p2)) / 2 + 4, Y(r.H) + 20)} fontSize={11.5} fontWeight={700} fill={C.violet} style={halo}>
          速度水頭 {tn(r.hv2, 2)} m
        </Val>
        {/* 管 */}
        <path d={`${wall(1)}L466,${yc + r1}L394,${yc + r1}L314,${yc + r2}L210,${yc + r2}L150,${yc + r1}L16,${yc + r1}Z`} fill={WATER} fillOpacity={0.12} />
        <path d={wall(1)} fill="none" stroke={NAVY} strokeWidth={2.5} />
        <path d={wall(-1)} fill="none" stroke={NAVY} strokeWidth={2.5} />
        <line x1={16} y1={yc} x2={466} y2={yc} stroke={GRAY} strokeWidth={0.8} strokeDasharray="8 3 2 3" />
        {/* 流速の矢印(長さは流速に比例) */}
        <Arrow x1={30} y1={yc} x2={30 + 9 * r.v1} y2={yc} color={WATER} w={2.2} />
        <Arrow x1={226} y1={yc} x2={226 + 9 * r.v2} y2={yc} color={WATER} w={2.2} />
        <Val how={dV1} x={30} y={yc + r1 + 18} fontSize={12} fontWeight={700} fill={C.ink}>
          <SymT id="s_v12">v1</SymT> = {tn(r.v1, 2)} m/s
        </Val>
        <Val how={dV2} x={214} y={yc + r1 + 18} fontSize={12} fontWeight={700} fill={C.ink}>
          <SymT id="s_v12">v2</SymT> = {tn(r.v2, 2)} m/s
        </Val>
        <Val how={dD1} x={30} y={yc + r1 + 36} fontSize={11.5} fontWeight={700} fill={C.dim}>
          <SymT id="s_D12">D1</SymT> = {VENTURI.D1} m
        </Val>
        <Val how={dD2} x={214} y={yc + r1 + 36} fontSize={11.5} fontWeight={700} fill={C.dim}>
          <SymT id="s_D12">D2</SymT> = {tn(D2, 2)} m
        </Val>
        <Val how={dQ} x={350} y={yc + r1 + 18} fontSize={12} fontWeight={700} fill={C.ink}>
          <SymT id="s_Qflow">Q</SymT> = {VENTURI.Q} m³/s
        </Val>
        <text x={x1} y={yc + r1 + 52} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          断面 1
        </text>
        <text x={x2} y={yc + r1 + 52} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          断面 2
        </text>
        <DragX svg={svg} axis="y" hit={{ x: 290, y: yc - r2 - 22, w: 44, h: 44 }} onX={(py) => setTo(((yc - py) * 2) / kd)} onStep={(dd) => setTo(D2 + dd * 0.05)} label="しぼった所の内径" valueText={`${tn(D2, 2)} m`}>
          <Grip x={312} y={yc - r2} color={NAVY} r={9} dir="y" />
        </DragX>
      </svg>
      <div className="mt-1.5 space-y-0.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`\frac{p_1}{\gamma_w} + \frac{v_1^2}{2g} = \frac{p_2}{\gamma_w} + \frac{v_2^2}{2g}:\ \ ${VENTURI.p1} + ${tn(r.hv1, 2)} = ${tn(r.p2, 2)} + ${tn(r.hv2, 2)}`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>下は、水平な管を横から見た断面。水色の矢印の長さが流速。しぼった所では、同じ流量を細い断面で流すので速くなる(連続式)。</>,
          <>上の細い管の水面の高さが圧力水頭(動水勾配線、水色の点線)。紺の点線は全水頭(エネルギー線)。損失がなければ全水頭は変わらず、速くなった分(紫、速度水頭)だけ圧力が下がる(ベルヌーイの式)。</>,
          <>しぼるほど圧力は下がる。管路の高い所やしぼった所で圧力が下がりすぎ(負圧)ないかが、水理の照査の要点の一つ。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図7-2: 管路の損失水頭(断面の円をつかんで、内径を変える) */
export function PipeLossFig() {
  const [D, setD] = useState(1.2);
  const svg = useRef<SVGSVGElement>(null);
  const r = pipeline(D);
  const y0 = 238; // 下の水槽の水面
  const kv = 8; // 水頭 1 m あたりの px
  const Y = (head: number) => y0 - kv * head;
  const xa = 76; // 管の入口
  const xb = 404; // 管の出口
  const yp = 282;
  const ccx = 240;
  const ccy = 358;
  const kc = 24; // 断面の円: 直径 1 m あたりの px
  const setTo = (v: number) => setD(Math.min(1.6, Math.max(0.8, Math.round(v * 20) / 20)));
  const H = r.total;
  const eA = H - r.he; // 入口の直後のエネルギー線
  const eB = r.ho; // 出口の直前
  const dD = given(`管の内径 D = ${tn(D, 2)} m`, String.raw`D = ${tn(D, 2)}\ \text{m}\ \ (\text{つかんで動かした値})`, '単元の例題の管は 1.2 m。');
  const dV: Derivation = {
    title: `平均流速 v = ${tn(r.v, 2)} m/s`,
    lines: [String.raw`v = \frac{Q}{A} = \frac{${PIPELINE.Q}}{\pi \times ${tn(D, 2)}^2/4} = \frac{${PIPELINE.Q}}{${tn(r.A, 3)}} = ${tn(r.v, 2)}\ \text{m/s}`, String.raw`\frac{v^2}{2g} = ${tn(r.hv, 3)}\ \text{m}`],
    note: `流量 ${PIPELINE.Q} m³/s(与えた値)。`,
  };
  const dHf: Derivation = {
    title: `摩擦損失水頭 hf = ${tn(r.hf, 2)} m`,
    lines: [String.raw`h_f = f\,\frac{L}{D}\,\frac{v^2}{2g} = ${PIPELINE.f} \times \frac{${PIPELINE.L}}{${tn(D, 2)}} \times ${tn(r.hv, 3)} = ${tn(r.hf, 2)}\ \text{m}`],
    note: 'ダルシー・ワイスバッハの式。f = 0.02・L = 1,000 m は与えた値。f は管の内面の粗さと流れの状態で決まる。流量が同じなら、v は D² に反比例するので、hf は D の 5 乗に反比例する。',
  };
  const dHe: Derivation = {
    title: `入口の損失 = ${tn(r.he, 3)} m`,
    lines: [String.raw`h_m = \zeta\,\frac{v^2}{2g} = ${PIPELINE.ze} \times ${tn(r.hv, 3)} = ${tn(r.he, 3)}\ \text{m}`],
    note: '水槽から管に入る所の損失。ζ = 0.5 は角ばった入口の例の値(丸めると小さくなる)。',
  };
  const dHo: Derivation = {
    title: `出口の損失 = ${tn(r.ho, 3)} m`,
    lines: [String.raw`h_m = \zeta\,\frac{v^2}{2g} = ${PIPELINE.zo} \times ${tn(r.hv, 3)} = ${tn(r.ho, 3)}\ \text{m}`],
    note: '管から水槽に出る所で、流れの勢い(速度水頭)が全部失われる(ζ = 1.0)。',
  };
  const dTot: Derivation = {
    title: `必要な水位の差 = ${tn(H, 2)} m`,
    lines: [String.raw`h_m + h_f + h_m = ${tn(r.he, 3)} + ${tn(r.hf, 2)} + ${tn(r.ho, 3)} = ${tn(H, 2)}\ \text{m}`],
    note: `この流量(${PIPELINE.Q} m³/s)を流すのに、上の水槽の水面が下の水槽の水面より、これだけ高い必要がある。損失の合計と等しい。`,
  };
  const dL = given(`管の長さ L = ${cm(PIPELINE.L)} m`, String.raw`L = ${tc(PIPELINE.L)}\ \text{m}\ \ (\text{与えた値})`, '図は長さを縮めて描いた。');
  return (
    <Fig n="7-2" title="管路の損失: 細い管は、損失が直径の 5 乗で増える" caption={`二つの水槽を長さ ${cm(PIPELINE.L)} m の管でつないで ${PIPELINE.Q} m³/s を流す。f = ${PIPELINE.f}、入口 ζ = ${PIPELINE.ze}、出口 ζ = ${PIPELINE.zo} は例の値。管の長さは縮めて描いた。`}>
      <p className="text-[13px] text-ink-dim">下の断面の円(○)をつかんで上下に動かすと、管の内径が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 406" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="管路の損失水頭とエネルギー線">
        {/* 水槽 */}
        <rect x={16} y={Y(H) - 2} width={60} height={yp + 22 - Y(H) + 2} fill={WATER} fillOpacity={0.15} />
        <path d={`M16,${Math.min(Y(H) - 20, 40)}L16,${yp + 24}L76,${yp + 24}`} fill="none" stroke={GRAY} strokeWidth={2} />
        <line x1={16} y1={Y(H)} x2={76} y2={Y(H)} stroke={WATER} strokeWidth={1.5} />
        <WaterMark x={46} y={Y(H)} />
        <rect x={404} y={y0} width={60} height={yp + 22 - y0} fill={WATER} fillOpacity={0.15} />
        <path d={`M404,${yp + 24}L464,${yp + 24}L464,${y0 - 30}`} fill="none" stroke={GRAY} strokeWidth={2} />
        <line x1={404} y1={y0} x2={464} y2={y0} stroke={WATER} strokeWidth={1.5} />
        <WaterMark x={434} y={y0} />
        {/* 管 */}
        <rect x={xa} y={yp - 7} width={xb - xa} height={14} fill={WATER} fillOpacity={0.15} stroke={NAVY} strokeWidth={1.8} />
        <Val how={dL} x={(xa + xb) / 2} y={yp + 26} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.dim}>
          管の長さ <SymT id="s_Lpipe">L</SymT> = {cm(PIPELINE.L)} m
        </Val>
        {/* エネルギー線・動水勾配線 */}
        <path d={`M16,${Y(H)}L${xa},${Y(H)}L${xa},${Y(eA)}L${xb},${Y(eB)}L${xb},${y0}L464,${y0}`} fill="none" stroke={NAVY} strokeWidth={1.8} strokeDasharray="7 4" />
        <path d={`M${xa},${Y(eA - r.hv)}L${xb},${Y(eB - r.hv)}`} fill="none" stroke={WATER} strokeWidth={1.3} strokeDasharray="3 3" />
        <text x={xa + 6} y={Y(eA) - 6} fontSize={10.5} fill={NAVY}>
          エネルギー線
        </text>
        {/* 損失の寸法 */}
        <line x1={xb + 8} y1={Y(H)} x2={xb + 8} y2={y0} stroke={C.violet} strokeWidth={1.2} />
        <line x1={xb + 3} y1={Y(H)} x2={xb + 13} y2={Y(H)} stroke={C.violet} />
        <line x1={xb - 300} y1={Y(H)} x2={xb + 8} y2={Y(H)} stroke={C.violet} strokeDasharray="2 3" strokeOpacity={0.5} />
        <Val how={dTot} x={xb + 2} y={Math.min(Y(H) - 6, y0 - 34)} textAnchor="end" fontSize={12.5} fontWeight={700} fill={C.violet} style={halo}>
          必要な水位の差 {tn(H, 2)} m
        </Val>
        <Val how={dHf} x={(xa + xb) / 2} y={(Y(eA) + Y(eB)) / 2 + 18} textAnchor="middle" fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          摩擦 <SymT id="s_hf">hf</SymT> = {tn(r.hf, 2)} m
        </Val>
        <Val how={dHe} x={xa + 4} y={yp - 16} fontSize={11} fontWeight={700} fill={C.dim} style={halo}>
          入口 {tn(r.he, 2)}
        </Val>
        <Val how={dHo} x={xb - 4} y={yp - 16} textAnchor="end" fontSize={11} fontWeight={700} fill={C.dim} style={halo}>
          出口 {tn(r.ho, 2)}
        </Val>
        {/* 断面の円 */}
        <circle cx={ccx} cy={ccy} r={(kc * D) / 2} fill={WATER} fillOpacity={0.15} stroke={NAVY} strokeWidth={2} />
        <circle cx={ccx} cy={ccy} r={(kc * 1.2) / 2} fill="none" stroke={GRAY} strokeDasharray="3 3" />
        <DragX svg={svg} axis="y" hit={{ x: ccx - 22, y: ccy - (kc * D) / 2 - 22, w: 44, h: 44 }} onX={(py) => setTo(((ccy - py) * 2) / kc)} onStep={(dd) => setTo(D + dd * 0.05)} label="管の内径" valueText={`${tn(D, 2)} m`}>
          <Grip x={ccx} y={ccy - (kc * D) / 2} color={NAVY} r={8} dir="y" />
        </DragX>
        <Val how={dD} x={ccx - 34} y={ccy + 4} textAnchor="end" fontSize={12.5} fontWeight={700} fill={NAVY}>
          <SymT id="s_Dpipe">D</SymT> = {tn(D, 2)} m
        </Val>
        <Val how={dV} x={ccx + 34} y={ccy + 4} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_vel">v</SymT> = {tn(r.v, 2)} m/s
        </Val>
        <text x={ccx} y={ccy + 40} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          管の断面(点線は例題の 1.2 m)
        </text>
      </svg>
      <HowToRead
        items={[
          <>左の水槽から右の水槽へ、管で水を流す。紺の点線(エネルギー線)は、入口で少し下がり、管の中で摩擦の分だけ一定の傾きで下がり、出口で速度水頭の分だけ下がって、右の水槽の水面になる。</>,
          <>損失の合計が、二つの水槽の水位の差(紫)。この差が無ければ、この流量は流れない。</>,
          <>
            内径を少し細くすると、損失は大きく増える(<SymB id="s_Dpipe">D</SymB> を 1.2 m → 1.0 m にすると、摩擦損失は約 2.5 倍)。管の内面が古くなって粗くなると f が増え、同じ水位の差で流れる量が減る。
          </>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図7-3: 開水路の等流(マニングの式。水面をつかんで水深を変える) */
export function ChannelFig() {
  const [h, setH] = useState(1);
  const [steep, setSteep] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const I = steep ? 1 / 50 : CHANNEL.I;
  const r = (() => {
    const A = CHANNEL.b * h;
    const S = CHANNEL.b + 2 * h;
    const R = A / S;
    const v = (1 / CHANNEL.n) * R ** (2 / 3) * Math.sqrt(I);
    return { A, S, R, v, Q: v * A, Fr: v / Math.sqrt(GG * h) };
  })();
  const k = 56; // 1 m あたりの px(断面)
  const xl = 40;
  const xr = xl + k * CHANNEL.b;
  const yb = 250;
  const Y = (z: number) => yb - k * z;
  const setTo = (v: number) => setH(Math.min(2.5, Math.max(0.2, Math.round(v * 20) / 20)));
  // 水位と流量の曲線
  const gx0 = 290;
  const qmax = steep ? 70 : 16;
  const gk = (gx: number) => gx0 + ((470 - gx0) * gx) / qmax;
  const qOf = (hh: number) => {
    const A = CHANNEL.b * hh;
    const R = A / (CHANNEL.b + 2 * hh);
    return (1 / CHANNEL.n) * R ** (2 / 3) * Math.sqrt(I) * A;
  };
  const curve = Array.from({ length: 50 }, (_, i) => 0.05 + (i * 2.45) / 49)
    .map((hh, i) => `${i ? 'L' : 'M'}${gk(qOf(hh)).toFixed(1)},${Y(hh).toFixed(1)}`)
    .join('');
  const dH = given(`水深 h = ${tn(h, 2)} m`, String.raw`h = ${tn(h, 2)}\ \text{m}\ \ (\text{つかんで動かした値})`, '等流のときの水深(等流水深)。');
  const dB = given(`水路の幅 b = ${CHANNEL.b} m`, String.raw`b = ${CHANNEL.b}\ \text{m}\ \ (\text{与えた値})`, '長方形の断面の水路。');
  const dN = given(`粗度係数 n = ${CHANNEL.n}`, String.raw`n = ${CHANNEL.n}\ \ (\text{与えた値})`, 'コンクリートの水路の例の値。土の水路や草の生えた川では、ずっと大きい。');
  const dI = given(`水路の勾配 I = 1/${steep ? 50 : 1000}`, String.raw`I = \frac{1}{${steep ? 50 : 1000}}\ \ (\text{与えた値})`, steep ? '急な水路(山の中の水路や、放流の路)の例。' : '緩やかな水路の例。');
  const dA: Derivation = { title: `流れの断面積 A = ${tn(r.A, 2)} m²`, lines: [String.raw`A = b\,h = ${CHANNEL.b} \times ${tn(h, 2)} = ${tn(r.A, 2)}\ \text{m}^2`] };
  const dS: Derivation = { title: `潤辺 S = ${tn(r.S, 2)} m`, lines: [String.raw`S = b + 2h = ${CHANNEL.b} + 2 \times ${tn(h, 2)} = ${tn(r.S, 2)}\ \text{m}`], note: '水が壁と底に触れている長さ(太い青の線)。水面は含まない。' };
  const dR: Derivation = { title: `径深 R = ${tn(r.R, 3)} m`, lines: [String.raw`R = \frac{A}{S} = \frac{${tn(r.A, 2)}}{${tn(r.S, 2)}} = ${tn(r.R, 3)}\ \text{m}`], note: '断面積が大きく、壁に触れる長さが短いほど、流れやすい。' };
  const dV: Derivation = {
    title: `平均流速 v = ${tn(r.v, 2)} m/s`,
    lines: [String.raw`v = \frac{1}{n}R^{2/3} I^{1/2}`, String.raw`= \frac{1}{${CHANNEL.n}} \times ${tn(r.R, 3)}^{2/3} \times \left(\frac{1}{${steep ? 50 : 1000}}\right)^{1/2} = ${tn(r.v, 2)}\ \text{m/s}`],
    note: 'マニングの式(等流)。粗度係数 n の値で流速が大きく変わるので、その根拠を確かめる。',
  };
  const dQq: Derivation = { title: `流量 Q = ${tn(r.Q, 2)} m³/s`, lines: [String.raw`Q = A\,v = ${tn(r.A, 2)} \times ${tn(r.v, 2)} = ${tn(r.Q, 2)}\ \text{m}^3\text{/s}`] };
  const dFr: Derivation = {
    title: `フルード数 Fr = ${tn(r.Fr, 2)}`,
    lines: [String.raw`F_r = \frac{v}{\sqrt{g\,h}} = \frac{${tn(r.v, 2)}}{\sqrt{${GG} \times ${tn(h, 2)}}} = ${tn(r.Fr, 2)}`],
    note: r.Fr < 1 ? '1 より小さいので常流(ゆっくり深い流れ)。下流の構造物(せき・橋脚)の影響が上流に及ぶ。' : '1 より大きいので射流(速く浅い流れ)。常流に戻る所で跳水が起き、大きな乱れで底や壁を削る。',
  };
  return (
    <Fig n="7-3" title="開水路の等流: 水深から流速・流量を求める(マニングの式)" caption={`幅 ${CHANNEL.b} m の長方形の水路、粗度係数 n = ${CHANNEL.n}(例の値)。水路の勾配・断面・粗さが一定で、水深が変わらない流れ(等流)とした。右のグラフは水深と流量の関係(縦軸は左の断面と同じ縮尺)。`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">水路の勾配</span>
        <Seg value={steep} options={[[false, '1/1000(緩やか)'], [true, '1/50(急)']]} onChange={setSteep} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">水面(○)をつかんで上下に動かすと、水深が変わる。</p>
      <svg ref={svg} viewBox="0 58 480 272" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="長方形の水路の断面と、水深と流量の関係">
        <text x={16} y={Y(2.8) - 14} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ① 水路の断面
        </text>
        <text x={gx0 - 10} y={Y(2.8) - 14} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ② 水深と流量
        </text>
        <rect x={xl} y={Y(h)} width={xr - xl} height={k * h} fill={WATER} fillOpacity={0.2} />
        <path d={`M${xl - 10},${Y(2.8)}L${xl - 10},${yb + 10}L${xr + 10},${yb + 10}L${xr + 10},${Y(2.8)}L${xr},${Y(2.8)}L${xr},${yb}L${xl},${yb}L${xl},${Y(2.8)}Z`} fill="#d9d4ca" stroke={GRAY} strokeWidth={1.2} />
        <path d={`M${xl},${Y(h)}L${xl},${yb}L${xr},${yb}L${xr},${Y(h)}`} fill="none" stroke={WATER} strokeWidth={4} />
        <line x1={xl} y1={Y(h)} x2={xr} y2={Y(h)} stroke={WATER} strokeWidth={1.4} />
        <WaterMark x={xl + 24} y={Y(h)} />
        <DragX svg={svg} axis="y" hit={{ x: xl, y: Y(h) - 22, w: xr - xl + 20, h: 44 }} onX={(py) => setTo((yb - py) / k)} onStep={(dd) => setTo(h + dd * 0.05)} label="水深" valueText={`${tn(h, 2)} m`}>
          <Grip x={xr - 20} y={Y(h)} color={WATER} r={9} dir="y" />
        </DragX>
        <line x1={xr + 18} y1={Y(h)} x2={xr + 18} y2={yb} stroke={C.violet} strokeWidth={1.2} />
        <Val how={dH} x={xr + 22} y={(Y(h) + yb) / 2 + 4} fontSize={12} fontWeight={700} fill={C.violet} style={halo}>
          <tspan fontStyle="italic"><SymT id="s_h">h</SymT></tspan> = {tn(h, 2)}
        </Val>
        <Val how={dB} x={(xl + xr) / 2} y={yb + 26} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.violet}>
          <tspan fontStyle="italic"><SymT id="s_bch">b</SymT></tspan> = {CHANNEL.b} m
        </Val>
        <Val how={dA} x={(xl + xr) / 2} y={h < 0.7 ? Y(h) - 10 : Y(h / 2) + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink} style={halo}>
          <tspan fontStyle="italic"><SymT id="s_Aflow">A</SymT></tspan> = {tn(r.A, 2)} m²
        </Val>
        <Val how={dS} x={xl} y={yb + 44} fontSize={11.5} fontWeight={700} fill={WATER}>
          潤辺 <tspan fontStyle="italic"><SymT id="s_Swet">S</SymT></tspan> = {tn(r.S, 2)} m
        </Val>
        <Val how={dR} x={xl + 120} y={yb + 44} fontSize={11.5} fontWeight={700} fill={C.ink}>
          <tspan fontStyle="italic"><SymT id="s_Rhyd">R</SymT></tspan> = {tn(r.R, 3)} m
        </Val>
        {/* グラフ */}
        <line x1={gx0} y1={yb} x2={470} y2={yb} stroke={C.axis} />
        <line x1={gx0} y1={yb} x2={gx0} y2={Y(2.6)} stroke={C.axis} />
        {[0, 1, 2].map((z) => (
          <text key={z} x={gx0 - 5} y={Y(z) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
            {z}
          </text>
        ))}
        {(steep ? [0, 20, 40, 60] : [0, 5, 10, 15]).map((q) => (
          <text key={q} x={gk(q)} y={yb + 15} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {q}
          </text>
        ))}
        <text x={470} y={yb + 30} textAnchor="end" fontSize={10.5} fill={C.dim}>
          <tspan fontStyle="italic"><SymT id="s_Qflow">Q</SymT></tspan>(m³/s)
        </text>
        <text x={gx0 + 4} y={Y(2.6) - 4} fontSize={10.5} fill={C.dim}>
          <tspan fontStyle="italic"><SymT id="s_h">h</SymT></tspan>(m)
        </text>
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2.2} />
        <line x1={gx0} y1={Y(h)} x2={gk(r.Q)} y2={Y(h)} stroke={WATER} strokeDasharray="3 3" />
        <circle cx={gk(r.Q)} cy={Y(h)} r={5} fill={C.orange} />
        <Val how={dQq} x={gk(r.Q) + (r.Q > qmax * 0.6 ? -8 : 8)} y={Y(h) + (h > 2.2 ? 16 : -8)} textAnchor={r.Q > qmax * 0.6 ? 'end' : 'start'} fontSize={12.5} fontWeight={700} fill={C.orange} style={halo}>
          <SymT id="s_Qflow">Q</SymT> = {tn(r.Q, 2)}
        </Val>
        {/* 値 */}
        <Val how={dN} x={16} y={318} fontSize={12} fontWeight={700} fill={C.dim}>
          <tspan fontStyle="italic"><SymT id="s_nman">n</SymT></tspan> = {CHANNEL.n}
        </Val>
        <Val how={dI} x={86} y={318} fontSize={12} fontWeight={700} fill={C.dim}>
          <tspan fontStyle="italic"><SymT id="s_Islope">I</SymT></tspan> = 1/{steep ? 50 : 1000}
        </Val>
        <Val how={dV} x={196} y={318} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <tspan fontStyle="italic"><SymT id="s_vel">v</SymT></tspan> = {tn(r.v, 2)} m/s
        </Val>
        <Val how={dFr} x={320} y={318} fontSize={12.5} fontWeight={700} fill={r.Fr < 1 ? C.ink : C.red}>
          <SymT id="s_Fr">Fr</SymT> = {tn(r.Fr, 2)}({r.Fr < 1 ? '常流' : '射流'})
        </Val>
      </svg>
      <HowToRead
        items={[
          <>左は水路を流れの向きに切った断面。太い青の線が、水が壁と底に触れている部分(潤辺)。断面積を潤辺で割ったのが径深 <SymB id="s_Rhyd">R</SymB>。</>,
          <>右のグラフは水深と流量の関係(水位流量曲線)。水深が 2 倍になると、流量は 2 倍より多くなる(断面積と流速の両方が増える)。</>,
          <>勾配を急にすると(上の切り替え)、同じ水深で流速が大きく上がり、射流(フルード数 1 以上)になる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図7-4: 静水圧と動水圧(水面をつかんで水深を変える) */
export function WallPressureFig() {
  const [h, setH] = useState(5);
  const [kh, setKh] = useState(0.2);
  const svg = useRef<SVGSVGElement>(null);
  const w = wallPressure(h, kh);
  const yb = 286;
  const ky = 28; // 1 m あたりの px
  const Y = (z: number) => yb - ky * z; // z = 底からの高さ
  const xw = 330; // 壁の水の側の面
  const kp = 1.8; // 1 kPa あたりの px
  const kF = 0.42; // 1 kN/m あたりの px(合力の矢印)
  const setTo = (v: number) => setH(Math.min(8, Math.max(1, Math.round(v * 4) / 4)));
  const ys = Array.from({ length: 41 }, (_, i) => (i * h) / 40); // 水面からの深さ
  const dynPath = `M${xw},${Y(h)}${ys.map((y) => `L${(xw - kp * pd(h, y, kh)).toFixed(1)},${Y(h - y).toFixed(1)}`).join('')}L${xw},${Y(0)}Z`;
  const dH = given(`水深 h = ${tn(h, 2)} m`, String.raw`h = ${tn(h, 2)}\ \text{m}\ \ (\text{つかんで動かした値})`, '単元の例題は 5 m。');
  const dKh = given(`水平震度 kh = ${kh}`, String.raw`k_h = ${kh}\ \ (\text{与えた値})`, '地震の揺れの強さを、重力の加速度に対する比で表した値(上の切り替えで変えられる)。');
  const dPb: Derivation = { title: `底の静水圧 = ${tn(w.pBottom, 1)} kPa`, lines: [String.raw`p = \gamma_w h = ${GW} \times ${tn(h, 2)} = ${tn(w.pBottom, 1)}\ \text{kPa}`], note: '静水圧は深さに比例する(三角形の分布)。' };
  const dP: Derivation = {
    title: `静水圧の合力 P = ${tn(w.P, 1)} kN/m`,
    lines: [String.raw`P = \frac{1}{2}\gamma_w h^2 = \frac{1}{2} \times ${GW} \times ${tn(h, 2)}^2 = ${tn(w.P, 1)}\ \text{kN/m}`, String.raw`\text{底から}\ \frac{h}{3} = ${tn(w.yP, 2)}\ \text{m}`],
    note: '三角形の面積が合力、三角形の重心の高さ(底から h/3)が作用位置。壁の奥行き 1 m あたり。',
  };
  const dPdb: Derivation = { title: `底の動水圧 = ${tn(w.pdBottom, 1)} kPa`, lines: [String.raw`p_d = \frac{7}{8}k_h\,\gamma_w\sqrt{h\,y} = \frac{7}{8} \times ${kh} \times ${GW} \times \sqrt{${tn(h, 2)} \times ${tn(h, 2)}} = ${tn(w.pdBottom, 1)}\ \text{kPa}`], note: 'ウェスターガードの式(壁は動かない剛な壁とし、水の圧縮性は無視)。y は水面からの深さで、底では y = h。分布は放物線。' };
  const dPd: Derivation = {
    title: `動水圧の合力 Pd = ${tn(w.Pd, 1)} kN/m`,
    lines: [String.raw`P_d = \frac{7}{12}k_h\,\gamma_w h^2 = \frac{7}{12} \times ${kh} \times ${GW} \times ${tn(h, 2)}^2 = ${tn(w.Pd, 1)}\ \text{kN/m}`, String.raw`\text{底から}\ 0.4h = ${tn(w.yPd, 2)}\ \text{m}`],
    note: '放物線の分布を深さ方向に足し合わせた値。静水圧の合力に対して (7/6)kh の割合。静水圧より高い位置に働く。',
  };
  const dRatio: Derivation = {
    title: `動水圧 ÷ 静水圧 = ${tn(w.Pd / w.P, 3)}`,
    lines: [String.raw`\frac{P_d}{P} = \frac{(7/12)k_h}{1/2} = \frac{7}{6}k_h = \frac{7}{6} \times ${kh} = ${tn(w.Pd / w.P, 3)}`],
    note: '水深によらず、震度で決まる。',
  };
  return (
    <Fig n="7-4" title="静水圧と動水圧: 地震のときは、水も壁を余分に押す" caption="鉛直で動かない壁に、片側から水が接している(奥行き 1 m あたり)。動水圧はウェスターガードの式。圧力の分布と、合力の矢印は、それぞれ同じ縮尺。">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">水平震度</span>
        <Seg value={kh} options={[[0.1, '0.1'], [0.2, '0.2'], [0.3, '0.3']]} onChange={setKh} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">水面(○)をつかんで上下に動かすと、水深が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 340" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="壁にかかる静水圧と動水圧">
        <rect x={20} y={Y(h)} width={xw - 20} height={ky * h} fill={WATER} fillOpacity={0.08} />
        <line x1={20} y1={Y(h)} x2={xw} y2={Y(h)} stroke={WATER} strokeWidth={1.4} />
        <WaterMark x={40} y={Y(h)} />
        <rect x={xw} y={Y(8.6)} width={26} height={ky * 8.6 + 10} fill="#cfd4dc" stroke={GRAY} />
        <line x1={10} y1={yb} x2={xw} y2={yb} stroke={GRAY} strokeWidth={1.5} />
        {/* 静水圧の三角形 */}
        <path d={`M${xw},${Y(h)}L${xw - kp * w.pBottom},${Y(0)}L${xw},${Y(0)}Z`} fill={WATER} fillOpacity={0.22} stroke={WATER} strokeWidth={1.2} />
        {/* 動水圧の放物線 */}
        <path d={dynPath} fill={NAVY} fillOpacity={0.12} stroke={NAVY} strokeWidth={1.4} strokeDasharray="4 2" />
        <Val how={dPb} x={xw - kp * w.pBottom} y={yb + 16} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={WATER}>
          {tn(w.pBottom, 1)} kPa
        </Val>
        <Val how={dPdb} x={xw - kp * w.pdBottom - 4} y={yb - 6} textAnchor="end" fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          {tn(w.pdBottom, 1)}
        </Val>
        {/* 合力 */}
        <Arrow x1={xw - kF * w.P - 4} y1={Y(w.yP)} x2={xw - 2} y2={Y(w.yP)} color={WATER} w={3} />
        <Val how={dP} x={Math.min(xw - kF * w.P - 8, xw - 40)} y={Y(w.yP) + 4} textAnchor="end" fontSize={12.5} fontWeight={700} fill={WATER} style={halo}>
          <SymT id="s_P">P</SymT> = {tn(w.P, 1)}
        </Val>
        <Arrow x1={xw - kF * w.Pd - 4} y1={Y(w.yPd)} x2={xw - 2} y2={Y(w.yPd)} color={NAVY} w={3} />
        <Val how={dPd} x={Math.min(xw - kF * w.Pd - 8, xw - 40)} y={Y(w.yPd) + (Math.abs(w.yPd - w.yP) * ky < 16 ? -10 : 4)} textAnchor="end" fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_Pd">Pd</SymT> = {tn(w.Pd, 1)}
        </Val>
        {/* 高さの寸法 */}
        <line x1={xw + 40} y1={Y(h)} x2={xw + 40} y2={yb} stroke={C.violet} strokeWidth={1.2} />
        <Val how={dH} x={xw + 34} y={Y(h) - 8} fontSize={12.5} fontWeight={700} fill={C.violet} style={halo}>
          <tspan fontStyle="italic"><SymT id="s_h">h</SymT></tspan> = {tn(h, 2)} m
        </Val>
        <text x={xw + 46} y={Y(w.yP) + 4} fontSize={10.5} fill={WATER}>
          ← <tspan fontStyle="italic"><SymT id="s_h">h</SymT></tspan>/3
        </text>
        <text x={xw + 46} y={Y(w.yPd) + (Math.abs(w.yPd - w.yP) * ky < 14 ? -8 : 4)} fontSize={10.5} fill={NAVY}>
          ← 0.4<tspan fontStyle="italic"><SymT id="s_h">h</SymT></tspan>
        </text>
        <DragX svg={svg} axis="y" hit={{ x: 60, y: Y(h) - 22, w: 200, h: 44 }} onX={(py) => setTo((yb - py) / ky)} onStep={(dd) => setTo(h + dd * 0.25)} label="水深" valueText={`${tn(h, 2)} m`}>
          <Grip x={150} y={Y(h)} color={WATER} r={9} dir="y" />
        </DragX>
        {/* 値 */}
        <Val how={dKh} x={20} y={326} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_kh">kh</SymT> = {kh}
        </Val>
        <Val how={dRatio} x={110} y={326} fontSize={12.5} fontWeight={700} fill={NAVY}>
          <SymT id="s_Pd">Pd</SymT> ÷ <SymT id="s_P">P</SymT> = {tn(w.Pd / w.P, 3)}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>左が水、右の灰色が壁。水色の三角形が静水圧の分布(深さに比例)、紺の点線の放物線が地震のときに加わる動水圧の分布。矢印はそれぞれの合力で、長さは力に比例。</>,
          <>静水圧の合力は底から h/3、動水圧の合力は底から 0.4h の高さに働く。動水圧は、静水圧より上の方に寄った分布になる。</>,
          <>地震の照査では、壁にかかる力は「静水圧 + 動水圧」(と壁自身の慣性力)。動水圧の合力は静水圧の (7/6)kh 倍で、震度 0.2 なら約 23%。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図7-5: 上向きの浸透とボイリング(左の管の水面をつかんで、水頭差を変える) */
export function SeepageFig() {
  const [dh, setDh] = useState(0.5);
  const svg = useRef<SVGSVGElement>(null);
  const s = seepage(dh);
  const k = 100; // 1 m あたりの px
  const yTop = 156; // 砂の上面
  const yBot = yTop + k * SEEP.l;
  const yOver = yTop - 20; // 上の水面(あふれ口)
  const xs0 = 150;
  const xs1 = 262;
  const xt = 86; // 左の管
  const Ypipe = yOver - k * dh;
  const boil = s.i >= s.ic;
  const setTo = (v: number) => setDh(Math.min(1.2, Math.max(0, Math.round(v * 20) / 20)));
  // 右のグラフ: 砂の中の有効応力
  const gx0 = 312;
  const gkx = 14; // 1 kPa あたりの px
  const sAt = (z: number) => Math.max(0, s.gsub * z - GW * s.i * z);
  const dDh = given(`水頭差 Δh = ${tn(dh, 2)} m`, String.raw`\Delta h = ${tn(dh, 2)}\ \text{m}\ \ (\text{つかんで動かした値})`, '左の管の水面と、上の水面(あふれ口)の高さの差。この差で、水が砂の中を下から上へ流れる。');
  const dI: Derivation = { title: `動水勾配 i = ${tn(s.i, 2)}`, lines: [String.raw`i = \frac{\Delta h}{l} = \frac{${tn(dh, 2)}}{${SEEP.l}} = ${tn(s.i, 2)}`], note: '砂の試料の厚さ l = 1 m(与えた値)。1 m 流れるごとに失われる水頭。' };
  const dIc: Derivation = {
    title: `限界動水勾配 ic = ${tn(s.ic, 3)}`,
    lines: [String.raw`\gamma' = \gamma_{sat} - \gamma_w = ${SEEP.gsat} - ${GW} = ${tn(s.gsub, 1)}\ \text{kN/m}^3`, String.raw`i_c = \frac{\gamma'}{\gamma_w} = \frac{${tn(s.gsub, 1)}}{${GW}} = ${tn(s.ic, 3)}`],
    note: 'γsat = 19 kN/m³ は例の値。上向きの浸透が砂の粒を押し上げる力が、水中の砂の重さと等しくなる動水勾配。',
  };
  const dSb: Derivation = {
    title: `砂の底の有効応力 = ${tn(Math.max(0, s.sBottom), 2)} kPa`,
    lines: [String.raw`\sigma' = \gamma' l - \gamma_w\,\Delta h = ${tn(s.gsub, 1)} \times ${SEEP.l} - ${GW} \times ${tn(dh, 2)} = ${tn(s.sBottom, 2)}\ \text{kPa}`],
    note: s.sBottom <= 0 ? '0 以下: 砂の粒どうしが押し合わなくなり、砂が吹き上がる(ボイリング)。' : '水が上向きに流れると、流れが砂を押し上げる分だけ、有効応力が減る(止まった水なら γ\'l = 9.2 kPa)。',
  };
  const dQs: Derivation = {
    title: `浸透流量 q = ${(s.q * 1e5).toFixed(1)}×10⁻⁵ m³/s`,
    lines: [String.raw`q = k\,i\,A = 1 \times 10^{-4} \times ${tn(s.i, 2)} \times ${SEEP.area} = ${(s.q * 1e5).toFixed(1)} \times 10^{-5}\ \text{m}^3\text{/s}`],
    note: 'ダルシーの法則。透水係数 k = 1×10⁻⁴ m/s(砂の例の値)、断面積 A = 1 m²。',
  };
  const dFs: Derivation = {
    title: s.i > 0 ? `ボイリングに対する安全率 = ${tn(s.Fs, 2)}` : '水が流れていない',
    lines: s.i > 0 ? [String.raw`\frac{i_c}{i} = \frac{${tn(s.ic, 3)}}{${tn(s.i, 2)}} = ${tn(s.Fs, 2)}`] : [String.raw`\Delta h = 0:\ \ i = 0`],
    note: '限界動水勾配と、実際の動水勾配の比。基準では、掘削の底などで、これに余裕を持たせる(必要な値は基準で決まる)。',
  };
  return (
    <Fig n="7-5" title="浸透: 下から上へ流れる水は、砂を押し上げて有効応力を減らす" caption={`厚さ ${SEEP.l} m の砂(γsat = ${SEEP.gsat} kN/m³、k = 1×10⁻⁴ m/s、断面積 1 m²。どれも例の値)に、下から水を流す。右のグラフは砂の中の深さごとの有効応力。`}>
      <p className="text-[13px] text-ink-dim">左の管の水面(○)をつかんで上下に動かすと、水頭差が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 354" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="上向きの浸透と、砂の中の有効応力">
        {/* 容器 */}
        <rect x={xs0} y={yOver} width={xs1 - xs0} height={yTop - yOver} fill={WATER} fillOpacity={0.15} />
        <rect x={xs0} y={yTop} width={xs1 - xs0} height={yBot - yTop} fill={boil ? '#f6d3cf' : '#efe2bd'} />
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={xs0 + 8 + ((i * 37) % (xs1 - xs0 - 16))} cy={yTop + 8 + ((i * 53) % (yBot - yTop - 16)) - (boil ? (i % 5) * 4 : 0)} r={2} fill="#b59a5a" />
        ))}
        {boil && (
          <path d={`M${xs0 + 30},${yTop}q8,-18 16,0q8,-18 16,0 M${xs0 + 64},${yTop}q8,-16 16,0q8,-16 16,0`} fill="none" stroke={C.red} strokeWidth={1.6} />
        )}
        <rect x={xs0} y={yBot} width={xs1 - xs0} height={24} fill={WATER} fillOpacity={0.3} />
        <path d={`M${xs0},${yOver - 14}L${xs0},${yBot + 24}L${xs1},${yBot + 24}L${xs1},${yOver}`} fill="none" stroke={GRAY} strokeWidth={2} />
        <line x1={xs1} y1={yOver} x2={xs1 + 18} y2={yOver} stroke={GRAY} strokeWidth={2} />
        <text x={xs1 + 2} y={yOver - 6} fontSize={10.5} fill={C.dim}>
          あふれ口
        </text>
        <line x1={xs0} y1={yOver} x2={xs1} y2={yOver} stroke={WATER} strokeWidth={1.3} />
        <WaterMark x={xs0 + 20} y={yOver} />
        {/* 左の管 */}
        <path d={`M${xt - 8},${Math.min(Ypipe - 12, 24)}L${xt - 8},${yBot + 32}L${xs0},${yBot + 32}M${xt + 8},${Math.min(Ypipe - 12, 24)}L${xt + 8},${yBot + 16}L${xs0},${yBot + 16}`} fill="none" stroke={GRAY} strokeWidth={2} />
        <rect x={xt - 7} y={Ypipe} width={14} height={yBot + 31 - Ypipe} fill={WATER} fillOpacity={0.3} />
        <rect x={xt + 8} y={yBot + 17} width={xs0 - xt - 8} height={14} fill={WATER} fillOpacity={0.3} />
        <line x1={xt - 30} y1={yOver} x2={xs0} y2={yOver} stroke={WATER} strokeDasharray="3 3" strokeOpacity={0.6} />
        {dh > 0 && (
          <g>
            <line x1={xt - 22} y1={Ypipe} x2={xt - 22} y2={yOver} stroke={C.violet} strokeWidth={1.2} />
            <Val how={dDh} x={xt - 26} y={(Ypipe + yOver) / 2 + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={C.violet} style={halo}>
              <SymT id="s_dh">Δh</SymT> = {tn(dh, 2)}
            </Val>
          </g>
        )}
        <DragX svg={svg} axis="y" hit={{ x: xt - 22, y: Ypipe - 22, w: 44, h: 44 }} onX={(py) => setTo((yOver - py) / k)} onStep={(dd) => setTo(dh + dd * 0.05)} label="水頭差" valueText={`${tn(dh, 2)} m`}>
          <Grip x={xt} y={Ypipe} color={WATER} r={9} dir="y" />
        </DragX>
        {/* 流れの向き */}
        {dh > 0 && [0, 1, 2].map((j) => <Arrow key={j} x1={xs0 + 26 + j * 30} y1={yBot - 6} x2={xs0 + 26 + j * 30} y2={yBot - 6 - Math.min(80, 40 * s.i)} color={WATER} w={1.8} />)}
        <text x={(xs0 + xs1) / 2} y={yBot + 46} textAnchor="middle" fontSize={11} fill={C.dim}>
          砂(厚さ <tspan fontStyle="italic"><SymT id="s_lseep">l</SymT></tspan> = {SEEP.l} m)
        </text>
        {/* グラフ */}
        <text x={gx0} y={yOver - 6} fontSize={11.5} fontWeight={700} fill={C.ink}>
          砂の中の有効応力 <SymT id="s_sigE">σ'</SymT>
        </text>
        <line x1={gx0} y1={yTop} x2={gx0 + gkx * 10} y2={yTop} stroke={C.axis} />
        <line x1={gx0} y1={yTop} x2={gx0} y2={yBot} stroke={C.axis} />
        {[0, 5, 10].map((v) => (
          <text key={v} x={gx0 + gkx * v} y={yTop - 4} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={gx0 + gkx * 10 + 8} y={yTop - 4} fontSize={10} fill={C.dim}>
          kPa
        </text>
        <line x1={gx0} y1={yTop} x2={gx0 + gkx * s.gsub} y2={yBot} stroke={GRAY} strokeDasharray="4 3" />
        <path d={`M${gx0},${yTop}L${gx0 + gkx * sAt(SEEP.l)},${yBot}`} stroke={C.orange} strokeWidth={2.5} fill="none" />
        <Val how={dSb} x={gx0 + gkx * sAt(SEEP.l) + 6} y={yBot - 4} fontSize={12} fontWeight={700} fill={boil ? C.red : C.orange} style={halo}>
          {tn(Math.max(0, s.sBottom), 2)}
        </Val>
        <text x={gx0 + gkx * s.gsub} y={yBot + 14} textAnchor="middle" fontSize={10} fill={GRAY}>
          流れなし
        </text>
        {/* 値 */}
        <Val how={dI} x={20} y={324} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <tspan fontStyle="italic"><SymT id="s_igrad">i</SymT></tspan> = {tn(s.i, 2)}
        </Val>
        <Val how={dIc} x={96} y={324} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_ic">ic</SymT> = {tn(s.ic, 3)}
        </Val>
        <Val how={dFs} x={196} y={324} fontSize={12.5} fontWeight={700} fill={boil ? C.red : C.ink}>
          {s.i > 0 ? `安全率 ${tn(s.Fs, 2)}` : '流れなし'}
        </Val>
        <Val how={dQs} x={20} y={346} fontSize={12} fontWeight={700} fill={WATER}>
          <tspan fontStyle="italic"><SymT id="s_qseep">q</SymT></tspan> = {(s.q * 1e5).toFixed(1)}×10⁻⁵ m³/s
        </Val>
      </svg>
      <p className={`mt-1 rounded-lg px-3 py-2 text-[14px] ${boil ? 'bg-rose-50' : 'bg-studio-800'}`}>
        <b>{boil ? 'ボイリング: 動水勾配が限界動水勾配に達し、砂の有効応力が 0。砂が吹き上がる。' : s.Fs < 1.5 ? '有効応力が大きく減っている。限界動水勾配に近い。' : '砂の有効応力は残っている。'}</b>
      </p>
      <HowToRead
        items={[
          <>中央は砂を入れた容器。左の管の水面を上げると、その水頭差で、水が砂の中を下から上へ流れ、上のあふれ口から出ていく。</>,
          <>右のグラフは、砂の中の深さごとの有効応力。灰色の点線は水が流れていないとき、橙の線は流れているとき。上向きの流れは砂を押し上げるので、有効応力が減る。</>,
          <>動水勾配が限界動水勾配(約 0.94)に達すると、有効応力が 0 になり、砂が吹き上がる(ボイリング)。掘削の底や、堰・堤防の下流側の地盤で起きる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図7-6: 堰の底面の揚圧力(上流の水面をつかんで水位を変える) */
export function UpliftFig() {
  const [H1, setH1] = useState(6);
  const [drain, setDrain] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const r = uplift(H1, drain);
  const ref = uplift(H1, false);
  const k = 24; // 1 m あたりの px
  const xh = 120; // 上流の端
  const X = (x: number) => xh + k * x;
  const yb = 236; // 底面
  const Y = (z: number) => yb - k * z;
  const kp = 0.85; // 1 kPa あたりの px(下向きに描く)
  const kU = 0.12; // 1 kN/m あたりの px
  const setTo = (v: number) => setH1(Math.min(8, Math.max(1.5, Math.round(v * 4) / 4)));
  const weir = `M${X(0)},${yb}L${X(0)},${Y(8)}L${X(2)},${Y(8)}L${X(WEIR.B)},${yb}Z`;
  const P = (x: number, u: number) => `${X(x).toFixed(1)},${(yb + kp * u).toFixed(1)}`;
  const diag = `M${X(0)},${yb}L${r.pts.map(([x, u]) => P(x, u)).join('L')}L${X(WEIR.B)},${yb}Z`;
  const refDiag = `M${ref.pts.map(([x, u]) => P(x, u)).join('L')}`;
  const dH1 = given(`上流の水深 H1 = ${tn(H1, 2)} m`, String.raw`H_1 = ${tn(H1, 2)}\ \text{m}\ \ (\text{つかんで動かした値})`, '堰の底面から上流の水面までの高さ。');
  const dH2 = given(`下流の水深 H2 = ${WEIR.H2} m`, String.raw`H_2 = ${WEIR.H2}\ \text{m}\ \ (\text{与えた値})`, '堰の底面から下流の水面までの高さ。');
  const dU1: Derivation = { title: `上流端の揚圧力 u1 = ${tn(r.u1, 1)} kPa`, lines: [String.raw`u_1 = \gamma_w H_1 = ${GW} \times ${tn(H1, 2)} = ${tn(r.u1, 1)}\ \text{kPa}`], note: '上流の端では、上流の水深の静水圧がそのままかかる。' };
  const dU2: Derivation = { title: `下流端の揚圧力 u2 = ${tn(r.u2, 1)} kPa`, lines: [String.raw`u_2 = \gamma_w H_2 = ${GW} \times ${WEIR.H2} = ${tn(r.u2, 1)}\ \text{kPa}`] };
  const dUd: Derivation = {
    title: `排水孔の位置の揚圧力 ud = ${tn(r.ud, 1)} kPa`,
    lines: [String.raw`u_d = u_2 + \alpha\,(u_1 - u_2) = ${tn(r.u2, 1)} + \frac{1}{3} \times (${tn(r.u1, 1)} - ${tn(r.u2, 1)}) = ${tn(r.ud, 1)}\ \text{kPa}`],
    note: '排水孔で水を抜き、水圧の差の 1/3 だけが残るとした(α = 1/3 は例の値。実際は排水の設備と基準の規定で決まる)。',
  };
  const dU: Derivation = {
    title: `揚圧力の合力 U = ${tn(r.U, 1)} kN/m`,
    lines: drain
      ? [String.raw`U = \frac{u_1 + u_d}{2} \times ${WEIR.xd} + \frac{u_d + u_2}{2} \times ${WEIR.B - WEIR.xd}`, String.raw`= \frac{${tn(r.u1, 1)} + ${tn(r.ud, 1)}}{2} \times ${WEIR.xd} + \frac{${tn(r.ud, 1)} + ${tn(r.u2, 1)}}{2} \times ${WEIR.B - WEIR.xd} = ${tn(r.U, 1)}\ \text{kN/m}`]
      : [String.raw`U = \frac{u_1 + u_2}{2}\,B = \frac{${tn(r.u1, 1)} + ${tn(r.u2, 1)}}{2} \times ${WEIR.B} = ${tn(r.U, 1)}\ \text{kN/m}`],
    note: `分布の面積(堰の奥行き 1 m あたり)。${drain ? `排水孔がない場合(${tn(ref.U, 1)} kN/m)の ${tn((r.U / ref.U) * 100, 0)}%。` : ''}`,
  };
  const dX: Derivation = {
    title: `合力の作用位置 x = ${tn(r.x, 2)} m`,
    lines: [String.raw`x = ${tn(r.x, 2)}\ \text{m}\ \ (\text{上流の端から})`],
    note: drain ? '二つの台形の、それぞれの重心の位置を、面積で重みをつけて平均した。' : '台形の重心の位置。上流側に寄っているので、堰を下流側へ回そうとする(転倒)向きにも効く。',
  };
  const dB = given(`底面の幅 B = ${WEIR.B} m`, String.raw`B = ${WEIR.B}\ \text{m}\ \ (\text{与えた値})`, '堰の底面の幅(流れの向き)。');
  return (
    <Fig n="7-6" title="揚圧力: 底面を押し上げる水圧は、排水で下げられる" caption={`堰の底面の幅 ${WEIR.B} m、下流の水深 ${WEIR.H2} m。基礎の地盤は水を通し、底面の水圧は上流端と下流端の間で直線で変わるとした。排水孔の効き方(水圧の差の 1/3 が残る)は例の値。`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">排水孔</span>
        <Seg value={drain} options={[[false, 'なし'], [true, 'あり(上流の端から 2 m)']]} onChange={setDrain} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">上流の水面(○)をつかんで上下に動かすと、上流の水深が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 360" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="堰の底面にかかる揚圧力">
        {/* 水 */}
        <rect x={16} y={Y(H1)} width={xh - 16} height={k * H1} fill={WATER} fillOpacity={0.15} />
        <line x1={16} y1={Y(H1)} x2={xh} y2={Y(H1)} stroke={WATER} strokeWidth={1.4} />
        <WaterMark x={36} y={Y(H1)} />
        <rect x={X(WEIR.B)} y={Y(WEIR.H2)} width={466 - X(WEIR.B)} height={k * WEIR.H2} fill={WATER} fillOpacity={0.15} />
        <line x1={X(WEIR.B) - 4} y1={Y(WEIR.H2)} x2={466} y2={Y(WEIR.H2)} stroke={WATER} strokeWidth={1.4} />
        <WaterMark x={446} y={Y(WEIR.H2)} />
        {/* 堰 */}
        <path d={weir} fill="#d4d8de" stroke={GRAY} strokeWidth={1.5} />
        {drain && <line x1={X(WEIR.xd)} y1={Y(7)} x2={X(WEIR.xd)} y2={yb} stroke={WATER} strokeWidth={2} strokeDasharray="4 3" />}
        {drain && (
          <text x={X(WEIR.xd) + 6} y={Y(6.4)} fontSize={10.5} fill={WATER}>
            排水孔
          </text>
        )}
        <line x1={10} y1={yb} x2={470} y2={yb} stroke="#8a7a5c" strokeWidth={1.2} />
        <rect x={10} y={yb} width={460} height={110} fill="#efe6d6" fillOpacity={0.5} />
        {/* 揚圧力の分布(底面の下に描く。矢印は上向き) */}
        {drain && <path d={refDiag} fill="none" stroke={GRAY} strokeDasharray="4 3" />}
        <path d={diag} fill={WATER} fillOpacity={0.22} stroke={WATER} strokeWidth={1.4} />
        {Array.from({ length: 11 }, (_, i) => i).map((x) => {
          const pts = r.pts;
          let u = 0;
          for (let j = 0; j < pts.length - 1; j++) if (x >= pts[j][0] && x <= pts[j + 1][0]) u = pts[j][1] + ((pts[j + 1][1] - pts[j][1]) * (x - pts[j][0])) / (pts[j + 1][0] - pts[j][0]);
          return u * kp > 10 ? <Arrow key={x} x1={X(x)} y1={yb + kp * u} x2={X(x)} y2={yb + 1} color={WATER} w={1.2} /> : null;
        })}
        <Val how={dU1} x={X(0) - 4} y={yb + kp * r.u1 + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={WATER} style={halo}>
          <SymT id="s_u12">u1</SymT> = {tn(r.u1, 1)}
        </Val>
        <Val how={dU2} x={X(WEIR.B) + 4} y={yb + kp * r.u2 + 12} fontSize={11.5} fontWeight={700} fill={WATER} style={halo}>
          <SymT id="s_u12">u2</SymT> = {tn(r.u2, 1)}
        </Val>
        {drain && (
          <Val how={dUd} x={X(WEIR.xd)} y={yb + kp * r.ud + 16} textAnchor="middle" fontSize={11} fontWeight={700} fill={WATER} style={halo}>
            <SymT id="s_ud">ud</SymT> = {tn(r.ud, 1)}
          </Val>
        )}
        {/* 合力 */}
        <Arrow x1={X(r.x)} y1={yb + 26 + kU * r.U} x2={X(r.x)} y2={yb + 26} color={NAVY} w={3} />
        <Val how={dU} x={X(r.x) + 8} y={yb + 30 + kU * r.U} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_U">U</SymT> = {tn(r.U, 1)} kN/m
        </Val>
        <Val how={dX} x={X(r.x) + 8} y={yb + 46 + kU * r.U} fontSize={11.5} fontWeight={700} fill={C.dim} style={halo}>
          <tspan fontStyle="italic"><SymT id="s_xbase">x</SymT></tspan> = {tn(r.x, 2)} m
        </Val>
        {/* 水位 */}
        <line x1={xh - 10} y1={Y(H1)} x2={xh - 10} y2={yb} stroke={C.violet} strokeWidth={1.2} />
        <Val how={dH1} x={xh - 14} y={Math.max((Y(H1) + yb) / 2 + 4, Y(H1) + 36)} textAnchor="end" fontSize={12} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_H12">H1</SymT> = {tn(H1, 2)}
        </Val>
        <Val how={dH2} x={470} y={Y(WEIR.H2) - 8} textAnchor="end" fontSize={12} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_H12">H2</SymT> = {WEIR.H2}
        </Val>
        <Val how={dB} x={X(WEIR.B / 2) + 30} y={yb - 8} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>
          <tspan fontStyle="italic"><SymT id="s_B">B</SymT></tspan> = {WEIR.B} m
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: 16, y: Y(H1) - 22, w: 80, h: 44 }} onX={(py) => setTo((yb - py) / k)} onStep={(dd) => setTo(H1 + dd * 0.25)} label="上流の水深" valueText={`${tn(H1, 2)} m`}>
          <Grip x={70} y={Y(H1)} color={WATER} r={9} dir="y" />
        </DragX>
      </svg>
      <HowToRead
        items={[
          <>灰色が堰の断面。底面の下の水色が、底面を押し上げる水圧(揚圧力)の分布で、上流端は上流の水深、下流端は下流の水深の静水圧。紺の矢印が合力で、長さは力に比例。</>,
          <>上流の水位が上がると、揚圧力は大きくなり、合力の位置は上流側へ寄る。揚圧力は堰の重さを打ち消すので、滑動・転倒の照査で不利に働く。</>,
          <>排水孔があると(上の切り替え)、その位置で水圧が下がり、合力が小さくなる(灰色の点線が排水孔のない分布)。排水が詰まると効かないので、点検と、詰まった場合の扱いを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

