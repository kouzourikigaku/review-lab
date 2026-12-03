import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DRAG_SVG, DragX, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { Arrow } from './figsA11.tsx';
import { BOLT, E, EPS_Y, FAT, NU, SU, SY, column, fatigueLife, fillet, hShape, plate, plateLimit, rectMoment, slip } from './steel.ts';
import type { FatClass, PlateKind } from './steel.ts';

const NAVY = '#1f2a44';
const STEEL = '#334155';
const PLATE = '#cbd5e1';
const WELD = '#475569'; // 溶接のビード(応力の色と混ざらないよう灰色)
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
/** 図の中の数(小数 d 桁まで、末尾の 0 は省く) */
const tn = (v: number, d = 1) => String(Number(v.toFixed(d)));
/** 3桁ごとに , を入れる(画面の文字) */
const cm = (v: number, d = 0) => Number(v.toFixed(d)).toLocaleString('en-US');
/** 3桁ごとに {,} を入れる(式の中) */
const tc = (v: number, d = 0) => cm(v, d).replace(/,/g, '{,}');
/** 縦に動かす図: 図の上ではページを縦にスクロールさせない */
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
/** 与えた値の求め方 */
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });

const dSy = given(`降伏点 σy = ${SY} N/mm²`, String.raw`\sigma_y = ${SY}\ \text{N/mm}^2\ \ (\text{与えた値})`, 'SM400 の例(規格の降伏点は板厚で変わり、厚いほど少し低い)。この単元の計算は、すべてこの値で行う。');

