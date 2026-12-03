import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { HowToRead } from './figsA21.tsx';
import { B1, GW, Ktan, LOOSE, PIPE, WALL, hoop, loosen, wall } from './tunnel.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const WATER = '#0b6fc2';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const SOIL = '#8a6d3b';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t1 = (v: number) => tn(v, 1);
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
  return <defs>{[m('n', NAVY), m('w', WATER), m('g', GRAY), m('o', ORANGE), m('s', SOIL)]}</defs>;
}

// ======================================================================
/** 図2.4-1: 圧力水路の覆工(内水圧をつかんで動かす) */
export function HoopFig() {
  const [p, setP] = useState(0.3);
  const [share, setShare] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const h = hoop(p, share);
  const { r, t, ft } = PIPE;
  const cx = 120;
  const cy = 140;
  const rm = 80; // 平均の半径(px)
  const tw = (t / r) * rm;
  const kp = 70; // 1 N/mm² あたりの矢印の長さ
  const ax0 = 60;
  const ax1 = 440;
  const ya = 300;
  const P0 = 0.05;
  const P1 = 0.6;
  const AX = (v: number) => ax0 + ((ax1 - ax0) * (v - P0)) / (P1 - P0);
  const setTo = (v: number) => setP(Math.min(P1, Math.max(P0, Math.round(v * 100) / 100)));
  const pcr = (ft * t) / (r * (1 - share));
  const dp = given(`内水圧 p = ${tn(p)} N/mm²`, String.raw`p = ${tn(p)}\ \mathrm{N/mm^2}\ \ (\text{つかんで動かした値})`, `水頭にして ${t1(h.head)} m(p ÷ γw)。例題は 0.3 N/mm²(約 31 m)。`);
  const dN: Derivation = {
    title: `覆工の周方向の引張力 N = ${t1(h.N)} N/mm`,
    lines: [String.raw`2N = p \times 2r\ \Rightarrow\ N = ${share ? `(1 - ${share})\\,` : ''}p\,r`, String.raw`= ${share ? `${1 - share} \\times ` : ''}${tn(p)} \times ${r} = ${t1(h.N)}\ \mathrm{N/mm}`],
    note: `半分に切った輪(右の図)の、上下の力のつり合い。N/mm は kN/m と同じ(長さ 1 m あたり ${t1(h.N)} kN)。${share ? `地山が内水圧の ${share * 100}% を受け持つとした(例の値。地山が硬く、覆工と密着していることが前提)。` : '地山の分担はないとした。'}`,
  };
  const dS: Derivation = {
    title: `平均の引張応力 σ = ${tn(h.sig)} N/mm²`,
    lines: [String.raw`\sigma = \frac{N}{t} = \frac{${t1(h.N)}}{${t}} = ${tn(h.sig)}\ \mathrm{N/mm^2}`],
    note: `覆工の厚さ t = ${t} mm。コンクリートの引張強度 ft = ${ft} N/mm² (例の値)${h.crack ? 'を超えるので、ひび割れが入る。鉄筋・鋼製の内張りで受け持つか、地山の分担を確かめる。' : 'より小さい。ただし、乾燥収縮・温度でも引張が生じるので、余裕は小さい。'}`,
  };
  const dft = given(`コンクリートの引張強度 ft = ${ft} N/mm²`, String.raw`f_t = ${ft}\ \mathrm{N/mm^2}\ \ (\text{与えた値})`, 'コンクリートの引張強度は、おおよそ 2〜3 N/mm²(圧縮強度の 1/10 前後)。例の値。');
  const dcr: Derivation = {
    title: `ひび割れが入る内水圧 = ${tn(pcr, 3)} N/mm²`,
    lines: [String.raw`p = \frac{f_t\,t}{${share ? `(1 - ${share})\\,` : ''}r} = \frac{${ft} \times ${t}}{${share ? `${1 - share} \\times ` : ''}${r}} = ${tn(pcr, 3)}\ \mathrm{N/mm^2}`],
    note: '平均の引張応力が引張強度に達する内水圧。',
  };
  const arrows = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
  const rin = rm - tw / 2;
  return (
    <Fig n="2.4-1" title="圧力水路: 内水圧は、覆工を輪のように引っ張る" caption={`内径 ${(2 * r) / 1000} m(平均の半径 r = ${r} mm)・厚さ ${t} mm の覆工を、薄肉の円筒とみなした。引張強度 ${ft} N/mm² と、地山の分担の割合は例の値。`}>
      <div className="flex flex-wrap items-center gap-x-3 text-[13px]">
        <span className="text-ink-dim">地山の分担</span>
        <Seg value={share} options={[[0, 'なし'], [0.5, '内水圧の半分(例)']]} onChange={setShare} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、内水圧が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 340" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="圧力水路の覆工の引張">
        <Markers id="a24h" />
        {/* 断面 */}
        <circle cx={cx} cy={cy} r={rm + tw / 2 + 14} fill="#e7e0d4" />
        <circle cx={cx} cy={cy} r={rm} fill="none" stroke={h.crack ? C.red : GRAY} strokeWidth={tw} strokeOpacity={0.55} />
        <circle cx={cx} cy={cy} r={rin} fill={WATER} fillOpacity={0.15} />
        {arrows.map((a, i) => (
          <line key={i} x1={cx + (rin - kp * p) * Math.cos(a)} y1={cy + (rin - kp * p) * Math.sin(a)} x2={cx + rin * Math.cos(a)} y2={cy + rin * Math.sin(a)} stroke={WATER} strokeWidth={2} markerEnd="url(#a24hw)" />
        ))}
        <text x={cx} y={cy - rm - tw / 2 - 18} textAnchor="middle" fontSize={10.5} fill={C.dim}>
          地山
        </text>
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={10.5} fill={WATER}>
          水
        </text>
        {h.crack && (
          <text x={cx} y={cy + rm + tw / 2 + 30} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.red}>
            ひび割れが入る
          </text>
        )}
        {/* 半分の輪のつり合い */}
        <g transform="translate(330,150)">
          <path d={`M${-rm - tw / 2},0A${rm + tw / 2},${rm + tw / 2} 0 0 1 ${rm + tw / 2},0L${rm - tw / 2},0A${rm - tw / 2},${rm - tw / 2} 0 0 0 ${-rm + tw / 2},0Z`} fill="#e2e8f0" stroke={GRAY} />
          {[-0.6, -0.3, 0, 0.3, 0.6].map((f) => (
            <line key={f} x1={f * (rm - tw / 2)} y1={-4} x2={f * (rm - tw / 2)} y2={-4 - kp * p} stroke={WATER} strokeWidth={2} markerEnd="url(#a24hw)" />
          ))}
          <line x1={-rm} y1={6} x2={-rm} y2={10 + 30} stroke={C.tens} strokeWidth={3} markerEnd="url(#a24ho)" />
          <line x1={rm} y1={6} x2={rm} y2={10 + 30} stroke={C.tens} strokeWidth={3} markerEnd="url(#a24ho)" />
          <Val how={dN} x={-rm - 6} y={60} fontSize={11.5} fontWeight={700} fill={C.tens} style={halo}>
            <I id="s_Nhoop">N</I> = {t1(h.N)} N/mm
          </Val>
          <text x={0} y={-rm - tw / 2 - 8} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            上半分を切り出す
          </text>
          <text x={0} y={22} textAnchor="middle" fontSize={10} fill={WATER}>
            水圧の合力 = <I id="s_p">p</I> × 2<I id="s_rtun">r</I>
          </text>
        </g>
        <Val how={dS} x={330} y={244} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={h.crack ? C.red : NAVY} style={halo}>
          <I id="s_sig">σ</I> = {tn(h.sig)} N/mm² {h.crack ? '≥' : '<'}{' '}
        </Val>
        <Val how={dft} x={392} y={244} fontSize={12.5} fontWeight={700} fill={GRAY} style={halo}>
          <Is id="s_ft" m="f" s="t" />= {ft}
        </Val>
        {/* 内水圧の軸 */}
        <rect x={AX(Math.min(pcr, P1))} y={ya - 4} width={Math.max(0, ax1 - AX(Math.min(pcr, P1)))} height={8} fill={C.red} fillOpacity={0.25} />
        <line x1={ax0} y1={ya} x2={ax1} y2={ya} stroke={GRAY} strokeWidth={3} strokeLinecap="round" />
        {[0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((v) => (
          <text key={v} x={AX(v)} y={ya + 26} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        {pcr <= P1 && (
          <Val how={dcr} x={AX(pcr)} y={ya - 10} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.red} style={halo}>
            ひび割れ {tn(pcr, 2)}
          </Val>
        )}
        <DragX svg={svg} hit={{ x: AX(p) - 22, y: ya - 22, w: 44, h: 44 }} onX={(px) => setTo(P0 + ((px - ax0) * (P1 - P0)) / (ax1 - ax0))} onStep={(dd) => setTo(p + dd * 0.01)} label="内水圧" valueText={`${tn(p)} N/mm²`}>
          <Grip x={AX(p)} y={ya} color={WATER} r={9} />
        </DragX>
        <Val how={dp} x={Math.min(Math.max(AX(p), 120), 360)} y={ya + 44} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={WATER}>
          <I id="s_p">p</I> = {tn(p)} N/mm²(水頭 {t1(h.head)} m)
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`N = ${share ? `(1 - ${share})\\,` : ''}p\,r = ${t1(h.N)}\ \mathrm{N/mm},\quad \sigma = \frac{N}{t} = ${tn(h.sig)}\ \mathrm{N/mm^2}`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>左は水路の断面。内水圧(青い矢印)が覆工を内から押し広げ、覆工は周の向きに引っ張られる。</>,
          <>右は上半分を切り出した図。上向きの水圧の合力 p × 2r を、切り口の 2 か所の引張力 N で支える。だから N = p r。</>,
          <>引張の応力が引張強度に近いと、ひび割れが入る(軸の赤い範囲)。地山が分担するとみなせるか、鉄筋や鋼製の内張りで受け持つかが、設計の論点になる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.4-2: 緩み土圧(土かぶりをつかんで動かす) */
export function LooseFig() {
  const [H, setH] = useState(10);
  const svg = useRef<SVGSVGElement>(null);
  const r = loosen(H);
  const { R0, phi, gamma } = LOOSE;
  // 左: 断面のスケッチ
  const ks = 5; // 1 m あたり
  const sx = 100;
  const sy = 46;
  const tcy = sy + ks * (H + R0);
  // 右: グラフ
  const gx0 = 220;
  const gx1 = 455;
  const gb = 300;
  const kg = 0.55; // 1 kPa あたり
  const HMAX = 40;
  const GX = (v: number) => gx0 + ((gx1 - gx0) * v) / HMAX;
  const GY = (s: number) => gb - kg * Math.min(s, 420);
  const setTo = (v: number) => setH(Math.min(HMAX, Math.max(2, Math.round(v))));
  const curve = Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${GX(i)},${GY(loosen(i).sv)}`).join('');
  const dH = given(`土かぶり H = ${H} m`, String.raw`H = ${H}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, 'トンネルの上の端から地表までの土の厚さ。');
  const dB: Derivation = {
    title: `緩む範囲の半幅 B1 = ${tn(B1)} m`,
    lines: [String.raw`B_1 = R_0 \cot\left(\frac{\pi/4 + \phi/2}{2}\right) = ${R0} \times \cot\left(\frac{45^\circ + ${phi / 2}^\circ}{2}\right) = ${tn(B1)}\ \mathrm{m}`],
    note: `トンネルの外の半径 R0 = ${R0} m、内部摩擦角 φ = ${phi}°(例の値)。シールドトンネルの基準で使われる形(原典での確認はまだ)。`,
  };
  const dS: Derivation = {
    title: `緩み土圧 σv = ${t1(r.sv)} kN/m²`,
    lines: [
      String.raw`\sigma_v = \frac{\gamma B_1}{K \tan\phi}\left\{1 - \exp\left(-K\tan\phi\,\frac{H}{B_1}\right)\right\}`,
      String.raw`= \frac{${gamma} \times ${tn(B1)}}{${tn(Ktan, 3)}}\left\{1 - \exp\left(-${tn(Ktan, 3)} \times \frac{${H}}{${tn(B1)}}\right)\right\} = ${t1(r.sv)}\ \mathrm{kN/m^2}`,
    ],
    note: `テルツァギの緩み土圧(粘着力 0、地表の荷重 0、側圧の係数 K = 1、土の単位体積重量 ${gamma} kN/m³、例の値)。土かぶりの土の重さ γH = ${t1(r.full)} kN/m² の ${tn(r.ratio * 100, 0)}%。`,
  };
  const dF: Derivation = { title: `土かぶりの土の重さ γH = ${t1(r.full)} kN/m²`, lines: [String.raw`\gamma H = ${gamma} \times ${H} = ${t1(r.full)}\ \mathrm{kN/m^2}`], note: '緩みを考えない場合の、トンネルの上の土の重さ。浅いトンネル・開削のボックスでは、こちらで設計する。' };
  const dL: Derivation = { title: `深いときの上限 = ${t1(r.limit)} kN/m²`, lines: [String.raw`\frac{\gamma B_1}{K \tan\phi} = \frac{${gamma} \times ${tn(B1)}}{${tn(Ktan, 3)}} = ${t1(r.limit)}\ \mathrm{kN/m^2}`], note: '土かぶりがいくら深くなっても、緩み土圧はこの値に近づくだけ(アーチ作用)。' };
  return (
    <Fig n="2.4-2" title="緩み土圧: 深いトンネルでは、上の土の全部の重さはかからない" caption={`シールドトンネルの断面の模式図(外の半径 ${R0} m)と、土かぶりによる鉛直の土圧の変化。砂質土 φ = ${phi}°、γ = ${gamma} kN/m³、粘着力 0 は例の値。`}>
      <p className="text-[13px] text-ink-dim">グラフの ○ をつかんで左右に動かすと、土かぶりが変わる(左の断面も変わる)。</p>
      <svg ref={svg} viewBox="0 20 480 340" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="緩み土圧と土かぶり">
        {/* 断面 */}
        <rect x={20} y={sy} width={160} height={Math.min(ks * (H + 2 * R0) + 10, 270)} fill="#e7e0d4" />
        <line x1={20} y1={sy} x2={180} y2={sy} stroke={SOIL} strokeWidth={1.5} />
        <text x={24} y={sy - 6} fontSize={10} fill={C.dim}>
          地表
        </text>
        {tcy + ks * R0 < sy + 280 && (
          <>
            <rect x={sx - ks * B1} y={sy} width={2 * ks * B1} height={ks * H} fill={SOIL} fillOpacity={0.18} />
            <line x1={sx - ks * B1} y1={sy} x2={sx - ks * B1} y2={tcy - ks * R0} stroke={SOIL} strokeDasharray="4 3" />
            <line x1={sx + ks * B1} y1={sy} x2={sx + ks * B1} y2={tcy - ks * R0} stroke={SOIL} strokeDasharray="4 3" />
            <circle cx={sx} cy={tcy} r={ks * R0} fill="#fff" stroke={NAVY} strokeWidth={2.5} />
            <Val how={dB} x={sx} y={tcy + ks * R0 + 16} textAnchor="middle" fontSize={11} fontWeight={700} fill={SOIL} style={halo}>
              幅 2<Is id="s_B1" m="B" s="1" />= {t1(2 * B1)} m
            </Val>
          </>
        )}
        <line x1={170} y1={sy} x2={170} y2={sy + ks * H} stroke={VIOLET} />
        <text x={174} y={sy + (ks * H) / 2 + 4} fontSize={10.5} fill={VIOLET}>
          <I id="s_Hcov">H</I>
        </text>
        {/* グラフ */}
        <line x1={gx0} y1={gb} x2={gx1} y2={gb} stroke={C.axis} />
        <line x1={gx0} y1={gb} x2={gx0} y2={GY(420)} stroke={C.axis} />
        {[0, 100, 200, 300, 400].map((v) => (
          <text key={v} x={gx0 - 4} y={GY(v) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={gx0 + 4} y={GY(420) - 4} fontSize={10} fill={C.dim}>
          鉛直の土圧(kN/m²)
        </text>
        {[0, 10, 20, 30, 40].map((v) => (
          <text key={v} x={GX(v)} y={gb + 14} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={gx1} y={gb + 28} textAnchor="end" fontSize={10} fill={C.dim}>
          土かぶり(m)
        </text>
        <line x1={GX(0)} y1={GY(0)} x2={GX(420 / gamma)} y2={GY(420)} stroke={GRAY} strokeWidth={1.6} strokeDasharray="6 3" />
        <text x={GX(420 / gamma) + 4} y={GY(420) + 12} fontSize={10.5} fill={GRAY}>
          土の重さ γH
        </text>
        <line x1={gx0} y1={GY(r.limit)} x2={gx1} y2={GY(r.limit)} stroke={C.teal} strokeDasharray="3 3" />
        <Val how={dL} x={gx0 + 6} y={GY(r.limit) - 6} fontSize={10.5} fontWeight={700} fill={C.teal} style={halo}>
          上限 {t1(r.limit)}
        </Val>
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2.6} />
        {r.full <= 420 && <circle cx={GX(H)} cy={GY(r.full)} r={4} fill={GRAY} />}
        {r.full <= 420 && (
          <Val how={dF} x={GX(H) - 8} y={GY(r.full) - 4} textAnchor="end" fontSize={11} fontWeight={700} fill={GRAY} style={halo}>
            <I id="s_gs">γ</I>
            <I id="s_Hcov">H</I> = {t1(r.full)}
          </Val>
        )}
        <DragX svg={svg} hit={{ x: GX(H) - 22, y: GY(r.sv) - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - gx0) * HMAX) / (gx1 - gx0))} onStep={(dd) => setTo(H + dd)} label="土かぶり" valueText={`${H} m`}>
          <Grip x={GX(H)} y={GY(r.sv)} color={NAVY} r={9} />
        </DragX>
        <Val how={dS} x={Math.min(GX(H) + 14, 400)} y={GY(r.sv) + 28} fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_sigLoose" m="σ" s="v" />= {t1(r.sv)}
        </Val>
        <Val how={dH} x={Math.min(Math.max(GX(H), 260), 420)} y={gb + 46} textAnchor="middle" fontSize={12} fontWeight={700} fill={VIOLET}>
          <I id="s_Hcov">H</I> = {H} m
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`\sigma_v = ${t1(r.sv)}\ \mathrm{kN/m^2}\ \ (\gamma H = ${t1(r.full)}\ \text{の}\ ${tn(r.ratio * 100, 0)}\%)`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>左の茶の帯が、トンネルの上で緩んで下がろうとする土の範囲。帯の両側の土との摩擦(せん断)で、重さの一部が両側へ逃げる(アーチ作用)。</>,
          <>右の紺の線が緩み土圧、灰の破線が上の土の全部の重さ。土かぶりが深くなると、緩み土圧は上限(青緑の点線)に近づき、土の重さとの差が広がる。</>,
          <>アーチ作用は、地山が硬く、トンネルの周りが緩みすぎないことが前提。浅いトンネル・背面に空洞がある・地下水が多い場合は、前提を確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.4-3: 開水路の側壁(内側の水面をつかんで動かす) */
export function WallFig() {
  const [hw, setHw] = useState(0);
  const [soil, setSoil] = useState(true);
  const svg = useRef<SVGSVGElement>(null);
  const r = wall(hw, soil);
  const { H, Ka, gamma } = WALL;
  const k = 50;
  const wx = 200; // 側壁の外の面
  const tw = 15;
  const yb = 245; // 底版の上の面(水路の床)
  const Y = (z: number) => yb - k * z;
  const kp = 3; // 1 kPa あたり
  const kf = 2; // 1 kN あたり
  const setTo = (v: number) => setHw(Math.min(H, Math.max(0, Math.round(v * 10) / 10)));
  const cases = [
    { name: '空水時・背面の土あり', w: wall(0, true) },
    { name: '満水時・背面の土あり', w: wall(H, true) },
    { name: '満水時・背面の土なし', w: wall(H, false) },
  ];
  const dhw = given(`内側の水深 hw = ${tn(hw)} m`, String.raw`h_w = ${tn(hw)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, `側壁の高さ ${H} m まで。`);
  const dPs: Derivation = { title: `土圧の合力 = ${t1(r.Ps)} kN/m`, lines: [String.raw`\frac{1}{2} K_a \gamma H^2 = \frac{1}{2} \times ${tn(Ka, 3)} \times ${gamma} \times ${H}^2 = ${t1(r.Ps)}\ \mathrm{kN/m}`], note: `主働土圧(A1-5)。Ka = 1/3(φ = 30°)、γ = ${gamma} kN/m³ は例の値。底から H/3 に働く。` };
  const dPw: Derivation = { title: `内水圧の合力 = ${t1(r.Pw)} kN/m`, lines: [String.raw`\frac{1}{2}\gamma_w h_w^2 = \frac{1}{2} \times ${GW} \times ${tn(hw)}^2 = ${t1(r.Pw)}\ \mathrm{kN/m}`], note: '底から hw/3 に働く。' };
  const dM = (w: ReturnType<typeof wall>, name: string, hh: number, s: boolean): Derivation => ({
    title: `側壁の付け根の曲げ(${name}) = ${t1(Math.abs(w.M))} kN·m/m`,
    lines: [
      String.raw`M = ${s ? String.raw`\frac{1}{2}K_a\gamma H^2 \times \frac{H}{3}` : '0'} - \frac{1}{2}\gamma_w h_w^2 \times \frac{h_w}{3}`,
      String.raw`= ${t1(w.Ms)} - ${t1(w.Mw)} = ${t1(w.M)}\ \mathrm{kN\cdot m/m}`,
    ],
    note: `内水の深さ ${tn(hh)} m。正なら土の側(外の面)が、負なら水の側(内の面)が引張になる。${w.M >= 0 ? '外の面が引張。' : '内の面が引張。'}鉄筋は、引張になる面に要る。`,
  });
  return (
    <Fig n="2.4-3" title="空水時と満水時: 外から押す土と、内から押す水で、引張になる面が入れ替わる" caption={`開水路の側壁を、底版に固定された片持ちの壁とみなした(幅 1 m あたり)。高さ ${H} m、主働土圧 Ka = 1/3・γ = ${gamma} kN/m³ は例の値。地下水・上載の荷重はなし。`}>
      <div className="flex flex-wrap items-center gap-x-3 text-[13px]">
        <span className="text-ink-dim">背面の土</span>
        <Seg value={soil} options={[[true, 'あり'], [false, 'なし(施工中・空洞)']]} onChange={setSoil} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">水路の中の水面の ▲▼ をつかんで上下に動かすと、内側の水深が変わる。</p>
      <svg ref={svg} viewBox="0 70 480 250" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="開水路の側壁の曲げ">
        <Markers id="a24w" />
        {soil && <rect x={20} y={Y(H)} width={wx - 20} height={k * H + 15} fill="#e7e0d4" />}
        <rect x={20} y={yb + 15} width={440} height={20} fill="#e7e0d4" />
        {/* 側壁・底版 */}
        <path d={`M${wx},${Y(H)}h${tw}V${yb}H${400}V${Y(H)}h${tw}V${yb + 15}H${wx}Z`} fill="#e2e8f0" stroke={GRAY} strokeWidth={1.4} />
        {/* 水 */}
        {hw > 0 && <rect x={wx + tw} y={Y(hw)} width={400 - wx - tw} height={k * hw} fill={WATER} fillOpacity={0.15} />}
        <line x1={wx + tw} y1={Y(hw)} x2={400} y2={Y(hw)} stroke={WATER} strokeWidth={1.6} />
        {/* 土圧 */}
        {soil && (
          <>
            <path d={`M${wx},${Y(H)}L${wx},${yb}L${wx - kp * Ka * gamma * H},${yb}Z`} fill={SOIL} fillOpacity={0.25} stroke={SOIL} />
            <line x1={wx - kf * r.Ps} y1={Y(H / 3)} x2={wx} y2={Y(H / 3)} stroke={SOIL} strokeWidth={3} markerEnd="url(#a24ws)" />
            <Val how={dPs} x={wx - 6} y={Y(H / 3) - 8} textAnchor="end" fontSize={11.5} fontWeight={700} fill={SOIL} style={halo}>
              土圧 {t1(r.Ps)} kN/m
            </Val>
          </>
        )}
        {/* 内水圧 */}
        {hw > 0 && (
          <>
            <path d={`M${wx + tw},${Y(hw)}L${wx + tw},${yb}L${wx + tw + kp * GW * hw},${yb}Z`} fill={WATER} fillOpacity={0.25} stroke={WATER} />
            <line x1={wx + tw + kf * r.Pw} y1={Y(hw / 3)} x2={wx + tw} y2={Y(hw / 3)} stroke={WATER} strokeWidth={3} markerEnd="url(#a24ww)" />
            <Val how={dPw} x={wx + tw + kf * r.Pw + 6} y={Y(hw / 3) + 4} fontSize={11.5} fontWeight={700} fill={WATER} style={halo}>
              水圧 {t1(r.Pw)} kN/m
            </Val>
          </>
        )}
        {/* 引張の面 */}
        {Math.abs(r.M) > 0.05 && <line x1={r.M > 0 ? wx - 2 : wx + tw + 2} y1={Y(H) + 6} x2={r.M > 0 ? wx - 2 : wx + tw + 2} y2={yb - 2} stroke={C.tens} strokeWidth={3} />}
        <Val how={dM(r, '今の状態', hw, soil)} x={300} y={yb + 40} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={ORANGE} style={halo}>
          付け根の曲げ <I id="s_M">M</I> = {t1(r.M)} kN·m/m({r.M >= 0 ? '外の面が引張' : '内の面が引張'})
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: 330, y: Y(hw) - 22, w: 44, h: 44 }} onX={(py) => setTo((yb - py) / k)} onStep={(dd) => setTo(hw + dd * 0.1)} label="内側の水深" valueText={`${tn(hw)} m`}>
          <Grip x={352} y={Y(hw)} color={WATER} r={9} dir="y" />
        </DragX>
        <Val how={dhw} x={376} y={Y(hw) - 6} fontSize={12} fontWeight={700} fill={WATER} style={halo}>
          <Is id="s_hwin" m="h" s="w" />= {tn(hw)} m
        </Val>
        <text x={wx + tw + 4} y={Y(H) - 6} fontSize={10.5} fill={C.dim}>
          側壁
        </text>
        <text x={24} y={Y(H) - 6} fontSize={10.5} fill={C.dim}>
          {soil ? '背面の土' : '背面の土なし'}
        </text>
      </svg>
      <div className="mt-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed">
        <p className="font-bold">3 つの状態の比べ</p>
        <ul className="mt-0.5 space-y-0.5">
          {cases.map((c, i) => (
            <li key={c.name}>
              {c.name}: <ValB how={dM(c.w, c.name, i === 0 ? 0 : H, i < 2)}>{t1(c.w.M)} kN·m/m</ValB>
              ({c.w.M >= 0 ? '外の面が引張' : '内の面が引張'})
            </li>
          ))}
        </ul>
      </div>
      <HowToRead
        items={[
          <>左から土圧(茶)が壁を内へ、右から内水圧(青)が壁を外へ押す。付け根の曲げは、二つの差。橙の線が、引張になる面。</>,
          <>空水時は土圧だけで、外の面が引張。満水時は水圧が勝つと、内の面が引張になる。背面の土がない(施工中・背面の空洞・洗掘)と、満水時の内の面の引張が最も大きい。</>,
          <>計算書で、空水時と満水時の両方、背面の土がない状態の要否を確かめる。鉄筋は、両方の面に、それぞれの最大の曲げに対して要る。</>,
        ]}
      />
    </Fig>
  );
}
