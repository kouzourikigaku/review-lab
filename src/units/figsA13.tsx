import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DRAG_SVG, DragX, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val, ValB as ValBlike } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { Arrow } from './figsA11.tsx';
import { BAR, BETA, ECU, ES, EY, FC, FY, K1, SEC, anchorage, balancedAs, carbYears, crackMoment, effDepth, flexure, ft, shear, steelStress } from './rc.ts';

const NAVY = '#1f2a44';
const CONC = '#e2e6ec';
const STEEL = '#9a3412';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
/** 図の中の数(小数 d 桁まで、末尾の 0 は省く) */
const tn = (v: number, d = 1) => String(Number(v.toFixed(d)));
/** 3桁ごとに , を入れる(画面の文字) */
const cm = (v: number, d = 0) => Number(v.toFixed(d)).toLocaleString('en-US');
/** 3桁ごとに {,} を入れる(式の中) */
const tc = (v: number, d = 0) => cm(v, d).replace(/,/g, '{,}');
/** 縦に動かす図: 図の上ではページを縦にスクロールさせない */
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
const MCR = crackMoment();

/** 与えた値の求め方(材料の値) */
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });

/** 図3-1: コンクリートと鉄筋の応力とひずみ */
export function MaterialFig() {
  // 左: コンクリート(圧縮を右向き、引張を左向き)、右: 鉄筋(引張)
  const yb = 196;
  const kc = 5; // コンクリート 1 N/mm² あたりの px
  const xc0 = 48; // コンクリートのひずみ 0
  const ex = 46000; // ひずみ 1 あたりの px(コンクリート)
  const cx = (e: number) => xc0 + ex * e;
  const parab = Array.from({ length: 41 }, (_, i) => {
    const e = (0.002 * i) / 40;
    const s = FC * (2 * (e / 0.002) - (e / 0.002) ** 2);
    return `${i ? 'L' : 'M'}${cx(e).toFixed(1)},${(yb - kc * s).toFixed(1)}`;
  }).join('');
  const fT = ft();
  const eT = fT / 25000; // 引張で割れるときのひずみの目安(ヤング係数 2.5×10⁴ とした)
  // 鉄筋
  const xs0 = 284;
  const ks = 0.4; // 1 N/mm² あたりの px
  const exs = 8000; // ひずみ 1 あたりの px(鉄筋)
  const sx = (e: number) => xs0 + exs * e;
  const dFc = given(`コンクリートの圧縮強度 f'c = ${FC} N/mm²`, String.raw`f'_c = ${FC}\ \text{N/mm}^2\ \ (\text{与えた値})`, '設計で決める強度(設計基準強度)の例。直径 100 mm ほどの円柱の試験体を押しつぶして確かめる。曲線の形(放物線と水平線)は、設計で使う形の例。');
  const dFt: Derivation = {
    title: `コンクリートの引張強度 ft ≈ ${tn(fT)} N/mm²`,
    lines: [String.raw`f_t = 0.23\,{f'_c}^{2/3} = 0.23 \times ${FC}^{2/3} = ${tn(fT, 2)}\ \text{N/mm}^2`, String.raw`\frac{f_t}{f'_c} = \frac{${tn(fT, 2)}}{${FC}} \approx ${tn(fT / FC, 3)}`],
    note: '土木学会コンクリート標準示方書の、引張強度の特性値の形(安全係数なし)。圧縮強度のおよそ 1/10 以下。ひびが入るとほぼ 0 になるので、設計では引張を受け持たせない。',
  };
  const dEcu = given('コンクリートの終局ひずみ εcu = 0.0035', String.raw`\varepsilon_{cu} = 0.0035\ \ (\text{与えた値})`, '圧縮の縁がこのひずみに達したら、コンクリートが押しつぶされたとみなす値。多くの基準で 0.0035 前後(強度が高いと小さい)。');
  const dFy = given(`鉄筋の降伏強度 fy = ${FY} N/mm²`, String.raw`f_y = ${FY}\ \text{N/mm}^2\ \ (\text{SD345})`, 'SD345 は、降伏点の下限が 345 N/mm² の異形鉄筋。降伏した後もしばらく同じ力を保ったまま伸びる(この粘りが、鉄筋コンクリートの粘りのもと)。');
  const dEy: Derivation = {
    title: `鉄筋の降伏ひずみ εy ≈ ${tn(EY, 5)}`,
    lines: [String.raw`\varepsilon_y = \frac{f_y}{E_s} = \frac{${FY}}{${tc(ES)}} = ${tn(EY, 5)}`],
    note: '降伏するまでは、応力はひずみに比例する(傾きがヤング係数 Es = 2.0×10⁵ N/mm²)。',
  };
  return (
    <Fig
      n="3-1"
      title="コンクリートは圧縮に強く、引張に弱い。鉄筋は引張に強い"
      caption={`左: コンクリート(f'c = ${FC} N/mm²)。右に圧縮、左に引張。曲線は設計で使う形の例(放物線と水平線)。引張は、ひびが入るまでの小さな値しかない。右: 鉄筋(SD345)。左右の図で縦の縮尺(応力)と横の縮尺(ひずみ)は違う(同じ高さなら、鉄筋の応力はコンクリートの 12.5 倍)。点線の下線の数値は、押すと求め方が出る。`}
    >
      <svg viewBox="0 0 480 236" className="w-full" role="group" aria-label="コンクリートと鉄筋の応力とひずみの関係">
        {/* コンクリート */}
        <text x={8} y={18} fontSize={14} fontWeight={700} fill={C.ink}>
          コンクリート
        </text>
        <line x1={12} y1={yb} x2={232} y2={yb} stroke={C.axis} />
        <line x1={xc0} y1={yb + 30} x2={xc0} y2={38} stroke={C.axis} />
        <path d={`${parab}L${cx(ECU)},${yb - kc * FC}`} fill="none" stroke={C.comp} strokeWidth={2.5} />
        <line x1={cx(ECU)} y1={yb - kc * FC} x2={cx(ECU)} y2={yb} stroke={C.comp} strokeDasharray="3 3" />
        <path d={`M${xc0},${yb}L${xc0 - ex * eT},${yb + kc * fT}`} fill="none" stroke={C.tens} strokeWidth={2.5} />
        <path d={`M${xc0 - ex * eT - 4},${yb + kc * fT - 6}l4,6l-3,3l4,5`} fill="none" stroke={C.tens} strokeWidth={1.5} />
        <Val how={dFc} x={cx(0.0012)} y={yb - kc * FC - 8} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.comp} style={halo}>
          圧縮 <SymT id="s_fc">f'c</SymT> = {FC}
        </Val>
        <Val how={dEcu} x={cx(ECU)} y={yb + 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.comp}>
          <SymT id="s_ecu">εcu</SymT> = 0.0035
        </Val>
        <Val how={dFt} x={xc0 + 6} y={yb + 26} fontSize={12} fontWeight={700} fill={C.tens} style={halo}>
          引張 <SymT id="s_ft">ft</SymT> ≈ {tn(fT)}(割れる)
        </Val>
        <text x={228} y={yb - 6} textAnchor="end" fontSize={11} fill={C.dim}>
          ひずみ
        </text>
        <text x={xc0 + 4} y={42} fontSize={11} fill={C.dim}>
          応力(N/mm²)
        </text>
        {/* 鉄筋 */}
        <text x={256} y={18} fontSize={14} fontWeight={700} fill={C.ink}>
          鉄筋
        </text>
        <line x1={xs0} y1={yb} x2={474} y2={yb} stroke={C.axis} />
        <line x1={xs0} y1={yb} x2={xs0} y2={24} stroke={C.axis} />
        <path d={`M${xs0},${yb}L${sx(EY)},${yb - ks * FY}L${sx(0.022)},${yb - ks * FY}`} fill="none" stroke={STEEL} strokeWidth={2.5} />
        <line x1={sx(EY)} y1={yb - ks * FY} x2={sx(EY)} y2={yb} stroke={C.yld} strokeDasharray="3 3" />
        <Val how={dFy} x={sx(0.011)} y={yb - ks * FY - 8} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.yld} style={halo}>
          <SymT id="s_fy">fy</SymT> = {FY}(降伏)
        </Val>
        <Val how={dEy} x={sx(EY) + 4} y={yb + 16} fontSize={12} fontWeight={700} fill={C.yld}>
          <SymT id="s_ey">εy</SymT> ≈ {tn(EY, 4)}
        </Val>
        <text x={sx(0.011)} y={yb - ks * FY + 22} textAnchor="middle" fontSize={11.5} fill={C.dim}>
          力を保ったまま伸びる
        </text>
        <text x={470} y={yb - 6} textAnchor="end" fontSize={11} fill={C.dim}>
          ひずみ
        </text>
        <text x={xs0 + 4} y={30} fontSize={11} fill={C.dim}>
          応力(N/mm²)
        </text>
      </svg>
    </Fig>
  );
}

