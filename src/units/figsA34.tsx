import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { BRACE, DEPTH_RATIO, PORTAL, baseFix, bMin, braceJoint, depthRange } from './kinds.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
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
  return <defs>{[m('n', NAVY), m('g', GRAY), m('v', VIOLET)]}</defs>;
}

// ======================================================================
/** 図3.4-1: 梁せいの目安(右の柱をつかんでスパンを変える) */
export function SpanFig() {
  const [L, setL] = useState(8);
  const svg = useRef<SVGSVGElement>(null);
  const r = depthRange(L);
  const x0 = 50;
  const kx = 360 / 16; // px/m
  const kz = 1.5 * kx; // 縦は 1.5 倍に誇張
  const xR = x0 + kx * L;
  const setTo = (v: number) => setL(Math.min(16, Math.max(4, Math.round(v * 2) / 2)));
  const dL = given(`スパン L = ${tn(L, 1)} m`, String.raw`L = ${tn(L, 1)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '柱の中心の間の距離。');
  const row = (kind: 'S' | 'RC', yTop: number, color: string, name: string) => {
    const [lo, hi] = r[kind];
    const [a, b] = DEPTH_RATIO[kind];
    const how: Derivation = {
      title: `${name}の梁せいの目安 ${t0(lo)}〜${t0(hi)} mm`,
      lines: [String.raw`D = \frac{L}{${a}} \sim \frac{L}{${b}} = \frac{${t0(L * 1000)}}{${a}} \sim \frac{${t0(L * 1000)}}{${b}}`, String.raw`= ${t0(lo)} \sim ${t0(hi)}\ \mathrm{mm}`],
      note: `${name}の大梁の、スパンに対する梁せいの目安(L/${a}〜L/${b})。荷重・たわみの制限・設備の貫通で変わる。合否の基準ではない。`,
    };
    return (
      <g>
        <rect x={x0 - 8} y={yTop - 6} width={16} height={Math.max(50, (kz * hi) / 1000 + 14)} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <rect x={xR - 8} y={yTop - 6} width={16} height={Math.max(50, (kz * hi) / 1000 + 14)} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <rect x={x0} y={yTop} width={kx * L} height={(kz * hi) / 1000} fill={color} fillOpacity={0.25} stroke={color} strokeDasharray="3 2" />
        <rect x={x0} y={yTop} width={kx * L} height={(kz * lo) / 1000} fill={color} fillOpacity={0.6} />
        <text x={x0 + 4} y={yTop - 10} fontSize={11.5} fontWeight={700} fill={C.ink}>
          {name}
        </text>
        <Val how={how} x={x0 + kx * L / 2} y={yTop + (kz * hi) / 1000 + 16} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={color} style={halo}>
          <I id="s_Dbeam">D</I> = {t0(lo)}〜{t0(hi)} mm
        </Val>
      </g>
    );
  };
  return (
    <Fig n="3.4-1" title="梁せいの目安: 同じスパンでも、RC 造の梁は S 造よりずっと深い" caption="大梁の側面。梁せいは、縦を 1.5 倍に誇張して描いた(淡い色が目安の上限、濃い色が下限)。目安は合否の基準ではなく、計算書の断面が妥当かを見当づけるためのもの。">
      <p className="text-[13px] text-ink-dim">右の柱の下の ○ をつかんで左右に動かすと、スパンが変わる。</p>
      <svg ref={svg} viewBox="0 20 480 240" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="スパンと梁せいの目安">
        <Markers id="a34s" />
        {row('S', 50, NAVY, 'S 造')}
        {row('RC', 130, '#78716c', 'RC 造')}
        <line x1={x0} y1={234} x2={xR} y2={234} stroke={VIOLET} markerStart="url(#a34sv)" markerEnd="url(#a34sv)" pointerEvents="none" />
        <Val how={dL} x={xR - 26} y={226} textAnchor="end" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_Lspan">L</I> = {tn(L, 1)} m
        </Val>
        <DragX svg={svg} hit={{ x: xR - 22, y: 212, w: 44, h: 44 }} onX={(px) => setTo((px - x0) / kx)} onStep={(d) => setTo(L + d * 0.5)} label="スパン" valueText={`${tn(L, 1)} m`}>
          <Grip x={xR} y={234} color={VIOLET} r={9} />
        </DragX>
      </svg>
      <HowToRead
        items={[
          <>上が S 造、下が RC 造の大梁。濃い色が梁せいの目安の下限(S 造 L/20、RC 造 L/12)、淡い色が上限(L/15、L/10)。</>,
          <>RC 造は材料が重く、ひび割れとクリープでたわみが増えるので、深い梁が要る。S 造は強度が高く軽いが、たわみと横座屈で梁せいが決まることが多い。</>,
          <>計算書の梁せいが目安から大きく外れていれば、荷重・スパン・たわみ・横座屈の照査を重点的に確かめるきっかけにする。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.4-2: 柱脚の固定度(柱の曲げモーメント図の柱脚の端をつかむ) */
export function BaseFig() {
  const [beta, setBeta] = useState(0.5);
  const svg = useRef<SVGSVGElement>(null);
  const r = baseFix(beta);
  const { P, h } = PORTAL;
  // 骨組
  const yg = 250;
  const yt = 100;
  const xa = 60;
  const xb = 180;
  const sway = 6 * r.drift; // 変形(誇張)
  const kf = 0.6; // 力の矢印 px/kN
  // 曲げモーメント図
  const xm = 340;
  const km = 0.6; // px/(kN·m)
  const setTo = (v: number) => setBeta(Math.min(1, Math.max(0, Math.round(v * 20) / 20)));
  const xBase = xm - km * r.Mb;
  const dP = given(`水平力 P = ${P} kN`, String.raw`P = ${P}\ \mathrm{kN},\quad h = ${h}\ \mathrm{m}`, '骨組の頭に働く水平の力(地震力の代わり)と、柱の高さ(例の値)。梁は十分に硬いとした。');
  const dV: Derivation = { title: `柱 1 本のせん断 V = ${t0(r.V)} kN`, lines: [String.raw`V = \frac{P}{2} = \frac{${P}}{2} = ${t0(r.V)}\ \mathrm{kN}`], note: '同じ柱が 2 本なので、水平力を半分ずつ受け持つ。柱脚の水平の反力も同じ大きさ。' };
  const dBeta = given(`柱脚の固定度 β = ${tn(beta)}`, String.raw`\beta = ${tn(beta)}\ \ (\text{つかんで動かした値。0 = ピン、1 = 固定})`, 'β は、柱脚の回転ばねの硬さ kθ を、柱の曲げにくさ EI/h とくらべた値 kθ/(kθ + EI/h)。');
  const dMb: Derivation = { title: `柱脚の曲げ Mb = ${t0(r.Mb)} kN·m`, lines: [String.raw`M_b = \frac{\beta\,V h}{2} = \frac{${tn(beta)} \times ${t0(r.V)} \times ${h}}{2} = ${t0(r.Mb)}\ \mathrm{kN\cdot m}`], note: 'たわみ角法で、柱頭の回転を 0(梁が硬い)、柱脚に回転ばねとして求めた。' };
  const dMt: Derivation = { title: `柱頭の曲げ Mt = ${t0(r.Mt)} kN·m`, lines: [String.raw`M_t = \left(1 - \frac{\beta}{2}\right) V h = \left(1 - \frac{${tn(beta)}}{2}\right) \times ${t0(r.V)} \times ${h} = ${t0(r.Mt)}\ \mathrm{kN\cdot m}`], note: '柱頭と柱脚の曲げの和は、いつも V h(柱のせん断のつり合い)。柱脚が曲げを受け持たないほど、柱頭と梁の端の曲げが大きくなる。' };
  const dDrift: Derivation = { title: `頭の水平変位は固定のときの ${tn(r.drift)} 倍`, lines: [String.raw`\frac{\delta}{\delta_0} = 4 - 3\beta = 4 - 3 \times ${tn(beta)} = ${tn(r.drift)}`], note: 'δ0 は柱脚が固定のときの変位。柱 1 本の水平の剛性は、固定で 12EI/h³、ピンで 3EI/h³(4 分の 1)。その間は 12EI/h³ ÷ (4 − 3β)。' };
  const baseIcon = (x: number) =>
    beta >= 0.95 ? (
      <g pointerEvents="none">
        <rect x={x - 16} y={yg} width={32} height={8} fill={GRAY} />
      </g>
    ) : beta <= 0.05 ? (
      <g pointerEvents="none">
        <path d={`M${x},${yg}L${x - 10},${yg + 12}L${x + 10},${yg + 12}Z`} fill="#fff" stroke={GRAY} strokeWidth={1.5} />
      </g>
    ) : (
      <g pointerEvents="none">
        <path d={`M${x},${yg}L${x - 10},${yg + 12}L${x + 10},${yg + 12}Z`} fill="#fff" stroke={GRAY} strokeWidth={1.5} />
        <path d={`M${x + 12},${yg - 4}a8,8 0 1,1 -4,-6`} fill="none" stroke={GRAY} strokeWidth={1.5} />
      </g>
    );
  return (
    <Fig n="3.4-2" title="柱脚の固定度: 柱脚が曲げを受け持たないほど、柱頭が大きく曲がり、骨組がたわむ" caption={`門形の骨組(梁は十分に硬い)に水平力 P = ${P} kN、柱の高さ ${h} m(例の値)。左の変形は誇張。右は左の柱の曲げモーメント図(引張側に描く)。矢印の長さは力に比例。`}>
      <p className="text-[13px] text-ink-dim">右の曲げモーメント図の、柱脚の端の ○ をつかんで左右に動かすと、柱脚の固定度が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 280" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="柱脚の固定度と柱の曲げ">
        <Markers id="a34b" />
        <rect x={20} y={yg + 12} width={200} height={6} fill="#e7e0d4" pointerEvents="none" />
        {/* もとの形 */}
        <path d={`M${xa},${yg}L${xa},${yt}L${xb},${yt}L${xb},${yg}`} fill="none" stroke={GRAY} strokeDasharray="2 3" strokeWidth={1} pointerEvents="none" />
        {/* 変形した形(柱は曲線で) */}
        {[xa, xb].map((x) => (
          <path key={x} d={`M${x},${yg}C${x + sway * (1 - beta) * 0.6},${yg - 50} ${x + sway},${yt + 50} ${x + sway},${yt}`} fill="none" stroke={NAVY} strokeWidth={3} pointerEvents="none" />
        ))}
        <line x1={xa + sway} y1={yt} x2={xb + sway} y2={yt} stroke={NAVY} strokeWidth={6} pointerEvents="none" />
        {baseIcon(xa)}
        {baseIcon(xb)}
        {/* 水平力と反力 */}
        <line x1={xa + sway - 8 - kf * P} y1={yt} x2={xa + sway - 8} y2={yt} stroke={NAVY} strokeWidth={3} markerEnd="url(#a34bn)" />
        <Val how={dP} x={xa + sway - 8 - kf * P} y={yt - 10} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_Phor">P</I> = {P} kN
        </Val>
        {[xa, xb].map((x, i) => (
          <g key={i}>
            <line x1={x - 4} y1={yg - 8} x2={x - 4 - kf * r.V} y2={yg - 8} stroke={GRAY} strokeWidth={2.5} markerEnd="url(#a34bg)" />
            <Val how={dV} x={x - 6 - kf * r.V} y={yg - 16} fontSize={10.5} fontWeight={700} fill={GRAY} style={halo}>
              <I id="s_V">V</I> = {t0(r.V)}
            </Val>
          </g>
        ))}
        <text x={120} y={yg + 34} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>
          柱脚: {r.cls}
        </text>
        {/* 曲げモーメント図 */}
        <line x1={xm} y1={yt} x2={xm} y2={yg} stroke={GRAY} strokeWidth={2} pointerEvents="none" />
        <path d={`M${xm},${yt}L${xm + km * r.Mt},${yt}L${xBase},${yg}L${xm},${yg}Z`} fill={ORANGE} fillOpacity={0.35} stroke={ORANGE} strokeWidth={1.5} pointerEvents="none" />
        <text x={xm} y={yt - 26} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.dim}>
          左の柱の曲げ
        </text>
        <Val how={dMt} x={xm + km * r.Mt + 4} y={yt - 6} textAnchor={xm + km * r.Mt > 420 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          柱頭 <Is id="s_Mtop" m="M" s="t" />= {t0(r.Mt)}
        </Val>
        <DragX svg={svg} hit={{ x: xBase - 22, y: yg - 22, w: 44, h: 44 }} onX={(px) => setTo((2 * (xm - px)) / (km * r.Vh))} onStep={(d) => setTo(beta + d * 0.05)} label="柱脚の固定度" valueText={tn(beta)}>
          <Grip x={xBase} y={yg} color={VIOLET} r={9} />
        </DragX>
        <Val how={dMb} x={xm + 28} y={yg + 6} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          柱脚 <Is id="s_Mbase" m="M" s="b" />= {t0(r.Mb)}
        </Val>
        <Val how={dBeta} x={250} y={yg + 34} fontSize={12} fontWeight={700} fill={VIOLET}>
          固定度 <I id="s_betaFix">β</I> = {tn(beta)}
        </Val>
        <Val how={dDrift} x={250} y={yg + 54} fontSize={12} fontWeight={700} fill={r.drift > 2 ? C.red : C.ink}>
          たわみ: 固定の {tn(r.drift)} 倍
        </Val>
      </svg>
      <HowToRead
        items={[
          <>左が骨組(紺が変形した形、点線がもとの形)。紺の矢印が水平力、灰の矢印が柱脚の水平の反力。柱脚の記号は、▭ が固定、△ がピン、△ に回転の印が半固定。</>,
          <>右の橙が左の柱の曲げモーメント。柱頭と柱脚の曲げの和はいつも V h で、柱脚が曲げを受け持たないほど、柱頭(と梁の端)の曲げが大きくなり、骨組は大きくたわむ。</>,
          <>計算書の柱脚の仮定(固定・ピン・半固定のばね)が、柱脚の詳細(ベースプレート・アンカーボルト・根巻き・埋込み)で実現できているかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.4-3: 筋かいの保有耐力接合(平鋼の下の縁をつかんで幅を変える) */
export function BraceFig() {
  const [b, setB] = useState(50);
  const svg = useRef<SVGSVGElement>(null);
  const r = braceJoint(b);
  const { t, d0, F, Fu, alpha } = BRACE;
  const yc = 150;
  const kb = 1.0; // px/mm(板の幅)
  const x1 = 70;
  const x2 = 420;
  const xh = 120; // 孔
  const xa = 300; // 軸部の断面
  const top = yc - (kb * b) / 2;
  const bot = yc + (kb * b) / 2;
  const setTo = (v: number) => setB(Math.min(100, Math.max(40, Math.round(v))));
  const bm = bMin();
  const db = given(`板の幅 b = ${b} mm`, String.raw`b = ${b}\ \mathrm{mm}\ \ (\text{つかんで動かした値}),\quad t = ${t}\ \mathrm{mm},\quad d_0 = ${d0}\ \mathrm{mm}`, `平鋼の筋かい(板厚 ${t} mm)を、ボルト 1 本の孔(径 ${d0} mm)で留める例。`);
  const dNy: Derivation = { title: `軸部の降伏耐力 Ny = ${tn(r.Ny, 1)} kN`, lines: [String.raw`N_y = A\,F = ${b} \times ${t} \times ${F} = ${tn(r.Ny, 1)}\ \mathrm{kN}`], note: `F = ${F} N/mm²(400 N/mm² 級の鋼の基準強度の例)。筋かいが伸びて粘る(エネルギーを吸収する)のは、軸部が降伏するとき。` };
  const dNu: Derivation = { title: `孔の位置の破断耐力 Nu = ${tn(r.Nu, 1)} kN`, lines: [String.raw`N_u = A_n\,F_u = (b - d_0)\,t\,F_u = (${b} - ${d0}) \times ${t} \times ${Fu} = ${tn(r.Nu, 1)}\ \mathrm{kN}`], note: `Fu = ${Fu} N/mm²(引張強さの下限の例)。孔で断面が欠けた所が、ちぎれるときの力。` };
  const dNeed: Derivation = { title: `必要な接合部の耐力 αNy = ${tn(r.need, 1)} kN`, lines: [String.raw`\alpha\,N_y = ${alpha} \times ${tn(r.Ny, 1)} = ${tn(r.need, 1)}\ \mathrm{kN}`], note: `α = ${alpha} は、材料の強度のばらつき(実際の降伏点は基準強度より高い)を見込む割り増しの例の値。値は鋼の種類と部位で決まる(原典での確認はまだ)。` };
  const dRatio: Derivation = {
    title: `Nu / αNy = ${tn(r.ratio)}`,
    lines: [String.raw`\frac{N_u}{\alpha\,N_y} = \frac{${tn(r.Nu, 1)}}{${tn(r.need, 1)}} = ${tn(r.ratio)}`, String.raw`b \ge \frac{d_0}{1 - \alpha F / F_u} = \frac{${d0}}{1 - ${alpha} \times ${F} / ${Fu}} = ${tn(bm, 1)}\ \mathrm{mm}`],
    note: r.ok ? '1 以上。軸部が先に降伏して伸び、粘り強く効く。' : '1 を下回る。軸部が降伏する前に、孔の位置でちぎれる(粘りのない壊れ方)。板の幅を広げるか、孔を減らす・継手の形を変える。',
  };
  return (
    <Fig n="3.4-3" title="保有耐力接合: 接合部が先に壊れると、筋かいは粘らない" caption={`平鋼の筋かいの端(平面)。板厚 ${t} mm、孔の径 ${d0} mm、F = ${F}・Fu = ${Fu} N/mm²、α = ${alpha}(例の値)。板の幅は実寸の比で描いた。ボルト自身の破断・はしあきの破断の確かめは省いた。`}>
      <p className="text-[13px] text-ink-dim">板の下の縁の ○ をつかんで上下に動かすと、板の幅が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 250" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="筋かいの板の幅と接合部の耐力">
        <Markers id="a34j" />
        {/* ガセットプレート */}
        <path d={`M20,${yc - 70}L${xh + 40},${yc - 70}L${xh + 40},${yc + 70}L20,${yc + 70}Z`} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <text x={26} y={yc - 56} fontSize={10.5} fill={C.dim}>
          ガセット
        </text>
        {/* 筋かいの板 */}
        <rect x={x1} y={top} width={x2 - x1} height={kb * b} fill={r.ok ? '#cbd5e1' : '#fecaca'} stroke={GRAY} pointerEvents="none" />
        <circle cx={xh} cy={yc} r={(kb * d0) / 2} fill="#fff" stroke={GRAY} pointerEvents="none" />
        <circle cx={xh} cy={yc} r={(kb * d0) / 2 - 2} fill={GRAY} pointerEvents="none" />
        {/* 切る線 */}
        <line x1={xh} y1={top - 14} x2={xh} y2={bot + 14} stroke={VIOLET} strokeDasharray="4 3" pointerEvents="none" />
        <line x1={xa} y1={top - 14} x2={xa} y2={bot + 14} stroke={VIOLET} strokeDasharray="4 3" pointerEvents="none" />
        <text x={xh} y={top - 18} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={VIOLET}>
          孔の位置 <Is id="s_An" m="A" s="n" />
        </text>
        <text x={xa} y={top - 18} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={VIOLET}>
          軸部 <I id="s_Abr">A</I>
        </text>
        {/* 引張の力 */}
        <line x1={x2 + 4} y1={yc} x2={x2 + 50} y2={yc} stroke={NAVY} strokeWidth={3} markerEnd="url(#a34jn)" pointerEvents="none" />
        <text x={x2 + 50} y={yc - 10} textAnchor="end" fontSize={11} fontWeight={700} fill={NAVY}>
          引張
        </text>
        {/* 幅の寸法 */}
        <line x1={220} y1={top} x2={220} y2={bot} stroke={VIOLET} markerStart="url(#a34jv)" markerEnd="url(#a34jv)" pointerEvents="none" />
        <Val how={db} x={214} y={yc + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_bbr">b</I> = {b} mm
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: xa + 30 - 22, y: bot - 22, w: 44, h: 44 }} onX={(py) => setTo((2 * (py - yc)) / kb)} onStep={(d) => setTo(b + d * 2)} label="板の幅" valueText={`${b} mm`}>
          <Grip x={xa + 30} y={bot} color={VIOLET} r={9} dir="y" />
        </DragX>
        {/* 数値 */}
        <Val how={dNy} x={20} y={242} fontSize={11.5} fontWeight={700} fill={C.ink}>
          軸部の降伏 <Is id="s_Ny" m="N" s="y" />= {tn(r.Ny, 1)} kN
        </Val>
        <Val how={dNeed} x={250} y={242} fontSize={11.5} fontWeight={700} fill={C.ink}>
          必要 <I id="s_alphaJ">α</I>
          <Is id="s_Ny" m="N" s="y" />= {tn(r.need, 1)} kN
        </Val>
        <Val how={dNu} x={20} y={264} fontSize={11.5} fontWeight={700} fill={C.ink}>
          孔の位置の破断 <Is id="s_Nuj" m="N" s="u" />= {tn(r.Nu, 1)} kN
        </Val>
        <Val how={dRatio} x={250} y={264} fontSize={12.5} fontWeight={700} fill={r.ok ? C.ink : C.red}>
          比 = {tn(r.ratio)}{r.ok ? '(軸部が先に降伏)' : '(孔で先に破断)'}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>筋かいの板(灰。条件を満たさないと赤)の端を、ボルトでガセットに留めた平面。紫の点線が、比べる 2 つの断面(孔の位置と軸部)。</>,
          <>孔の位置は断面が欠けているが、引張強さ Fu まで耐える。軸部は断面が全部あるが、降伏点 F で伸び始める。孔の位置の破断が、軸部の降伏の α 倍以上なら、筋かいは伸びて粘る。</>,
          <>板の幅が狭いほど、孔で欠ける割合が大きく、条件を満たしにくい(この例では b ≧ {tn(bm, 1)} mm)。計算書で、筋かい・梁の継手・柱梁の接合部の保有耐力接合の確かめがあるかを見る。</>,
        ]}
      />
    </Fig>
  );
}