/** 図4-1: 鋼の応力とひずみ */
export function StressStrainFig() {
  const yb = 200;
  const ks = 0.38; // 1 N/mm² あたりの px
  const y = (sg: number) => yb - ks * sg;
  const EST = 1.5; // ひずみ硬化の始まり(%、模式)
  const EU = 15; // 引張強さに届くひずみ(%、模式)
  const EF = 25; // 破断(%、模式)
  const sig = (e: number) => {
    if (e <= EPS_Y * 100) return E * e * 0.01;
    if (e <= EST) return SY;
    if (e <= EU) return SU - (SU - SY) * ((EU - e) / (EU - EST)) ** 2;
    return SU - 0.18 * SU * ((e - EU) / (EF - EU)) ** 2;
  };
  const pts = (e0: number, e1: number, x0: number, kx: number) =>
    [0, EPS_Y * 100, ...Array.from({ length: 161 }, (_, i) => EPS_Y * 100 + ((e1 - EPS_Y * 100) * i) / 160)]
      .filter((e) => e >= e0 && e <= e1)
      .map((e, i) => `${i ? 'L' : 'M'}${(x0 + kx * e).toFixed(1)},${y(sig(e)).toFixed(1)}`)
      .join('');
  // 全体(0〜25%)と、拡大(0〜2%)
  const ax = 48;
  const akx = 8.2;
  const bx = 300;
  const bkx = 80;
  const dSu = given(`引張強さ σu = ${SU} N/mm²`, String.raw`\sigma_u = ${SU}\ \text{N/mm}^2\ \ (\text{与えた値})`, 'SM400 の「400」は、引張強さの下限が 400 N/mm² という意味。降伏点との比(降伏比)σy/σu = 235/400 ≈ 0.59 で、この差が、降伏してから破断するまでの余裕になる。');
  const dEy: Derivation = {
    title: `降伏ひずみ εy ≈ ${tn(EPS_Y, 5)}`,
    lines: [String.raw`\varepsilon_y = \frac{\sigma_y}{E} = \frac{${SY}}{${tc(E)}} = ${tn(EPS_Y, 6)}`],
    note: '降伏するまでは、応力はひずみに比例する(傾きがヤング係数 E)。1 m の部材なら、約 1.2 mm 伸びたところで降伏する。破断までのひずみ(約 20% 以上)は、その 100 倍以上ある。',
  };
  return (
    <Fig
      n="4-1"
      title="鋼は、降伏してからも大きく伸びる(粘り)"
      caption="左: 破断までの全体(横軸はひずみ %)。弾性の部分は細すぎて、縦の線に見える。右: はじめの 2% を拡大。降伏した後、力をほぼ保ったまま伸びる(降伏棚)。その後ひずみ硬化で強さが上がる。降伏棚の長さ・ひずみ硬化・破断のひずみは模式(鋼の種類で違う)。点線の下線の数値は、押すと求め方が出る。"
    >
      <svg viewBox="0 0 480 232" className="w-full" role="group" aria-label="鋼の応力とひずみの関係">
        {/* 全体 */}
        <text x={8} y={18} fontSize={13} fontWeight={700} fill={C.ink}>
          破断まで
        </text>
        <line x1={ax} y1={yb} x2={ax + akx * 27} y2={yb} stroke={C.axis} />
        <line x1={ax} y1={yb} x2={ax} y2={30} stroke={C.axis} />
        <line x1={ax} y1={y(SY)} x2={ax + akx * 27} y2={y(SY)} stroke={C.dim} strokeDasharray="3 3" />
        <path d={pts(0, EF, ax, akx)} fill="none" stroke={STEEL} strokeWidth={2.5} />
        <text x={ax + akx * EF + 2} y={y(sig(EF)) + 4} fontSize={11.5} fill={C.dim}>
          破断
        </text>
        <Val how={dSu} x={ax + akx * EU} y={y(SU) + 20} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={STEEL} style={halo}>
          引張強さ <SymT id="s_su">σu</SymT> = {SU}
        </Val>
        <text x={ax + akx * 6} y={y(sig(6)) + 24} fontSize={11.5} fill={C.dim}>
          ひずみ硬化
        </text>
        <Val how={dSy} x={ax + 6} y={y(SY) + 16} fontSize={12.5} fontWeight={700} fill={C.yld} style={halo}>
          降伏点 <SymT id="s_sy">σy</SymT> = {SY}
        </Val>
        {[0, 10, 20].map((e) => (
          <text key={e} x={ax + akx * e} y={yb + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {e}%
          </text>
        ))}
        <text x={ax + 4} y={38} fontSize={11} fill={C.dim}>
          応力(N/mm²)
        </text>
        {/* 拡大 */}
        <text x={bx - 8} y={18} fontSize={13} fontWeight={700} fill={C.ink}>
          はじめの 2% を拡大
        </text>
        <line x1={bx} y1={yb} x2={bx + bkx * 2.1} y2={yb} stroke={C.axis} />
        <line x1={bx} y1={yb} x2={bx} y2={30} stroke={C.axis} />
        <line x1={bx} y1={y(SY)} x2={bx + bkx * 2.1} y2={y(SY)} stroke={C.dim} strokeDasharray="3 3" />
        <path d={pts(0, 2.05, bx, bkx)} fill="none" stroke={STEEL} strokeWidth={2.5} />
        <line x1={bx + bkx * EPS_Y * 100} y1={y(SY)} x2={bx + bkx * EPS_Y * 100} y2={yb} stroke={C.yld} strokeDasharray="2 2" />
        <text x={bx + bkx * 0.8} y={y(SY) - 8} textAnchor="middle" fontSize={11.5} fill={C.dim}>
          降伏棚(力を保ったまま伸びる)
        </text>
        <text x={bx + 14} y={y(120)} fontSize={11.5} fill={C.dim}>
          ← 弾性(傾き <SymT id="s_E">E</SymT>)
        </text>
        <Val how={dEy} x={bx + bkx * EPS_Y * 100 + 4} y={yb - 8} fontSize={12} fontWeight={700} fill={C.yld}>
          <SymT id="s_eyst">εy</SymT> ≈ {tn(EPS_Y, 4)}
        </Val>
        {[1, 2].map((e) => (
          <text key={e} x={bx + bkx * e} y={yb + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {e}%
          </text>
        ))}
        <text x={472} y={yb + 28} textAnchor="end" fontSize={11} fill={C.dim}>
          ひずみ
        </text>
      </svg>
    </Fig>
  );
}

/** 図4-2: 曲げで断面が塑性化する(グラフの点をつかんで、曲率を変える) */
export function PlasticFig() {
  const [mu, setMu] = useState(2);
  const svg = useRef<SVGSVGElement>(null);
  const r = rectMoment(mu);
  const hs = hShape();
  // 断面と応力の分布
  const sx = 34;
  const sw = 44;
  const top = 48;
  const hh = 128;
  const yc = top + hh / 2;
  const ax = 150; // 応力の図の軸
  const kS = 46; // σy あたりの px
  // 上半分(圧縮、左へ)と下半分(引張、右へ)を分けて塗る
  const half = (from: number) =>
    Array.from({ length: 41 }, (_, i) => {
      const u = from * (1 - i / 40);
      const s = Math.max(-1, Math.min(1, mu * u));
      return `L${(ax - kS * s).toFixed(1)},${(yc - (u * hh) / 2).toFixed(1)}`;
    }).join('');
  const profTop = half(1);
  const profBot = half(-1);
  const yl = r.core < 1; // 降伏した部分があるか
  const band = ((1 - r.core) * hh) / 2;
  // グラフ
  const gx0 = 236;
  const gx1 = 462;
  const gy0 = 40;
  const gy1 = 186;
  const MU = 8;
  const GX = (v: number) => gx0 + ((gx1 - gx0) * v) / MU;
  const GY = (m: number) => gy1 - ((gy1 - gy0) * m) / 1.6;
  const curve = Array.from({ length: 161 }, (_, i) => (MU * i) / 160)
    .map((v, i) => `${i ? 'L' : 'M'}${GX(v).toFixed(1)},${GY(rectMoment(v).m).toFixed(1)}`)
    .join('');
  const setTo = (v: number) => setMu(Math.min(MU, Math.max(0.2, Math.round(v * 10) / 10)));
  const dMu = given(`曲率 φ = ${tn(mu)} φy`, String.raw`\frac{\varphi}{\varphi_y} = ${tn(mu)}\ \ (\text{つかんで動かした値})`, '縁が降伏し始めるときの曲率 φy の何倍まで曲げたか。断面のひずみは、中立軸からの距離 × φ の直線(平面保持)。');
  const dM: Derivation =
    mu <= 1
      ? { title: `曲げモーメント M = ${tn(r.m, 3)} My`, lines: [String.raw`\frac{M}{M_y} = \frac{\varphi}{\varphi_y} = ${tn(mu)}`], note: 'まだどこも降伏していない(弾性)。曲げモーメントは曲率に比例する。' }
      : {
          title: `曲げモーメント M = ${tn(r.m, 3)} My`,
          lines: [String.raw`\frac{M}{M_y} = \frac{3}{2} - \frac{1}{2}\left(\frac{\varphi_y}{\varphi}\right)^2 = 1.5 - \frac{0.5}{${tn(mu)}^2} = ${tn(r.m, 3)}`],
          note: '長方形の断面で、縁から降伏が広がった状態。降伏した所の応力は σy で頭打ちになり、真ん中の弾性の芯だけが直線の分布。応力の分布を断面の高さにわたって足し合わせる(上下の力 × 腕の長さ)と、この式になる。',
        };
  const dCore: Derivation = {
    title: `弾性のまま残る芯 = 全高の ${tn(r.core * 100, 0)}%`,
    lines: [String.raw`\frac{\varphi_y}{\varphi} = \frac{1}{${tn(mu)}} = ${tn(r.core, 3)}`],
    note: '縁から測ったひずみが εy に届いた所より外側が降伏する。ひずみは中立軸からの距離 × φ なので、弾性の芯の高さの割合は φy/φ。',
  };
  const dMp: Derivation = {
    title: '長方形の断面の全塑性モーメント Mp = 1.5 My',
    lines: [String.raw`\frac{M_p}{M_y} = \frac{Z_p}{Z} = \frac{1/4}{1/6} = 1.5`],
    note: '幅 b・高さ h の長方形では、断面係数 Z = bh²/6、塑性断面係数 Zp = bh²/4。断面全体が降伏した状態(芯が 0)の曲げで、ここが塑性ヒンジ。曲率をどこまで大きくしても、これを超えない(ひずみ硬化は考えない)。',
  };
  const dH: Derivation = {
    title: `H 形(H-${hs.H}×${hs.B}×${hs.tw}×${hs.tf})の形状係数 f ≈ ${tn(hs.f, 2)}`,
    lines: [
      String.raw`I = \frac{${hs.B} \times ${hs.H}^3 - ${hs.B - hs.tw} \times ${hs.hw}^3}{12} = ${tc(hs.I)}\ \text{mm}^4`,
      String.raw`Z = \frac{I}{${hs.H / 2}} = ${tc(hs.Z)}\ \text{mm}^3`,
      String.raw`Z_p = ${hs.B} \times ${hs.tf} \times ${hs.H - hs.tf} + \frac{${hs.tw} \times ${hs.hw}^2}{4} = ${tc(hs.Zp)}\ \text{mm}^3`,
      String.raw`f = \frac{Z_p}{Z} = \frac{${tc(hs.Zp)}}{${tc(hs.Z)}} = ${tn(hs.f, 3)}`,
    ],
    note: '高さ 400・幅 200・ウェブ厚 8・フランジ厚 13 mm の H 形(角の丸み(フィレット)は無視)。1行目: 断面二次モーメント(外の長方形から、ウェブの両側の空きを引く)。3行目: 中立軸の上下それぞれで、フランジとウェブの面積 × 中立軸からの距離を足したもの。材料が縁に集まっているので、縁が降伏した時点で、耐力の大部分(1/1.12 ≈ 89%)を使っている。',
  };
  return (
    <Fig
      n="4-2"
      title="塑性化: 縁が降伏しても、曲げはまだ増える"
      caption="左: 長方形の断面と、高さ方向の応力の分布(左向きが圧縮、右向きが引張)。赤は降伏した部分。応力は圧縮を青、引張を橙で塗った。右: 曲率と曲げモーメントの関係(どちらも降伏し始めるときの値で割った比)。鋼は完全弾塑性(降伏した後は応力が σy のまま)とした。"
    >
      <p className="text-[13px] text-ink-dim">グラフの点(○)をつかんで左右に動かすと、曲げる量(曲率)が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 228" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="曲げによる断面の塑性化">
        <text x={8} y={20} fontSize={13} fontWeight={700} fill={C.ink}>
          断面
        </text>
        <rect x={sx} y={top} width={sw} height={hh} fill={PLATE} stroke={STEEL} strokeWidth={1.5} />
        {yl && (
          <>
            <rect x={sx} y={top} width={sw} height={band} fill={C.yld} fillOpacity={0.45} />
            <rect x={sx} y={top + hh - band} width={sw} height={band} fill={C.yld} fillOpacity={0.45} />
          </>
        )}
        <line x1={sx - 6} y1={yc} x2={ax + 56} y2={yc} stroke={C.dim} strokeDasharray="3 3" />
        <text x={ax - 50} y={20} fontSize={13} fontWeight={700} fill={C.ink}>
          応力
        </text>
        <line x1={ax} y1={top - 6} x2={ax} y2={top + hh + 6} stroke={C.axis} />
        <line x1={ax - kS} y1={top - 6} x2={ax - kS} y2={top + hh + 6} stroke={C.yld} strokeDasharray="2 3" />
        <line x1={ax + kS} y1={top - 6} x2={ax + kS} y2={top + hh + 6} stroke={C.yld} strokeDasharray="2 3" />
        <path d={`M${ax},${top}${profTop}L${ax},${yc}Z`} fill={C.comp} fillOpacity={0.18} stroke={C.comp} strokeWidth={1.8} />
        <path d={`M${ax},${top + hh}${profBot}L${ax},${yc}Z`} fill={C.tens} fillOpacity={0.18} stroke={C.tens} strokeWidth={1.8} />
        <Val how={dSy} x={ax - kS} y={top + hh + 20} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.yld}>
          −<SymT id="s_sy">σy</SymT>
        </Val>
        <Val how={dSy} x={ax + kS} y={top + hh + 20} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.yld}>
          <SymT id="s_sy">σy</SymT>
        </Val>
        <Val how={dCore} x={8} y={top + hh + 38} fontSize={12} fontWeight={700} fill={C.violet}>
          弾性の芯 = 全高の {tn(r.core * 100, 0)}%
        </Val>
        {/* グラフ */}
        <line x1={gx0} y1={gy1} x2={gx1} y2={gy1} stroke={C.axis} />
        <line x1={gx0} y1={gy1} x2={gx0} y2={gy0 - 10} stroke={C.axis} />
        <text x={gx0 + 4} y={gy0 - 14} fontSize={11} fill={C.dim}>
          <SymT id="s_M">M</SymT>/<SymT id="s_My">My</SymT>
        </text>
        <text x={gx1} y={gy1 + 28} textAnchor="end" fontSize={11} fill={C.dim}>
          曲率 <SymT id="s_curv">φ</SymT>/<SymT id="s_phiy">φy</SymT>
        </text>
        {[1, 2, 4, 8].map((v) => (
          <text key={v} x={GX(v)} y={gy1 + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        {[1, 1.5].map((m) => (
          <g key={m}>
            <line x1={gx0} y1={GY(m)} x2={gx1} y2={GY(m)} stroke={C.grid} />
            <text x={gx0 - 4} y={GY(m) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
              {m}
            </text>
          </g>
        ))}
        <line x1={gx0} y1={GY(hs.f)} x2={gx1} y2={GY(hs.f)} stroke={C.gray} strokeDasharray="4 3" />
        <Val how={dH} x={gx1} y={GY(hs.f) + 14} textAnchor="end" fontSize={11} fontWeight={700} fill={C.dim}>
          H 形なら <SymT id="s_Mp">Mp</SymT> ≈ {tn(hs.f, 2)} <SymT id="s_My">My</SymT>
        </Val>
        <line x1={gx0} y1={GY(1.5)} x2={gx1} y2={GY(1.5)} stroke={C.yld} strokeDasharray="4 3" />
        <Val how={dMp} x={gx1} y={gy0 - 14} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.yld}>
          長方形の <SymT id="s_Mp">Mp</SymT> = 1.5 <SymT id="s_My">My</SymT>(上限)
        </Val>
        <path d={curve} fill="none" stroke={NAVY} strokeWidth={2.2} />
        <DragX svg={svg} hit={{ x: GX(mu) - 22, y: GY(r.m) - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - gx0) / (gx1 - gx0)) * MU)} onStep={(dd) => setTo(mu + dd * 0.2)} label="曲率 φ/φy" valueText={`${tn(mu)} 倍`}>
          <Grip x={GX(mu)} y={GY(r.m)} color={C.violet} r={9} />
        </DragX>
        <Val how={dMu} x={GX(4.3)} y={gy1 - 30} fontSize={12.5} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_curv">φ</SymT> = {tn(mu)} <SymT id="s_phiy">φy</SymT>
        </Val>
        <Val how={dM} x={GX(4.3)} y={gy1 - 12} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_M">M</SymT> = {tn(r.m, 3)} <SymT id="s_My">My</SymT>
        </Val>
      </svg>
    </Fig>
  );
}

/** 図4-3: 柱の座屈(グラフの点をつかんで、柱の長さを変える) */
export function ColumnFig() {
  const rr = 75; // 断面二次半径(mm)
  const [L, setL] = useState(6000);
  const svg = useRef<SVGSVGElement>(null);
  const c = column(L, rr);
  const gx0 = 56;
  const gx1 = 462;
  const gy0 = 26;
  const gy1 = 196;
  const LAM = 200;
  const SMAX = 350;
  const GX = (lam: number) => gx0 + ((gx1 - gx0) * lam) / LAM;
  const GY = (s: number) => gy1 - ((gy1 - gy0) * s) / SMAX;
  const lamMin = Math.PI * Math.sqrt(E / SMAX);
  const euler = Array.from({ length: 101 }, (_, i) => lamMin + ((LAM - lamMin) * i) / 100)
    .map((lam, i) => `${i ? 'L' : 'M'}${GX(lam).toFixed(1)},${GY((Math.PI ** 2 * E) / lam ** 2).toFixed(1)}`)
    .join('');
  const design = Array.from({ length: 201 }, (_, i) => i)
    .map((lam, i) => `${i ? 'L' : 'M'}${GX(lam).toFixed(1)},${GY(column(lam * rr, rr).scr).toFixed(1)}`)
    .join('');
  const setTo = (v: number) => setL(Math.min(15000, Math.max(1500, Math.round(v / 100) * 100)));
  const showE = c.se <= SMAX;
  const dL = given(`柱の長さ L = ${tn(L / 1000)} m`, String.raw`L = ${tc(L)}\ \text{mm}\ \ (\text{つかんで動かした値})`, '両端ピンなので、有効座屈長は部材の長さに等しい。端の支え方が違えば、有効座屈長は変わる(一端固定・他端自由で 2 倍など)。');
  const dR = given(`断面二次半径 r = ${rr} mm`, String.raw`r = \sqrt{\frac{I}{A}} = ${rr}\ \text{mm}\ \ (\text{与えた値})`, '弱軸(曲がりやすい向き)の値。H 形の柱では、ウェブの向きの r が小さく、こちらで座屈する。');
  const dLam: Derivation = { title: `細長比 λ = ${tn(c.lam, 1)}`, lines: [String.raw`\lambda = \frac{L}{r} = \frac{${tc(L)}}{${rr}} = ${tn(c.lam, 1)}`], note: '柱の細長さ。同じ長さでも、r が小さい向き(弱軸)ほど λ は大きい。' };
  const dSe: Derivation = {
    title: `オイラー座屈応力 σe = ${tn(c.se, 1)} N/mm²`,
    lines: [String.raw`\sigma_e = \frac{\pi^2 E}{\lambda^2} = \frac{\pi^2 \times ${tc(E)}}{${tn(c.lam, 1)}^2} = ${tn(c.se, 1)}\ \text{N/mm}^2`],
    note: 'まっすぐで、どこまでも弾性の、理想の柱が座屈する応力。降伏点を超える値が出ても、その前に降伏する。FEM の固有値座屈解析が出すのも、この種類の値。',
  };
  const dLb: Derivation = {
    title: `細長比パラメータ λ̄ = ${tn(c.lb, 3)}`,
    lines: [String.raw`\bar{\lambda} = \frac{\lambda}{\pi}\sqrt{\frac{\sigma_y}{E}} = \frac{${tn(c.lam, 1)}}{\pi}\sqrt{\frac{${SY}}{${tc(E)}}} = ${tn(c.lb, 3)}`],
    note: 'λ̄ = √(σy/σe) と同じ。オイラー座屈応力がちょうど降伏点になる細長さで 1。材料の違う柱を、同じ曲線で比べられる。',
  };
  const branch =
    c.lb <= 0.2
      ? String.raw`\bar{\lambda} = ${tn(c.lb, 3)} \le 0.2 \Rightarrow \frac{\sigma_{cr}}{\sigma_y} = 1`
      : c.lb <= 1
        ? String.raw`\frac{\sigma_{cr}}{\sigma_y} = 1.109 - 0.545\,\bar{\lambda} = 1.109 - 0.545 \times ${tn(c.lb, 3)} = ${tn(c.ratio, 3)}`
        : String.raw`\frac{\sigma_{cr}}{\sigma_y} = \frac{1}{0.773 + \bar{\lambda}^2} = \frac{1}{0.773 + ${tn(c.lb, 3)}^2} = ${tn(c.ratio, 3)}`;
  const dScr: Derivation = {
    title: `設計の曲線による耐荷力 σcr = ${tn(c.scr, 1)} N/mm²`,
    lines: [branch, String.raw`\sigma_{cr} = ${tn(c.ratio, 3)} \times ${SY} = ${tn(c.scr, 1)}\ \text{N/mm}^2`],
    note: '道路橋示方書(平成24年版まで)の、柱の基準耐荷力曲線の形(λ̄ ≦ 0.2 で 1、0.2〜1.0 で直線、1.0 を超えると 1/(0.773 + λ̄²))。初期のたわみと残留応力を見込んだ、実際の柱の強さ。安全率は掛けていない。',
  };
  const dRatio: Derivation = {
    title: `理想の柱と実際の柱の差 σe/σcr = ${tn(c.se / c.scr, 2)}`,
    lines: [String.raw`\frac{\sigma_e}{\sigma_{cr}} = \frac{${tn(c.se, 1)}}{${tn(c.scr, 1)}} = ${tn(c.se / c.scr, 2)}`],
    note: '固有値座屈解析の値(σe)をそのまま耐力とみなすと、この倍率だけ強く見積もることになる。差は λ̄ = 1 の付近で最も大きい。',
  };
  return (
    <Fig
      n="4-3"
      title="柱の座屈: 実際の柱は、理想の柱(オイラー)より弱い"
      caption={`両端ピンの柱。弱軸の断面二次半径 r = ${rr} mm、SM400(σy = ${SY} N/mm²)。緑の点線はオイラー座屈応力(理想の柱)、紺の線は道路橋示方書(平成24年版まで)の基準耐荷力曲線の形(安全率なし)。縦軸は 350 N/mm² で切っている。`}
    >
      <p className="text-[13px] text-ink-dim">紺の線の点(○)をつかんで左右に動かすと、柱の長さ L が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 230" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="柱の細長比と座屈応力">
        <defs>
          <clipPath id="col-clip">
            <rect x={gx0} y={gy0} width={gx1 - gx0} height={gy1 - gy0} />
          </clipPath>
        </defs>
        <line x1={gx0} y1={gy1} x2={gx1} y2={gy1} stroke={C.axis} />
        <line x1={gx0} y1={gy1} x2={gx0} y2={gy0 - 6} stroke={C.axis} />
        <text x={gx0 + 4} y={gy0 - 10} fontSize={11} fill={C.dim}>
          応力(N/mm²)
        </text>
        <text x={gx1} y={gy1 + 28} textAnchor="end" fontSize={11} fill={C.dim}>
          細長比 <SymT id="s_lam">λ</SymT> = <SymT id="s_Lcol">L</SymT>/<SymT id="s_r">r</SymT>
        </text>
        {[50, 100, 150, 200].map((v) => (
          <text key={v} x={GX(v)} y={gy1 + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        {[100, 200, 300].map((s) => (
          <g key={s}>
            <line x1={gx0} y1={GY(s)} x2={gx1} y2={GY(s)} stroke={C.grid} />
            <text x={gx0 - 4} y={GY(s) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
              {s}
            </text>
          </g>
        ))}
        <line x1={gx0} y1={GY(SY)} x2={gx1} y2={GY(SY)} stroke={C.yld} strokeDasharray="2 3" />
        <Val how={dSy} x={gx1} y={GY(SY) - 5} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.yld}>
          <SymT id="s_sy">σy</SymT> = {SY}
        </Val>
        <g clipPath="url(#col-clip)">
          <path d={euler} fill="none" stroke={C.green} strokeWidth={2} strokeDasharray="5 4" />
        </g>
        <text x={GX(118)} y={GY((Math.PI ** 2 * E) / 118 ** 2) - 8} fontSize={11.5} fontWeight={700} fill={C.green} style={halo}>
          オイラー(理想の柱)
        </text>
        <path d={design} fill="none" stroke={NAVY} strokeWidth={2.6} />
        <text x={GX(150)} y={GY(column(150 * rr, rr).scr) + 18} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          実際の柱(設計の曲線)
        </text>
        {showE && (
          <>
            <line x1={GX(c.lam)} y1={GY(c.se)} x2={GX(c.lam)} y2={GY(c.scr)} stroke={C.violet} strokeDasharray="3 3" />
            <circle cx={GX(c.lam)} cy={GY(c.se)} r={4} fill={C.green} />
          </>
        )}
        <DragX svg={svg} hit={{ x: GX(c.lam) - 22, y: GY(c.scr) - 22, w: 44, h: 44 }} onX={(px) => setTo((((px - gx0) / (gx1 - gx0)) * LAM) * rr)} onStep={(dd) => setTo(L + dd * 100)} label="柱の長さ L" valueText={`${tn(L / 1000)} m`}>
          <Grip x={GX(c.lam)} y={GY(c.scr)} color={C.violet} r={9} />
        </DragX>
      </svg>
      <div className="mt-2 grid grid-cols-1 gap-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] sm:grid-cols-2">
        <span>
          長さ <SymB id="s_Lcol">L</SymB> = <ValB how={dL}>{tn(L / 1000)} m</ValB>、<SymB id="s_r">r</SymB> = <ValB how={dR}>{rr} mm</ValB>
        </span>
        <span>
          細長比 <SymB id="s_lam">λ</SymB> = <ValB how={dLam}>{tn(c.lam, 0)}</ValB>(<SymB id="s_lamb">λ̄</SymB> = <ValB how={dLb}>{tn(c.lb, 2)}</ValB>)
        </span>
        <span>
          理想の柱 <SymB id="s_se">σe</SymB> = <ValB how={dSe}>{tn(c.se, 0)} N/mm²</ValB>
        </span>
        <span>
          実際の柱 <SymB id="s_scr">σcr</SymB> = <ValB how={dScr}>{tn(c.scr, 0)} N/mm²</ValB>
        </span>
        <span className="sm:col-span-2">
          理想の柱は、実際の柱の <ValB how={dRatio}>{tn(c.se / c.scr, 2)} 倍</ValB>の強さに見える
        </span>
      </div>
    </Fig>
  );
}

/** 図4-4: 板の局部座屈(グラフの点をつかんで、幅厚比を変える) */
export function PlateFig() {
  const [kind, setKind] = useState<PlateKind>('both');
  const [bt, setBt] = useState(30);
  const svg = useRef<SVGSVGElement>(null);
  const t = 12;
  const p = plate(bt, kind);
  const lim = plateLimit(kind);
  const gx0 = 196;
  const gx1 = 462;
  const gy0 = 34;
  const gy1 = 186;
  const BT = 60;
  const GX = (v: number) => gx0 + ((gx1 - gx0) * v) / BT;
  const GY = (m: number) => gy1 - ((gy1 - gy0) * m) / 1.1;
  const curveOf = (k: PlateKind) =>
    Array.from({ length: 121 }, (_, i) => 2 + ((BT - 2) * i) / 120)
      .map((v, i) => `${i ? 'L' : 'M'}${GX(v).toFixed(1)},${GY(plate(v, k).ratio).toFixed(1)}`)
      .join('');
  const setTo = (v: number) => setBt(Math.min(BT, Math.max(4, Math.round(v))));
  const name = kind === 'both' ? '両縁支持板' : '自由突出板';
  const dBt = given(`幅厚比 b/t = ${bt}`, String.raw`\frac{b}{t} = ${bt}\ \ (\text{つかんで動かした値}),\qquad b = ${bt} \times ${t} = ${bt * t}\ \text{mm}`, `板厚 t = ${t} mm の例。局部座屈の起きやすさは、板の幅と厚さの比で決まる(同じ比なら、大きな板も小さな板も同じ)。`);
  const dR: Derivation = {
    title: `幅厚比パラメータ R = ${tn(p.R, 3)}`,
    lines: [
      String.raw`R = \frac{b}{t}\sqrt{\frac{\sigma_y}{E}}\sqrt{\frac{12(1-\nu^2)}{\pi^2 k}}`,
      String.raw`= ${bt} \times \sqrt{\frac{${SY}}{${tc(E)}}} \times \sqrt{\frac{12 \times (1-${NU}^2)}{\pi^2 \times ${p.k}}} = ${tn(p.R, 3)}`,
    ],
    note: `${name}の座屈係数 k = ${p.k}。R = √(σy/σe)で、板の弾性座屈応力 σe がちょうど降伏点になる幅厚比で 1。柱の λ̄ にあたる量。`,
  };
  const dScr: Derivation =
    p.R <= 0.7
      ? { title: `耐荷力 σcr = ${tn(p.scr, 0)} N/mm²(降伏点まで座屈しない)`, lines: [String.raw`R = ${tn(p.R, 3)} \le 0.7 \Rightarrow \sigma_{cr} = \sigma_y = ${SY}\ \text{N/mm}^2`], note: '道路橋示方書(平成24年版まで)の、板の基準耐荷力曲線の形。R が 0.7 以下なら、降伏点まで局部座屈しない。安全率は掛けていない。' }
      : {
          title: `耐荷力 σcr = ${tn(p.scr, 0)} N/mm²`,
          lines: [
            String.raw`\frac{\sigma_{cr}}{\sigma_y} = \min\!\left(1,\ \frac{0.5}{R^2}\right) = \min\!\left(1,\ \frac{0.5}{${tn(p.R, 3)}^2}\right) = ${tn(p.ratio, 3)}`,
            String.raw`\sigma_{cr} = ${tn(p.ratio, 3)} \times ${SY} = ${tn(p.scr, 1)}\ \text{N/mm}^2`,
            String.raw`\sigma_e = \frac{k \pi^2 E}{12(1-\nu^2)}\left(\frac{t}{b}\right)^2 = ${tn(p.se, 1)},\qquad \frac{\sigma_{cr}}{\sigma_e} = ${tn(p.scr / p.se, 2)}`,
          ],
          note: '道路橋示方書(平成24年版まで)の、板の基準耐荷力曲線の形(R > 0.7 で 0.5/R²)。理想の板の座屈応力 σe の半分にあたる(初期のたわみ・残留応力を見込む)。0.5/R² は R = 0.7〜0.707 でわずかに 1 を超えるので、この図では 1 を上限にした(原典の適用の区分・上限・丸めは確認がまだ)。安全率は掛けていない。',
        };
  const dLim: Derivation = {
    title: `降伏まで座屈しない幅厚比 b/t ≦ ${tn(lim, 1)}`,
    lines: [String.raw`R = 0.7:\quad \frac{b}{t} = \frac{0.7}{\sqrt{\sigma_y/E}\,\sqrt{12(1-\nu^2)/(\pi^2 k)}} = ${tn(lim, 1)}`],
    note: `${name}(k = ${p.k})。基準では、これに近い値を幅厚比の制限や、耐力を下げる境目として決めている(値と扱いは基準・版ごとに確かめる)。強い鋼(σy が大きい)ほど、この幅厚比は小さくなる。`,
  };
  const other = plateLimit(kind === 'both' ? 'free' : 'both');
  return (
    <Fig
      n="4-4"
      title="局部座屈: 板は、幅に対して薄いほど座屈しやすい"
      caption={`SM400(σy = ${SY} N/mm²)、板厚 t = ${t} mm。両縁支持板(箱の板・圧縮を受けるウェブ)は k = 4.0、自由突出板(H 形のフランジの片側)は k = 0.43。曲線は道路橋示方書(平成24年版まで)の基準耐荷力曲線の形(安全率なし)。`}
    >
      <Seg
        value={kind}
        options={[
          ['both', '両縁支持板'],
          ['free', '自由突出板'],
        ]}
        onChange={setKind}
      />
      <p className="mt-1 text-[13px] text-ink-dim">グラフの点(○)をつかんで左右に動かすと、幅厚比 b/t が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 220" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="板の幅厚比と局部座屈">
        {/* 断面の絵 */}
        {kind === 'both' ? (
          <g>
            <text x={8} y={22} fontSize={13} fontWeight={700} fill={C.ink}>
              箱の断面
            </text>
            <rect x={36} y={60} width={110} height={90} fill="none" stroke={STEEL} strokeWidth={2} />
            <line x1={36} y1={60} x2={146} y2={60} stroke={C.comp} strokeWidth={6} />
            <line x1={36} y1={42} x2={146} y2={42} stroke={C.violet} />
            <text x={91} y={38} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.violet}>
              <SymT id="s_bpl">b</SymT>(両側を支える)
            </text>
            <text x={91} y={176} textAnchor="middle" fontSize={11.5} fill={C.dim}>
              青の板が圧縮を受ける
            </text>
          </g>
        ) : (
          <g>
            <text x={8} y={22} fontSize={13} fontWeight={700} fill={C.ink}>
              H 形の断面
            </text>
            <line x1={36} y1={60} x2={146} y2={60} stroke={STEEL} strokeWidth={6} />
            <line x1={91} y1={60} x2={146} y2={60} stroke={C.comp} strokeWidth={6} />
            <line x1={91} y1={60} x2={91} y2={150} stroke={STEEL} strokeWidth={3} />
            <line x1={36} y1={150} x2={146} y2={150} stroke={STEEL} strokeWidth={6} />
            <line x1={91} y1={42} x2={146} y2={42} stroke={C.violet} />
            <text x={118} y={38} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.violet}>
              <SymT id="s_bpl">b</SymT>
            </text>
            <text x={91} y={176} textAnchor="middle" fontSize={11.5} fill={C.dim}>
              片側の縁が自由
            </text>
          </g>
        )}
        {/* グラフ */}
        <line x1={gx0} y1={gy1} x2={gx1} y2={gy1} stroke={C.axis} />
        <line x1={gx0} y1={gy1} x2={gx0} y2={gy0 - 8} stroke={C.axis} />
        <text x={gx0 + 4} y={gy0 - 12} fontSize={11} fill={C.dim}>
          <SymT id="s_scr">σcr</SymT>/<SymT id="s_sy">σy</SymT>
        </text>
        <text x={gx1} y={gy1 + 28} textAnchor="end" fontSize={11} fill={C.dim}>
          幅厚比 <SymT id="s_bpl">b</SymT>/<SymT id="s_tpl">t</SymT>
        </text>
        {[20, 40, 60].map((v) => (
          <text key={v} x={GX(v)} y={gy1 + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {v}
          </text>
        ))}
        {[0.5, 1].map((m) => (
          <g key={m}>
            <line x1={gx0} y1={GY(m)} x2={gx1} y2={GY(m)} stroke={C.grid} />
            <text x={gx0 - 4} y={GY(m) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
              {m}
            </text>
          </g>
        ))}
        {(['free', 'both'] as PlateKind[]).map((k) => (
          <path key={k} d={curveOf(k)} fill="none" stroke={k === kind ? NAVY : C.gray} strokeWidth={k === kind ? 2.6 : 1.4} />
        ))}
        <text x={GX(48)} y={GY(plate(48, 'both').ratio) - 8} textAnchor="middle" fontSize={11} fontWeight={700} fill={kind === 'both' ? NAVY : C.gray} style={halo}>
          両縁支持
        </text>
        <text x={GX(24)} y={GY(plate(24, 'free').ratio) + 16} textAnchor="middle" fontSize={11} fontWeight={700} fill={kind === 'free' ? NAVY : C.gray} style={halo}>
          自由突出
        </text>
        <line x1={GX(lim)} y1={gy0} x2={GX(lim)} y2={gy1} stroke={C.red} strokeDasharray="4 3" />
        <Val how={dLim} x={gx1} y={gy0 - 12} textAnchor="end" fontSize={11} fontWeight={700} fill={C.red}>
          赤の点線 <SymT id="s_Rpl">R</SymT> = 0.7: <SymT id="s_bpl">b</SymT>/<SymT id="s_tpl">t</SymT> = {tn(lim, 1)}
        </Val>
        <DragX svg={svg} hit={{ x: GX(bt) - 22, y: GY(p.ratio) - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - gx0) / (gx1 - gx0)) * BT)} onStep={(dd) => setTo(bt + dd)} label="幅厚比 b/t" valueText={`${bt}`}>
          <Grip x={GX(bt)} y={GY(p.ratio)} color={C.violet} r={9} />
        </DragX>
      </svg>
      <div className="mt-2 grid grid-cols-1 gap-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] sm:grid-cols-2">
        <span>
          幅厚比 <SymB id="s_bpl">b</SymB>/<SymB id="s_tpl">t</SymB> = <ValB how={dBt}>{bt}</ValB>(b = {bt * t} mm)
        </span>
        <span>
          <SymB id="s_Rpl">R</SymB> = <ValB how={dR}>{tn(p.R, 2)}</ValB>
        </span>
        <span>
          耐荷力 <SymB id="s_scr">σcr</SymB> = <ValB how={dScr}>{tn(p.scr, 0)} N/mm²</ValB>(σy の {tn(p.ratio * 100, 0)}%)
        </span>
        <span>
          {kind === 'both' ? '自由突出板' : '両縁支持板'}なら R = 0.7 は b/t = {tn(other, 1)}
        </span>
      </div>
    </Fig>
  );
}

/** 図4-5: 高力ボルト摩擦接合(引く力の矢印をつかんで動かす) */
export function BoltFig() {
  const [P, setP] = useState(400);
  const svg = useRef<SVGSVGElement>(null);
  const n = 4;
  const Rs = slip(n);
  const slipped = P > Rs;
  const yc = 104;
  const tp = 18; // 母板の厚さ(px)
  const ts = 10; // 添接板の厚さ(px)
  const off = slipped ? 7 : 0;
  const xEnd = 372; // 右の母板の端
  const kP = 0.09; // 1 kN あたりの px
  const setTo = (v: number) => setP(Math.min(1000, Math.max(0, Math.round(v / 20) * 20)));
  const boltsL = [176, 206];
  const boltsR = [272, 302];
  const dP = given(`引く力 P = ${P} kN`, String.raw`P = ${P}\ \text{kN}\ \ (\text{つかんで動かした値})`, '継手で、右の板から左の板へ伝える力。');
  const dN = given(`設計ボルト軸力 N = ${BOLT.N} kN`, String.raw`N_b = ${BOLT.N}\ \text{kN}\ \ (\text{F10T M22})`, '高力ボルトを締めつけて、板どうしを押しつける力。道路橋示方書の F10T M22 の値。締め付けが足りない(トルクや回転角の管理が悪い)と、この力が出ず、すべり耐力も出ない。');
  const dMu = given(`すべり係数 μ = ${BOLT.mu}`, String.raw`\mu = ${BOLT.mu}\ \ (\text{与えた値})`, '接合面の処理(黒皮を除いた面など)で決まる係数の例。塗装をした面や、さび・油の付いた面では小さい。');
  const dRs: Derivation = {
    title: `すべり耐力 ${Rs} kN`,
    lines: [String.raw`\mu \times N_b \times m \times n = ${BOLT.mu} \times ${BOLT.N} \times 2 \times ${n} = ${Rs}\ \text{kN}`],
    note: `継手の片側に ${n} 本(図に見える 2 本の奥に、もう 1 列ある)。母板を上下の添接板ではさむので、1本あたり摩擦面が 2 面(m = 2)。安全率は掛けていない(設計ではこれを安全率で割った値を使う)。`,
  };
  return (
    <Fig
      n="4-5"
      title="高力ボルト摩擦接合: 締めつけた板どうしの摩擦で、力を伝える"
      caption={`横から見た継手。左右の母板を、上下の添接板ではさみ、F10T M22 の高力ボルトで締めつける(片側 ${n} 本、摩擦面 2 面)。すべり係数 μ = ${BOLT.mu} は例の値。矢印の長さは力に比例する。`}
    >
      <p className="text-[13px] text-ink-dim">右の矢印の先(○)をつかんで左右に動かすと、引く力 P が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 200" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="高力ボルト摩擦接合">
        {/* 左の固定 */}
        <line x1={30} y1={yc - 34} x2={30} y2={yc + 34} stroke={C.ink} strokeWidth={2} />
        {Array.from({ length: 7 }, (_, i) => yc - 30 + i * 10).map((y) => (
          <line key={y} x1={30} y1={y} x2={22} y2={y + 7} stroke={C.ink} />
        ))}
        {/* 母板 */}
        <rect x={30} y={yc - tp / 2} width={208} height={tp} fill={PLATE} stroke={STEEL} />
        <rect x={242 + off} y={yc - tp / 2} width={xEnd - 242} height={tp} fill={PLATE} stroke={STEEL} />
        {/* 添接板 */}
        <rect x={150} y={yc - tp / 2 - ts} width={180} height={ts} fill="#e2e8f0" stroke={STEEL} />
        <rect x={150} y={yc + tp / 2} width={180} height={ts} fill="#e2e8f0" stroke={STEEL} />
        {/* ボルト */}
        {[...boltsL, ...boltsR.map((x) => x + (slipped ? off : 0))].map((x) => (
          <g key={x}>
            <line x1={x} y1={yc - tp / 2 - ts - 6} x2={x} y2={yc + tp / 2 + ts + 6} stroke={NAVY} strokeWidth={4} />
            <rect x={x - 7} y={yc - tp / 2 - ts - 10} width={14} height={5} fill={NAVY} />
            <rect x={x - 7} y={yc + tp / 2 + ts + 5} width={14} height={5} fill={NAVY} />
          </g>
        ))}
        {/* 締めつける力 */}
        {boltsL.map((x) => (
          <g key={x}>
            <Arrow x1={x - 14} y1={yc - 42} x2={x - 14} y2={yc - 24} color={C.comp} w={1.6} />
            <Arrow x1={x - 14} y1={yc + 42} x2={x - 14} y2={yc + 24} color={C.comp} w={1.6} />
          </g>
        ))}
        <Val how={dN} x={150} y={yc - 48} fontSize={12} fontWeight={700} fill={C.comp} style={halo}>
          締めつける力 <SymT id="s_Nb">N</SymT> = {BOLT.N} kN/本
        </Val>
        <Val how={dMu} x={236} y={yc + 50} fontSize={12} fontWeight={700} fill={C.ink} style={halo}>
          すべり係数 <SymT id="s_mu">μ</SymT> = {BOLT.mu}
        </Val>
        {/* 引く力 */}
        <Arrow x1={xEnd + off} y1={yc} x2={xEnd + off + Math.max(10, kP * P)} y2={yc} color={NAVY} w={3.5} />
        <DragX svg={svg} hit={{ x: xEnd + off + kP * P - 20, y: yc - 22, w: 40, h: 44 }} onX={(px) => setTo((px - xEnd - off) / kP)} onStep={(dd) => setTo(P + dd * 20)} label="引く力 P" valueText={`${P} kN`}>
          <Grip x={xEnd + off + Math.max(10, kP * P)} y={yc} color={C.violet} r={10} />
        </DragX>
        <Val how={dP} x={474} y={yc - 22} textAnchor="end" fontSize={12.5} fontWeight={700} fill={NAVY}>
          <SymT id="s_Pst">P</SymT> = {P} kN
        </Val>
        <text x={8} y={22} fontSize={13} fontWeight={700} fill={slipped ? C.red : C.green}>
          {slipped ? 'すべった: 板がずれ、ボルトの軸が孔の壁に当たる' : 'すべらない: 摩擦だけで力が伝わる'}
        </text>
        <Val how={dRs} x={8} y={190} fontSize={12.5} fontWeight={700} fill={slipped ? C.red : C.green}>
          すべり耐力 {Rs} kN {slipped ? '<' : '≧'} <SymT id="s_Pst">P</SymT> = {P} kN
        </Val>
      </svg>
    </Fig>
  );
}

/** 図4-6: すみ肉溶接(溶接の左の端をつかんで、長さを変える) */
export function WeldFig() {
  const P = 300;
  const s = 6;
  const [l, setL] = useState(200);
  const svg = useRef<SVGSVGElement>(null);
  const f = fillet(P, l, s);
  const ok = f.tau <= f.ty;
  const k = 0.55; // 1 mm あたりの px
  const xe = 300; // 下の板(ガセット)の右の端
  const x0 = xe - k * l;
  const yT = 92;
  const yB = 132;
  const setTo = (v: number) => setL(Math.min(360, Math.max(60, Math.round(v / 10) * 10)));
  const dP = given(`引く力 P = ${P} kN`, String.raw`P = ${P}\ \text{kN}\ \ (\text{与えた値})`, '上の板から下の板へ、2本の側面すみ肉溶接で伝える力。');
  const dS = given(`脚長 s = ${s} mm`, String.raw`s = ${s}\ \text{mm}\ \ (\text{与えた値})`, '図面の溶接記号に書かれる、すみ肉の三角形の辺の長さ。');
  const dA: Derivation = { title: `のど厚 a = ${tn(f.a, 2)} mm`, lines: [String.raw`a = \frac{s}{\sqrt{2}} = \frac{${s}}{\sqrt{2}} = ${tn(f.a, 2)}\ \text{mm}`], note: '等脚(2辺が同じ長さ)のすみ肉で、直角の頂点から斜めの辺までの距離。力はこの最も薄い面で伝わるとして計算する。' };
  const dL = given(`溶接の長さ l = ${l} mm`, String.raw`l = ${l}\ \text{mm}\ \ (\text{つかんで動かした値})`, '1本の溶接の有効な長さ。上下の縁に 1 本ずつ、計 2 本。');
  const dTau: Derivation = {
    title: `溶接のせん断応力 τ = ${tn(f.tau, 1)} N/mm²`,
    lines: [String.raw`\tau = \frac{P}{2\,a\,l} = \frac{${tc(P * 1000)}}{2 \times ${tn(f.a, 2)} \times ${l}} = ${tn(f.tau, 1)}\ \text{N/mm}^2`],
    note: '力を、2本の溶接ののど厚の面(のど厚 × 長さ)で割る。面に一様に働くとした(実際は端の方が大きい)。',
  };
  const dTy: Derivation = {
    title: `せん断で降伏する応力 ≈ ${tn(f.ty, 1)} N/mm²`,
    lines: [String.raw`\frac{\sigma_y}{\sqrt{3}} = \frac{${SY}}{\sqrt{3}} = ${tn(f.ty, 1)}\ \text{N/mm}^2`],
    note: 'せん断だけを受ける鋼が降伏する応力(ミーゼスの条件)。溶接の金属が母材と同じ強さとした。設計では、これを安全率で割った許容値や、基準の強度を使う。',
  };
  const dNeed: Derivation = {
    title: `要る長さ ≈ ${tn(f.lNeed, 0)} mm`,
    lines: [String.raw`l = \frac{P}{2\,a\,(\sigma_y/\sqrt{3})} = \frac{${tc(P * 1000)}}{2 \times ${tn(f.a, 2)} \times ${tn(f.ty, 1)}} = ${tn(f.lNeed, 0)}\ \text{mm}`],
    note: 'τ がちょうどせん断の降伏の応力になる長さ(安全率なし)。脚長を大きくしても長さを減らせるが、母材の板厚との関係で上限・下限がある。',
  };
  return (
    <Fig
      n="4-6"
      title="すみ肉溶接: 力は、のど厚の面で伝わる"
      caption={`上から見た重ね継手。上の板を下の板の上に重ね、上の板の上下の縁を側面すみ肉溶接(脚長 ${s} mm)でつなぐ。右下は溶接の断面(紫の線がのど厚)。溶接の金属は母材(SM400)と同じ強さとし、安全率は掛けていない。`}
    >
      <p className="text-[13px] text-ink-dim">上の板の左の端(○)をつかんで左右に動かすと、溶接の長さ l が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 236" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="すみ肉溶接の重ね継手">
        {/* 下の板 */}
        <line x1={20} y1={50} x2={20} y2={176} stroke={C.ink} strokeWidth={2} />
        {Array.from({ length: 9 }, (_, i) => 54 + i * 14).map((y) => (
          <line key={y} x1={20} y1={y} x2={12} y2={y + 7} stroke={C.ink} />
        ))}
        <rect x={20} y={56} width={xe - 20} height={112} fill={PLATE} stroke={STEEL} />
        <text x={30} y={72} fontSize={11.5} fill={C.dim}>
          下の板
        </text>
        {/* 上の板 */}
        <rect x={x0} y={yT} width={420 - x0} height={yB - yT} fill="#e2e8f0" stroke={STEEL} strokeWidth={1.5} />
        <text x={xe + 10} y={yB - 12} fontSize={11.5} fill={C.dim}>
          上の板
        </text>
        {/* 溶接 */}
        <line x1={x0} y1={yT} x2={xe} y2={yT} stroke={WELD} strokeWidth={5} />
        <line x1={x0} y1={yB} x2={xe} y2={yB} stroke={WELD} strokeWidth={5} />
        <text x={(x0 + xe) / 2} y={yT - 8} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={WELD} style={halo}>
          すみ肉溶接(2本)
        </text>
        {/* 寸法 */}
        <line x1={x0} y1={186} x2={xe} y2={186} stroke={C.violet} />
        <line x1={x0} y1={180} x2={x0} y2={192} stroke={C.violet} />
        <line x1={xe} y1={180} x2={xe} y2={192} stroke={C.violet} />
        <Val how={dL} x={(x0 + xe) / 2} y={206} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.violet}>
          <SymT id="s_lw">l</SymT> = {l} mm
        </Val>
        <DragX svg={svg} hit={{ x: x0 - 20, y: yT - 4, w: 40, h: yB - yT + 8 }} onX={(px) => setTo((xe - px) / k)} onStep={(dd) => setTo(l - dd * 10)} label="溶接の長さ l" valueText={`${l} mm`}>
          <Grip x={x0} y={(yT + yB) / 2} color={C.violet} r={10} />
        </DragX>
        {/* 引く力 */}
        <Arrow x1={420} y1={(yT + yB) / 2} x2={470} y2={(yT + yB) / 2} color={NAVY} w={3.5} />
        <Val how={dP} x={474} y={yT - 8} textAnchor="end" fontSize={12.5} fontWeight={700} fill={NAVY}>
          <SymT id="s_Pst">P</SymT> = {P} kN
        </Val>
        {/* 溶接の断面 */}
        <g transform="translate(330,150)">
          <text x={0} y={10} fontSize={11} fill={C.dim}>
            溶接の断面(拡大)
          </text>
          <rect x={0} y={56} width={100} height={14} fill={PLATE} stroke={STEEL} />
          <rect x={0} y={42} width={44} height={14} fill="#e2e8f0" stroke={STEEL} />
          <path d="M44,56L44,32L68,56Z" fill={WELD} fillOpacity={0.7} stroke={WELD} />
          <line x1={44} y1={56} x2={56} y2={44} stroke={C.violet} strokeWidth={2} />
          <Val how={dS} x={74} y={42} fontSize={11.5} fontWeight={700} fill={WELD}>
            <SymT id="s_leg">s</SymT> = {s}
          </Val>
          <Val how={dA} x={104} y={66} fontSize={11.5} fontWeight={700} fill={C.violet}>
            <SymT id="s_throat">a</SymT> = {tn(f.a, 2)}
          </Val>
        </g>
        <text x={8} y={22} fontSize={13} fontWeight={700} fill={ok ? C.green : C.red}>
          {ok ? '溶接は降伏しない' : '溶接がせん断で降伏する'}
        </text>
      </svg>
      <div className="mt-2 grid grid-cols-1 gap-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] sm:grid-cols-2">
        <span>
          溶接のせん断応力 <SymB id="s_tauw">τ</SymB> = <ValB how={dTau}>{tn(f.tau, 0)} N/mm²</ValB>
        </span>
        <span>
          せん断で降伏する応力 <ValB how={dTy}>{tn(f.ty, 0)} N/mm²</ValB>
        </span>
        <span className="sm:col-span-2">
          要る長さ(安全率なし) <ValB how={dNeed}>≈ {tn(f.lNeed, 0)} mm</ValB>
        </span>
      </div>
    </Fig>
  );
}

/** 繰り返しの回数を「万回」で書く */
const man = (N: number) => (N >= 1e8 ? `${tn(N / 1e8, 2)} 億` : `${N >= 1e5 ? tn(N / 1e4, 0) : tn(N / 1e4, 2)} 万`);

/** 図4-7: 疲労(応力範囲の線をつかんで上下に動かす) */
export function FatigueFig() {
  const [ds, setDs] = useState(70);
  const svg = useRef<SVGSVGElement>(null);
  const gx0 = 56;
  const gx1 = 456;
  const gy0 = 30;
  const gy1 = 200;
  const lx = (N: number) => gx0 + ((gx1 - gx0) * (Math.log10(N) - 4)) / 4;
  const ly = (s: number) => gy1 - ((gy1 - gy0) * (Math.log10(s) - Math.log10(20))) / (Math.log10(400) - Math.log10(20));
  const sOfY = (py: number) => 10 ** (Math.log10(20) + ((gy1 - py) / (gy1 - gy0)) * (Math.log10(400) - Math.log10(20)));
  const setTo = (v: number) => setDs(Math.min(300, Math.max(20, Math.round(v / 5) * 5)));
  const classes = Object.keys(FAT) as FatClass[];
  const color: Record<FatClass, string> = { B: NAVY, D: C.violet, E: C.green, G: C.axis };
  const lineOf = (c: FatClass) => {
    // N = 1e4 〜 1e8 の直線(縦の範囲の外は切る)
    const s1 = FAT[c] * (2e6 / 1e4) ** (1 / 3);
    const s2 = FAT[c] * (2e6 / 1e8) ** (1 / 3);
    return `M${lx(1e4)},${ly(s1)}L${lx(1e8)},${ly(s2)}`;
  };
  const dDs = given(`応力範囲 Δσ = ${ds} N/mm²`, String.raw`\Delta\sigma = ${ds}\ \text{N/mm}^2\ \ (\text{つかんで動かした値})`, '1回の繰り返し(例: 車が1台通る)で、応力が最も大きい時と最も小さい時の差。死荷重による一定の応力は含まない。');
  const dN = (c: FatClass): Derivation => ({
    title: `等級 ${c} で壊れるまでの回数 ≈ ${man(fatigueLife(ds, c))}回`,
    lines: [
      String.raw`N = 2\times10^6 \times \left(\frac{\Delta\sigma_f}{\Delta\sigma}\right)^3 = 2\times10^6 \times \left(\frac{${FAT[c]}}{${ds}}\right)^3`,
      String.raw`= ${tc(fatigueLife(ds, c))}\ \text{回}`,
    ],
    note: `等級 ${c} の 200 万回疲労強度 Δσf = ${FAT[c]} N/mm²(日本鋼構造協会の指針の値)。両対数のグラフで傾き 1/3 の直線(応力範囲を半分にすると、回数は 8 倍)。一定の振幅で、これより小さければ壊れないとみなす打切り限界は、ここでは考えていない。`,
  });
  const dF = (c: FatClass) => given(`等級 ${c} の 200 万回疲労強度 Δσf = ${FAT[c]} N/mm²`, String.raw`\Delta\sigma_f = ${FAT[c]}\ \text{N/mm}^2\ \ (\text{等級 ${c}})`, 'どの継手がどの等級になるかは、継手の形・溶接の仕上げ・荷重の伝わり方で決まる(指針の表で選ぶ)。応力集中の大きい継手ほど、低い等級になる。');
  return (
    <Fig
      n="4-7"
      title="疲労: 応力範囲が小さくても、回数が多いと壊れる"
      caption="両対数のグラフ。縦は応力範囲 Δσ、横は壊れるまでの回数。線は、日本鋼構造協会の疲労設計指針の強度等級の例(200 万回の疲労強度: B 155、D 100、E 80、G 50 N/mm²)。打切り限界と、振幅が変わる場合の扱いは省いている。"
    >
      <p className="text-[13px] text-ink-dim">紫の横線(○)をつかんで上下に動かすと、応力範囲 Δσ が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 232" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="疲労の S-N 線">
        <line x1={gx0} y1={gy1} x2={gx1} y2={gy1} stroke={C.axis} />
        <line x1={gx0} y1={gy1} x2={gx0} y2={gy0 - 8} stroke={C.axis} />
        <text x={gx0 + 4} y={gy0 - 12} fontSize={11} fill={C.dim}>
          <SymT id="s_ds">Δσ</SymT>(N/mm²)
        </text>
        <text x={gx1} y={gy1 + 28} textAnchor="end" fontSize={11} fill={C.dim}>
          壊れるまでの回数
        </text>
        {[
          [1e4, '1万'],
          [1e5, '10万'],
          [1e6, '100万'],
          [1e7, '1000万'],
          [1e8, '1億'],
        ].map(([N, t]) => (
          <g key={String(t)}>
            <line x1={lx(Number(N))} y1={gy0} x2={lx(Number(N))} y2={gy1} stroke={C.grid} />
            <text x={lx(Number(N))} y={gy1 + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
              {t}
            </text>
          </g>
        ))}
        {[20, 50, 100, 200, 400].map((s) => (
          <g key={s}>
            <line x1={gx0} y1={ly(s)} x2={gx1} y2={ly(s)} stroke={C.grid} />
            <text x={gx0 - 4} y={ly(s) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
              {s}
            </text>
          </g>
        ))}
        <line x1={lx(2e6)} y1={gy0} x2={lx(2e6)} y2={gy1} stroke={C.dim} strokeDasharray="3 3" />
        <text x={lx(2e6) + 3} y={gy0 + 10} fontSize={10.5} fill={C.dim}>
          200万回
        </text>
        <defs>
          <clipPath id="fat-clip">
            <rect x={gx0} y={gy0} width={gx1 - gx0} height={gy1 - gy0} />
          </clipPath>
        </defs>
        <g clipPath="url(#fat-clip)">
          {classes.map((c) => (
            <path key={c} d={lineOf(c)} stroke={color[c]} strokeWidth={2} fill="none" />
          ))}
        </g>
        {classes.map((c) => (
          <Val key={c} how={dF(c)} x={lx(2e6) - 4} y={ly(FAT[c]) - 5} textAnchor="end" fontSize={11} fontWeight={700} fill={color[c]} style={halo}>
            等級 {c}
          </Val>
        ))}
        {/* 応力範囲の線 */}
        <line x1={gx0} y1={ly(ds)} x2={gx1} y2={ly(ds)} stroke={C.violet} strokeWidth={1.8} pointerEvents="none" />
        {classes.map((c) => {
          const N = fatigueLife(ds, c);
          return N >= 1e4 && N <= 1e8 ? <circle key={c} cx={lx(N)} cy={ly(ds)} r={4.5} fill={color[c]} stroke="#fff" strokeWidth={1.5} pointerEvents="none" /> : null;
        })}
        <DragX svg={svg} axis="y" hit={{ x: gx0, y: ly(ds) - 18, w: 60, h: 36 }} onX={(py) => setTo(sOfY(py))} onStep={(dd) => setTo(ds + dd * 5)} label="応力範囲 Δσ" valueText={`${ds} N/mm²`}>
          <Grip x={gx0 + 18} y={ly(ds)} color={C.violet} r={10} dir="y" />
        </DragX>
        <Val how={dDs} x={gx0 + 34} y={ly(ds) - 7} fontSize={12.5} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_ds">Δσ</SymT> = {ds}
        </Val>
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] sm:grid-cols-4">
        {classes.map((c) => (
          <span key={c}>
            <span style={{ color: color[c] }} className="font-bold">
              等級 {c}
            </span>{' '}
            <ValB how={dN(c)}>{man(fatigueLife(ds, c))}回</ValB>
          </span>
        ))}
      </div>
    </Fig>
  );
}

