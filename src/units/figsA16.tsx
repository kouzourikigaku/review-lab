import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, DRAG_SVG, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { Arrow } from './figsA11.tsx';
import { G, GM_DT, PGA, SDOF, TANK, accelRatio, decayPerCycle, ductility, freeVibration, groundMotion, natural, respond, spectrum, tank } from './dyn.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const WATER = '#0b6fc2';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
/** 図の中の数(小数 d 桁まで、末尾の 0 は省く) */
const tn = (v: number, d = 1) => String(Number(v.toFixed(d)));
/** 3桁ごとに , を入れる(画面の文字) */
const cm = (v: number, d = 0) => Number(v.toFixed(d)).toLocaleString('en-US');
/** 3桁ごとに {,} を入れる(式の中) */
const tc = (v: number, d = 0) => cm(v, d).replace(/,/g, '{,}');
/** 縦に動かす図: 図の上ではページを縦にスクロールさせない */
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const KTEX: Record<number, string> = { 40000: String.raw`4.0 \times 10^4`, 10000: String.raw`1.0 \times 10^4` };
const KTXT: Record<number, string> = { 40000: '4.0×10⁴', 10000: '1.0×10⁴' };

/** 図の読み方 */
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

/** 地面(斜線) */
function Ground({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={GRAY} strokeWidth={1.5} />
      {Array.from({ length: Math.floor((x2 - x1) / 9) }, (_, i) => (
        <line key={i} x1={x1 + 4 + i * 9} y1={y} x2={x1 - 2 + i * 9} y2={y + 7} stroke={GRAY} strokeWidth={0.8} />
      ))}
    </g>
  );
}