/** 図3-2: 無筋の梁と鉄筋コンクリートの梁(荷重の矢印をつかんで大きくする) */
export function BeamCrackFig() {
  const [P, setP] = useState(40);
  const svg = useRef<SVGSVGElement>(null);
  const L = 4; // m
  const As = 1520;
  const fl = flexure(As);
  const Pu = fl.Mu; // L = 4 m なので M = PL/4 = P
  const M = (P * L) / 4;
  const My = (As * FY * ((7 * SEC.d) / 8)) / 1e6;
  const x0 = 50;
  const x1 = 430;
  const kx = (x1 - x0) / L;
  const kP = 0.22; // 1 kN あたりの px
  const hB = 34;
  const rows = [
    { name: '無筋コンクリートの梁', y: 92 },
    { name: '鉄筋コンクリートの梁(3-D25)', y: 262 },
  ];
  const setTo = (v: number) => setP(Math.min(300, Math.max(0, Math.round(v / 5) * 5)));
  const plainBroken = M >= MCR.Mcr;
  const rcBroken = M >= Pu;
  const rcYield = M >= My;
  const cracked = M > MCR.Mcr;
  // ひび割れが入る範囲: M(x) > Mcr(中央から左右に)
  const half = cracked ? (L / 2) * (1 - MCR.Mcr / M) : 0;
  const crackXs: number[] = [];
  if (cracked) for (let x = L / 2 - Math.floor(half / 0.2) * 0.2; x <= L / 2 + half + 1e-9; x += 0.2) crackXs.push(x);
  const ss = cracked ? Math.min(FY, steelStress(M, As)) : 0;
  const dM: Derivation = {
    title: `中央の曲げモーメント M = ${tn(M)} kN·m`,
    lines: [String.raw`M = \frac{P L}{4} = \frac{${P} \times ${L}}{4} = ${tn(M)}\ \text{kN·m}`],
    note: '中央に集中荷重を受ける単純梁(A1-1 図1-2 と同じ形)。梁の自重は省いた。',
  };
  const dMcr: Derivation = {
    title: `ひび割れ曲げモーメント Mcr ≈ ${tn(MCR.Mcr)} kN·m`,
    lines: [
      String.raw`f_t = 0.23 \times ${FC}^{2/3} = ${tn(MCR.ft, 2)}\ \text{N/mm}^2`,
      String.raw`Z = \frac{b h^2}{6} = \frac{${SEC.b} \times ${SEC.h}^2}{6} = ${tn(MCR.Z / 1e6, 2)} \times 10^6\ \text{mm}^3`,
      String.raw`M_{cr} = f_t Z = ${tn(MCR.ft, 2)} \times ${tn(MCR.Z / 1e6, 2)} \times 10^6 = ${tn(MCR.Mcr)}\ \text{kN·m}`,
    ],
    note: '断面は幅 400 mm・全高 670 mm(鉄筋は無視)。下の縁の引張応力 M/Z が引張強度 ft に届くと、ひびが入る。無筋の梁は、ここで割れて壊れる。中央の M = P なので、P ≈ 57 kN。',
  };
  const dSs: Derivation = {
    title: `鉄筋の応力 σs ≈ ${cm(ss)} N/mm²`,
    lines: [
      String.raw`z \approx \frac{7}{8} d = \frac{7}{8} \times ${SEC.d} = ${tn((7 * SEC.d) / 8)}\ \text{mm}`,
      String.raw`\sigma_s = \frac{M}{A_s z} = \frac{${tn(M)} \times 10^6}{${tc(As)} \times ${tn((7 * SEC.d) / 8)}} = ${tc(steelStress(M, As))}\ \text{N/mm}^2`,
      ...(steelStress(M, As) >= FY ? [String.raw`> f_y = ${FY}\ \Rightarrow\ \text{降伏(}${FY}\text{ で頭打ち)}`] : []),
    ],
    note: 'ひびが入った後、引張は鉄筋だけが受け持つ。腕の長さ z(圧縮の合力と鉄筋の間)を、ひび割れた後の概算 7d/8 と置いた。',
  };
  const dPu: Derivation = {
    title: `曲げ耐力 Mu ≈ ${tn(Pu)} kN·m(P ≈ ${tn(Pu)} kN)`,
    lines: [String.raw`M_u = A_s f_y \left(d - \frac{a}{2}\right) = ${tn(fl.T)}\ \text{kN} \times ${tn(fl.z)}\ \text{mm} = ${tn(Pu)}\ \text{kN·m}`],
    note: '鉄筋が降伏したあと、圧縮側のコンクリートが押しつぶされるまで。求め方は図3-3。中央の M = P なので、P ≈ Mu。',
  };
  return (
    <Fig
      n="3-2"
      title="鉄筋がないと、ひびが入った瞬間に壊れる"
      caption="スパン 4 m の単純梁の中央に荷重 P(梁の自重は省いた)。断面は幅 400 mm・全高 670 mm、コンクリートは 24 N/mm²。鉄筋コンクリートの梁は下に 3-D25(SD345)。ひび割れの本数・間隔・高さ、壊れた形は模式。荷重の矢印の長さは P に比例する。"
    >
      <p className="text-[13px] text-ink-dim">荷重の矢印の先(○)をつかんで上に動かすと、荷重 P が大きくなる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 362" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="無筋と鉄筋コンクリートの梁に荷重をかける">
        {rows.map((r, i) => {
          const yT = r.y;
          const yBot = yT + hB;
          const broken = i === 0 ? plainBroken : rcBroken;
          const xm = (x0 + x1) / 2;
          const top = yT - 8 - kP * P;
          return (
            <g key={r.name}>
              <text x={4} y={yT - 72} fontSize={14} fontWeight={700} fill={C.ink}>
                {r.name}
              </text>
              {i === 0 && broken ? (
                <g>
                  {/* 2つに割れて落ちた形(模式) */}
                  <path d={`M${x0},${yT}L${xm - 3},${yT + 14}L${xm - 1},${yBot + 14}L${x0},${yBot}Z`} fill={CONC} stroke={C.ink} strokeWidth={1.5} />
                  <path d={`M${x1},${yT}L${xm + 3},${yT + 14}L${xm + 1},${yBot + 14}L${x1},${yBot}Z`} fill={CONC} stroke={C.ink} strokeWidth={1.5} />
                  <text x={xm} y={yBot + 34} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.red} style={halo}>
                    ひびが入った瞬間に、2つに割れて壊れた
                  </text>
                </g>
              ) : (
                <g>
                  <rect x={x0} y={yT} width={x1 - x0} height={hB} fill={CONC} stroke={C.ink} strokeWidth={1.5} />
                  {i === 1 && <line x1={x0 + 4} y1={yBot - 6} x2={x1 - 4} y2={yBot - 6} stroke={rcYield ? C.yld : STEEL} strokeWidth={rcYield ? 3.5 : 2.5} />}
                  {i === 1 &&
                    crackXs.map((x) => {
                      const hgt = Math.min(hB - 6, hB * (0.45 + 0.4 * Math.min(1, M / Pu)) * (1 - Math.abs(x - L / 2) / (half + 0.4)));
                      const px = x0 + kx * x;
                      return <path key={x} d={`M${px},${yBot}l-1.5,${-hgt * 0.4}l2.5,${-hgt * 0.3}l-1.5,${-hgt * 0.3}`} fill="none" stroke={C.tens} strokeWidth={1.4} />;
                    })}
                  {i === 1 && rcBroken && (
                    <g>
                      <path d={`M${xm - 22},${yT}l6,6l6,-5l6,6l6,-6l6,5l6,-6l6,6`} fill="none" stroke={C.red} strokeWidth={2} />
                      <text x={xm} y={yBot + 34} textAnchor="middle" fontSize={13.5} fontWeight={700} fill={C.red} style={halo}>
                        鉄筋が伸びきり、上のコンクリートがつぶれた(曲げ破壊)
                      </text>
                    </g>
                  )}
                </g>
              )}
              {/* 支点 */}
              <path d={`M${x0},${yBot + (i === 0 && broken ? 0 : 0)}l-8,14h16Z`} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
              <path d={`M${x1},${yBot}l-8,12h16Z`} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
              {/* 荷重 */}
              <DragX svg={svg} axis="y" hit={{ x: xm - 30, y: top - 22, w: 60, h: yT - top + 22 }} onX={(py) => setTo((yT - 8 - py) / kP)} onStep={(dd) => setTo(P + dd * 5)} label={`${r.name}の荷重 P`} valueText={`${P} kN`}>
                <Arrow x1={xm} y1={top} x2={xm} y2={yT - 2} color={NAVY} w={3} />
                <Grip x={xm} y={top} color={NAVY} r={10} dir="y" />
              </DragX>
              <text x={xm + 16} y={top + 4} fontSize={14} fontWeight={700} fill={NAVY} style={halo}>
                <SymT id="s_Pload">P</SymT> = {P} kN
              </text>
              {i === 1 && !rcBroken && cracked && (
                <Val how={dSs} x={x0 + 6} y={yBot + 30} fontSize={13} fontWeight={700} fill={rcYield ? C.yld : C.tens} style={halo}>
                  鉄筋の応力 ≈ {cm(ss)} N/mm²{rcYield ? '(降伏)' : ''}
                </Val>
              )}
              {i === 1 && !cracked && (
                <text x={x0 + 6} y={yBot + 30} fontSize={13} fill={C.dim}>
                  まだひびは入っていない
                </text>
              )}
              {i === 0 && !broken && (
                <text x={x0 + 6} y={yBot + 30} fontSize={13} fill={C.dim}>
                  まだひびは入っていない
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-2 grid grid-cols-1 gap-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] sm:grid-cols-3">
        <span>
          中央の曲げ <ValBlike how={dM}>{tn(M)} kN·m</ValBlike>
        </span>
        <span>
          ひびが入る <ValBlike how={dMcr}>{tn(MCR.Mcr)} kN·m</ValBlike>
        </span>
        <span>
          鉄筋コンクリートの耐力 <ValBlike how={dPu}>{tn(Pu)} kN·m</ValBlike>
        </span>
      </div>
    </Fig>
  );
}


/** As の目盛り(平方根の目盛り)と Mu の目盛り(平方根の目盛り) */
const AS_MAX = 10000;
const AS_MIN = 100; // 0 では断面が力を持たず、ひずみの図が描けない
const MU_MAX = 1400;

/** 図3-3: 断面の曲げ耐力(グラフの点をつかんで鉄筋の量を変える) */
export function FlexureFig() {
  const [As, setAs] = useState(1520);
  const svg = useRef<SVGSVGElement>(null);
  const r = flexure(As);
  const bal = balancedAs();
  const low = r.Mu < MCR.Mcr;
  // 断面(0.24 px/mm)
  const ks = 0.24;
  const sx0 = 22;
  const top = 34;
  const yd = top + ks * SEC.d;
  const yh = top + ks * SEC.h;
  const nb = As / BAR.D25.A;
  const nDraw = Math.min(18, Math.round(nb));
  const perRow = 7;
  const bars = Array.from({ length: nDraw }, (_, i) => {
    const row = Math.floor(i / perRow);
    const k = i % perRow;
    const inRow = Math.min(perRow, nDraw - row * perRow);
    const w = ks * SEC.b - 24;
    return { x: sx0 + 12 + (inRow === 1 ? w / 2 : (w * k) / (inRow - 1)), y: yd + (row - (Math.ceil(nDraw / perRow) - 1) / 2) * 9 };
  });
  // ひずみの図(横の縮尺は大きい方に合わせる)
  const ex0 = 186;
  const eW = 52;
  const esc = eW / Math.max(r.es, ECU);
  const yx = top + ks * r.x;
  // 応力と力の図
  const bx = 300;
  const kF = 0.045; // 1 kN あたりの px
  const ya = top + ks * r.a;
  const yC = top + (ks * r.a) / 2;
  // グラフ(平方根の目盛り)
  const gx0 = 70;
  const gx1 = 450;
  const gy0 = 268;
  const gy1 = 392;
  const GX = (v: number) => gx0 + (gx1 - gx0) * Math.sqrt(v / AS_MAX);
  const GY = (m: number) => gy1 - (gy1 - gy0) * Math.sqrt(m / MU_MAX);
  const curve = Array.from({ length: 121 }, (_, i) => (AS_MAX * i * i) / 14400)
    .map((v, i) => `${i ? 'L' : 'M'}${GX(v).toFixed(1)},${GY(flexure(v).Mu).toFixed(1)}`)
    .join('');
  const toAs = (px: number) => {
    const t = Math.min(1, Math.max(0, (px - gx0) / (gx1 - gx0)));
    const v = AS_MAX * t * t;
    const step = v < 1000 ? 20 : 100;
    return Math.round(v / step) * step;
  };
  const setTo = (v: number) => setAs(Math.min(AS_MAX, Math.max(AS_MIN, v)));
  const stepAs = (dir: -1 | 1) => setTo(As + dir * (As < 1000 || (As === 1000 && dir < 0) ? 20 : 100));
  const state = low
    ? { c: C.red, t: 'ひび割れ後の曲げ耐力 Mu が、ひび割れ時の曲げ Mcr を下回る: ひびが入った瞬間に、鉄筋が引張を受け持ちきれずに壊れる(無筋に近い)。この図のモデルでの判定で、基準の最小鉄筋量の照査は別に行う。' }
    : r.yield
      ? { c: C.green, t: '鉄筋が先に降伏する(曲げ引張破壊): 大きくたわみ、ひびが開いてから壊れる。望ましい壊れ方。' }
      : { c: C.red, t: '釣合い鉄筋量を超えた: 鉄筋が降伏する前にコンクリートがつぶれる(曲げ圧縮破壊)。前触れなく急に壊れる。' };
  // 求め方
  const dT: Derivation = r.yield
    ? {
        title: `鉄筋の引張力 T = ${tn(r.T)} kN`,
        lines: [String.raw`T = A_s f_y = ${tc(As)} \times ${FY} = ${tc(r.T * 1000)}\ \text{N} = ${tn(r.T)}\ \text{kN}`],
        note: '鉄筋が降伏しているので、応力は fy で頭打ち(下のひずみ εs が εy を超えていることで確かめる)。',
      }
    : {
        title: `鉄筋の引張力 T = ${tn(r.T)} kN(降伏していない)`,
        lines: [
          String.raw`\sigma_s = E_s \varepsilon_s = ${tc(ES)} \times ${tn(r.es, 5)} = ${tn(r.ss)}\ \text{N/mm}^2 < f_y`,
          String.raw`T = A_s \sigma_s = ${tc(As)} \times ${tn(r.ss)} = ${tn(r.T)}\ \text{kN}`,
        ],
        note: '鉄筋が多すぎて、コンクリートがつぶれる時点でまだ降伏していない。ひずみの直線分布(εs = εcu (d − x)/x)と、圧縮と引張のつり合い(C = T)を同時に満たす x を2次方程式で解いた。',
      };
  const dA: Derivation = {
    title: `応力ブロックの深さ a = ${tn(r.a)} mm、中立軸 x = ${tn(r.x)} mm`,
    lines: [
      String.raw`C = T:\ k_1 f'_c\, b\, a = ${tn(r.T)} \times 10^3`,
      String.raw`a = \frac{${tc(r.T * 1000)}}{${K1} \times ${FC} \times ${SEC.b}} = ${tn(r.a)}\ \text{mm}`,
      String.raw`x = \frac{a}{\beta} = \frac{${tn(r.a)}}{${BETA}} = ${tn(r.x)}\ \text{mm}`,
    ],
    note: '圧縮側のコンクリートの力 C(応力 k1 f\'c = 0.85 × 24 が深さ a にわたって一様)が、鉄筋の引張力 T とつり合う。k1 = 0.85・β = 0.8 は例の値で、基準で少し違う。',
  };
  const dEs: Derivation = {
    title: `鉄筋のひずみ εs = ${tn(r.es, 4)}`,
    lines: [
      String.raw`\varepsilon_s = \varepsilon_{cu} \frac{d - x}{x} = 0.0035 \times \frac{${SEC.d} - ${tn(r.x)}}{${tn(r.x)}} = ${tn(r.es, 4)}`,
      String.raw`\varepsilon_y = \frac{f_y}{E_s} = ${tn(EY, 5)}\ \Rightarrow\ ${r.es >= EY ? String.raw`\varepsilon_s > \varepsilon_y\ (\text{降伏})` : String.raw`\varepsilon_s < \varepsilon_y\ (\text{降伏しない})`}`,
    ],
    note: '断面のひずみは直線に分布する(平面保持)。上の縁が εcu、中立軸で 0 なので、鉄筋の位置のひずみは三角形の比で決まる。中立軸が浅い(鉄筋が少ない)ほど、鉄筋は大きく伸びる。',
  };
  const dMu: Derivation = {
    title: `曲げ耐力 Mu = ${tn(r.Mu)} kN·m`,
    lines: [
      String.raw`z = d - \frac{a}{2} = ${SEC.d} - \frac{${tn(r.a)}}{2} = ${tn(r.z)}\ \text{mm}`,
      String.raw`M_u = T \times z = ${tn(r.T)}\ \text{kN} \times ${tn(r.z / 1000, 4)}\ \text{m} = ${tn(r.Mu)}\ \text{kN·m}`,
    ],
    note: '圧縮の合力 C(応力ブロックの中央、深さ a/2)と、引張の合力 T(鉄筋の位置、深さ d)は、大きさが同じで向きが逆。その間の距離 z を掛けたものが、断面が受け持てる曲げモーメント。安全係数は掛けていない。',
  };
  const dBal: Derivation = {
    title: `釣合い鉄筋量 ≈ ${cm(Math.round(bal.As / 10) * 10)} mm²`,
    lines: [
      String.raw`x = \frac{\varepsilon_{cu}}{\varepsilon_{cu} + \varepsilon_y} d = \frac{0.0035}{0.0035 + ${tn(EY, 5)}} \times ${SEC.d} = ${tn(bal.xb)}\ \text{mm}`,
      String.raw`A_s = \frac{k_1 f'_c\, b\, \beta x}{f_y} = \frac{0.85 \times ${FC} \times ${SEC.b} \times 0.8 \times ${tn(bal.xb)}}{${FY}} = ${tc(bal.As)}\ \text{mm}^2`,
    ],
    note: '1行目: 上の縁が εcu、鉄筋がちょうど εy になる中立軸の深さ(ひずみの三角形の比)。2行目: そのときの圧縮力とつり合う鉄筋の量。D25 でおよそ 15 本分。設計では、これより十分少なくする上限を設ける(値は基準で決まる)。',
  };
  return (
    <Fig
      n="3-3"
      title="曲げ耐力: 圧縮はコンクリート、引張は鉄筋。鉄筋の量で壊れ方が変わる"
      caption={`一番上の梁は、荷重で下にたわむ様子の模式図(たわみは誇張)。断面は幅 b = ${SEC.b} mm、全高 h = ${SEC.h} mm、有効高さ d = ${SEC.d} mm、f'c = ${FC} N/mm²、SD345(fy = ${FY} N/mm²)。等価応力ブロック(k1 = 0.85、β = 0.8)と終局ひずみ εcu = 0.0035 は例の値で、基準で少し違う。安全係数は掛けていない。断面の鉄筋は D25 の本数に直した目安(多いときは1段に並ばないが、量だけを変えている)。ひずみの図の横の縮尺は、そのときの大きい方のひずみに合わせて変わる。下のグラフは、縦軸・横軸とも平方根の目盛り。`}
    >
      <p className="text-[13px] text-ink-dim">下のグラフの点(○)をつかんで左右に動かすと、鉄筋の量 As が変わる。点線の下線の数値は、押すと求め方が出る。図の読み方は図の下にまとめた。</p>
      <svg ref={svg} viewBox="0 0 480 512" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="たわむ梁と、その断面のひずみ・力と、鉄筋の量と曲げ耐力の関係">
        <defs>
          <pattern id="crk33" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={7} stroke="#64748b" strokeWidth={1.2} strokeOpacity={0.55} />
          </pattern>
        </defs>
        {/* たわむ梁(模式図) */}
        <path d="M40,32Q240,48 440,32L440,50Q240,66 40,50Z" fill={CONC} stroke={C.ink} strokeWidth={1.5} />
        <path d="M44,47Q240,62 436,47" fill="none" stroke={STEEL} strokeWidth={2.5} />
        <path d="M56,51.5l-7,12h14Z" fill="#fff" stroke={C.ink} strokeWidth={1.3} />
        <path d="M424,51.5l-7,12h14Z" fill="#fff" stroke={C.ink} strokeWidth={1.3} />
        <Arrow x1={240} y1={4} x2={240} y2={38} color={NAVY} w={2.5} />
        <text x={232} y={16} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY}>
          荷重
        </text>
        {[212, 228, 252, 268].map((x) => (
          <line key={x} x1={x} y1={57.5} x2={x} y2={49} stroke={C.tens} strokeWidth={1.6} />
        ))}
        <Arrow x1={346} y1={42} x2={308} y2={42} color={C.comp} w={2} />
        <Arrow x1={254} y1={42} x2={292} y2={42} color={C.comp} w={2} />
        <Arrow x1={292} y1={52} x2={258} y2={52} color={C.tens} w={2} />
        <Arrow x1={308} y1={52} x2={342} y2={52} color={C.tens} w={2} />
        <line x1={300} y1={24} x2={300} y2={70} stroke={C.violet} strokeWidth={1.5} strokeDasharray="5 3" />
        <text x={308} y={28} fontSize={11.5} fontWeight={700} fill={C.comp} style={halo}>
          上側は縮む(圧縮)
        </text>
        <text x={308} y={80} fontSize={11.5} fontWeight={700} fill={C.tens} style={halo}>
          下側は伸びる(引張)→ ひび
        </text>
        <text x={292} y={80} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.violet} style={halo}>
          ここで切った切り口 → ①
        </text>
        <g transform="translate(0,88)">
        {/* 断面 */}
        <text x={sx0} y={20} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ① 断面(切り口)
        </text>
        <rect x={sx0} y={top} width={ks * SEC.b} height={ks * SEC.h} fill={CONC} stroke={C.ink} strokeWidth={1.5} />
        <rect x={sx0} y={yx} width={ks * SEC.b} height={yh - yx} fill="url(#crk33)" />
        <rect x={sx0} y={top} width={ks * SEC.b} height={ks * r.a} fill={C.comp} fillOpacity={0.25} />
        {bars.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={3.6} fill={STEEL} />
        ))}
        <text x={sx0 + (ks * SEC.b) / 2} y={yh + 16} textAnchor="middle" fontSize={12} fill={C.dim}>
          <SymT id="s_brc">b</SymT> = {SEC.b}
        </text>
        <line x1={sx0 + ks * SEC.b + 8} y1={top} x2={sx0 + ks * SEC.b + 8} y2={yd} stroke={C.violet} />
        <text x={sx0 + ks * SEC.b + 12} y={(top + yd) / 2 + 4} fontSize={12} fill={C.violet}>
          <SymT id="s_drc">d</SymT>
        </text>
        {/* ひずみ */}
        <text x={146} y={20} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ② ひずみ(伸び縮み)
        </text>
        <text x={ex0 - 4} y={top + 13} textAnchor="end" fontSize={11} fontWeight={700} fill={C.comp} style={halo}>
          縮む
        </text>
        <text x={ex0 - 4} y={yd - 4} textAnchor="end" fontSize={11} fontWeight={700} fill={C.tens} style={halo}>
          伸びる
        </text>
        <line x1={ex0} y1={top} x2={ex0} y2={yd} stroke={C.axis} />
        <path d={`M${ex0},${top}L${ex0 - esc * ECU},${top}L${ex0},${yx}Z`} fill={C.comp} fillOpacity={0.15} stroke={C.comp} strokeWidth={1.8} />
        <path d={`M${ex0},${yx}L${ex0 + esc * r.es},${yd}L${ex0},${yd}Z`} fill={C.tens} fillOpacity={0.15} stroke={C.tens} strokeWidth={1.8} />
        <line x1={ex0 - 30} y1={yx} x2={ex0 + 40} y2={yx} stroke={C.dim} strokeDasharray="3 3" />
        <Val how={dA} x={ex0 + 42} y={yx + 4} fontSize={11.5} fill={C.dim}>
          中立軸 <SymT id="s_xna">x</SymT>
        </Val>
        <line x1={ex0 + esc * EY} y1={yd - 10} x2={ex0 + esc * EY} y2={yd + 10} stroke={C.yld} strokeDasharray="2 2" />
        <text x={ex0 - esc * ECU} y={top - 4} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.comp}>
          <SymT id="s_ecu">εcu</SymT>
        </text>
        <Val how={dEs} x={ex0 + Math.min(esc * r.es, 52)} y={yd + 22} textAnchor="middle" fontSize={12} fontWeight={700} fill={r.yield ? C.yld : C.tens}>
          <SymT id="s_es">εs</SymT> = {tn(r.es, 4)}
        </Val>
        <text x={ex0 + esc * EY} y={yd - 13} textAnchor="middle" fontSize={10.5} fill={C.yld}>
          <SymT id="s_ey">εy</SymT>
        </text>
        {/* 応力と力 */}
        <text x={bx - 4} y={20} fontSize={12.5} fontWeight={700} fill={C.ink}>
          ③ 力
        </text>
        <text x={bx + 34} y={yC + 18} fontSize={10.5} fill={C.comp} style={halo}>
          コンクリートが押す力
        </text>
        <text x={bx + 34} y={yd + 33} fontSize={10.5} fill={C.tens} style={halo}>
          鉄筋が引く力
        </text>
        <line x1={bx} y1={top} x2={bx} y2={yd + 6} stroke={C.axis} />
        <rect x={bx} y={top} width={26} height={ks * r.a} fill={C.comp} fillOpacity={0.35} stroke={C.comp} />
        <Arrow x1={bx + 30 + kF * r.T} y1={yC} x2={bx + 30} y2={yC} color={C.comp} w={3} />
        <Arrow x1={bx + 30} y1={yd} x2={bx + 30 + kF * r.T} y2={yd} color={C.tens} w={3} />
        <Val how={dA} x={bx + 34} y={yC - 8} fontSize={12.5} fontWeight={700} fill={C.comp} style={halo}>
          <SymT id="s_Crc">C</SymT> = {cm(r.T)} kN
        </Val>
        <Val how={dT} x={bx + 34} y={yd + 18} fontSize={12.5} fontWeight={700} fill={C.tens} style={halo}>
          <SymT id="s_Trc">T</SymT> = {cm(r.T)} kN
        </Val>
        <line x1={472} y1={yC} x2={472} y2={yd} stroke={C.violet} />
        <line x1={466} y1={yC} x2={476} y2={yC} stroke={C.violet} />
        <line x1={466} y1={yd} x2={476} y2={yd} stroke={C.violet} />
        <Val how={dMu} x={468} y={(yC + yd) / 2 + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_zarm">z</SymT> = {tn(r.z, 0)}
        </Val>
        {ks * r.a > 14 && (
          <text x={bx + 13} y={(top + ya) / 2 + 4} textAnchor="middle" fontSize={10.5} fill={C.comp}>
            <SymT id="s_ablk">a</SymT>
          </text>
        )}
        {/* 状態 */}
        <text x={4} y={232} fontSize={13} fontWeight={700} fill={state.c}>
          {low ? '鉄筋が少なすぎる' : r.yield ? '鉄筋が先に降伏する' : '鉄筋が多すぎる'}
        </text>
        <Val how={dMu} x={476} y={232} textAnchor="end" fontSize={15} fontWeight={700} fill={C.ink}>
          <SymT id="s_Mu">Mu</SymT> = {tn(r.Mu)} kN·m
        </Val>
        {/* グラフ */}
        <line x1={gx0} y1={gy1} x2={gx1} y2={gy1} stroke={C.axis} />
        <line x1={gx0} y1={gy1} x2={gx0} y2={gy0 - 6} stroke={C.axis} />
        <text x={gx0 - 6} y={gy0 - 10} textAnchor="end" fontSize={11} fill={C.dim}>
          <SymT id="s_Mu">Mu</SymT>
        </text>
        <text x={gx1} y={gy1 + 28} textAnchor="end" fontSize={11} fill={C.dim}>
          鉄筋の量 <SymT id="s_As">As</SymT>(mm²)
        </text>
        <rect x={GX(bal.As)} y={gy0 - 6} width={gx1 - GX(bal.As)} height={gy1 - gy0 + 6} fill={C.red} fillOpacity={0.07} />
        <rect x={gx0} y={GY(MCR.Mcr)} width={GX(260) - gx0} height={gy1 - GY(MCR.Mcr)} fill={C.red} fillOpacity={0.12} />
        <line x1={gx0} y1={GY(MCR.Mcr)} x2={gx1} y2={GY(MCR.Mcr)} stroke={C.red} strokeDasharray="4 3" />
        <Val how={dMcrFlex} x={gx1} y={GY(MCR.Mcr) - 4} textAnchor="end" fontSize={11} fontWeight={700} fill={C.red}>
          ひびが入る <SymT id="s_Mcr">Mcr</SymT> = {tn(MCR.Mcr)}
        </Val>
        <line x1={GX(bal.As)} y1={gy0 - 6} x2={GX(bal.As)} y2={gy1} stroke={C.red} strokeDasharray="4 3" />
        <Val how={dBal} x={GX(bal.As) - 4} y={GY(300) + 4} textAnchor="end" fontSize={11} fontWeight={700} fill={C.red}>
          釣合い鉄筋量
        </Val>
        <path d={curve} fill="none" stroke={C.ink} strokeWidth={2} />
        {[
          [500, '500'],
          [1520, '1,520'],
          [4000, '4,000'],
          [10000, '10,000'],
        ].map(([v, t]) => (
          <text key={t} x={GX(Number(v))} y={gy1 + 14} textAnchor="middle" fontSize={10.5} fill={C.dim}>
            {t}
          </text>
        ))}
        {[300, 1000].map((m) => (
          <text key={m} x={gx0 - 4} y={GY(m) + 4} textAnchor="end" fontSize={10.5} fill={C.dim}>
            {m}
          </text>
        ))}
        <DragX svg={svg} hit={{ x: GX(As) - 22, y: GY(r.Mu) - 22, w: 44, h: 44 }} onX={(px) => setTo(toAs(px))} onStep={stepAs} label="鉄筋の量 As" valueText={`${cm(As)} mm²`}>
          <Grip x={GX(As)} y={GY(r.Mu)} color={C.violet} r={9} />
        </DragX>
        <text x={gx0 + 10} y={gy0 + 8} fontSize={13} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_As">As</SymT> = {cm(As)}(D25 {tn(nb)} 本分)
        </text>
        </g>
      </svg>
      <div className="mt-2 rounded-lg border border-studio-600 px-3 py-2 text-[13.5px] leading-relaxed">
        <p className="font-bold">図の読み方</p>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
          <li>
            一番上の梁: 荷重で下にたわむと、梁の上側は縮み、下側は伸びる。コンクリートは引っ張りに弱いので、下側にはひびが入る。紫の点線で切った切り口を、①〜③ で見る。
          </li>
          <li>
            ① 断面: 青く塗った部分は、押しつぶされる向きに力を受けるコンクリート(深さ <SymB id="s_ablk">a</SymB>)。斜線の部分は、ひびが入っていて引っ張りを受け持たない。下の丸が鉄筋で、引っ張りは鉄筋だけが受け持つ。
          </li>
          <li>
            ② ひずみ: 高さごとの伸び縮みの量(横の長さ)。上の縁は縮み(左・青)、下は伸びる(右・橙)。0 になる高さが中立軸 <SymB id="s_xna">x</SymB>。上の縁が <SymB id="s_ecu">εcu</SymB> = 0.0035 まで縮むとコンクリートがつぶれる。そのとき鉄筋の伸び <SymB id="s_es">εs</SymB> が <SymB id="s_ey">εy</SymB>(降伏の伸び)を超えていれば、鉄筋が先に降伏している。
          </li>
          <li>
            ③ 力: コンクリートが押す力 <SymB id="s_Crc">C</SymB> と、鉄筋が引く力 <SymB id="s_Trc">T</SymB> は、大きさが同じで向きが逆。その間の距離 <SymB id="s_zarm">z</SymB> を掛けた <SymB id="s_Mu">Mu</SymB> = T × z が、断面が耐えられる曲げ(曲げ耐力)。
          </li>
          <li>
            下のグラフ: 横は鉄筋の量、縦は曲げ耐力。鉄筋を増やすほど強くなるが、左の赤い帯(少なすぎ: ひびが入った瞬間に壊れる)と、右の赤い帯(多すぎ: 鉄筋が伸びきる前にコンクリートが急につぶれる)は避ける。その間なら、鉄筋が先に降伏し、大きくたわんで前触れを見せてから壊れる。
          </li>
        </ol>
      </div>
      <p className="mt-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] font-bold leading-relaxed" style={{ color: state.c }}>
        {state.t}
      </p>
    </Fig>
  );
}

