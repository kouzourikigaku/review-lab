import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { HowToRead } from './figsA21.tsx';
import { GATE, GW, WEIR, WW, XG, YG, beams, piers, stability } from './weir.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const WATER = '#0b6fc2';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t1 = (v: number) => tn(v, 1);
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
  return <defs>{[m('n', NAVY), m('w', WATER), m('g', GRAY), m('v', VIOLET), m('o', ORANGE)]}</defs>;
}

// ======================================================================
/** 図2.3-1: 堰体の安定(上流の水面をつかんで、水深を変える) */
export function StabilityFig() {
  const [h, setH] = useState(5);
  const [drain, setDrain] = useState(true);
  const [quake, setQuake] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const r = stability(h, drain, quake);
  const { H, top, B, gc, mu, lam, kh } = WEIR;
  const k = 30; // 1 m あたり
  const xh = 150; // かかと
  const xt = xh + k * B; // つま先
  const yb = 230;
  const Y = (z: number) => yb - k * z;
  const kf = 0.2; // 1 kN あたり
  const kp = 1.1; // 1 kPa あたり
  const setTo = (v: number) => setH(Math.min(H, Math.max(1.5, Math.round(v * 10) / 10)));
  const xg = xh + k * XG;
  const xb = xt - k * r.xr; // 合力が底面を通る点
  const qb = 300; // 地盤の反力の図の基線
  const kq = 0.6;
  const dH = given(`上流の水深 h = ${tn(h)} m`, String.raw`h = ${tn(h)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, `堰の高さ ${H} m まで。例題は 5 m(水面が天端の高さ)。`);
  const dW: Derivation = { title: `自重 W = ${WW} kN/m`, lines: [String.raw`W = \frac{${top} + ${B}}{2} \times ${H} \times ${gc} = ${WW}\ \mathrm{kN/m}`], note: `天端の幅 ${top} m・底面の幅 ${B} m・高さ ${H} m の台形、コンクリートの単位体積重量 ${gc} kN/m³(例の値)。重心は、かかとから ${tn(XG)} m、底面から ${tn(YG)} m。` };
  const dP: Derivation = { title: `静水圧の合力 P = ${t1(r.P)} kN/m`, lines: [String.raw`P = \frac{1}{2}\gamma_w h^2 = \frac{1}{2} \times ${GW} \times ${tn(h)}^2 = ${t1(r.P)}\ \mathrm{kN/m}`], note: `底面から h/3 = ${tn(r.yP)} m の高さに働く(A1-7 の図7-4)。` };
  const dU: Derivation = {
    title: `揚圧力 U = ${t1(r.U)} kN/m`,
    lines: [String.raw`U = \frac{1}{2}\,\lambda\,\gamma_w h\,B = \frac{1}{2} \times ${lam} \times ${GW} \times ${tn(h)} \times ${B} = ${t1(r.U)}\ \mathrm{kN/m}`],
    note: drain ? `止水・排水で、かかとの揚圧力を静水圧の λ = ${lam} 倍に下げたとした(例の値)。つま先は下流の水深 0 で 0。三角形の分布なので、かかとから B/3 の所に働く。` : '排水がなく、かかとで静水圧がそのまま底面にかかる(λ = 1)。',
  };
  const dHi: Derivation = { title: `自重の慣性力 = ${t1(r.Hi)} kN/m`, lines: [String.raw`k_h W = ${kh} \times ${WW} = ${t1(r.Hi)}\ \mathrm{kN/m}`], note: `重心(底面から ${tn(YG)} m)に働く。水平震度 ${kh} は例の値。` };
  const dPd: Derivation = { title: `動水圧 Pd = ${t1(r.Pd)} kN/m`, lines: [String.raw`P_d = \frac{7}{12} k_h \gamma_w h^2 = \frac{7}{12} \times ${kh} \times ${GW} \times ${tn(h)}^2 = ${t1(r.Pd)}\ \mathrm{kN/m}`], note: '上流の面が鉛直のときのウェスターガードの式(A1-7)。底面から 0.4h に働く。' };
  const dFs: Derivation = {
    title: `滑動の安全率 Fs = ${tn(r.Fs)}`,
    lines: [
      String.raw`F_s = \frac{\mu\,(W - U)}{${quake ? 'P + k_h W + P_d' : 'P'}}`,
      String.raw`= \frac{${mu} \times (${WW} - ${t1(r.U)})}{${quake ? `${t1(r.P)} + ${t1(r.Hi)} + ${t1(r.Pd)}` : t1(r.P)}} = ${tn(r.Fs)}`,
    ],
    note: `底面の摩擦係数 μ = ${mu}(例の値)。揚圧力を入れ忘れると ${tn(r.FsNoU)} になり、実際より安全に見える。必要な安全率は基準・荷重の状態ごとに決まる(例えば常時 1.5・地震時 1.2 のような形)。`,
  };
  const dE: Derivation = {
    title: `合力の位置: 底面の中心から ${tn(Math.abs(r.e))} m ${r.e >= 0 ? '下流' : '上流'}側`,
    lines: [
      String.raw`x = \frac{M_r - M_o}{W - U} = \frac{${t1(r.Mr)} - ${t1(r.Mo)}}{${t1(r.V)}} = ${tn(r.xr)}\ \mathrm{m}\ \ (\text{つま先から})`,
      String.raw`e = \frac{B}{2} - x = ${B / 2} - ${tn(r.xr)} = ${tn(r.e)}\ \mathrm{m},\quad \frac{B}{6} = ${tn(B / 6)}\ \mathrm{m}`,
    ],
    note: `つま先まわりのモーメント。Mr は自重が戻す向き(${WW} × ${tn(B - XG)})、Mo は水圧・揚圧力${quake ? '・慣性力・動水圧' : ''}が倒す向き。|e| ≤ B/6(底面の中央の 3 分の 1)なら、底面の全体が押しつけられ、浮き上がる所がない。`,
  };
  const dq = (toe: boolean): Derivation => ({
    title: `地盤の反力(${toe ? 'つま先' : 'かかと'}) = ${t1(toe ? r.qToe : r.qHeel)} kN/m²`,
    lines: r.inThird
      ? [String.raw`q = \frac{W - U}{B}\left(1 ${toe ? '+' : '-'} \frac{6e}{B}\right) = \frac{${t1(r.V)}}{${B}}\left(1 ${toe ? '+' : '-'} \frac{6 \times ${tn(r.e)}}{${B}}\right) = ${t1(toe ? r.qToe : r.qHeel)}\ \mathrm{kN/m^2}`]
      : [String.raw`\text{合力が中央の 3 分の 1 の外:}\ q = \frac{2(W - U)}{3x} = ${t1(Math.max(r.qToe, r.qHeel))}\ \mathrm{kN/m^2}`],
    note: '底面の反力を直線の分布とした。最大の値を、地盤(岩盤)の許容の支持力と比べる。',
  });
  const face = `M${xh},${Y(H)}L${xh + k * top},${Y(H)}L${xt},${yb}L${xh},${yb}Z`;
  const okFs = r.Fs >= (quake ? 1.2 : 1.5);
  return (
    <Fig n="2.3-1" title="堰の安定: 滑らない・倒れない・地盤を押しすぎない" caption={`堰体の断面の模式図(幅 1 m あたり)。高さ ${H} m・天端 ${top} m・底面 ${B} m、コンクリート ${gc} kN/m³、摩擦係数 ${mu}、下流の水深 0。値は例題と同じ例の値。力の矢印の長さは力に比例(同じ縮尺)。`}>
      <div className="flex flex-wrap items-center gap-x-3 text-[13px]">
        <span className="text-ink-dim">揚圧力</span>
        <Seg value={drain} options={[[true, '排水あり(λ = 0.5)'], [false, '排水なし']]} onChange={setDrain} />
        <span className="text-ink-dim">荷重</span>
        <Seg value={quake} options={[[false, '常時'], [true, `地震時(kh = ${kh})`]]} onChange={setQuake} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">上流の水面の ▲▼ をつかんで上下に動かすと、水深が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 370" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="堰の安定">
        <Markers id="a23" />
        {/* 地盤 */}
        <rect x={10} y={yb} width={460} height={8} fill="#e7e0d4" />
        {/* 水 */}
        <rect x={20} y={Y(h)} width={xh - 20} height={k * h} fill={WATER} fillOpacity={0.15} />
        <line x1={20} y1={Y(h)} x2={xh} y2={Y(h)} stroke={WATER} strokeWidth={1.6} />
        {/* 静水圧の分布 */}
        <path d={`M${xh},${Y(h)}L${xh},${yb}L${xh - kp * GW * h},${yb}Z`} fill={WATER} fillOpacity={0.25} stroke={WATER} />
        {/* 堰体 */}
        <path d={face} fill="#e2e8f0" stroke={GRAY} strokeWidth={1.4} />
        {/* 揚圧力の分布 */}
        <path d={`M${xh},${yb + 8}L${xh},${yb + 8 + kp * r.u0}L${xt},${yb + 8}Z`} fill={WATER} fillOpacity={0.2} stroke={WATER} />
        <line x1={xh + (k * B) / 3} y1={yb + 8 + kf * r.U} x2={xh + (k * B) / 3} y2={yb + 8} stroke={WATER} strokeWidth={3} markerEnd="url(#a23w)" />
        <Val how={dU} x={xh + (k * B) / 3 + 8} y={yb + 26} fontSize={11.5} fontWeight={700} fill={WATER} style={halo}>
          <I id="s_U">U</I> = {t1(r.U)}
        </Val>
        {/* 自重 */}
        <line x1={xg} y1={Y(YG) - kf * WW} x2={xg} y2={Y(YG)} stroke={NAVY} strokeWidth={3} markerEnd="url(#a23n)" />
        <circle cx={xg} cy={Y(YG)} r={3} fill={NAVY} />
        <Val how={dW} x={xg + 6} y={Y(YG) - kf * WW + 12} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_W">W</I> = {WW}
        </Val>
        {/* 静水圧の合力 */}
        <line x1={xh - kf * r.P} y1={Y(r.yP)} x2={xh} y2={Y(r.yP)} stroke={WATER} strokeWidth={3} markerEnd="url(#a23w)" />
        <Val how={dP} x={xh - 6} y={Y(r.yP) - 8} textAnchor="end" fontSize={11.5} fontWeight={700} fill={WATER} style={halo}>
          <I id="s_P">P</I> = {t1(r.P)}
        </Val>
        {quake && (
          <>
            <line x1={xg} y1={Y(YG)} x2={xg + kf * r.Hi} y2={Y(YG)} stroke={ORANGE} strokeWidth={3} markerEnd="url(#a23o)" />
            <Val how={dHi} x={xg + kf * r.Hi + 4} y={Y(YG) + 4} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
              <Is id="s_kh" m="k" s="h" />
              <I id="s_W">W</I> = {t1(r.Hi)}
            </Val>
            <line x1={xh - kf * r.Pd - 2} y1={Y(r.yPd)} x2={xh} y2={Y(r.yPd)} stroke={ORANGE} strokeWidth={3} markerEnd="url(#a23o)" />
            <Val how={dPd} x={xh - 6} y={Y(r.yPd) + 16} textAnchor="end" fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
              <Is id="s_Pd" m="P" s="d" />= {t1(r.Pd)}
            </Val>
          </>
        )}
        {/* 中央の 3 分の 1 と合力 */}
        <line x1={xh + (k * B) / 3} y1={yb} x2={xh + (2 * k * B) / 3} y2={yb} stroke={VIOLET} strokeWidth={5} strokeOpacity={0.5} />
        <line x1={xb - kf * r.Hsum} y1={yb - kf * r.V} x2={xb} y2={yb} stroke={VIOLET} strokeWidth={2.4} strokeDasharray="5 3" markerEnd="url(#a23v)" />
        <circle cx={xb} cy={yb} r={4.5} fill={r.inThird ? VIOLET : C.red} />
        <Val how={dE} x={Math.min(Math.max(xb, 250), 400)} y={yb - 8 - kf * r.V} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={r.inThird ? VIOLET : C.red} style={halo}>
          合力 <I id="s_ecc">e</I> = {tn(r.e)} m {r.inThird ? '(中央の 1/3)' : '(外)'}
        </Val>
        {/* 地盤の反力 */}
        <path d={`M${xh},${qb}L${xh},${qb + kq * r.qHeel}L${xt},${qb + kq * r.qToe}L${xt},${qb}Z`} fill={ORANGE} fillOpacity={0.2} stroke={ORANGE} />
        <text x={xh + (k * B) / 2} y={qb - 4} textAnchor="middle" fontSize={10} fill={ORANGE}>
          地盤の反力
        </text>
        <Val how={dq(false)} x={xh - 4} y={qb + Math.max(kq * r.qHeel, 8)} textAnchor="end" fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          {t1(r.qHeel)} kN/m²
        </Val>
        <Val how={dq(true)} x={xt + 4} y={qb + Math.max(kq * r.qToe, 8)} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          {t1(r.qToe)} kN/m²
        </Val>
        <text x={xh - 2} y={yb + 20} textAnchor="end" fontSize={10} fill={C.dim}>
          かかと
        </text>
        <text x={xt + 2} y={yb + 20} fontSize={10} fill={C.dim}>
          つま先
        </text>
        {/* 水深をつかむ */}
        <DragX svg={svg} axis="y" hit={{ x: 26, y: Y(h) - 22, w: 44, h: 44 }} onX={(py) => setTo((yb - py) / k)} onStep={(dd) => setTo(h + dd * 0.1)} label="上流の水深" valueText={`${tn(h)} m`}>
          <Grip x={48} y={Y(h)} color={WATER} r={9} dir="y" />
        </DragX>
        <Val how={dH} x={24} y={Y(h) - 14} fontSize={12} fontWeight={700} fill={WATER} style={halo}>
          <I id="s_h">h</I> = {tn(h)} m
        </Val>
      </svg>
      <div className={`mt-1 rounded-lg px-3 py-2 text-[14px] leading-relaxed ${okFs && r.inThird ? 'bg-studio-800' : 'bg-rose-50'}`}>
        <p>
          滑動: <SymB id="s_Fs">
            F<sub>s</sub>
          </SymB>{' '}
          = <ValB how={dFs}>{tn(r.Fs)}</ValB>(揚圧力を入れ忘れると {tn(r.FsNoU)})
        </p>
        <p>転倒: 合力は底面の{r.inThird ? '中央の 3 分の 1 の中(浮き上がりなし)' : '中央の 3 分の 1 の外(かかとが浮く)'}</p>
      </div>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`F_s = \frac{\mu\,(W - U)}{${quake ? 'P + k_h W + P_d' : 'P'}} = ${tn(r.Fs)}`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>青は水の力(上流の静水圧 P と、底面を押し上げる揚圧力 U)、紺は自重 W、橙は地震時の慣性力と動水圧。紫の破線が、それらの合力。</>,
          <>滑動: 底面の摩擦の抵抗 μ(W − U)が、横の力の何倍あるか。揚圧力は、自重を打ち消して摩擦を減らす。</>,
          <>転倒: 合力が底面を通る点(紫の ●)が、中央の 3 分の 1(太い紫の線)の中にあれば、底面の全体が地盤を押す。下の橙が地盤の反力の分布。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.3-2: ゲートの主桁の配置(水面をつかんで水深を変える) */
export function GateFig() {
  const [h, setH] = useState(5);
  const [n, setN] = useState(3);
  const [equal, setEqual] = useState(true);
  const svg = useRef<SVGSVGElement>(null);
  const g = beams(h, n, equal);
  const k = 40;
  const xs = 200; // 扉体(スキンプレート)
  const ysill = 300;
  const Y = (z: number) => ysill - k * z;
  const yw = Y(h); // 水面
  const kp = 1.4;
  const setTo = (v: number) => setH(Math.min(6, Math.max(3, Math.round(v * 10) / 10)));
  const dH = given(`水深 h = ${tn(h)} m`, String.raw`h = ${tn(h)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, 'ゲートの敷居(底)から上流の水面までの高さ。ゲートの高さは 6 m とした。');
  const dP: Derivation = { title: `ゲートの水圧の合力 = ${t1(g.P)} kN`, lines: [String.raw`P = \frac{1}{2}\gamma_w h^2\,b = \frac{1}{2} \times ${GW} \times ${tn(h)}^2 \times ${GATE.b} = ${t1(g.P)}\ \mathrm{kN}`], note: `ゲートの幅 b = ${GATE.b} m(例の値)。主桁 ${n} 本で受け持つ。` };
  const maxK = g.load.indexOf(g.max);
  return (
    <Fig n="2.3-2" title="ゲート: 水圧は深いほど大きいので、主桁は下ほど密に並べる" caption={`ゲートの扉体の側面の模式図。扉体の表の板(スキンプレート)が水圧を受け、横に渡した主桁が、両側の戸当り(門柱)へ伝える。幅 ${GATE.b} m・高さ 6 m は例の値。`}>
      <div className="flex flex-wrap items-center gap-x-3 text-[13px]">
        <span className="text-ink-dim">主桁</span>
        <Seg value={n} options={[[2, '2 本'], [3, '3 本'], [4, '4 本']]} onChange={setN} />
        <span className="text-ink-dim">並べ方</span>
        <Seg value={equal} options={[[true, '荷重が等しくなる位置'], [false, '等間隔']]} onChange={setEqual} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">水面の ▲▼ をつかんで上下に動かすと、水深が変わる(主桁の位置は、その水深で決め直す)。</p>
      <svg ref={svg} viewBox="0 40 480 290" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="ゲートの主桁の配置">
        <Markers id="a23g" />
        <rect x={20} y={yw} width={xs - 20} height={ysill - yw} fill={WATER} fillOpacity={0.12} />
        <line x1={20} y1={yw} x2={xs} y2={yw} stroke={WATER} strokeWidth={1.6} />
        <path d={`M${xs},${yw}L${xs},${ysill}L${xs - kp * GW * h},${ysill}Z`} fill={WATER} fillOpacity={0.22} stroke={WATER} />
        {/* 受け持つ範囲 */}
        {g.bnd.slice(1, -1).map((b, i) => (
          <line key={i} x1={xs - kp * GW * h - 10} y1={yw + k * b} x2={xs + 30} y2={yw + k * b} stroke={GRAY} strokeDasharray="3 3" />
        ))}
        {/* 扉体 */}
        <rect x={xs} y={Y(6)} width={6} height={k * 6} fill={NAVY} />
        <rect x={10} y={ysill} width={460} height={8} fill="#e7e0d4" />
        <text x={xs + 4} y={Y(6) - 6} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          扉体
        </text>
        {/* 主桁と荷重 */}
        {g.pos.map((p, i) => {
          const y = yw + k * p;
          const L = g.load[i];
          const dL: Derivation = {
            title: `主桁 ${i + 1} の荷重 = ${t1(L)} kN`,
            lines: [String.raw`\frac{1}{2}\gamma_w\,(y_2^2 - y_1^2)\,b = \frac{1}{2} \times ${GW} \times (${tn(g.bnd[i + 1])}^2 - ${tn(g.bnd[i])}^2) \times ${GATE.b}`, String.raw`= ${t1(L)}\ \mathrm{kN}`],
            note: `主桁 ${i + 1} が受け持つのは、水面から ${tn(g.bnd[i])} 〜 ${tn(g.bnd[i + 1])} m の範囲(点線の間)の水圧。${equal ? '三角形の分布の面積を等しく分ける境目で区切り、主桁はその範囲の水圧の合力の位置に置いた。' : '主桁を等間隔に置き、隣の主桁との中点で区切った。'}`,
          };
          const dY: Derivation = equal
            ? { title: `主桁 ${i + 1} の深さ = ${tn(p)} m`, lines: [String.raw`y_k = \frac{2h}{3\sqrt{n}}\left\{k^{3/2} - (k - 1)^{3/2}\right\} = \frac{2 \times ${tn(h)}}{3\sqrt{${n}}}\left\{${i + 1}^{3/2} - ${i}^{3/2}\right\} = ${tn(p)}\ \mathrm{m}`], note: '三角形の分布を n 等分した帯の、水圧の合力の位置(水面からの深さ)。' }
            : { title: `主桁 ${i + 1} の深さ = ${tn(p)} m`, lines: [String.raw`y_k = \frac{(k - 0.5)\,h}{n} = \frac{${i + 0.5} \times ${tn(h)}}{${n}} = ${tn(p)}\ \mathrm{m}`], note: '等間隔に並べた。' };
          return (
            <g key={i}>
              <rect x={xs + 6} y={y - 7} width={22} height={14} fill={i === maxK && !equal ? C.red : GRAY} />
              <line x1={xs + 118} y1={y} x2={xs + 118 + 0.12 * L} y2={y} stroke={NAVY} strokeWidth={3} markerEnd="url(#a23gn)" />
              <Val how={dL} x={xs + 124 + 0.12 * L} y={y + 4} fontSize={11} fontWeight={700} fill={i === maxK && !equal ? C.red : NAVY} style={halo}>
                {t1(L)} kN
              </Val>
              <Val how={dY} x={xs + 34} y={y + 4} fontSize={10.5} fontWeight={700} fill={GRAY} style={halo}>
                <I id="s_yk">y</I>
                <tspan fontSize="0.72em" dy={3}>
                  <SymT id="s_yk">{String(i + 1)}</SymT>
                </tspan>
                <tspan dy={-3}> = {tn(p)} m</tspan>
              </Val>
            </g>
          );
        })}
        <DragX svg={svg} axis="y" hit={{ x: 40, y: yw - 22, w: 44, h: 44 }} onX={(py) => setTo((ysill - py) / k)} onStep={(dd) => setTo(h + dd * 0.1)} label="水深" valueText={`${tn(h)} m`}>
          <Grip x={62} y={yw} color={WATER} r={9} dir="y" />
        </DragX>
        <Val how={dH} x={88} y={yw - 8} fontSize={12} fontWeight={700} fill={WATER} style={halo}>
          <I id="s_h">h</I> = {tn(h)} m
        </Val>
        <Val how={dP} x={470} y={ysill + 26} textAnchor="end" fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          合計 <I id="s_P">P</I> = {t1(g.P)} kN
        </Val>
        <text x={20} y={ysill + 26} fontSize={10.5} fill={C.dim}>
          ← 上流(水)
        </text>
      </svg>
      <HowToRead
        items={[
          <>左の青い三角形が水圧の分布(深さに比例)。点線が、それぞれの主桁が受け持つ範囲の境目。右の紺の矢印が、主桁 1 本が受け持つ荷重(長さは荷重に比例)。</>,
          <>「荷重が等しくなる位置」では、三角形の面積を等しく分けるので、主桁は下ほど密になり、どの主桁も同じ荷重を受ける。同じ断面の主桁を並べられる。</>,
          <>「等間隔」では、いちばん下の主桁(赤)に荷重が集まる。計算書で、主桁の位置と、それぞれの受け持つ荷重の対応を確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.3-3: ゲートの荷重は、戸当りから門柱へ(水面をつかんで水深を変える) */
export function PierFig() {
  const [h, setH] = useState(5);
  const [both, setBoth] = useState(true);
  const svg = useRef<SVGSVGElement>(null);
  const r = piers(h, both);
  const k = 32;
  const ysill = 280;
  const Y = (z: number) => ysill - k * z;
  const pw = 30;
  const gx = [40, 40 + pw + GATE.b * 30, 40 + 2 * (pw + GATE.b * 30)];
  const setTo = (v: number) => setH(Math.min(6, Math.max(1, Math.round(v * 10) / 10)));
  const dH = given(`水深 h = ${tn(h)} m`, String.raw`h = ${tn(h)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '図2.3-2 と同じ。');
  const dR: Derivation = { title: `片側の戸当りへの反力 = ${t1(r.R)} kN`, lines: [String.raw`\frac{P}{2} = \frac{1}{2} \times \frac{1}{2}\gamma_w h^2 b = \frac{1}{2} \times ${t1(r.P)} = ${t1(r.R)}\ \mathrm{kN}`], note: `1 門のゲートの水圧の合力 P(幅 ${GATE.b} m)を、左右の戸当りが半分ずつ受ける。` };
  const kf = 0.08;
  return (
    <Fig n="2.3-3" title="ゲートの荷重の伝わり方: 扉体 → 戸当り → 門柱 → 基礎" caption={`2 門のゲートと 3 本の門柱を、下流から見た模式図。ゲートの幅 ${GATE.b} m(例の値)。門柱自身にかかる水圧と、操作台・開閉装置の重さは省いた。`}>
      <div className="flex flex-wrap items-center gap-x-3 text-[13px]">
        <span className="text-ink-dim">ゲート</span>
        <Seg value={both} options={[[true, '2 門とも閉'], [false, '右の 1 門を開']]} onChange={setBoth} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">水面の ▲▼ をつかんで上下に動かすと、水深が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 330" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="ゲートから門柱への荷重">
        <Markers id="a23p" />
        <rect x={10} y={ysill} width={460} height={10} fill="#e7e0d4" />
        {/* 操作台 */}
        <rect x={gx[0]} y={Y(7.2)} width={gx[2] + pw - gx[0]} height={12} fill="#cbd5e1" stroke={GRAY} />
        <text x={(gx[0] + gx[2] + pw) / 2} y={Y(7.2) - 4} textAnchor="middle" fontSize={10} fill={C.dim}>
          操作台(開閉装置)
        </text>
        {[0, 1].map((i) => {
          const x = gx[i] + pw;
          const w = gx[i + 1] - x;
          const closed = i === 0 || both;
          return (
            <g key={i}>
              {closed ? (
                <>
                  <rect x={x} y={Y(h)} width={w} height={k * h} fill={WATER} fillOpacity={0.15} />
                  <rect x={x + 2} y={Y(6)} width={w - 4} height={k * 6} fill="none" stroke={NAVY} strokeWidth={2} />
                  <text x={x + w / 2} y={Y(6) + 16} textAnchor="middle" fontSize={10.5} fill={NAVY}>
                    ゲート(閉)
                  </text>
                </>
              ) : (
                <>
                  <rect x={x + 2} y={Y(7)} width={w - 4} height={k * 0.8} fill="none" stroke={NAVY} strokeWidth={2} strokeDasharray="4 3" />
                  <text x={x + w / 2} y={Y(3)} textAnchor="middle" fontSize={10.5} fill={C.dim}>
                    開(水が流れる)
                  </text>
                </>
              )}
            </g>
          );
        })}
        {gx.map((x, i) => {
          const Rp = r.Rp[i];
          const dRp: Derivation = {
            title: `門柱 ${i + 1} が受ける力 = ${t1(Rp)} kN`,
            lines: [i === 1 ? String.raw`\frac{P}{2} + \frac{P}{2} = ${t1(r.R)} + ${both ? t1(r.R) : '0'} = ${t1(Rp)}\ \mathrm{kN}` : String.raw`\frac{P}{2} = ${t1(Rp)}\ \mathrm{kN}`],
            note: i === 1 ? '中の門柱は、左右のゲートの反力を受ける。片方を開けると半分になる。' : '端の門柱は、片側のゲートの反力だけを受ける。',
          };
          const dM: Derivation = {
            title: `門柱 ${i + 1} の基部の曲げ = ${t1(r.M[i])} kN·m`,
            lines: [String.raw`M = R \times \frac{h}{3} = ${t1(Rp)} \times ${tn(r.arm)} = ${t1(r.M[i])}\ \mathrm{kN\cdot m}`],
            note: '水圧は三角形の分布なので、合力は敷居から h/3 の高さに働く。門柱は、上流から下流の向きに、片持ちの柱として曲げられる(操作台が上でつながっていれば、分担が変わる)。',
          };
          return (
            <g key={i}>
              <rect x={x} y={Y(7.2)} width={pw} height={k * 7.2} fill="#e2e8f0" stroke={GRAY} />
              {Rp > 0 && <circle cx={x + pw / 2} cy={Y(r.arm)} r={4 + kf * Rp * 0.06} fill={NAVY} fillOpacity={0.85} />}
              <Val how={dRp} x={x + pw / 2} y={Y(-0.6) + 6} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={NAVY}>
                {t1(Rp)} kN
              </Val>
              <Val how={dM} x={x + pw / 2} y={Y(-1.1) + 6} textAnchor="middle" fontSize={11} fontWeight={700} fill={ORANGE}>
                <I id="s_M">M</I> = {t1(r.M[i])}
              </Val>
              <text x={x + pw / 2} y={Y(7.2) + 26} textAnchor="middle" fontSize={10} fill={C.dim}>
                柱{i + 1}
              </text>
            </g>
          );
        })}
        <Val how={dR} x={gx[0] + pw + 8} y={Y(r.arm) - 8} fontSize={11} fontWeight={700} fill={NAVY} style={halo}>
          片側 <I id="s_P">P</I>/2 = {t1(r.R)} kN
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: 150, y: Y(h) - 22, w: 44, h: 44 }} onX={(py) => setTo((ysill - py) / k)} onStep={(dd) => setTo(h + dd * 0.1)} label="水深" valueText={`${tn(h)} m`}>
          <Grip x={172} y={Y(h)} color={WATER} r={9} dir="y" />
        </DragX>
        <Val how={dH} x={148} y={Y(h) + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={WATER} style={halo}>
          <I id="s_h">h</I> = {tn(h)} m
        </Val>
      </svg>
      <HowToRead
        items={[
          <>ゲートの扉体が受けた水圧は、主桁で左右の戸当りへ、半分ずつ伝わる。● が、門柱が受ける力の位置(敷居から h/3)。下の紺の数値が門柱の受ける力、橙が門柱の基部の曲げ。</>,
          <>中の門柱(柱 2)は、左右のゲートの反力を受けるので、端の門柱の 2 倍。片方のゲートを開けた状態では、左右の力が釣り合わない。</>,
          <>門柱は上流から下流の向きに曲げられ、その力は基礎・基礎の岩盤へ伝わる。ゲートの計算書の反力と、門柱の計算書の作用力が一致しているかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}