// ======================================================================
/** 図6-1: 固有周期は質量と剛性で決まる(グラフの点をつかんで質量を変える) */
export function PeriodFig() {
  const [m, setM] = useState(SDOF.m);
  const [soft, setSoft] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const k = soft ? 1.0e4 : SDOF.k;
  const kOther = soft ? SDOF.k : 1.0e4;
  const r = natural(m, k);
  const gx0 = 214;
  const gx1 = 462;
  const gy0 = 262;
  const gyT = 44;
  const X = (mm: number) => gx0 + ((gx1 - gx0) * mm) / 400;
  const Y = (T: number) => gy0 - ((gy0 - gyT) * T) / 1.3;
  const curve = (kk: number) =>
    Array.from({ length: 80 }, (_, i) => 5 + i * 5)
      .map((mm, i) => `${i ? 'L' : 'M'}${X(mm).toFixed(1)},${Y(natural(mm, kk).T).toFixed(1)}`)
      .join('');
  const setTo = (v: number) => setM(Math.min(400, Math.max(25, Math.round(v / 5) * 5)));
  const s = 46 * Math.cbrt(m / 100);
  const cx = 96;
  const gy = 262;
  const my = 112;
  const T2 = 2 * m <= 400 ? natural(2 * m, k).T : null;
  const dM = given(`質量 m = ${m} t`, String.raw`m = ${m}\ \text{t}\ \ (\text{つかんで動かした値})`, '揺れる部分の質量。1 t = 1,000 kg。');
  const dK = given(`剛性 k = ${KTXT[k]} kN/m`, String.raw`k = ${KTEX[k]}\ \text{kN/m}\ \ (\text{与えた値})`, '質量を 1 m 横にずらすのに要る力(柱の曲がりにくさ)。上の切り替えで、柔らかい柱(1/4)にできる。');
  const dW: Derivation = {
    title: `固有円振動数 ω = ${tn(r.omega, 2)} rad/s`,
    lines: [String.raw`\omega = \sqrt{\frac{k}{m}} = \sqrt{\frac{${KTEX[k]}}{${m}}} = ${tn(r.omega, 2)}\ \text{rad/s}`],
    note: 'kN/m ÷ t = (1,000 N/m) ÷ (1,000 kg) = 1/s² なので、kN/m と t のまま計算してよい。',
  };
  const dT: Derivation = {
    title: `固有周期 T = ${tn(r.T, 3)} s`,
    lines: [String.raw`T = \frac{2\pi}{\omega} = 2\pi\sqrt{\frac{m}{k}} = \frac{2\pi}{${tn(r.omega, 2)}} = ${tn(r.T, 3)}\ \text{s}`],
    note: '1 往復の時間。質量が 4 倍なら 2 倍、剛性が 1/4 なら 2 倍になる(平方根で効く)。',
  };
  const dF: Derivation = {
    title: `固有振動数 f = ${tn(r.f, 2)} Hz`,
    lines: [String.raw`f = \frac{1}{T} = \frac{1}{${tn(r.T, 3)}} = ${tn(r.f, 2)}\ \text{Hz}`],
    note: '1 秒あたりの往復の回数。',
  };
  const dT2: Derivation | null = T2
    ? {
        title: `質量 2 倍(${2 * m} t)の固有周期 = ${tn(T2, 3)} s`,
        lines: [String.raw`2\pi\sqrt{\frac{2m}{k}} = \sqrt{2}\ T = 1.414 \times ${tn(r.T, 3)} = ${tn(T2, 3)}\ \text{s}`],
        note: '周期は質量の平方根に比例するので、2 倍の質量で √2 倍(約 1.41 倍)。2 倍にはならない。',
      }
    : null;
  return (
    <Fig n="6-1" title="固有周期は、質量と剛性だけで決まる" caption="柱の上に質量が載った 1自由度系(柱の質量は無視)。グラフの横軸は質量、縦軸は固有周期。点線の灰色の線は、もう一方の剛性の場合。">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">柱の剛性</span>
        <Seg value={soft} options={[[false, '4.0×10⁴ kN/m'], [true, '1.0×10⁴ kN/m(柔らかい)']]} onChange={setSoft} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">グラフの点(○)をつかんで左右に動かすと、質量が変わる。数値と記号は押すと求め方・説明が出る。</p>
      <svg ref={svg} viewBox="0 0 480 330" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="1自由度系の模型と、質量と固有周期の関係">
        <text x={16} y={22} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ① 模型
        </text>
        <text x={gx0 - 30} y={22} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ② 質量と固有周期
        </text>
        {/* 模型: 柱の上の質量 */}
        <Ground x1={36} x2={160} y={gy} />
        <path d={`M${cx},${gy} C${cx},${gy - 70} ${cx + 18},${my + 40} ${cx + 18},${my}`} fill="none" stroke={GRAY} strokeWidth={4} strokeOpacity={0.25} />
        <line x1={cx} y1={gy} x2={cx} y2={my} stroke={NAVY} strokeWidth={5} />
        <rect x={cx - s / 2} y={my - s} width={s} height={s} fill="#dbe3f0" stroke={NAVY} strokeWidth={1.8} />
        <text x={cx} y={my - s / 2 + 5} textAnchor="middle" fontSize={15} fontStyle="italic" fontWeight={700} fill={NAVY}>
          <SymT id="s_mass">m</SymT>
        </text>
        <Arrow x1={cx - 30} y1={my - s - 14} x2={cx + 34} y2={my - s - 14} color={C.violet} w={1.5} />
        <Arrow x1={cx + 30} y1={my - s - 14} x2={cx - 34} y2={my - s - 14} color={C.violet} w={1.5} />
        <text x={cx} y={my - s - 22} textAnchor="middle" fontSize={11} fill={C.violet}>
          横に揺れる
        </text>
        <Val how={dM} x={cx + s / 2 + 6} y={my - s / 2 + 4} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          {m} t
        </Val>
        <text x={cx + 10} y={(gy + my) / 2 + 30} fontSize={11.5} fill={C.ink}>
          柱 = ばね <tspan fontStyle="italic"><SymT id="s_kspr">k</SymT></tspan>
        </text>
        <Val how={dK} x={cx + 10} y={(gy + my) / 2 + 46} fontSize={12} fontWeight={700} fill={C.ink}>
          {KTXT[k]} kN/m
        </Val>
        {/* グラフ */}
        <line x1={gx0} y1={gy0} x2={gx1} y2={gy0} stroke={C.axis} />
        <line x1={gx0} y1={gy0} x2={gx0} y2={gyT - 6} stroke={C.axis} />
        {[0, 100, 200, 300, 400].map((v) => (
          <text key={v} x={X(v)} y={gy0 + 15} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={gx1} y={gy0 + 29} textAnchor="end" fontSize={10.5} fill={C.dim}>
          質量 <tspan fontStyle="italic"><SymT id="s_mass">m</SymT></tspan>(t)
        </text>
        {[0, 0.4, 0.8, 1.2].map((v) => (
          <g key={v}>
            <line x1={gx0} y1={Y(v)} x2={gx1} y2={Y(v)} stroke={C.grid} strokeWidth={0.7} />
            <text x={gx0 - 5} y={Y(v) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
              {v}
            </text>
          </g>
        ))}
        <text x={gx0 + 4} y={gyT - 10} fontSize={10.5} fill={C.dim}>
          <tspan fontStyle="italic"><SymT id="s_Tn">T</SymT></tspan>(s)
        </text>
        <path d={curve(kOther)} fill="none" stroke={GRAY} strokeWidth={1.5} strokeDasharray="5 4" />
        <path d={curve(k)} fill="none" stroke={NAVY} strokeWidth={2.5} />
        {T2 && dT2 && (
          <g>
            <line x1={X(m)} y1={Y(r.T)} x2={X(2 * m)} y2={Y(r.T)} stroke={C.violet} strokeDasharray="3 3" />
            <line x1={X(2 * m)} y1={Y(r.T)} x2={X(2 * m)} y2={Y(T2)} stroke={C.violet} strokeDasharray="3 3" />
            <circle cx={X(2 * m)} cy={Y(T2)} r={3.5} fill={C.violet} />
            <Val how={dT2} x={X(2 * m) + (2 * m > 330 ? -6 : 6)} y={Y(T2) + (soft ? 16 : -8)} textAnchor={2 * m > 330 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={C.violet} style={halo}>
              2 倍の質量 → √2 倍
            </Val>
          </g>
        )}
        <line x1={X(m)} y1={gy0} x2={X(m)} y2={Y(r.T)} stroke={NAVY} strokeDasharray="2 3" strokeOpacity={0.6} />
        <DragX svg={svg} hit={{ x: X(m) - 22, y: Y(r.T) - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - gx0) / (gx1 - gx0)) * 400)} onStep={(dd) => setTo(m + dd * 5)} label="質量" valueText={`${m} t`}>
          <Grip x={X(m)} y={Y(r.T)} color={NAVY} r={9} />
        </DragX>
        {/* 値 */}
        <Val how={dW} x={16} y={308} fontSize={13} fontWeight={700} fill={C.ink}>
          <SymT id="s_omega">ω</SymT> = {tn(r.omega, 2)} rad/s
        </Val>
        <Val how={dT} x={176} y={308} fontSize={13} fontWeight={700} fill={NAVY}>
          <SymT id="s_Tn">T</SymT> = {tn(r.T, 3)} s
        </Val>
        <Val how={dF} x={306} y={308} fontSize={13} fontWeight={700} fill={C.ink}>
          <SymT id="s_fn">f</SymT> = {tn(r.f, 2)} Hz
        </Val>
      </svg>
      <div className="mt-1.5 space-y-0.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{dT.lines[0]}</FitTex>
      </div>
      <HowToRead
        items={[
          <>左は、柱(ばね)の上に質量が載った模型。地震で地面が揺れると、質量は柱を曲げながら横に揺れる。薄い灰色の線は、揺れて曲がった柱の形。</>,
          <>右のグラフの紺の線は、質量と固有周期の関係。質量を増やすと周期は長くなるが、増え方は平方根(2 倍の質量で √2 倍、紫の点)。</>,
          <>柱を柔らかくすると(上の切り替え)、同じ質量でも周期は 2 倍になる(剛性 1/4 の平方根の逆数)。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図6-2: 減衰と自由振動(1 周期後の山をつかんで上下に動かす) */
export function FreeVibFig() {
  const [h, setH] = useState(0.05);
  const svg = useRef<SVGSVGElement>(null);
  const T = natural(SDOF.m, SDOF.k).T;
  const Td = T / Math.sqrt(1 - h * h);
  const x0 = 46;
  const kx = 200;
  const yc = 150;
  const ky = 92;
  const X = (t: number) => x0 + kx * t;
  const Y = (v: number) => yc - ky * v;
  const tEnd = 2.05;
  const path = Array.from({ length: 513 }, (_, i) => (i * tEnd) / 512)
    .map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)},${Y(freeVibration(h, T, t)).toFixed(1)}`)
    .join('');
  const w = (2 * Math.PI) / T;
  const env = (sgn: 1 | -1) =>
    Array.from({ length: 60 }, (_, i) => (i * tEnd) / 59)
      .map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)},${Y(sgn * Math.exp(-h * w * t)).toFixed(1)}`)
      .join('');
  const r1 = decayPerCycle(h);
  const r5 = r1 ** 5;
  const dl = (2 * Math.PI * h) / Math.sqrt(1 - h * h);
  const nHalf = h > 0 ? Math.log(2) / dl : Infinity;
  const setFromRatio = (ratio: number) => {
    const rr = Math.min(1, Math.max(0.14, ratio));
    const d = -Math.log(rr);
    const hh = d / Math.sqrt(4 * Math.PI * Math.PI + d * d);
    setH(Math.min(0.3, Math.max(0, Math.round(hh * 100) / 100)));
  };
  const pct = `${tn(h * 100)}%`;
  const dH: Derivation = {
    title: `減衰定数 h = ${pct}`,
    lines: [String.raw`h = ${tn(h, 2)}\ \ (\text{つかんで動かした値})`],
    note: '1 周期後の山の高さをつかんで決めた値。逆に、自由振動の記録で、山が 1 回ごとに何倍になるかを測れば、減衰定数が分かる(建物や橋の振動の測定で使う方法)。',
  };
  const dR1: Derivation = {
    title: `1 周期後の山 ÷ 初めの山 = ${tn(r1, 3)}`,
    lines: [String.raw`\frac{u_n}{u_0} = \exp\left(-\frac{2\pi h\,n}{\sqrt{1 - h^2}}\right)`, String.raw`n = 1:\ \ \exp\left(-\frac{2\pi \times ${tn(h, 2)}}{\sqrt{1 - ${tn(h, 2)}^2}}\right) = ${tn(r1, 3)}`],
    note: '減衰のある自由振動では、山の高さが 1 周期ごとに同じ割合で減る。指数の中の 2πh/√(1−h²) を対数減衰率という。',
  };
  const dR5: Derivation = {
    title: `5 周期後の山 ÷ 初めの山 = ${tn(r5, 3)}`,
    lines: [String.raw`n = 5:\ \ \frac{u_n}{u_0} = ${tn(r1, 3)}^5 = ${tn(r5, 3)}`],
    note: '同じ割合で 5 回減る。',
  };
  const dHalf: Derivation = {
    title: h > 0 ? `揺れが半分になるまでの回数 = ${tn(nHalf, 1)} 回` : '減衰が 0 なら揺れは減らない',
    lines:
      h > 0
        ? [String.raw`\frac{u_n}{u_0} = \frac{1}{2}\ \ \to\ \ n = \frac{\ln 2\,\sqrt{1 - h^2}}{2\pi h} = ${tn(nHalf, 2)}`]
        : [String.raw`h = 0:\ \ \frac{u_n}{u_0} = 1`],
    note: h > 0 ? `周期 ${tn(Td, 3)} s で数えると、約 ${tn(nHalf * Td, 2)} s。` : '実際の構造物には、必ずいくらかの減衰がある。',
  };
  const top = r1;
  return (
    <Fig n="6-2" title="減衰: 揺れは、1 回ごとに同じ割合で小さくなる" caption={`図6-1 の例(T = ${tn(T, 3)} s)の質量を横に引いて放したときの揺れ(自由振動)。縦軸は、初めの変位を 1 とした変位。`}>
      <p className="text-[13px] text-ink-dim">1 周期後の山(○)をつかんで上下に動かすと、減衰定数が変わる。数値と記号は押すと求め方・説明が出る。</p>
      <svg ref={svg} viewBox="0 0 480 300" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="減衰のある自由振動">
        <line x1={x0} y1={yc} x2={X(tEnd)} y2={yc} stroke={C.axis} />
        <line x1={x0} y1={Y(1.1)} x2={x0} y2={Y(-1.1)} stroke={C.axis} />
        {[1, 0.5, 0, -0.5, -1].map((v) => (
          <text key={v} x={x0 - 5} y={Y(v) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        {[0.5, 1, 1.5, 2].map((t) => (
          <text key={t} x={X(t)} y={yc + 15} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {t}
          </text>
        ))}
        <text x={X(tEnd)} y={Y(-1) + 18} textAnchor="end" fontSize={10.5} fill={C.dim}>
          時間 <tspan fontStyle="italic"><SymT id="s_tsec">t</SymT></tspan>(s)
        </text>
        <text x={x0 + 6} y={Y(1.1) - 4} fontSize={10.5} fill={C.dim}>
          変位 <tspan fontStyle="italic"><SymT id="s_udisp">u</SymT></tspan> ÷ <SymT id="s_u0">u0</SymT>
        </text>
        <line x1={x0} y1={Y(1)} x2={X(tEnd)} y2={Y(1)} stroke={GRAY} strokeDasharray="2 4" />
        <path d={env(1)} fill="none" stroke={C.orange} strokeWidth={1.3} strokeDasharray="5 3" />
        <path d={env(-1)} fill="none" stroke={C.orange} strokeWidth={1.3} strokeDasharray="5 3" />
        <path d={path} fill="none" stroke={NAVY} strokeWidth={2} />
        <circle cx={X(0)} cy={Y(1)} r={4} fill={NAVY} />
        <circle cx={X(5 * Td)} cy={Y(r5)} r={4} fill={C.violet} />
        <Val how={dR5} x={X(5 * Td)} y={Y(r5) - 9} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.violet} style={halo}>
          5 回後 {tn(r5, 2)}
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: X(Td) - 22, y: Y(top) - 22, w: 44, h: 44 }} onX={(py) => setFromRatio((yc - py) / ky)} onStep={(dd) => setH(Math.min(0.3, Math.max(0, Math.round((h - dd * 0.01) * 100) / 100)))} label="減衰定数(1 周期後の山)" valueText={`h = ${pct}`}>
          <Grip x={X(Td)} y={Y(top)} color={C.orange} r={9} dir="y" />
        </DragX>
        <Val how={dR1} x={X(Td) + 14} y={Y(top) + (top > 0.9 ? 16 : -10)} fontSize={11.5} fontWeight={700} fill={C.orange} style={halo}>
          1 回後 {tn(r1, 2)}
        </Val>
        {/* 値 */}
        <Val how={dH} x={x0} y={272} fontSize={13} fontWeight={700} fill={C.orange}>
          減衰定数 <tspan fontStyle="italic"><SymT id="s_hdamp">h</SymT></tspan> = {pct}
        </Val>
        <Val how={dHalf} x={x0 + 180} y={272} fontSize={13} fontWeight={700} fill={C.ink}>
          {h > 0 ? `半分になるまで ${tn(nHalf, 1)} 回` : '揺れは減らない'}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>紺の線が、放した後の揺れ。橙の点線は、山の高さを結んだ線(包絡線)で、1 周期ごとに同じ割合で下がる。</>,
          <>
            減衰定数 <SymB id="s_hdamp">h</SymB> = 5% では、1 回で約 0.73 倍、5 回で約 0.2 倍になる。h = 2%(鋼の構造でよく使う値)なら、ずっと長く揺れる。
          </>,
          <>減衰は、地震のときの揺れの大きさ(特に共振するとき)を大きく左右する。値を少し変えるだけで応答が変わるので、使った値と根拠を確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図6-3: 共振(揺する振動数の比をつかんで左右に動かす) */
export function ResonanceFig() {
  const [beta, setBeta] = useState(0.5);
  const [h, setH] = useState(0.05);
  const svg = useRef<SVGSVGElement>(null);
  const T = natural(SDOF.m, SDOF.k).T;
  const x0 = 56;
  const kx = 132;
  const y0 = 286;
  const ky = 18.5;
  const RMAX = 12;
  const X = (b: number) => x0 + kx * b;
  const Y = (v: number) => y0 - ky * Math.min(v, RMAX);
  const curve = (hh: number) =>
    Array.from({ length: 301 }, (_, i) => i * 0.01)
      .map((b, i) => `${i ? 'L' : 'M'}${X(b).toFixed(1)},${Y(accelRatio(b, hh)).toFixed(1)}`)
      .join('');
  const Ra = accelRatio(beta, h);
  const setTo = (v: number) => setBeta(Math.min(3, Math.max(0.05, Math.round(v * 20) / 20)));
  const peak = accelRatio(1, h);
  const zone = beta < 0.75 ? '地面とほぼ同じに揺れる(少し大きい)' : beta <= 1.25 ? '共振: 地面よりずっと大きく揺れる' : beta < Math.SQRT2 ? '共振の山の右の裾: まだ地面より大きい' : '地面より小さく揺れる(免震の考え方)';
  const dB: Derivation = {
    title: `振動数比 β = ${tn(beta, 2)}`,
    lines: [String.raw`\beta = ${tn(beta, 2)}\ \ (\text{つかんで動かした値})`, String.raw`\text{揺する周期} = \frac{T}{\beta} = \frac{${tn(T, 3)}}{${tn(beta, 2)}} = ${tn(T / beta, 3)}\ \text{s}`],
    note: '地面を揺する振動数 ÷ 構造の固有振動数。β が小さいほど、ゆっくり揺する。',
  };
  const dRa: Derivation = {
    title: `加速度の倍率 Ra = ${tn(Ra, 2)}`,
    lines: [String.raw`R_a = \frac{\sqrt{1 + (2h\beta)^2}}{\sqrt{(1 - \beta^2)^2 + (2h\beta)^2}}`, String.raw`= \frac{\sqrt{1 + (2 \times ${tn(h, 2)} \times ${tn(beta, 2)})^2}}{\sqrt{(1 - ${tn(beta, 2)}^2)^2 + (2 \times ${tn(h, 2)} \times ${tn(beta, 2)})^2}} = ${tn(Ra, 2)}`],
    note: '地面を正弦波で揺すり続け、揺れが落ち着いた後の、質量の加速度の振幅 ÷ 地面の加速度の振幅。',
  };
  const dPeak: Derivation = {
    title: `β = 1 の倍率 = ${tn(peak, 1)}`,
    lines: [String.raw`\beta = 1:\ \ R_a = \frac{\sqrt{1 + 4h^2}}{2h} = \frac{\sqrt{1 + 4 \times ${tn(h, 2)}^2}}{2 \times ${tn(h, 2)}} = ${tn(peak, 1)}`],
    note: '共振のときの倍率は、ほぼ 1/(2h)。減衰が半分なら、倍率は約 2 倍。',
  };
  return (
    <Fig n="6-3" title="共振: 揺する周期が固有周期に近いと、揺れが何倍にもなる" caption={`地面を一定の振幅の正弦波で揺すり続けたとき(図6-1 の例、T = ${tn(T, 3)} s)。縦軸は 12 で切ってある。`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">減衰定数</span>
        <Seg value={h} options={[[0.02, '2%'], [0.05, '5%'], [0.2, '20%']]} onChange={setH} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">線の上の点(○)をつかんで左右に動かすと、揺する速さ(振動数比)が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 330" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="振動数比と加速度の倍率">
        {/* 模型の小さな絵 */}
        <g transform="translate(340,58)">
          <rect x={-10} y={-26} width={44} height={20} fill="#dbe3f0" stroke={NAVY} />
          <text x={12} y={-12} textAnchor="middle" fontSize={11} fontStyle="italic" fill={NAVY}>
            <SymT id="s_mass">m</SymT>
          </text>
          <line x1={12} y1={-6} x2={12} y2={36} stroke={NAVY} strokeWidth={3} />
          <rect x={-22} y={36} width={68} height={8} fill="#e8e2d6" stroke={GRAY} />
          <Arrow x1={12} y1={56} x2={60} y2={56} color={C.violet} w={1.5} />
          <Arrow x1={12} y1={56} x2={-36} y2={56} color={C.violet} w={1.5} />
          <text x={12} y={72} textAnchor="middle" fontSize={10.5} fill={C.violet}>
            地面を正弦波で揺する
          </text>
        </g>
        <line x1={x0} y1={y0} x2={X(3)} y2={y0} stroke={C.axis} />
        <line x1={x0} y1={y0} x2={x0} y2={Y(RMAX) - 6} stroke={C.axis} />
        {[0, 2, 4, 6, 8, 10, 12].map((v) => (
          <text key={v} x={x0 - 5} y={Y(v) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        {[0, 1, 2, 3].map((v) => (
          <text key={v} x={X(v)} y={y0 + 15} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={X(3)} y={y0 + 30} textAnchor="end" fontSize={10.5} fill={C.dim}>
          振動数比 <SymT id="s_betaf">β</SymT>
        </text>
        <text x={x0 + 6} y={Y(RMAX) - 4} fontSize={10.5} fill={C.dim}>
          加速度の倍率 <SymT id="s_Ra">Ra</SymT>
        </text>
        <line x1={x0} y1={Y(1)} x2={X(3)} y2={Y(1)} stroke={GRAY} strokeDasharray="3 3" />
        <line x1={X(1)} y1={y0} x2={X(1)} y2={Y(RMAX)} stroke={C.violet} strokeDasharray="3 3" strokeOpacity={0.6} />
        <line x1={X(Math.SQRT2)} y1={y0} x2={X(Math.SQRT2)} y2={Y(3)} stroke={C.violet} strokeDasharray="3 3" strokeOpacity={0.6} />
        <text x={X(Math.SQRT2) + 4} y={Y(3) - 3} fontSize={10.5} fill={C.violet}>
          √2
        </text>
        {[0.02, 0.05, 0.2]
          .filter((v) => v !== h)
          .map((v) => (
            <path key={v} d={curve(v)} fill="none" stroke={GRAY} strokeWidth={1.2} strokeOpacity={0.5} />
          ))}
        <path d={curve(h)} fill="none" stroke={NAVY} strokeWidth={2.5} />
        <Val how={dPeak} x={X(1) + 6} y={peak > RMAX ? Y(RMAX) + 12 : Y(peak) - 4} fontSize={11.5} fontWeight={700} fill={C.violet} style={halo}>
          {peak > RMAX ? `↑ 山は ${tn(peak, 0)}(切ってある)` : `山 ${tn(peak, 1)}`}
        </Val>
        <line x1={X(beta)} y1={y0} x2={X(beta)} y2={Y(Ra)} stroke={NAVY} strokeDasharray="2 3" strokeOpacity={0.6} />
        <DragX svg={svg} hit={{ x: X(beta) - 22, y: Y(Ra) - 22, w: 44, h: 44 }} onX={(px) => setTo((px - x0) / kx)} onStep={(dd) => setTo(beta + dd * 0.05)} label="振動数比" valueText={`β = ${tn(beta, 2)}`}>
          <Grip x={X(beta)} y={Y(Ra)} color={NAVY} r={9} />
        </DragX>
        <Val how={dRa} x={X(beta) + (beta > 2.2 ? -16 : 16)} y={Y(Ra) + (Ra > 10 ? 22 : -10)} textAnchor={beta > 2.2 ? 'end' : 'start'} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_Ra">Ra</SymT> = {tn(Ra, 2)}
        </Val>
        <Val how={dB} x={x0} y={318} fontSize={13} fontWeight={700} fill={C.ink}>
          <SymT id="s_betaf">β</SymT> = {tn(beta, 2)}(揺する周期 {tn(T / beta, 2)} s)
        </Val>
      </svg>
      <p className={`mt-1 rounded-lg px-3 py-2 text-[14px] ${beta > 0.75 && beta <= 1.25 ? 'bg-rose-50' : 'bg-studio-800'}`}>
        <b>{zone}</b>
      </p>
      <HowToRead
        items={[
          <>横軸は、地面を揺する振動数 ÷ 構造の固有振動数。左ほどゆっくり、右ほど速く揺する。縦軸は、質量の加速度が地面の何倍か。</>,
          <>β = 1(揺する周期 = 固有周期)の近くで、揺れが何倍にもなる(共振)。山の高さは、減衰でほぼ決まる(約 1/(2h))。灰色の線は、ほかの減衰定数の場合。</>,
          <>β が √2 より大きい(揺れが固有周期よりずっと速い)と、質量は地面より小さく揺れる。固有周期を長くして地震の揺れを伝えにくくするのが免震。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図6-4: 応答スペクトル(スペクトルの点をつかんで、固有周期を変える) */
export function SpectrumFig() {
  const [T, setT] = useState(0.32);
  const [h, setH] = useState(0.05);
  const svg = useRef<SVGSVGElement>(null);
  const ag = groundMotion();
  const sp = useMemo(() => spectrum(h), [h]);
  const res = useMemo(() => respond(T, h, ag), [T, h, ag]);
  const iPga = useMemo(() => ag.reduce((b, v, i) => (Math.abs(v) > Math.abs(ag[b]) ? i : b), 0), [ag]);
  const tx0 = 50;
  const tkx = 20.5;
  const TX = (t: number) => tx0 + tkx * t;
  const p1 = 62;
  const p2 = 160;
  const kA = 9; // ① の 1 m/s² あたりの px
  const kAr = 3; // ② の 1 m/s² あたりの px(① の 1/3)
  const wave = (arr: number[], yc: number, ka: number) =>
    arr
      .filter((_, i) => i % 2 === 0)
      .map((v, i) => `${i ? 'L' : 'M'}${TX(i * 2 * GM_DT).toFixed(1)},${(yc - ka * v).toFixed(1)}`)
      .join('');
  const sx0 = 50;
  const skx = 136;
  const sy0 = 456;
  const sky = 17.5;
  const SX = (t: number) => sx0 + skx * t;
  const SY = (a: number) => sy0 - sky * a;
  const spPath = [{ T: 0, Sa: PGA }, ...sp].map((p, i) => `${i ? 'L' : 'M'}${SX(p.T).toFixed(1)},${SY(p.Sa).toFixed(1)}`).join('');
  const setTo = (v: number) => setT(Math.min(3, Math.max(0.04, Math.round(v / 0.02) * 0.02)));
  const Tl = Number(T.toFixed(2));
  const w = (2 * Math.PI) / Tl;
  const pct = `${tn(h * 100)}%`;
  const dPga = given(`地面の最大加速度 amax = ${PGA} m/s²`, String.raw`a_{\max} = ${PGA}\ \text{m/s}^2\ \ (\text{与えた値。人工の波の最大値をそろえた})`, `説明用の人工の地震動(いろいろな周期の波を足し合わせ、強い揺れが約 8 秒続く形にした)。${PGA} m/s² は重力の加速度の約 ${tn(PGA / G, 2)} 倍。`);
  const dTn = given(`固有周期 T = ${tn(Tl, 2)} s`, String.raw`T = ${tn(Tl, 2)}\ \text{s}\ \ (\text{つかんで動かした値})`, 'スペクトルの横軸。周期の違う1自由度系を、一つずつ取り替えて揺らすと考える。');
  const dSa: Derivation = {
    title: `T = ${tn(Tl, 2)} s の応答加速度 Sa = ${tn(res.Sa, 2)} m/s²`,
    lines: [String.raw`S_a = \max|a(t)| = ${tn(res.Sa, 2)}\ \text{m/s}^2`, String.raw`\frac{S_a}{a_{\max}} = \frac{${tn(res.Sa, 2)}}{${PGA}} = ${tn(res.Sa / PGA, 2)}`],
    note: `固有周期 ${tn(Tl, 2)} s・減衰 ${pct} の1自由度系の運動方程式を、この地震動で数値計算した(ニューマークの平均加速度法、時間の刻み ${GM_DT / 4} s)。a(t) は質量の絶対加速度で、図の②の線。その最大値。`,
  };
  const dSd: Derivation = {
    title: `T = ${tn(Tl, 2)} s の最大変位 Sd = ${tn(res.Sd * 1000, 1)} mm`,
    lines: [String.raw`S_d = \max|u(t)| = ${tn(res.Sd * 1000, 1)}\ \text{mm}`, String.raw`\omega^2 S_d = \left(\frac{2\pi}{${tn(Tl, 2)}}\right)^2 \times ${tn(res.Sd, 4)} = ${tn(w * w * res.Sd, 2)}\ \text{m/s}^2\ \ (\approx S_a)`],
    note: '同じ計算の、地面に対する変位の最大値。減衰が小さいとき、ω² Sd は Sa に近い(擬似加速度)。周期が長いほど、加速度は小さく、変位は大きい。',
  };
  return (
    <Fig n="6-4" title="応答スペクトル: 周期の違う1自由度系を、同じ地震で揺らした最大の加速度" caption={`説明用の人工の地震動(最大 ${PGA} m/s²)。実際の地震の記録や、基準の設計スペクトルではない。スペクトルは 0.02 s ごとに数値計算した値を結んだ。`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">減衰定数</span>
        <Seg value={h} options={[[0.02, '2%'], [0.05, '5%'], [0.1, '10%']]} onChange={setH} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">③ のスペクトルの点(○)をつかんで左右に動かすと、固有周期が変わり、② の揺れ方も変わる。</p>
      <svg ref={svg} viewBox="0 0 480 520" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="地震動と、1自由度系の応答と、加速度応答スペクトル">
        <text x={14} y={20} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ① 地面の加速度(地震動)
        </text>
        <line x1={tx0} y1={p1} x2={TX(20)} y2={p1} stroke={C.axis} strokeWidth={0.8} />
        <path d={wave(ag, p1, kA)} fill="none" stroke={GRAY} strokeWidth={0.9} />
        <circle cx={TX(iPga * GM_DT)} cy={p1 - kA * ag[iPga]} r={3.5} fill={C.red} />
        <Val how={dPga} x={TX(iPga * GM_DT) + 8} y={p1 - kA * ag[iPga] + (ag[iPga] > 0 ? 2 : 10)} fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          最大 {PGA} m/s²
        </Val>
        <text x={14} y={114} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ② 固有周期 {tn(Tl, 2)} s の1自由度系の加速度(縦は ① の 1/3)
        </text>
        <line x1={tx0} y1={p2} x2={TX(20)} y2={p2} stroke={C.axis} strokeWidth={0.8} />
        <path d={wave(res.acc, p2, kAr)} fill="none" stroke={NAVY} strokeWidth={0.9} />
        <circle cx={TX(res.iMax * GM_DT)} cy={p2 - kAr * res.acc[res.iMax]} r={3.5} fill={C.orange} />
        <Val how={dSa} x={TX(res.iMax * GM_DT) + 8} y={p2 - kAr * res.acc[res.iMax] + (res.acc[res.iMax] > 0 ? 2 : 10)} fontSize={11.5} fontWeight={700} fill={C.orange} style={halo}>
          最大 {tn(res.Sa, 2)}
        </Val>
        {[0, 5, 10, 15, 20].map((t) => (
          <text key={t} x={TX(t)} y={p2 + 44} textAnchor="middle" fontSize={10} fill={C.dim}>
            {t}
          </text>
        ))}
        <text x={TX(20)} y={p2 + 58} textAnchor="end" fontSize={10} fill={C.dim}>
          時間 <tspan fontStyle="italic"><SymT id="s_tsec">t</SymT></tspan>(s)
        </text>
        {/* スペクトル */}
        <text x={14} y={236} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ③ 加速度応答スペクトル(減衰 {pct})
        </text>
        <line x1={sx0} y1={sy0} x2={SX(3)} y2={sy0} stroke={C.axis} />
        <line x1={sx0} y1={sy0} x2={sx0} y2={SY(11)} stroke={C.axis} />
        {[0, 2, 4, 6, 8, 10].map((v) => (
          <g key={v}>
            <line x1={sx0} y1={SY(v)} x2={SX(3)} y2={SY(v)} stroke={C.grid} strokeWidth={0.6} />
            <text x={sx0 - 5} y={SY(v) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
              {v}
            </text>
          </g>
        ))}
        {[0, 0.5, 1, 1.5, 2, 2.5, 3].map((v) => (
          <text key={v} x={SX(v)} y={sy0 + 15} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={SX(3)} y={sy0 + 30} textAnchor="end" fontSize={10.5} fill={C.dim}>
          固有周期 <tspan fontStyle="italic"><SymT id="s_Tn">T</SymT></tspan>(s)
        </text>
        <text x={sx0 + 6} y={SY(11) - 4} fontSize={10.5} fill={C.dim}>
          <SymT id="s_Sa">Sa</SymT>(m/s²)
        </text>
        <line x1={sx0} y1={SY(PGA)} x2={SX(3)} y2={SY(PGA)} stroke={C.red} strokeDasharray="4 3" strokeOpacity={0.7} />
        <text x={SX(3)} y={SY(PGA) - 4} textAnchor="end" fontSize={10.5} fill={C.red}>
          地面の最大
        </text>
        <path d={spPath} fill="none" stroke={NAVY} strokeWidth={2.2} />
        <line x1={SX(Tl)} y1={sy0} x2={SX(Tl)} y2={SY(res.Sa)} stroke={NAVY} strokeDasharray="2 3" strokeOpacity={0.6} />
        <DragX svg={svg} hit={{ x: SX(Tl) - 22, y: SY(res.Sa) - 22, w: 44, h: 44 }} onX={(px) => setTo((px - sx0) / skx)} onStep={(dd) => setTo(Tl + dd * 0.02)} label="固有周期" valueText={`${tn(Tl, 2)} s`}>
          <Grip x={SX(Tl)} y={SY(res.Sa)} color={C.orange} r={9} />
        </DragX>
        <Val how={dSa} x={SX(Tl) + (Tl > 2 ? -16 : 16)} y={SY(res.Sa) - 8} textAnchor={Tl > 2 ? 'end' : 'start'} fontSize={12.5} fontWeight={700} fill={C.orange} style={halo}>
          <SymT id="s_Sa">Sa</SymT> = {tn(res.Sa, 2)}
        </Val>
        <Val how={dTn} x={sx0} y={510} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_Tn">T</SymT> = {tn(Tl, 2)} s
        </Val>
        <Val how={dSd} x={sx0 + 120} y={510} fontSize={12.5} fontWeight={700} fill={C.ink}>
          最大変位 <SymT id="s_Sdisp">Sd</SymT> = {tn(res.Sd * 1000, 1)} mm
        </Val>
      </svg>
      <HowToRead
        items={[
          <>① は地面の揺れ(加速度の記録)。② は、固有周期 T の1自由度系(図6-1 の模型)を、その揺れで揺らしたときの質量の加速度。② の最大値(橙の点)を、③ の T の位置に打つ。</>,
          <>周期を 0.02 s ずつ変えて同じことを繰り返し、点を結んだのが ③ の応答スペクトル。周期がとても短い(硬い)と、質量は地面と同じに動くので、地面の最大値(赤の点線)に近づく。</>,
          <>地震動が強く含む周期の近くで共振して大きくなり、周期が長いほど小さくなる(そのかわり変位は大きくなる)。凸凹は、この 1 つの地震動に特有のもの。設計では、多くの地震を包むなめらかな形(設計スペクトル)を使う。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図6-5: 地震時の慣性力(高架水槽の水面をつかんで、水の量を変える) */
export function TankFig() {
  const [hw, setHw] = useState(2);
  const svg = useRef<SVGSVGElement>(null);
  const r = tank(hw);
  const ky = 21;
  const gy = 318;
  const Y = (z: number) => gy - ky * z;
  const cx = 118;
  const tw = 5 * ky; // 水槽の幅 5 m(面積 25 m²)
  const legHalf = 34;
  const kF = 0.055; // 1 kN あたりの px
  const setTo = (v: number) => setHw(Math.min(4, Math.max(0, Math.round(v * 4) / 4)));
  const sx0 = 322;
  const skx = 140;
  const sy0 = 212;
  const sky = 13;
  const SX = (t: number) => sx0 + skx * t;
  const SY = (a: number) => sy0 - sky * a;
  const sp = spectrum(TANK.h);
  const spPath = [{ T: 0, Sa: PGA }, ...sp.filter((p) => p.T <= 1)].map((p, i) => `${i ? 'L' : 'M'}${SX(p.T).toFixed(1)},${SY(p.Sa).toFixed(1)}`).join('');
  const dHw = given(`水深 ${tn(hw, 2)} m`, String.raw`${tn(hw, 2)}\ \text{m}\ \ (\text{つかんで動かした値})`, '水槽の中の水の深さ(水槽の高さは 4 m)。');
  const dMw: Derivation = {
    title: `水の質量 mw = ${tn(r.mw)} t`,
    lines: [String.raw`m_w = ${TANK.area}\ \text{m}^2 \times ${tn(hw, 2)}\ \text{m} \times 1\ \text{t/m}^3 = ${tn(r.mw)}\ \text{t}`],
    note: '水槽の底の面積 25 m²(5 m × 5 m)× 水深。水 1 m³ は 1 t。',
  };
  const dM0 = given(`空の水槽の質量 m0 = ${TANK.m0} t`, String.raw`m_0 = ${TANK.m0}\ \text{t}\ \ (\text{与えた値})`, '水槽と架台の上部の質量(脚の質量は無視した)。図6-1 の例と同じ 100 t。');
  const dM: Derivation = {
    title: `揺れる質量 m = ${tn(r.m)} t`,
    lines: [String.raw`m = m_0 + m_w = ${TANK.m0} + ${tn(r.mw)} = ${tn(r.m)}\ \text{t}`],
    note: '水を、水槽と一緒に動く質量として加えた(付加質量)。実際の水槽では、水の一部は水面が揺れる動き(スロッシング)をするので、一緒に動く部分と分けて考える。',
  };
  const dT: Derivation = {
    title: `固有周期 T = ${tn(r.T, 3)} s`,
    lines: [String.raw`T = 2\pi\sqrt{\frac{m}{k}} = 2\pi\sqrt{\frac{${tn(r.m)}}{${KTEX[TANK.k]}}} = ${tn(r.T, 3)}\ \text{s}`],
    note: '脚の剛性 k = 4.0×10⁴ kN/m(与えた値)。水が増えると周期が長くなる。',
  };
  const dSa: Derivation = {
    title: `応答加速度 Sa = ${tn(r.Sa, 2)} m/s²`,
    lines: [String.raw`S_a = ${tn(r.Sa, 2)}\ \text{m/s}^2\ \ (T = ${tn(r.T, 3)}\ \text{s},\ h = 5\%)`],
    note: '図6-4 と同じ人工の地震動で、この固有周期・減衰 5% の1自由度系を数値計算した最大の加速度(右の小さなスペクトルの点)。',
  };
  const dF: Derivation = {
    title: `慣性力 F = ${cm(r.F)} kN`,
    lines: [String.raw`F = m\,S_a = ${tn(r.m)} \times ${tn(r.Sa, 2)} = ${tc(r.F)}\ \text{kN}`],
    note: 't × m/s² = kN。重心に、揺れの向きに働く(向きは揺れとともに左右に入れかわる。図は右向きの瞬間)。',
  };
  const dKh: Derivation = {
    title: `水平震度 kh = ${tn(r.kh, 2)}`,
    lines: [String.raw`k_h = \frac{F}{W} = \frac{S_a}{g} = \frac{${tn(r.Sa, 2)}}{${G}} = ${tn(r.kh, 2)}`],
    note: '重さの何割の横の力がかかるか。この人工の地震動は強い揺れで、弾性のままなら重さの 8〜9 割の横の力になる。',
  };
  const dHg: Derivation = {
    title: `重心の高さ hg = ${tn(r.hg, 2)} m`,
    lines: [String.raw`h_g = \frac{m_0 \times ${TANK.cg0} + m_w \times (${TANK.leg} + ${tn(hw, 2)}/2)}{m}`, String.raw`= \frac{${TANK.m0} \times ${TANK.cg0} + ${tn(r.mw)} \times ${tn(TANK.leg + hw / 2, 3)}}{${tn(r.m)}} = ${tn(r.hg, 2)}\ \text{m}`],
    note: `空の水槽の重心は地面から ${TANK.cg0} m(与えた値)、水の重心は水槽の底(${TANK.leg} m)+ 水深の半分。`,
  };
  const dMot: Derivation = {
    title: `根元の転倒モーメント M = ${cm(r.M)} kN·m`,
    lines: [String.raw`M = F\,h_g = ${tc(r.F)} \times ${tn(r.hg, 2)} = ${tc(r.M)}\ \text{kN·m}`],
    note: '慣性力が根元を回そうとする力。脚の軸力(片側は引張・片側は圧縮)と、基礎の浮き上がり・転倒の照査に効く。',
  };
  const dQ: Derivation = {
    title: `根元のせん断力 Q = ${cm(r.F)} kN`,
    lines: [String.raw`Q = F = ${tc(r.F)}\ \text{kN}`],
    note: '横の力のつり合いから、脚の根元(基礎)が慣性力と同じ大きさの横の力を受け持つ(灰色の矢印、向きは逆)。',
  };
  const yTop = TANK.leg + TANK.height;
  const xL = cx - tw / 2;
  const xR = cx + tw / 2;
  const Fl = kF * r.F;
  return (
    <Fig n="6-5" title="地震の慣性力: 質量 × 応答加速度が、重心に働く" caption="脚の上の水槽(脚 8 m・水槽の高さ 4 m・底 5 m × 5 m)。質量は水槽の位置に集まるとし、水はすべて水槽と一緒に動くとした(スロッシングは考えない)。慣性力の矢印の長さは力に比例。">
      <p className="text-[13px] text-ink-dim">水槽の水面(○)をつかんで上下に動かすと、水の量が変わる。数値と記号は押すと求め方・説明が出る。</p>
      <svg ref={svg} viewBox="0 0 480 400" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="高架水槽の慣性力と、応答スペクトル">
        <Ground x1={20} x2={230} y={gy} />
        {/* 脚と筋かい */}
        <line x1={cx - legHalf} y1={gy} x2={cx - legHalf} y2={Y(TANK.leg)} stroke={NAVY} strokeWidth={3.5} />
        <line x1={cx + legHalf} y1={gy} x2={cx + legHalf} y2={Y(TANK.leg)} stroke={NAVY} strokeWidth={3.5} />
        {[0, 1].map((i) => (
          <g key={i}>
            <line x1={cx - legHalf} y1={Y(4 * i)} x2={cx + legHalf} y2={Y(4 * i + 4)} stroke={NAVY} strokeWidth={1.2} />
            <line x1={cx + legHalf} y1={Y(4 * i)} x2={cx - legHalf} y2={Y(4 * i + 4)} stroke={NAVY} strokeWidth={1.2} />
          </g>
        ))}
        <line x1={cx - legHalf} y1={Y(4)} x2={cx + legHalf} y2={Y(4)} stroke={NAVY} strokeWidth={1.2} />
        {/* 水槽 */}
        <rect x={xL} y={Y(yTop)} width={tw} height={ky * TANK.height} fill="#f4f6fa" stroke={NAVY} strokeWidth={2} />
        {hw > 0 && <rect x={xL + 1} y={Y(TANK.leg + hw)} width={tw - 2} height={ky * hw - 1} fill={WATER} fillOpacity={0.22} />}
        <line x1={xL} y1={Y(TANK.leg + hw)} x2={xR} y2={Y(TANK.leg + hw)} stroke={WATER} strokeWidth={1.4} strokeDasharray="5 3" />
        <DragX svg={svg} axis="y" hit={{ x: xL, y: Y(TANK.leg + hw) - 22, w: tw + 24, h: 44 }} onX={(py) => setTo((gy - py) / ky - TANK.leg)} onStep={(dd) => setTo(hw + dd * 0.25)} label="水槽の水深" valueText={`${tn(hw, 2)} m`}>
          <Grip x={xR + 2} y={Y(TANK.leg + hw)} color={WATER} r={9} dir="y" />
        </DragX>
        <Val how={dHw} x={xL - 6} y={Y(TANK.leg + hw) + (hw > 3.4 ? 14 : -4)} textAnchor="end" fontSize={11.5} fontWeight={700} fill={WATER} style={halo}>
          水深 {tn(hw, 2)} m
        </Val>
        {/* 重心と慣性力 */}
        <circle cx={cx} cy={Y(r.hg)} r={6} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
        <path d={`M${cx - 6},${Y(r.hg)}L${cx + 6},${Y(r.hg)}M${cx},${Y(r.hg) - 6}L${cx},${Y(r.hg) + 6}`} stroke={C.ink} strokeWidth={1.2} />
        <Arrow x1={cx + 8} y1={Y(r.hg)} x2={cx + 8 + Fl} y2={Y(r.hg)} color={NAVY} w={3} />
        <Val how={dF} x={cx + 12 + Fl} y={Y(r.hg) + 4} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_Fin">F</SymT> = {cm(r.F)} kN
        </Val>
        <Val how={dHg} x={cx - 10} y={Y(r.hg) + (hw < 1 ? -10 : 18)} textAnchor="end" fontSize={11} fontWeight={700} fill={C.ink} style={halo}>
          <SymT id="s_hg">hg</SymT> = {tn(r.hg, 2)} m
        </Val>
        {/* 根元の反力 */}
        <Arrow x1={cx + legHalf + 6 + Fl} y1={gy + 18} x2={cx + legHalf + 6} y2={gy + 18} color={GRAY} w={3} />
        <Val how={dQ} x={cx + legHalf + 10 + Fl} y={gy + 22} fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          <SymT id="s_Qb">Q</SymT> = {cm(r.F)}
        </Val>
        <Val how={dMot} x={20} y={gy + 40} fontSize={12} fontWeight={700} fill={GRAY}>
          根元の <SymT id="s_Mot">M</SymT> = {cm(r.M)} kN·m
        </Val>
        {/* 質量の内訳 */}
        <Val how={dM0} x={xL} y={Y(yTop) - 24} fontSize={11.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_m0">m0</SymT> = {TANK.m0} t
        </Val>
        <Val how={dMw} x={xL + 70} y={Y(yTop) - 24} fontSize={11.5} fontWeight={700} fill={WATER}>
          <SymT id="s_mw">mw</SymT> = {tn(r.mw)} t
        </Val>
        <Val how={dM} x={xL} y={Y(yTop) - 8} fontSize={12} fontWeight={700} fill={C.ink}>
          <SymT id="s_mass">m</SymT> = {tn(r.m)} t
        </Val>
        {/* 小さなスペクトル */}
        <text x={sx0 - 26} y={52} fontSize={12} fontWeight={700} fill={C.ink}>
          図6-4 のスペクトル(5%)
        </text>
        <line x1={sx0} y1={sy0} x2={SX(1)} y2={sy0} stroke={C.axis} />
        <line x1={sx0} y1={sy0} x2={sx0} y2={SY(11)} stroke={C.axis} />
        {[0, 5, 10].map((v) => (
          <text key={v} x={sx0 - 4} y={SY(v) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={SX(v)} y={sy0 + 14} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={SX(1)} y={sy0 + 28} textAnchor="end" fontSize={10} fill={C.dim}>
          <tspan fontStyle="italic"><SymT id="s_Tn">T</SymT></tspan>(s)
        </text>
        <path d={spPath} fill="none" stroke={NAVY} strokeWidth={1.6} />
        <rect x={SX(natural(TANK.m0, TANK.k).T)} y={SY(11)} width={SX(natural(TANK.m0 + 100, TANK.k).T) - SX(natural(TANK.m0, TANK.k).T)} height={sy0 - SY(11)} fill={WATER} fillOpacity={0.08} />
        <circle cx={SX(r.T)} cy={SY(r.Sa)} r={5} fill={C.orange} />
        <Val how={dT} x={sx0} y={252} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_Tn">T</SymT> = {tn(r.T, 3)} s
        </Val>
        <Val how={dSa} x={sx0} y={272} fontSize={12.5} fontWeight={700} fill={C.orange}>
          <SymT id="s_Sa">Sa</SymT> = {tn(r.Sa, 2)} m/s²
        </Val>
        <Val how={dKh} x={sx0} y={292} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <SymT id="s_kh">kh</SymT> = {tn(r.kh, 2)}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>左は、脚の上に水槽が載った構造。⊕ が揺れる質量の重心で、紺の矢印が慣性力(質量 × 応答加速度)。灰色の矢印は、脚の根元(基礎)が受け持つ横の力。</>,
          <>右は図6-4 と同じ地震動の応答スペクトル(横軸は 1 s まで)。水の量を変えると、固有周期が水色の帯の中で動き、応答加速度が上下する。</>,
          <>
            水を入れ忘れると、質量だけでなく周期(読むスペクトルの位置)も、重心の高さも変わる。慣性力は重心に働くので、根元の転倒モーメント <SymB id="s_Mot">M</SymB> = <SymB id="s_Fin">F</SymB> × <SymB id="s_hg">hg</SymB> も変わる。
          </>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図6-6: 強さと粘り(降伏耐力の線をつかんで上下に動かす) */
export function DuctilityFig() {
  const [rf, setRf] = useState(0.5);
  const [rule, setRule] = useState<'energy' | 'disp'>('energy');
  const svg = useRef<SVGSVGElement>(null);
  const T = natural(SDOF.m, SDOF.k).T;
  const Sa = respond(T, 0.05).Sa;
  const Fe = SDOF.m * Sa;
  const Fy = rf * Fe;
  const d = ductility(Fe, Fy, rule, SDOF.k);
  const mm = (v: number) => v * 1000;
  const x0 = 56;
  const kx = 6.1; // 1 mm あたりの px
  const y0 = 300;
  const ky = 0.24; // 1 kN あたりの px
  const X = (v: number) => x0 + kx * mm(v);
  const Y = (f: number) => y0 - ky * f;
  const setTo = (v: number) => setRf(Math.min(1, Math.max(0.2, Math.round(v * 20) / 20)));
  const dmaxPx = X(d.dmax);
  const xEnd = Math.min(dmaxPx, 462);
  const dFe: Derivation = {
    title: `弾性のままなら出る力 Fe = ${cm(Fe)} kN`,
    lines: [String.raw`F_e = m\,S_a = ${SDOF.m} \times ${tn(Sa, 2)} = ${tc(Fe)}\ \text{kN}`],
    note: `図6-1 の例(T = ${tn(T, 3)} s)を図6-4 の地震動(減衰 5%)で揺らしたときの、降伏しないと仮定した最大の力。`,
  };
  const dDe: Derivation = {
    title: `弾性のままの最大変位 δe = ${tn(mm(d.de), 1)} mm`,
    lines: [String.raw`\delta_e = \frac{F_e}{k} = \frac{${tc(Fe)}}{${KTEX[SDOF.k]}} = ${tn(mm(d.de), 1)}\ \text{mm}`],
    note: '剛性 k = 4.0×10⁴ kN/m。',
  };
  const dFy: Derivation = {
    title: `降伏耐力 Fy = ${cm(Fy)} kN`,
    lines: [String.raw`F_y = ${tn(rf, 2)}\,F_e = ${tn(rf, 2)} \times ${tc(Fe)} = ${tc(Fy)}\ \text{kN}`],
    note: 'つかんで動かした値(Fe に対する割合)。構造をこの強さで設計すると考える。',
  };
  const dDy: Derivation = {
    title: `降伏変位 δy = ${tn(mm(d.dy), 1)} mm`,
    lines: [String.raw`\delta_y = \frac{F_y}{k} = \frac{${tc(Fy)}}{${KTEX[SDOF.k]}} = ${tn(mm(d.dy), 1)}\ \text{mm}`],
    note: '降伏するまでは、弾性と同じ傾き(剛性)で変形する。',
  };
  const dMu: Derivation =
    rule === 'energy'
      ? {
          title: `必要な塑性率 μ = ${tn(d.mu, 2)}(エネルギー一定則)`,
          lines: [String.raw`\frac{1}{2}F_e\,\delta_e = \frac{1}{2}F_y\,\delta_y + F_y(\delta_{\max} - \delta_y)`, String.raw`\mu = \frac{1}{2}\left\{\left(\frac{F_e}{F_y}\right)^2 + 1\right\} = \frac{1}{2}\left\{\left(\frac{${tc(Fe)}}{${tc(Fy)}}\right)^2 + 1\right\} = ${tn(d.mu, 2)}`],
          note: '弾性の三角形の面積(青)と、降伏した後の台形の面積(橙)が等しくなるまで変形する、と考える。周期の短い構造の目安。',
        }
      : {
          title: `必要な塑性率 μ = ${tn(d.mu, 2)}(変位一定則)`,
          lines: [String.raw`\delta_{\max} = \delta_e\ \ \to\ \ \mu = \frac{\delta_e}{\delta_y} = \frac{F_e}{F_y} = \frac{${tc(Fe)}}{${tc(Fy)}} = ${tn(d.mu, 2)}`],
          note: '降伏してもしなくても、最大変位は同じ、と考える。周期の長い構造の目安。',
        };
  const dDmax: Derivation = {
    title: `最大変位 δmax = ${tn(mm(d.dmax), 1)} mm`,
    lines: [String.raw`\delta_{\max} = \mu\,\delta_y = ${tn(d.mu, 2)} \times ${tn(mm(d.dy), 1)} = ${tn(mm(d.dmax), 1)}\ \text{mm}`],
    note: '強さを下げるほど、大きく変形する。構造の部材が、この変形まで粘れるか(せん断で壊れない・座屈しない)を確かめる。',
  };
  return (
    <Fig n="6-6" title="強さと粘り: 強さを下げると、必要な粘り(塑性率)が増える" caption={`図6-1 の例(m = 100 t、k = 4.0×10⁴ kN/m、T = ${tn(T, 3)} s)。降伏した後は力が増えない(完全弾塑性)とした。エネルギー一定則・変位一定則は、おおまかな目安。`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-dim">考え方</span>
        <Seg value={rule} options={[['energy', 'エネルギー一定則'], ['disp', '変位一定則']]} onChange={setRule} />
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">橙の横線(○)をつかんで上下に動かすと、構造の強さ(降伏耐力)が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 384" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="力と変形の関係、降伏耐力と塑性率">
        <line x1={x0} y1={y0} x2={466} y2={y0} stroke={C.axis} />
        <line x1={x0} y1={y0} x2={x0} y2={Y(1.12 * Fe)} stroke={C.axis} />
        {[0, 20, 40, 60].map((v) => (
          <text key={v} x={x0 + kx * v} y={y0 + 15} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={466} y={y0 + 30} textAnchor="end" fontSize={10.5} fill={C.dim}>
          変位(mm)
        </text>
        {[0, 300, 600, 900].map((v) => (
          <text key={v} x={x0 - 5} y={Y(v) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        <text x={x0 + 6} y={Y(1.12 * Fe) - 4} fontSize={10.5} fill={C.dim}>
          横の力(kN)
        </text>
        {/* 面積 */}
        {rule === 'energy' && (
          <g>
            <path d={`M${X(0)},${Y(0)}L${X(d.de)},${Y(Fe)}L${X(d.de)},${Y(0)}Z`} fill={WATER} fillOpacity={0.12} />
            <path d={`M${X(0)},${Y(0)}L${X(d.dy)},${Y(Fy)}L${xEnd},${Y(Fy)}L${xEnd},${Y(0)}Z`} fill={C.orange} fillOpacity={0.14} />
          </g>
        )}
        <line x1={X(0)} y1={Y(0)} x2={X(d.de)} y2={Y(Fe)} stroke={GRAY} strokeWidth={1.8} strokeDasharray="6 4" />
        <circle cx={X(d.de)} cy={Y(Fe)} r={4} fill={GRAY} />
        <Val how={dFe} x={X(d.de) - 8} y={Y(Fe) - 6} textAnchor="end" fontSize={12} fontWeight={700} fill={GRAY} style={halo}>
          <SymT id="s_Fe">Fe</SymT> = {cm(Fe)} kN
        </Val>
        <line x1={X(d.de)} y1={Y(Fe)} x2={X(d.de)} y2={y0} stroke={GRAY} strokeDasharray="2 3" />
        <Val how={dDe} x={X(d.de)} y={y0 + 44} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={GRAY}>
          <SymT id="s_dele">δe</SymT> = {tn(mm(d.de), 1)}
        </Val>
        <line x1={x0} y1={Y(Fy)} x2={466} y2={Y(Fy)} stroke={C.orange} strokeWidth={1} strokeDasharray="4 4" strokeOpacity={0.5} />
        <path d={`M${X(0)},${Y(0)}L${X(d.dy)},${Y(Fy)}L${xEnd},${Y(Fy)}`} fill="none" stroke={C.orange} strokeWidth={2.8} />
        {dmaxPx > 462 && (
          <text x={462} y={Y(Fy) - 6} textAnchor="end" fontSize={11} fill={C.orange}>
            → 図の外へ
          </text>
        )}
        {dmaxPx <= 462 && <circle cx={dmaxPx} cy={Y(Fy)} r={4.5} fill={C.orange} />}
        <line x1={X(d.dy)} y1={Y(Fy)} x2={X(d.dy)} y2={y0} stroke={C.orange} strokeDasharray="2 3" />
        <Val how={dDy} x={X(d.dy)} y={y0 + 28} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.orange}>
          <SymT id="s_dy">δy</SymT> = {tn(mm(d.dy), 1)}
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: X(d.dy) + 30, y: Y(Fy) - 22, w: 120, h: 44 }} onX={(py) => setTo((y0 - py) / ky / Fe)} onStep={(dd) => setTo(rf + dd * 0.05)} label="降伏耐力" valueText={`Fe の ${tn(rf * 100)}%`}>
          <Grip x={X(d.dy) + 90} y={Y(Fy)} color={C.orange} r={9} dir="y" />
        </DragX>
        <Val how={dFy} x={X(d.dy) + 104} y={Y(Fy) - 8} fontSize={12} fontWeight={700} fill={C.orange} style={halo}>
          <SymT id="s_Fy">Fy</SymT> = {cm(Fy)}
        </Val>
        {/* 値 */}
        <Val how={dMu} x={x0} y={376} fontSize={13} fontWeight={700} fill={C.orange}>
          必要な塑性率 <SymT id="s_mud">μ</SymT> = {tn(d.mu, 2)}
        </Val>
        <Val how={dDmax} x={x0 + 200} y={376} fontSize={13} fontWeight={700} fill={C.ink}>
          <SymT id="s_dmax">δmax</SymT> = {tn(mm(d.dmax), 1)} mm
        </Val>
      </svg>
      <HowToRead
        items={[
          <>灰色の点線は、降伏しないと仮定したときの力と変位の関係。この例では、重さの約 9 割の横の力に耐える強さが要る。</>,
          <>橙の線は、降伏耐力を下げた構造。降伏した後は力が増えないまま、変位が進む。どこまで変位するかを、エネルギー一定則(青と橙の面積が等しい)か、変位一定則(最大変位が同じ)で見積もる。</>,
          <>強さを下げるほど、必要な塑性率が増える。多くの耐震設計は、大地震に対して強さをある程度下げ、そのかわり部材の粘りを確保する。粘りが足りない部材(せん断で壊れる柱など)があると、この前提が成り立たない。</>,
        ]}
      />
    </Fig>
  );
}