const dMcrFlex: Derivation = {
  title: `ひび割れ曲げモーメント Mcr ≈ ${tn(MCR.Mcr)} kN·m`,
  lines: [String.raw`M_{cr} = f_t Z = ${tn(MCR.ft, 2)} \times \frac{${SEC.b} \times ${SEC.h}^2}{6} = ${tn(MCR.Mcr)}\ \text{kN·m}`],
  note: 'ひびが入る前は、コンクリートが引張も受け持つ。ひびが入ると、その分を鉄筋が引き継ぐ。Mu がこれより小さい(鉄筋が少なすぎる)と、ひびが入った瞬間に壊れる。これを防ぐのが最小鉄筋量。',
};

/** 図3-4: せん断(スターラップをつかんで間隔を変える) */
export function ShearFig() {
  const [s, setS] = useState(250);
  const svg = useRef<SVGSVGElement>(null);
  const r = shear(s);
  const Vd = 300; // 仮の作用せん断力
  const k = 0.24; // 1 mm あたりの px
  const xs = 56; // 支点の位置
  const yT = 52;
  const yB = yT + k * SEC.h;
  const yS = yT + k * SEC.d; // 主鉄筋
  const cov = k * 45;
  const stirrups = Array.from({ length: 40 }, (_, i) => xs + k * (s / 2 + i * s)).filter((x) => x < 470);
  // 斜めひび割れ(45°): 下の鉄筋の位置から、高さ z だけ上がる
  const c0 = xs + k * 120;
  const c1 = c0 + k * r.z;
  const crossing = stirrups.filter((x) => x > c0 && x < c1);
  // ひび割れの中ほど(斜めの引張の矢印の起点)
  const mx = (c0 + 4 + c1) / 2;
  const my = yS - (k * r.z) / 2;
  const u = Math.SQRT1_2;
  const setTo = (v: number) => setS(Math.min(400, Math.max(100, Math.round(v / 25) * 25)));
  const grabX = stirrups[1];
  const kV = 0.55; // 1 kN あたりの px
  const yBar = 296;
  const xP = 446; // 荷重の位置
  const kA = 0.15; // 力の矢印: 1 kN あたりの px
  const ok = r.V >= Vd;
  const dVc: Derivation = {
    title: `コンクリートが受け持つ Vc ≈ ${tn(r.Vc, 0)} kN`,
    lines: [
      String.raw`f_{vc} = 0.20\,{f'_c}^{1/3} = 0.20 \times ${FC}^{1/3} = ${tn(r.fvc, 3)}\ \text{N/mm}^2`,
      String.raw`\beta_d = \left(\frac{1000}{d}\right)^{1/4} = \left(\frac{1000}{${SEC.d}}\right)^{1/4} = ${tn(r.bd, 3)}`,
      String.raw`\beta_p = \left(\frac{100\,A_s}{b d}\right)^{1/3} = \left(\frac{100 \times ${tc(1520)}}{${SEC.b} \times ${SEC.d}}\right)^{1/3} = ${tn(r.bp, 3)}`,
      String.raw`V_c = \beta_d \beta_p f_{vc}\, b d = ${tn(r.bd, 3)} \times ${tn(r.bp, 3)} \times ${tn(r.fvc, 3)} \times ${SEC.b} \times ${SEC.d} = ${tn(r.Vc)}\ \text{kN}`,
    ],
    note: '土木学会コンクリート標準示方書の形(材料係数・部材係数は 1、軸力の効果 βn = 1、上限の確かめは省いた)。圧縮側のコンクリート、ひび割れ面のかみ合い、主鉄筋のだぼの働きの合計を、まとめて実験から決めた式。大きな部材ほど(βd)、主鉄筋が少ないほど(βp)小さい。基準ごとに式の形が違う。',
  };
  const dVs: Derivation = {
    title: `スターラップが受け持つ Vs ≈ ${tn(r.Vs, 0)} kN`,
    lines: [
      String.raw`z = \frac{d}{1.15} = \frac{${SEC.d}}{1.15} = ${tn(r.z)}\ \text{mm}`,
      String.raw`n = \frac{z}{s} = \frac{${tn(r.z)}}{${s}} = ${tn(r.z / s, 2)}\ (\text{ひび割れを横切る組の数})`,
      String.raw`V_s = n\,A_w f_{wy} = \frac{A_w f_{wy} z}{s} = \frac{${tn(2 * BAR.D13.A)} \times ${FY} \times ${tn(r.z)}}{${s}} = ${tn(r.Vs)}\ \text{kN}`,
    ],
    note: '45° の斜めひび割れが、高さ z の間に入るとする。そのひび割れを横切るスターラップは z/s 組で、どれも降伏するまで引っ張られて、ひび割れが開くのを止める。Aw は D13 の2本足(2 × 126.7 mm²)。図で数えた本数は、ひび割れの位置で1本前後ずれる(式は平均の z/s を使う)。',
  };
  const dSum: Derivation = {
    title: `せん断耐力 Vc + Vs ≈ ${tn(r.V, 0)} kN`,
    lines: [String.raw`V_c + V_s = ${tn(r.Vc)} + ${tn(r.Vs)} = ${tn(r.V)}\ \text{kN}\ ${ok ? '\\ge' : '<'}\ ${Vd}\ \text{kN}`],
    note: `比べる相手の ${Vd} kN は、説明用の仮の値(設計で求めたせん断力の例)。実際の照査では、それぞれに安全係数を掛けて割り引いた値で比べる。`,
  };
  const dN: Derivation = {
    title: `ひび割れを横切るスターラップ ${crossing.length} 組`,
    lines: [String.raw`n = \frac{z}{s} = \frac{${tn(r.z)}}{${s}} = ${tn(r.z / s, 2)}`],
    note: '図の斜めのひび割れ(45°、高さ z)の横幅も z。その間に間隔 s で並ぶスターラップの数。図で数えると、ひび割れの位置で1本前後ずれる。',
  };
  return (
    <Fig
      n="3-4"
      title="せん断: 斜めのひび割れを、スターラップが縫い止める"
      caption={`梁の端(支点の近く)。支点が押し上げる力(反力)と、右の荷重は、どちらも仮の 300 kN で、その間の部分には上下にずらそうとする力(せん断力)が 300 kN 働く。断面は図3-3 と同じ(幅 400・全高 670・有効高さ 600 mm、3-D25)。スターラップは D13 の2本足(SD345)。斜めひび割れは 45° で、高さ z = d/1.15 の間に入るとした(土木学会示方書の形)。安全係数は掛けていない。比べる相手のせん断力 300 kN は仮の値。棒の長さは力に比例する。`}
    >
      <p className="text-[13px] text-ink-dim">左から2本目のスターラップ(○)をつかんで左右に動かすと、間隔 s が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <p className="mt-1 text-[13px] leading-relaxed">
        支点は梁を押し上げ(灰色の矢印)、荷重は押し下げる(紺の矢印)。その間の部分は、左右で上下に食い違うようにずれようとする(せん断)。このとき斜め 45° の向きに引っ張られ(橙の矢印。引張は橙)、それに直角な向きに斜めのひびが入る。ひびを横切るスターラップ(橙)が上下に引っ張られて、ひびが開くのを止める。
      </p>
      <svg ref={svg} viewBox="0 0 480 356" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="梁の端に働く力と、斜めひび割れとスターラップ">
        <rect x={20} y={yT} width={452} height={yB - yT} fill={CONC} stroke={C.ink} strokeWidth={1.5} />
        <path d={`M${xs},${yB}l-9,15h18Z`} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
        <line x1={24} y1={yS} x2={470} y2={yS} stroke={STEEL} strokeWidth={4} />
        <line x1={24} y1={yT + cov + 4} x2={470} y2={yT + cov + 4} stroke={STEEL} strokeWidth={2} strokeOpacity={0.6} />
        {stirrups.map((x) => {
          const hit = crossing.includes(x);
          return <line key={x} x1={x} y1={yT + cov} x2={x} y2={yB - cov} stroke={hit ? C.tens : '#94a3b8'} strokeWidth={hit ? 3 : 2} />;
        })}
        {/* 作用する力: 支点の反力(上向き)と荷重(下向き)。大きさは同じ */}
        <Arrow x1={xs} y1={yB + 17 + kA * Vd} x2={xs} y2={yB + 17} color="#475569" w={3} />
        <text x={xs + 10} y={yB + 12 + kA * Vd} fontSize={11.5} fontWeight={700} fill="#475569" style={halo}>
          支点の反力 {Vd} kN(仮)
        </text>
        <Arrow x1={xP} y1={yT - 2 - kA * Vd} x2={xP} y2={yT - 2} color={NAVY} w={3} />
        <text x={xP - 8} y={yT - 30} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          荷重 {Vd} kN(仮)
        </text>
        {/* 斜めひび割れ */}
        <path d={`M${c0},${yB}L${c0 + 4},${yS}L${c1},${yS - k * r.z}`} fill="none" stroke={C.tens} strokeWidth={2.5} />
        {/* 斜めの引張(ひび割れに直角に引き離す) */}
        <Arrow x1={mx + 5 * u} y1={my + 5 * u} x2={mx + 30 * u} y2={my + 30 * u} color={C.tens} w={2.2} />
        <Arrow x1={mx - 5 * u} y1={my - 5 * u} x2={mx - 30 * u} y2={my - 30 * u} color={C.tens} w={2.2} />
        <text x={mx - 24 * u - 4} y={my - 24 * u - 6} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.tens} style={halo}>
          斜めの引張
        </text>
        {/* ひび割れを横切るスターラップは、上下に引っ張られる */}
        {crossing.map((x) => (
          <g key={x}>
            <Arrow x1={x + 6} y1={yT + cov + 20} x2={x + 6} y2={yT + cov + 2} color={C.tens} w={1.6} />
            <Arrow x1={x + 6} y1={yB - cov - 20} x2={x + 6} y2={yB - cov - 2} color={C.tens} w={1.6} />
          </g>
        ))}
        <Val how={dN} x={c1 + 6} y={yS - k * r.z + 4} fontSize={12.5} fontWeight={700} fill={C.tens} style={halo}>
          横切る {crossing.length} 組
        </Val>
        <text x={c0 - 4} y={yB - 6} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.tens} style={halo}>
          斜めひび割れ
        </text>
        <text x={466} y={yS - 6} textAnchor="end" fontSize={11} fill={STEEL} style={halo}>
          主鉄筋 3-D25
        </text>
        {/* つかむ: 2本目のスターラップ */}
        <DragX svg={svg} hit={{ x: grabX - 20, y: yT, w: 40, h: yB - yT }} onX={(px) => setTo((px - xs) / k / 1.5)} onStep={(dd) => setTo(s + dd * 25)} label="スターラップの間隔 s" valueText={`${s} mm`}>
          <Grip x={grabX} y={yT + 22} color={C.violet} r={10} />
        </DragX>
        <line x1={stirrups[0]} y1={yT - 8} x2={grabX} y2={yT - 8} stroke={C.violet} />
        <text x={(stirrups[0] + grabX) / 2} y={yT - 12} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.violet}>
          <SymT id="s_src">s</SymT> = {s}
        </text>
        {/* 耐力の棒 */}
        <rect x={60} y={yBar} width={kV * r.Vc} height={18} fill="#64748b" />
        <rect x={60 + kV * r.Vc} y={yBar} width={kV * r.Vs} height={18} fill={C.tens} />
        <Val how={dVc} x={64} y={yBar + 13.5} fontSize={11.5} fontWeight={700} fill="#fff">
          <SymT id="s_Vc">Vc</SymT> {tn(r.Vc, 0)}
        </Val>
        {kV * r.Vs > 50 && (
          <Val how={dVs} x={60 + kV * r.Vc + 4} y={yBar + 13.5} fontSize={11.5} fontWeight={700} fill="#fff">
            <SymT id="s_Vs">Vs</SymT> {tn(r.Vs, 0)}
          </Val>
        )}
        <line x1={60 + kV * Vd} y1={yBar - 8} x2={60 + kV * Vd} y2={yBar + 26} stroke={C.ink} strokeWidth={2} strokeDasharray="4 3" />
        <text x={60 + kV * Vd} y={yBar + 40} textAnchor="middle" fontSize={11.5} fill={C.ink}>
          作用 {Vd}(仮)
        </text>
        <text x={4} y={yBar + 13.5} fontSize={12} fontWeight={700} fill={C.ink}>
          耐力
        </text>
        <Val how={dSum} x={476} y={yBar - 8} textAnchor="end" fontSize={14} fontWeight={700} fill={ok ? C.green : C.red} style={halo}>
          {tn(r.V, 0)} kN {ok ? '≧' : '<'} {Vd}
        </Val>
      </svg>
      {kV * r.Vs <= 50 && (
        <p className="mt-1 text-[13px]">
          Vs = <ValBlike how={dVs}>{tn(r.Vs, 0)} kN</ValBlike>
        </p>
      )}
    </Fig>
  );
}

