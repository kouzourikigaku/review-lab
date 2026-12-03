import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { CRANE, EQUIP, MACH, anchor, craneAbsMax, craneAt, isolation, transmissibility } from './nonstruct.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t1 = (v: number) => v.toFixed(1);
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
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
  return <defs>{[m('n', NAVY), m('g', GRAY), m('v', VIOLET), m('t', C.tens)]}</defs>;
}

// ======================================================================
/** 図3.6-1: 機器のアンカーボルト(水平の地震力の矢印の先をつかむ) */
export function AnchorFig() {
  const [KH, setKH] = useState(1.0);
  const svg = useRef<SVGSVGElement>(null);
  const r = anchor(KH);
  const { W, h, l, nSide, n } = EQUIP;
  const km = 100; // px/m
  const kf = 2; // px/kN
  const yf = 210;
  const xL = 150;
  const xR = xL + km * l;
  const xc = (xL + xR) / 2;
  const yg = yf - km * h;
  const top = yf - km * 1.4;
  const tip = xc + 8 + kf * r.Q;
  const setTo = (v: number) => setKH(Math.min(2, Math.max(0.1, Math.round(v * 20) / 20)));
  const xR0 = r.uplift ? xR : xc + km * r.e; // 鉛直の反力の位置
  const dKH = given(`設計用水平震度 KH = ${tn(KH)}`, String.raw`K_H = ${tn(KH)}\ \ (\text{つかんで動かした値})`, '機器の重さに掛けて、地震の水平の力にする係数。設置する階・機器の種類・重要度で決める(屋上や上の階ほど大きい)。');
  const dW = given(`機器の重さ W = ${W} kN`, String.raw`W = ${W}\ \mathrm{kN},\quad h = ${h}\ \mathrm{m},\quad l = ${l}\ \mathrm{m}`, `重心の高さ h、アンカーボルトの間隔 l(片側 ${nSide} 本、全部で ${n} 本)。例題と同じ例の値。鉛直の震度は無視した。`);
  const dQ: Derivation = { title: `水平の地震力 = ${t1(r.Q)} kN`, lines: [String.raw`K_H\,W = ${tn(KH)} \times ${W} = ${t1(r.Q)}\ \mathrm{kN}`], note: '重心に働く。床のボルトが同じ大きさの水平の反力(せん断)で受け止める。' };
  const dMo: Derivation = { title: `転倒モーメント Mo = ${t1(r.Mo)} kN·m`, lines: [String.raw`M_o = K_H\,W\,h = ${tn(KH)} \times ${W} \times ${h} = ${t1(r.Mo)}\ \mathrm{kN\cdot m}`], note: '倒れる側の端(右の端)のまわりのモーメント。' };
  const dMr: Derivation = { title: `抵抗モーメント Mr = ${t1(r.Mr)} kN·m`, lines: [String.raw`M_r = \frac{W\,l}{2} = \frac{${W} \times ${l}}{2} = ${t1(r.Mr)}\ \mathrm{kN\cdot m}`], note: '自重が、倒れる側の端のまわりに、元に戻そうとするモーメント。' };
  const dT: Derivation = {
    title: `片側の引抜き T = ${t1(r.T)} kN`,
    lines: [String.raw`T = \frac{M_o - M_r}{l} = \frac{${t1(r.Mo)} - ${t1(r.Mr)}}{${l}} = ${t1(r.T)}\ \mathrm{kN}`, String.raw`T_b = \frac{T}{${nSide}} = ${t1(r.Tb)}\ \mathrm{kN}\ \ (\text{1 本})`],
    note: r.uplift ? '転倒モーメントが抵抗モーメントより大きく、ボルトがないと機器は倒れる。' : '転倒モーメントが抵抗モーメント以下なので、引抜きは生じない(T = 0)。',
  };
  const dR: Derivation = r.uplift
    ? { title: `倒れる側の押す力 R = ${t1(r.R)} kN`, lines: [String.raw`R = W + T = ${W} + ${t1(r.T)} = ${t1(r.R)}\ \mathrm{kN}`], note: '右の端に集まる床の反力(押す力)。' }
    : { title: `床の押す力 R = ${W} kN`, lines: [String.raw`R = W = ${W}\ \mathrm{kN},\quad e = \frac{M_o}{W} = \frac{${t1(r.Mo)}}{${W}} = ${tn(r.e)}\ \mathrm{m}`], note: `床の反力の合力は、中心から e だけ右へずれる。e が l/2 = ${l / 2} m を超えると浮き上がる。` };
  const dQb: Derivation = { title: `ボルト 1 本のせん断 = ${t1(r.Qb)} kN`, lines: [String.raw`Q_b = \frac{K_H\,W}{n} = \frac{${t1(r.Q)}}{${n}} = ${t1(r.Qb)}\ \mathrm{kN}`], note: '水平の力を、全部のボルトで等しく受け持つとした。引抜きとせん断が同時に働くボルトは、組み合わせて確かめる。' };
  return (
    <Fig n="3.6-1" title="機器のアンカーボルト: 重心が高く、ボルトの間隔が狭いほど、引き抜かれやすい" caption={`床に置いた機器の側面(例題と同じ例: W = ${W} kN、h = ${h} m、l = ${l} m)。矢印の長さは力に比例(紺が地震力と重さ、灰が床とボルトの反力)。`}>
      <p className="text-[13px] text-ink-dim">右向きの地震力の矢印の先の ○ をつかんで左右に動かすと、設計用水平震度が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 300" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="機器のアンカーボルトの引抜き">
        <Markers id="a36a" />
        <rect x={20} y={yf} width={300} height={8} fill="#e7e0d4" pointerEvents="none" />
        <rect x={xL} y={top} width={xR - xL} height={yf - top} fill="#f1f5f9" stroke={GRAY} strokeWidth={2} pointerEvents="none" />
        {/* ボルト */}
        {[xL + 6, xR - 6].map((x) => (
          <line key={x} x1={x} y1={yf - 10} x2={x} y2={yf + 22} stroke={GRAY} strokeWidth={3} pointerEvents="none" />
        ))}
        {/* 重心 */}
        <circle cx={xc} cy={yg} r={5} fill="#fff" stroke={NAVY} strokeWidth={2} pointerEvents="none" />
        {/* 寸法 */}
        <line x1={xL - 22} y1={yf} x2={xL - 22} y2={yg} stroke={VIOLET} markerStart="url(#a36av)" markerEnd="url(#a36av)" pointerEvents="none" />
        <line x1={xL} y1={top - 14} x2={xR} y2={top - 14} stroke={VIOLET} markerStart="url(#a36av)" markerEnd="url(#a36av)" pointerEvents="none" />
        <Val how={dW} x={xc} y={top - 20} textAnchor="middle" fontSize={11} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_lanc">l</I> = {l} m、<I id="s_hcg">h</I> = {h} m
        </Val>
        <text x={xL - 28} y={(yf + yg) / 2 + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_hcg">h</I>
        </text>
        {/* 重さ */}
        <line x1={xc} y1={yg + 6} x2={xc} y2={yg + 6 + kf * W} stroke={NAVY} strokeWidth={3} markerEnd="url(#a36an)" pointerEvents="none" />
        <Val how={dW} x={xc - 8} y={yg + 6 + kf * W} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_Wmach">W</I> = {W}
        </Val>
        {/* 地震力 */}
        <line x1={xc + 8} y1={yg} x2={tip} y2={yg} stroke={NAVY} strokeWidth={3} markerEnd="url(#a36an)" pointerEvents="none" />
        <Val how={dQ} x={xc + 12} y={yg - 26} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_KH" m="K" s="H" />
          <I id="s_Wmach">W</I> = {t1(r.Q)}
        </Val>
        <DragX svg={svg} hit={{ x: tip - 22, y: yg - 22, w: 44, h: 44 }} onX={(px) => setTo((px - xc - 8) / (kf * W))} onStep={(d) => setTo(KH + d * 0.05)} label="設計用水平震度" valueText={tn(KH)}>
          <Grip x={tip} y={yg} color={VIOLET} r={9} />
        </DragX>
        {/* 反力 */}
        {r.uplift && (
          <>
            <line x1={xL + 6} y1={yf + 12} x2={xL + 6} y2={yf + 12 + kf * r.T} stroke={C.tens} strokeWidth={3} markerEnd="url(#a36at)" pointerEvents="none" />
            <Val how={dT} x={xL} y={yf + 30} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.tens} style={halo}>
              <I id="s_Tanc">T</I> = {t1(r.T)}
            </Val>
          </>
        )}
        <line x1={xR0} y1={yf + 12 + kf * r.R} x2={xR0} y2={yf + 12} stroke={GRAY} strokeWidth={3} markerEnd="url(#a36ag)" pointerEvents="none" />
        <Val how={dR} x={xR0 + 8} y={yf + 30} fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          <I id="s_Req">R</I> = {t1(r.R)}
        </Val>
        <line x1={xL - 4} y1={yf - 6} x2={xL - 4 - kf * r.Q} y2={yf - 6} stroke={GRAY} strokeWidth={3} markerEnd="url(#a36ag)" pointerEvents="none" />
        {/* 数値 */}
        <Val how={dKH} x={340} y={64} fontSize={12} fontWeight={700} fill={VIOLET}>
          <Is id="s_KH" m="K" s="H" />= {tn(KH)}
        </Val>
        <Val how={dMo} x={340} y={88} fontSize={11.5} fontWeight={700} fill={C.ink}>
          <Is id="s_Moeq" m="M" s="o" />= {t1(r.Mo)} kN·m
        </Val>
        <Val how={dMr} x={340} y={110} fontSize={11.5} fontWeight={700} fill={C.ink}>
          <Is id="s_Mreq" m="M" s="r" />= {t1(r.Mr)} kN·m
        </Val>
        <Val how={dT} x={340} y={134} fontSize={11.5} fontWeight={700} fill={r.uplift ? C.tens : C.ink}>
          1 本の引抜き <Is id="s_Tbolt" m="T" s="b" />= {t1(r.Tb)}
        </Val>
        <Val how={dQb} x={340} y={156} fontSize={11.5} fontWeight={700} fill={C.ink}>
          1 本のせん断 <Is id="s_Qbolt" m="Q" s="b" />= {t1(r.Qb)}
        </Val>
        <text x={340} y={180} fontSize={11} fontWeight={700} fill={r.uplift ? C.red : C.dim}>
          {r.uplift ? 'ボルトがないと倒れる' : '浮き上がらない'}
        </text>
        <text x={340} y={198} fontSize={10.5} fill={C.dim}>
          (境目 KH = {tn(r.KHtip)})
        </text>
      </svg>
      <HowToRead
        items={[
          <>灰の箱が機器、白い丸が重心。紺の矢印が重さと地震力、灰の矢印が床とボルトの反力(左下の下向きがボルトの引抜き、右下の上向きが床の押す力、左の横向きがボルトのせん断)。単位は kN。</>,
          <>地震力が大きくなると、床の押す力が右へ寄り、右の端を越えると左が浮き上がる。そこから先はボルトの引抜きが受け持つ。境目は KH = l/(2h)。</>,
          <>計算書で、設計用水平震度が設置する階(屋上・上の階は大きい)に合っているか、ボルトの引抜き・せん断と、ボルトを埋める床・基礎のコンクリートの耐力が確かめられているかを見る。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.6-2: 防振(伝達率の曲線の点を左右につかむ) */
export function IsoFig() {
  const [r0, setR] = useState(1.2);
  const svg = useRef<SVGSVGElement>(null);
  const fn = MACH.f / r0;
  const r = isolation(fn);
  const x0 = 60;
  const y0 = 240;
  const kx = 76; // px / r
  const ky = 45; // px / TR
  const YMAX = 4.4;
  const X = (v: number) => x0 + kx * v;
  const Y = (v: number) => y0 - ky * Math.min(YMAX, v);
  const setTo = (v: number) => setR(Math.min(5, Math.max(0.4, Math.round(v * 20) / 20)));
  const pts = Array.from({ length: 200 }, (_, k) => 0.02 + (4.98 * k) / 199)
    .map((v, k) => `${k ? 'L' : 'M'}${X(v).toFixed(1)},${Y(transmissibility(v)).toFixed(1)}`)
    .join('');
  const px = X(r.r);
  const py = Y(r.TR);
  const dF = given(`機械の振動数 f = ${MACH.f} Hz`, String.raw`f = ${MACH.f}\ \mathrm{Hz}\ (1{,}500\ \mathrm{rpm}),\quad h = ${MACH.h}`, '回転する機械の回転数から決まる、加振の振動数と、防振架台の減衰定数(例の値)。');
  const dFn: Derivation = { title: `防振架台の固有振動数 fn = ${t1(fn)} Hz`, lines: [String.raw`f_n = \frac{f}{r} = \frac{${MACH.f}}{${tn(r.r)}} = ${t1(fn)}\ \mathrm{Hz}`], note: '点をつかんで振動数比 r を動かした値から求めた。ばねを柔らかくするほど fn は小さく、r は大きい。' };
  const dTR: Derivation = {
    title: `伝達率 TR = ${tn(r.TR)}`,
    lines: [String.raw`T_R = \frac{\sqrt{1 + (2 h r)^2}}{\sqrt{(1 - r^2)^2 + (2 h r)^2}}`, String.raw`= \frac{\sqrt{1 + (2 \times ${MACH.h} \times ${tn(r.r)})^2}}{\sqrt{(1 - ${tn(r.r)}^2)^2 + (2 \times ${MACH.h} \times ${tn(r.r)})^2}} = ${tn(r.TR)}`],
    note: r.ok ? '1 未満。機械の振動のうち、床に伝わるのはこの割合だけ。' : r.r > 0.7 ? '1 を超える。共振に近く、防振架台がかえって振動を大きくする。' : '1 に近い。ばねが硬すぎて、振動はほぼそのまま床に伝わる。',
  };
  const dDst: Derivation = { title: `ばねの静的なたわみ = ${t1(r.dst)} mm`, lines: [String.raw`\delta_{st} = \frac{g}{(2\pi f_n)^2} = \frac{9.81}{(2\pi \times ${t1(fn)})^2} = ${t1(r.dst)}\ \mathrm{mm}`], note: '機械の重さで、防振ばねが縮む量。fn が小さい(防振がよく効く)ほど大きく、配管の接続部などで追従が要る。' };
  const dLine = given('r = √2 の線', String.raw`r = \sqrt{2}\ \Rightarrow\ T_R = 1`, 'これより右で伝達率が 1 を下回り、防振が効く。');
  return (
    <Fig n="3.6-2" title="防振: ばねが柔らかく、機械の振動数が固有振動数の √2 倍を超えて初めて、振動が減る" caption={`回転する機械(${MACH.f} Hz)を、防振架台(減衰定数 ${MACH.h})に載せた例。縦軸は ${YMAX} で切った(共振の付近はもっと大きい)。`}>
      <p className="text-[13px] text-ink-dim">曲線の上の ○ をつかんで左右に動かすと、防振架台の固有振動数(ばねの硬さ)が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 290" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="防振の伝達率">
        <rect x={X(Math.SQRT2)} y={Y(YMAX)} width={X(5) - X(Math.SQRT2)} height={y0 - Y(YMAX)} fill="#dcfce7" opacity={0.6} pointerEvents="none" />
        <line x1={x0} y1={y0} x2={X(5)} y2={y0} stroke={GRAY} pointerEvents="none" />
        <line x1={x0} y1={y0} x2={x0} y2={Y(YMAX)} stroke={GRAY} pointerEvents="none" />
        <line x1={x0} y1={Y(1)} x2={X(5)} y2={Y(1)} stroke={GRAY} strokeDasharray="3 3" pointerEvents="none" />
        <line x1={X(Math.SQRT2)} y1={Y(YMAX)} x2={X(Math.SQRT2)} y2={y0} stroke={C.red} strokeDasharray="5 3" pointerEvents="none" />
        <Val how={dLine} x={X(Math.SQRT2) + 4} y={Y(YMAX) + 14} fontSize={11} fontWeight={700} fill={C.red} style={halo}>
          <I id="s_rfreq">r</I> = √2
        </Val>
        {[1, 2, 3, 4, 5].map((v) => (
          <text key={v} x={X(v)} y={y0 + 14} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        {[1, 2, 3, 4].map((v) => (
          <text key={v} x={x0 - 6} y={Y(v) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={X(5)} y={y0 + 30} textAnchor="end" fontSize={11} fontWeight={700} fill={C.ink}>
          振動数比 <I id="s_rfreq">r</I> = <I id="s_fop">f</I> / <Is id="s_fnat" m="f" s="n" />
        </text>
        <text x={x0 - 6} y={Y(YMAX) - 8} fontSize={11} fontWeight={700} fill={C.ink}>
          伝達率 <Is id="s_TR" m="T" s="R" />
        </text>
        <text x={X(1)} y={Y(YMAX) + 14} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={C.red}>
          共振
        </text>
        <path d={pts} fill="none" stroke={NAVY} strokeWidth={2} pointerEvents="none" />
        <DragX svg={svg} hit={{ x: px - 22, y: py - 22, w: 44, h: 44 }} onX={(v) => setTo((v - x0) / kx)} onStep={(d) => setTo(r0 + d * 0.05)} label="振動数比" valueText={tn(r.r)}>
          <Grip x={px} y={py} color={VIOLET} r={9} />
        </DragX>
        <Val how={dTR} x={px > 380 ? px - 6 : px + 6} y={py - 26} textAnchor={px > 380 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={r.ok ? NAVY : C.red} style={halo}>
          <Is id="s_TR" m="T" s="R" />= {tn(r.TR)}
        </Val>
        {/* 数値 */}
        <Val how={dF} x={20} y={292} fontSize={11.5} fontWeight={700} fill={C.dim}>
          <I id="s_fop">f</I> = {MACH.f} Hz
        </Val>
        <Val how={dFn} x={120} y={292} fontSize={11.5} fontWeight={700} fill={VIOLET}>
          <Is id="s_fnat" m="f" s="n" />= {t1(fn)} Hz
        </Val>
        <Val how={dDst} x={250} y={292} fontSize={11.5} fontWeight={700} fill={C.ink}>
          ばねのたわみ {t1(r.dst)} mm
        </Val>
      </svg>
      <HowToRead
        items={[
          <>横軸が、機械の振動数 f と防振架台の固有振動数 fn の比 r。縦軸が、機械の振動のうち床に伝わる割合(伝達率)。緑が防振の効く範囲(r &gt; √2)。</>,
          <>r が 1 の近く(共振)では、防振架台がかえって振動を何倍にも大きくする。機械を起動・停止するとき、回転数が上がる途中で共振を通ることにも注意する。</>,
          <>設計図書で、防振架台の固有振動数と機械の回転数、ばねのたわみに追従する配管の接続(フレキシブル継手)を確かめる。床の固有振動数と機械の振動数が近い場合は、床の振動の検討も見る。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.6-3: クレーンの走行梁(クレーンをつかんで左右に動かす) */
export function CraneRunFig() {
  const [xc, setXc] = useState(2.5); // 2 つの車輪の中点の位置(m)
  const svg = useRef<SVGSVGElement>(null);
  const { L, a, P, imp } = CRANE;
  const x1 = xc - a / 2;
  const r = craneAt(x1);
  const abs = craneAbsMax();
  const x0 = 60;
  const kx = 360 / L;
  const yb = 120;
  const kf = 0.4; // px/kN
  const ym = 200; // 曲げの図の基準
  const kmm = 0.22; // px/(kN·m)
  const X = (s: number) => x0 + kx * s;
  const setTo = (v: number) => setXc(Math.min(L, Math.max(0, Math.round(v * 10) / 10)));
  const Pd = P * imp;
  const wheels = [x1, x1 + a];
  const mPath = Array.from({ length: 161 }, (_, k) => (L * k) / 160)
    .map((s, k) => `${k ? 'L' : 'M'}${X(s).toFixed(1)},${(ym + kmm * r.M(s)).toFixed(1)}`)
    .join('');
  const dP = given(`車輪荷重 Pd = ${t1(Pd)} kN`, String.raw`P_d = ${imp}\,P = ${imp} \times ${P} = ${t1(Pd)}\ \mathrm{kN}`, `P は静的な最大の車輪荷重、${imp} は走行の衝撃の割り増し(例の値。クレーンの種類と使い方で決める)。車輪の間隔 a = ${a} m、走行梁のスパン L = ${L} m。`);
  const dR = (k: 0 | 1): Derivation => {
    const on = r.loads;
    const sumMs = on.map((w) => `${t1(w.P)} \\times ${tn(w.s)}`).join(' + ') || '0';
    return k === 1
      ? { title: `右の支点の反力 RB = ${t1(r.RB)} kN`, lines: [String.raw`R_B = \frac{\sum P_d\,x}{L} = \frac{${sumMs}}{${L}} = ${t1(r.RB)}\ \mathrm{kN}`], note: '左の支点のまわりのモーメントのつり合いから(x は左の支点からの車輪の位置)。梁に載っている車輪だけを入れる。' }
      : { title: `左の支点の反力 RA = ${t1(r.RA)} kN`, lines: [String.raw`R_A = \sum P_d - R_B = ${t1(on.length * Pd)} - ${t1(r.RB)} = ${t1(r.RA)}\ \mathrm{kN}`], note: '鉛直のつり合いから。' };
  };
  const dMax: Derivation = {
    title: `いまの曲げの最大 = ${t1(r.Mmax)} kN·m`,
    lines: r.under.length ? r.under.map((u) => String.raw`M(${tn(u.s)}) = ${t1(u.M)}\ \mathrm{kN\cdot m}`) : [String.raw`M = 0`],
    note: '集中荷重だけが載る単純梁の曲げの最大は、どれかの車輪の真下に出る。',
  };
  const dAbs: Derivation = {
    title: `曲げの絶対最大 = ${t1(abs.M)} kN·m`,
    lines: [String.raw`\max M = \frac{P_d\,(L - a/2)^2}{2L} = \frac{${t1(Pd)} \times (${L} - ${a}/2)^2}{2 \times ${L}} = ${t1(abs.M)}\ \mathrm{kN\cdot m}`],
    note: `2 つの車輪の合力と、一方の車輪の中点を、梁の中央に置いたとき(車輪の中点 ${tn(abs.x + a / 2)} m)。1 つの車輪だけを中央に置いた Pd L/4 = ${t1((Pd * L) / 4)} より大きい。`,
  };
  return (
    <Fig n="3.6-3" title="クレーンの走行梁: 車輪の位置で曲げの最大が変わる。最も厳しい位置は、梁の中央ではない" caption={`走行梁(単純梁、スパン ${L} m)を、車輪 2 つ(間隔 ${a} m)のクレーンが走る例。荷重・衝撃の割り増しは例の値。横の力(横行・走行のブレーキ)は省いた。`}>
      <p className="text-[13px] text-ink-dim">クレーンの ○ をつかんで左右に動かすと、車輪の位置が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 290" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="クレーンの位置と走行梁の曲げ">
        <Markers id="a36c" />
        {/* 走行梁と支点 */}
        <rect x={X(0)} y={yb} width={kx * L} height={10} fill="#cbd5e1" stroke={GRAY} pointerEvents="none" />
        {[0, L].map((s) => (
          <path key={s} d={`M${X(s)},${yb + 10}L${X(s) - 8},${yb + 22}L${X(s) + 8},${yb + 22}Z`} fill="#fff" stroke={GRAY} pointerEvents="none" />
        ))}
        {/* クレーン */}
        <rect x={X(wheels[0]) - 10} y={46} width={kx * a + 20} height={12} fill={NAVY} fillOpacity={0.2} stroke={NAVY} pointerEvents="none" />
        {wheels.map((s, k) => {
          const on = s >= 0 && s <= L;
          return (
            <g key={k} opacity={on ? 1 : 0.35}>
              <circle cx={X(s)} cy={yb - 6} r={6} fill="#fff" stroke={NAVY} strokeWidth={2} pointerEvents="none" />
              {on && <line x1={X(s)} y1={yb - 14 - kf * Pd} x2={X(s)} y2={yb - 14} stroke={NAVY} strokeWidth={3} markerEnd="url(#a36cn)" pointerEvents="none" />}
            </g>
          );
        })}
        {r.loads.length > 0 && (
          <Val how={dP} x={X(r.loads[r.loads.length - 1].s) + 8} y={yb - 30} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
            <Is id="s_Pwheel" m="P" s="d" />= {t1(Pd)}
          </Val>
        )}
        <DragX svg={svg} hit={{ x: X(xc) - 22, y: 30, w: 44, h: 44 }} onX={(px) => setTo((px - x0) / kx)} onStep={(d) => setTo(xc + d * 0.1)} label="クレーンの位置" valueText={`${tn(xc, 1)} m`}>
          <Grip x={X(xc)} y={52} color={VIOLET} r={9} />
        </DragX>
        {/* 反力 */}
        {([0, 1] as const).map((k) => {
          const R = k ? r.RB : r.RA;
          const x = X(k ? L : 0);
          return (
            <g key={k}>
              {R > 0.5 && <line x1={x} y1={yb + 26 + kf * R} x2={x} y2={yb + 26} stroke={GRAY} strokeWidth={3} markerEnd="url(#a36cg)" pointerEvents="none" />}
              <Val how={dR(k)} x={k ? x + 6 : x - 6} y={yb + 44} textAnchor={k ? 'start' : 'end'} fontSize={11} fontWeight={700} fill={GRAY} style={halo}>
                <Is id="s_R" m="R" s={k ? 'B' : 'A'} />= {t1(R)}
              </Val>
            </g>
          );
        })}
        {/* 曲げの図 */}
        <line x1={X(0)} y1={ym} x2={X(L)} y2={ym} stroke={GRAY} pointerEvents="none" />
        <path d={`${mPath}Z`} fill={ORANGE} fillOpacity={0.3} stroke={ORANGE} strokeWidth={1.5} pointerEvents="none" />
        <line x1={X(0)} y1={ym + kmm * abs.M} x2={X(L)} y2={ym + kmm * abs.M} stroke={C.red} strokeDasharray="5 3" pointerEvents="none" />
        <Val how={dAbs} x={X(L)} y={ym + kmm * abs.M + 16} textAnchor="end" fontSize={11} fontWeight={700} fill={C.red} style={halo}>
          絶対最大 {t1(abs.M)} kN·m
        </Val>
        <Val how={dMax} x={X(0)} y={ym + kmm * abs.M + 16} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          いまの最大 {t1(r.Mmax)} kN·m
        </Val>
        <text x={X(0)} y={ym - 6} fontSize={10.5} fill={C.dim}>
          走行梁の曲げ
        </text>
      </svg>
      <HowToRead
        items={[
          <>上がクレーンの車輪(紺の矢印が車輪荷重)と走行梁、灰の矢印が支点の反力。下の橙が、いまの位置での走行梁の曲げ。赤の点線が、クレーンをどこに置いても超えない最大(絶対最大)。</>,
          <>車輪が 2 つあると、片方の車輪を梁の中央より少しずらした位置で曲げが最大になる。1 つの車輪を中央に置いただけの計算では、小さく見積もる。</>,
          <>計算書で、車輪荷重(吊り荷・トロリーの位置で最大になる側)、衝撃の割り増し、横の力・走行の方向の力、疲労(繰り返しの回数、<a href="#A1-4" className="underline">A1-4</a>)が、走行梁と柱に入っているかを見る。</>,
        ]}
      />
    </Fig>
  );
}