/** 図3-5: かぶりの厚さと、長持ち・有効高さ(鉄筋をつかんで上下に動かす) */
export function CoverFig() {
  const [c, setC] = useState(45);
  const svg = useRef<SVGSVGElement>(null);
  const kC = 4; // 中性化の速さの係数(mm/√年、例の値)
  const life = 100;
  const front = kC * Math.sqrt(life);
  const years = carbYears(c, kC);
  const d = effDepth(SEC.h, c);
  const fl = flexure(1520, SEC.b, d);
  const Mu = fl.Mu;
  const reach = c < front;
  // 上: 梁全体の模式図。下: 断面の左下の角を拡大(1.5 px/mm)。拡大図は OY だけ下にずらす
  const OY = 128;
  const k = 1.5;
  const xL = 20; // 側面
  const yBot = 226; // 下面
  const w = 188; // 図の幅(mm 相当 125)
  const yStir = yBot - k * c; // スターラップの外側
  const ySb = yStir - k * BAR.D13.phi; // スターラップの内側
  const yBar = ySb - (k * BAR.D25.phi) / 2;
  const xStir = xL + k * c;
  // スターラップの太さの中心線(描く線の位置)と、主鉄筋の中心
  const sHalf = (k * BAR.D13.phi) / 2;
  const xRight = xL + w + 20;
  const rBar = (k * BAR.D25.phi) / 2;
  const bar0 = xStir + k * BAR.D13.phi + rBar + 1;
  const barXs = [bar0, bar0 + 70].filter((x, i) => i === 0 || x + rBar < xRight - 2);
  const gripX = barXs[barXs.length - 1];
  const setTo = (v: number) => setC(Math.min(90, Math.max(20, Math.round(v / 5) * 5)));
  const dYears: Derivation = {
    title: `中性化が鉄筋に届くまで ≈ ${tn(years, 0)} 年`,
    lines: [String.raw`c = k \sqrt{t}\ \Rightarrow\ t = \left(\frac{c}{k}\right)^2 = \left(\frac{${c}}{${kC}}\right)^2 = ${tn(years)}\ \text{年}`],
    note: `中性化の深さは、おおむね年数の平方根に比例して進む(√t 則)。k = ${kC} mm/√年 は説明用の例の値で、セメントの種類・水セメント比・屋内か屋外か・雨のかかり方で大きく変わる。届いた後、水と酸素があると鉄筋がさび始める。`,
  };
  const dFront: Derivation = {
    title: `${life} 年後の中性化の深さ ${tn(front, 0)} mm`,
    lines: [String.raw`k \sqrt{t} = ${kC} \times \sqrt{${life}} = ${tn(front)}\ \text{mm}`],
    note: '例の値 k で、設計で考える期間(ここでは例として 100 年)の後に、中性化が表面からどこまで進むか。',
  };
  const dD: Derivation = {
    title: `有効高さ d = ${tn(d)} mm`,
    lines: [String.raw`d = h - c - \phi_s - \frac{\phi}{2} = ${SEC.h} - ${c} - ${BAR.D13.phi} - \frac{${BAR.D25.phi}}{2} = ${tn(d)}\ \text{mm}`],
    note: '全高 h = 670 mm、スターラップ D13(φs = 12.7)、主鉄筋 D25(φ = 25.4、公称の直径)。かぶりはスターラップの外側から測る。かぶりを厚くした分だけ、d は小さくなる。',
  };
  const dMu: Derivation = {
    title: `曲げ耐力 Mu ≈ ${tn(Mu)} kN·m`,
    lines: [
      String.raw`z = d - \frac{a}{2} = ${tn(d)} - \frac{${tn(fl.a)}}{2} = ${tn(fl.z)}\ \text{mm}`,
      String.raw`M_u = T \times z = ${tn(fl.T)}\ \text{kN} \times ${tn(fl.z / 1000, 4)}\ \text{m} = ${tn(Mu)}\ \text{kN·m}`,
    ],
    note: `図3-3 と同じ求め方(3-D25。応力ブロックの深さ a = ${tn(fl.a)} mm は d によらない)。Mu はほぼ d に比例する。`,
  };
  return (
    <Fig
      n="3-5"
      title="かぶり: 厚いほど長持ちするが、有効高さは小さくなる"
      caption={`上は梁全体を横から見た模式図と、その断面(どちらも縮尺は合っていない)。下は、断面の左下の角を拡大した図(幅は途中まで)。かぶり c はスターラップの外側から測る。中性化の速さの係数 k = ${kC} mm/√年と、考える期間 ${life} 年は説明用の例の値。灰色の帯は ${life} 年後に中性化している部分。かぶりの最小の値は、環境と部材の種類で基準が決める。`}
    >
      <p className="text-[13px] text-ink-dim">鉄筋(○)をつかんで上下に動かすと、かぶり c が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 378" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="梁の中の鉄筋と、かぶりと中性化と有効高さ">
        {/* 梁全体(横から見る、模式図) */}
        <text x={20} y={14} fontSize={12.5} fontWeight={700} fill={C.ink}>
          梁全体(横から見る)
        </text>
        <rect x={30} y={26} width={300} height={58} fill={CONC} stroke={C.ink} strokeWidth={1.5} />
        {Array.from({ length: 15 }, (_, i) => 40 + i * 20).map((x) => (
          <line key={x} x1={x} y1={30} x2={x} y2={80} stroke="#94a3b8" strokeWidth={1.6} />
        ))}
        <line x1={34} y1={32} x2={326} y2={32} stroke={STEEL} strokeWidth={2} strokeOpacity={0.7} />
        <line x1={34} y1={76} x2={326} y2={76} stroke={STEEL} strokeWidth={4} />
        <path d="M50,84l-7,12h14Z" fill="#fff" stroke={C.ink} strokeWidth={1.3} />
        <path d="M310,84l-7,12h14Z" fill="#fff" stroke={C.ink} strokeWidth={1.3} />
        <line x1={190} y1={20} x2={190} y2={92} stroke={C.violet} strokeWidth={1.5} strokeDasharray="5 3" />
        <text x={190} y={104} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.violet}>
          ここで切る
        </text>
        <text x={330} y={16} textAnchor="end" fontSize={11} fontWeight={700} fill="#64748b">
          スターラップ(輪にして巻く)
        </text>
        <text x={30} y={118} fontSize={11} fontWeight={700} fill={STEEL}>
          下側の主鉄筋 3-D25(引っ張りを受け持つ)
        </text>
        {/* 断面(模式図) */}
        <text x={416} y={14} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.ink}>
          断面
        </text>
        <rect x={392} y={22} width={48} height={80} fill={CONC} stroke={C.ink} strokeWidth={1.5} />
        <rect x={397.5} y={27.5} width={37} height={69} rx={2} fill="none" stroke="#94a3b8" strokeWidth={1.8} />
        {[403, 416, 429].map((x) => (
          <circle key={x} cx={x} cy={91.5} r={3} fill={STEEL} />
        ))}
        {[403, 429].map((x) => (
          <circle key={x} cx={x} cy={32.5} r={2} fill={STEEL} fillOpacity={0.7} />
        ))}
        <rect x={387} y={84} width={24} height={23} fill="none" stroke={C.red} strokeWidth={2} />
        <text x={378} y={122} fontSize={11.5} fontWeight={700} fill={C.red}>
          この角を拡大 ↓
        </text>
        <line x1={0} y1={OY - 2} x2={480} y2={OY - 2} stroke={C.axis} strokeDasharray="2 3" />
        <g transform={`translate(0,${OY})`}>
        <rect x={xL} y={20} width={w + 20} height={yBot - 20} fill={CONC} />
        {/* 中性化した部分 */}
        <path d={`M${xL},20L${xL + k * front},20L${xL + k * front},${yBot - k * front}L${xL + w + 20},${yBot - k * front}L${xL + w + 20},${yBot}L${xL},${yBot}Z`} fill="#94a3b8" fillOpacity={0.45} />
        <line x1={xL} y1={yBot} x2={xL + w + 20} y2={yBot} stroke={C.ink} strokeWidth={2} />
        <line x1={xL} y1={20} x2={xL} y2={yBot} stroke={C.ink} strokeWidth={2} />
        {/* スターラップ(L 字に描く)と主鉄筋 */}
        <path d={`M${xStir + sHalf},20L${xStir + sHalf},${yStir - sHalf}L${xRight},${yStir - sHalf}`} fill="none" stroke={reach ? C.red : STEEL} strokeWidth={k * BAR.D13.phi} strokeLinejoin="round" />
        {barXs.map((x) => (
          <circle key={x} cx={x} cy={yBar} r={rBar} fill={STEEL} />
        ))}
        <Val how={dFront} x={xL + k * front + 6} y={34} fontSize={11.5} fontWeight={700} fill="#475569" style={halo}>
          {life} 年後の中性化 {tn(front, 0)} mm
        </Val>
        {/* かぶりの寸法 */}
        <line x1={xL + w - 12} y1={yStir} x2={xL + w - 12} y2={yBot} stroke={C.violet} strokeWidth={1.5} />
        <text x={xL + w - 16} y={(yStir + yBot) / 2 + 5} textAnchor="end" fontSize={14} fontWeight={700} fill={C.violet} style={halo}>
          <SymT id="s_crc">c</SymT> = {c}
        </text>
        <DragX svg={svg} axis="y" hit={{ x: xStir, y: yBar - 20, w: xRight - xStir, h: yStir - yBar + 22 }} onX={(py) => setTo((yBot - (py - OY)) / k - BAR.D13.phi - BAR.D25.phi / 2)} onStep={(dd) => setTo(c - dd * 5)} label="かぶり c" valueText={`${c} mm`}>
          <Grip x={gripX} y={yBar} color={C.violet} r={10} dir="y" />
        </DragX>
        {reach && (
          <text x={xStir + 24} y={56} fontSize={12.5} fontWeight={700} fill={C.red} style={halo}>
            鉄筋まで届く: さびやすい
          </text>
        )}
        {/* 読み取り */}
        <text x={236} y={44} fontSize={13} fontWeight={700} fill={C.ink}>
          長持ち
        </text>
        <Val how={dYears} x={236} y={66} fontSize={14} fontWeight={700} fill={reach ? C.red : C.green}>
          鉄筋に届くまで 約 {tn(years, 0)} 年
        </Val>
        <rect x={236} y={76} width={220} height={10} fill="#e2e8f0" />
        <rect x={236} y={76} width={Math.min(220, (220 * years) / 200)} height={10} fill={reach ? C.red : C.green} />
        <line x1={236 + 110} y1={72} x2={236 + 110} y2={90} stroke={C.ink} strokeDasharray="3 2" />
        <text x={236 + 110} y={102} textAnchor="middle" fontSize={11} fill={C.dim}>
          {life} 年
        </text>
        <text x={456} y={102} textAnchor="end" fontSize={11} fill={C.dim}>
          200 年
        </text>
        <text x={236} y={140} fontSize={13} fontWeight={700} fill={C.ink}>
          曲げの強さ
        </text>
        <Val how={dD} x={236} y={162} fontSize={14} fontWeight={700} fill={C.violet}>
          有効高さ <SymT id="s_drc">d</SymT> = {tn(d)} mm
        </Val>
        <Val how={dMu} x={236} y={186} fontSize={14} fontWeight={700} fill={C.ink}>
          曲げ耐力 <SymT id="s_Mu">Mu</SymT> = {tn(Mu)} kN·m
        </Val>
        </g>
      </svg>
    </Fig>
  );
}

/** 図3-6: 定着(鉄筋の端をつかんで、埋め込む長さを変える) */
export function AnchorFig() {
  const [l, setL] = useState(600);
  const svg = useRef<SVGSVGElement>(null);
  const tau = 2.0; // 付着の強さ(N/mm²、例の値)
  const r = anchorage(l, tau);
  const face = 330; // コンクリートの面
  const k = 0.2; // 1 mm あたりの px
  const yBar = 96;
  const x0 = face - k * l;
  const ok = r.Tb >= r.Ty;
  const setTo = (v: number) => setL(Math.min(1500, Math.max(200, Math.round(v / 50) * 50)));
  const kT = 0.5; // 1 kN あたりの px
  const pull = Math.min(r.Ty, r.Tb);
  const dTy: Derivation = {
    title: `鉄筋が降伏する力 ${tn(r.Ty)} kN`,
    lines: [String.raw`A_s f_y = ${BAR.D25.A} \times ${FY} = ${tc(r.Ty * 1000)}\ \text{N} = ${tn(r.Ty)}\ \text{kN}`],
    note: 'D25 1本(公称の断面積 506.7 mm²、SD345)。この力まで抜けずに引っ張れれば、鉄筋の強さを使いきれる。',
  };
  const dTb: Derivation = {
    title: `付着で持てる力 ${tn(r.Tb)} kN`,
    lines: [String.raw`\tau \times \pi \phi \times l = ${tau} \times \pi \times ${BAR.D25.phi} \times ${l} = ${tn(r.Tb)}\ \text{kN}`],
    note: `鉄筋の表面(周の長さ π φ × 埋め込んだ長さ l)の全体で、付着の強さ τ = ${tau} N/mm² までの力を受け持つとした。τ は説明用の例の値で、実際はコンクリートの強度・かぶり・鉄筋の位置(上端筋は小さい)で変わり、基準で決まる。`,
  };
  const dLd: Derivation = {
    title: `要る定着長 ≈ ${cm(Math.round(r.ld / 10) * 10)} mm(≈ ${tn(r.ld / BAR.D25.phi, 0)}φ)`,
    lines: [
      String.raw`\tau \pi \phi\, l = A_s f_y`,
      String.raw`l = \frac{A_s f_y}{\tau \pi \phi} = \frac{${BAR.D25.A} \times ${FY}}{${tau} \times \pi \times ${BAR.D25.phi}} = ${tn(r.ld, 0)}\ \text{mm}`,
      String.raw`\frac{l}{\phi} = \frac{${tn(r.ld, 0)}}{${BAR.D25.phi}} \approx ${tn(r.ld / BAR.D25.phi, 0)}`,
    ],
    note: '付着で持てる力が、鉄筋の降伏の力に届く長さ。定着長を「直径の何倍(例: 40φ)」で表すのは、この式で l が φ に比例するため(断面積は φ² に、周の長さは φ に比例する)。実際の定着長は、基準の式と係数(安全係数、フックの有無など)で決まる。',
  };
  return (
    <Fig
      n="3-6"
      title="定着: 付着で力を伝えきる長さだけ、埋め込む"
      caption={`D25 1本(SD345)を、コンクリートの面から長さ l だけ埋め込み、右へ引く。付着の強さ τ = ${tau} N/mm² は説明用の例の値で、表面に一様に働くとした(実際は分布が一様でない)。右の矢印の長さは力に比例する。`}
    >
      <p className="text-[13px] text-ink-dim">鉄筋の左の端(○)をつかんで左右に動かすと、埋め込む長さ l が変わる。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 206" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="鉄筋の定着">
        <rect x={20} y={40} width={face - 20} height={110} fill={CONC} stroke={C.ink} strokeWidth={1.5} />
        <line x1={x0} y1={yBar} x2={470} y2={yBar} stroke={STEEL} strokeWidth={6} />
        {/* 付着の力(鉄筋を左へ引き止める) */}
        {Array.from({ length: Math.max(1, Math.floor((k * l) / 18)) }, (_, i) => x0 + 9 + i * 18).map((x) => (
          <g key={x}>
            <Arrow x1={x + 7} y1={yBar - 9} x2={x - 5} y2={yBar - 9} color={C.axis} w={1.4} />
            <Arrow x1={x + 7} y1={yBar + 9} x2={x - 5} y2={yBar + 9} color={C.axis} w={1.4} />
          </g>
        ))}
        <Arrow x1={face + 20} y1={yBar} x2={face + 20 + kT * pull} y2={yBar} color={NAVY} w={3.5} />
        <text x={face + 22} y={yBar - 12} fontSize={12.5} fontWeight={700} fill={NAVY} style={halo}>
          引く力
        </text>
        {/* 寸法 */}
        <line x1={x0} y1={162} x2={face} y2={162} stroke={C.violet} />
        <line x1={x0} y1={156} x2={x0} y2={168} stroke={C.violet} />
        <line x1={face} y1={156} x2={face} y2={168} stroke={C.violet} />
        <text x={(x0 + face) / 2} y={180} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.violet}>
          <SymT id="s_ld">l</SymT> = {cm(l)} mm({tn(l / BAR.D25.phi, 0)}<SymT id="s_dia">φ</SymT>)
        </text>
        <DragX svg={svg} hit={{ x: x0 - 20, y: yBar - 24, w: 40, h: 48 }} onX={(px) => setTo((face - px) / k)} onStep={(dd) => setTo(l - dd * 50)} label="埋め込む長さ l" valueText={`${l} mm`}>
          <Grip x={x0} y={yBar} color={C.violet} r={10} />
        </DragX>
        {/* 比べる */}
        <Val how={dTb} x={face + 20} y={136} fontSize={12.5} fontWeight={700} fill={C.axis}>
          付着で持てる {tn(r.Tb, 0)} kN
        </Val>
        <Val how={dTy} x={face + 20} y={156} fontSize={12.5} fontWeight={700} fill={C.yld}>
          鉄筋の降伏 {tn(r.Ty, 0)} kN
        </Val>
        <text x={20} y={28} fontSize={13} fontWeight={700} fill={ok ? C.green : C.red}>
          {ok ? '鉄筋が降伏するまで抜けない' : '鉄筋が降伏する前に抜ける'}
        </text>
        <Val how={dLd} x={476} y={28} textAnchor="end" fontSize={12.5} fontWeight={700} fill={C.violet}>
          要る長さ ≈ {cm(Math.round(r.ld / 10) * 10)} mm
        </Val>
      </svg>
    </Fig>
  );
}

