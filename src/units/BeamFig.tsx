import { useMemo, useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DRAG_SVG, DragX, Grip } from '../ui/drag.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { Val, ValB, SymT } from '../ui/derive.tsx';
import { cutDerive, deflection, loadDerive, supportDerive } from './beamDerive.ts';
import { cutAt, extremes, solveBeam } from './beam.ts';
import type { Load, Support } from './beam.ts';

/** 図の中の値(本文の例と同じ) */
export const L = 6; // m
export const W = 10; // kN/m
export const P = 60; // kN(等分布荷重の合計と同じ)
export const EI = 2.0e4; // kN·m²

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const SUPPORTS: [Support, string][] = [
  ['simple', '単純梁'],
  ['cantilever', '片持梁'],
  ['fixed', '両端固定'],
];
const SW = 480; // 図の幅(viewBox)
const X0 = 40;
const X1 = 440;
const sx = (x: number) => X0 + ((X1 - X0) * x) / L;
/** SVG の x を、梁の上の位置(m)に直して、step 刻みに丸める */
const toBeam = (px: number, step: number, lo: number, hi: number) => {
  const v = Math.round((((px - X0) / (X1 - X0)) * L) / step) * step;
  return Math.min(hi, Math.max(lo, Math.round(v * 100) / 100));
};
const fmt = (v: number, d = 1) => (Math.abs(v) < 1e-9 ? '0' : v.toFixed(d).replace(/\.0$/, ''));
/** 式の中の数(小数2桁まで、末尾の 0 は省く。負は − で書く) */
const num = (v: number) => {
  const t = String(Number(Math.abs(v).toFixed(2)));
  return v < -1e-9 ? `−${t}` : t;
};
/** 力の矢印の縮尺(梁の上下の矢印はすべてこの縮尺: 1 kN あたり px) */
const KF = 0.9;
/** 文字の縁取り(矢印や線の上でも読めるように) */
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;

function path(xs: number[], ys: number[], f: (y: number) => number, step = 2) {
  let s = '';
  for (let i = 0; i < xs.length; i += step) s += `${i ? 'L' : 'M'}${sx(xs[i]).toFixed(1)},${f(ys[i]).toFixed(1)}`;
  const n = xs.length - 1;
  if (n % step) s += `L${sx(xs[n]).toFixed(1)},${f(ys[n]).toFixed(1)}`;
  return s;
}
/** 軸から値までを塗る */
function area(xs: number[], ys: number[], y0: number, f: (y: number) => number) {
  return `M${sx(0)},${y0}` + path(xs, ys, f).replace(/^M/, 'L') + `L${sx(L)},${y0}Z`;
}

function Arrow({ x, y1, y2, color, w = 2 }: { x: number; y1: number; y2: number; color: string; w?: number }) {
  // y1 → y2 の向きの矢印(先端が y2)
  const d = y2 > y1 ? 1 : -1;
  return (
    <g stroke={color} fill={color} strokeWidth={w}>
      <line x1={x} y1={y1} x2={x} y2={y2 - d * 6} />
      <path d={`M${x - 4.5},${y2 - d * 8}L${x + 4.5},${y2 - d * 8}L${x},${y2}Z`} stroke="none" />
    </g>
  );
}

function Wall({ x, side }: { x: number; side: 'L' | 'R' }) {
  const w = side === 'L' ? -12 : 12;
  return (
    <g>
      <rect x={Math.min(x, x + w)} y={56} width={12} height={48} fill="#e3e9f2" />
      <line x1={x} y1={56} x2={x} y2={104} stroke={C.ink} strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={x} y1={62 + i * 10} x2={x + w} y2={56 + i * 10} stroke={C.ink} strokeWidth={1} />
      ))}
    </g>
  );
}

export default function BeamFig() {
  const [sup, setSup] = useState<Support>('simple');
  const [kind, setKind] = useState<'udl' | 'point'>('udl');
  const [a, setA] = useState(3);
  const [xc, setXc] = useState(1.5);
  const svg = useRef<SVGSVGElement>(null);
  // 切る位置は 0.1 m 刻み、集中荷重は 0.5 m 刻み(式の数が割り切れるように)
  const moveCut = (v: number) => setXc(Math.min(5.9, Math.max(0.1, Math.round(v * 10) / 10)));
  const moveLoad = (v: number) => setA(Math.min(5.5, Math.max(0.5, Math.round(v * 2) / 2)));
  const load: Load = kind === 'udl' ? { kind: 'udl', w: W } : { kind: 'point', P, a };
  const all = useMemo(() => SUPPORTS.map(([s]) => solveBeam(s, load, L, EI)), [kind, a]);
  const r = all[SUPPORTS.findIndex(([s]) => s === sup)];
  // 3つの支え方で同じ縮尺にする(大きさを比べられるように)
  const vMax = Math.max(...all.map((x) => Math.max(...x.V.map(Math.abs))));
  const mMax = Math.max(...all.map((x) => Math.max(...x.M.map(Math.abs))));
  const dMax = Math.max(...all.map((x) => Math.max(...x.v.map(Math.abs))));
  const eV = extremes(r.xs, r.V);
  const eM = extremes(r.xs, r.M);
  const MA = r.M[0];
  const MB = r.M[r.M.length - 1];
  const cut = cutAt(r.RA, MA, load, xc);
  const xcPx = sx(xc);
  // 図の数値の求め方(押すと出る)
  const ctx = { sup, load, L, EI, RA: r.RA, RB: r.RB, MA, MB };
  const dLoad = loadDerive(ctx);
  const dSup = supportDerive(ctx);
  const defl = deflection(ctx);
  /** 表示している V・M の山の値に合う位置で切る(格子の点が荷重の真下なら、すぐ左・右を試す) */
  const at = (x: number, ys: number[], val: number) => {
    for (const t of [x, x - 1e-7, x + 1e-7]) {
      const tt = Math.min(L, Math.max(0, t));
      const k = cutAt(r.RA, MA, load, tt);
      if (Math.abs((ys === r.V ? k.V : k.M) - val) < 1e-6) return tt;
    }
    return x;
  };
  const isEnd = (x: number) => x < 1e-6 || x > L - 1e-6;
  const dVmax = cutDerive(ctx, at(eV.xMax, r.V, eV.max), 'V', `せん断力の最大 +${fmt(eV.max)} kN`, 'V がいちばん大きいのは、左の支点のすぐ右(左の荷重がまだ少ない所)。');
  const dVmin = cutDerive(ctx, at(eV.xMin, r.V, eV.min), 'V', `せん断力の最小 ${fmt(eV.min)} kN`, 'V がいちばん小さい(負で大きい)のは、荷重をすべて越えた所。右の支点の反力 RB と、大きさが同じで向きが逆。');
  const peakWhy = kind === 'udl' ? '曲げモーメントの山は、V = 0 になる所(dM/dx = V なので、M の傾きが 0)。V = RA − w x = 0 から x = RA / w。' : '集中荷重の真下で、V の符号が変わる(dM/dx = V なので、M の傾きが正から負へ変わる)。そこが M の山。';
  const dMmax = cutDerive(ctx, at(eM.xMax, r.M, eM.max), 'M', `曲げモーメントの最大 +${fmt(eM.max)} kN·m`, peakWhy);
  const dMmin = isEnd(eM.xMin) ? dSup : cutDerive(ctx, at(eM.xMin, r.M, eM.min), 'M', `曲げモーメントの最小 ${fmt(eM.min)} kN·m`, '');
  const dF = cutDerive(ctx, xc, 'V', `切り口より左の荷重 ${num(cut.F)} kN`, '');
  const dCut = cutDerive(ctx, xc, 'V', `切り口のせん断力 V = ${num(cut.V)} kN`, `位置 x = ${num(xc)} m で切る。`);

  // 段ごとの位置
  const yBeam = 80;
  const yV = 270; // せん断力の軸
  const yM = 420; // 曲げモーメントの軸
  const kV = 42 / vMax;
  const kM = 56 / mMax;
  const kD = 40 / dMax;

  return (
    <Fig
      n="1-2"
      title="支え方と荷重を変えて、反力・せん断力・曲げモーメント・たわみを見る"
      caption={
        <>
          スパン 6 m、等分布荷重 10 kN/m(合計 60 kN)または集中荷重 60 kN、EI = 2.0×10⁴ kN·m²。3つの支え方は同じ縮尺で描いている(大きさを比べられる)。梁の上下の矢印(荷重・反力・切り口の力)の長さは力の大きさに比例する。曲げモーメントは引張になる側に描いた。たわみの形(紫の点線)は見やすく誇張している(倍率は3つの支え方で同じ)。
        </>
      }
    >
      <Seg value={sup} options={SUPPORTS} onChange={setSup} />
      <Seg
        value={kind}
        options={[
          ['udl', '等分布荷重'],
          ['point', '集中荷重'],
        ]}
        onChange={setKind}
      />
      <p className="mt-2 text-[13px] text-ink-dim">
        <b style={{ color: C.violet }}>紫の線(切る位置)</b>
        {kind === 'point' && (
          <>
            と<b style={{ color: NAVY }}>集中荷重の矢印</b>
          </>
        )}
        は、つかんで左右に動かせる。点線の下線の数値は、押すと求め方が出る。
      </p>
      <svg ref={svg} viewBox={`0 0 ${SW} 512`} className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="梁と、せん断力図・曲げモーメント図">
        {/* 切り出した左側(切る位置より左)に淡い色を敷く */}
        <rect x={sx(0) - 14} y={6} width={xcPx - sx(0) + 14} height={yBeam + 84} fill={C.violet} fillOpacity={0.07} />
        {/* 荷重 */}
        {kind === 'udl' ? (
          <g>
            <line x1={sx(0)} y1={30} x2={sx(L)} y2={30} stroke={NAVY} strokeWidth={2} />
            {Array.from({ length: 13 }, (_, i) => (
              <Arrow key={i} x={sx((L * i) / 12)} y1={30} y2={74} color={NAVY} w={1.5} />
            ))}
            <Val how={dLoad} x={sx(L)} y={22} textAnchor="end" fontSize={16} fill={NAVY} fontWeight={700}>
              10 kN/m
            </Val>
          </g>
        ) : (
          <g>
            <Arrow x={sx(a)} y1={74 - KF * P} y2={74} color={NAVY} w={3} />
            <Val how={dLoad} x={sx(a) + (a > 4 ? -14 : 14)} y={30} textAnchor={a > 4 ? 'end' : 'start'} fontSize={16} fill={NAVY} fontWeight={700} style={halo}>
              60 kN
            </Val>
            <text x={sx(a) + (a > 4 ? -14 : 14)} y={48} textAnchor={a > 4 ? 'end' : 'start'} fontSize={14} fill={NAVY} style={halo}>
              左端から {num(a)} m
            </text>
          </g>
        )}
        {/* 梁(元の位置) */}
        <rect x={sx(0)} y={yBeam - 3} width={sx(L) - sx(0)} height={6} fill={C.ink} rx={1} />
        {/* たわみの形(誇張) */}
        <path d={path(r.xs, r.v, (v) => yBeam + v * kD)} fill="none" stroke={C.violet} strokeWidth={2.5} strokeDasharray="6 4" />
        {/* 支え */}
        {sup === 'simple' && (
          <g fill="#fff" stroke={C.ink} strokeWidth={1.5}>
            <path d={`M${sx(0)},${yBeam + 3}L${sx(0) - 9},${yBeam + 19}L${sx(0) + 9},${yBeam + 19}Z`} />
            <path d={`M${sx(L)},${yBeam + 3}L${sx(L) - 9},${yBeam + 16}L${sx(L) + 9},${yBeam + 16}Z`} />
            <line x1={sx(L) - 11} y1={yBeam + 20} x2={sx(L) + 11} y2={yBeam + 20} />
          </g>
        )}
        {sup !== 'simple' && <Wall x={sx(0)} side="L" />}
        {sup === 'fixed' && <Wall x={sx(L)} side="R" />}
        {/* 反力 */}
        <Arrow x={sx(0) + (sup === 'simple' ? 0 : 6)} y1={yBeam + 26 + KF * r.RA} y2={yBeam + 26} color={GRAY} w={2.5} />
        <Val how={dSup} x={sx(0) + 12} y={yBeam + 32 + (KF * r.RA) / 2} fontSize={15} fill={GRAY} fontWeight={700} style={halo}>
          {fmt(r.RA)} kN
        </Val>
        {sup !== 'cantilever' && (
          <>
            <Arrow x={sx(L) - (sup === 'simple' ? 0 : 6)} y1={yBeam + 26 + KF * r.RB} y2={yBeam + 26} color={GRAY} w={2.5} />
            <Val how={dSup} x={sx(L) - 12} y={yBeam + 32 + (KF * r.RB) / 2} textAnchor="end" fontSize={15} fill={GRAY} fontWeight={700} style={halo}>
              {fmt(r.RB)} kN
            </Val>
          </>
        )}
        {sup !== 'simple' && (
          <Val how={dSup} x={4} y={176} fontSize={14} fill={GRAY}>
            固定端の曲げ {fmt(MA)} kN·m
          </Val>
        )}
        {sup === 'fixed' && (
          <Val how={dSup} x={SW - 4} y={176} textAnchor="end" fontSize={14} fill={GRAY}>
            {fmt(MB)} kN·m
          </Val>
        )}

        <line x1={xcPx} y1={8} x2={xcPx} y2={yM + 62} stroke={C.violet} strokeWidth={1.5} />
        {kind === 'udl' && cut.F > 0 && (
          <g>
            <Arrow x={sx(xc / 2)} y1={yBeam - 5 - KF * cut.F} y2={yBeam - 5} color={C.violet} w={3} />
            <Val how={dF} x={Math.max(sx(xc / 2), 50)} y={22} textAnchor="middle" fontSize={15} fill={C.violet} fontWeight={700} style={halo}>
              合計 {num(cut.F)} kN
            </Val>
          </g>
        )}
        {/* 切り口に右側から働く力(左側から見たせん断力): V が正なら下向き */}
        {Math.abs(cut.V) > 1e-9 ? (
          cut.V > 0 ? (
            <Arrow x={xcPx - 5} y1={yBeam + 4} y2={yBeam + 4 + KF * cut.V} color={C.orange} w={3} />
          ) : (
            <Arrow x={xcPx - 5} y1={yBeam + 4 + KF * -cut.V} y2={yBeam + 4} color={C.orange} w={3} />
          )
        ) : null}
        <Val how={dCut} x={xc > 4.4 ? xcPx - 18 : xcPx + 18} textAnchor={xc > 4.4 ? 'end' : 'start'} y={yBeam + 22 + (KF * Math.abs(cut.V)) / 2} fontSize={15} fill={C.orange} fontWeight={700} style={halo}>
          <SymT id="s_V">V</SymT> = {num(cut.V)}
        </Val>

        {/* せん断力(見出しは、切る線の当たり範囲より上に重ねるため最後に描く) */}
        <path d={area(r.xs, r.V, yV, (v) => yV - v * kV)} fill={C.orange} fillOpacity={0.15} stroke="none" />
        <path d={path(r.xs, r.V, (v) => yV - v * kV, 1)} fill="none" stroke={C.orange} strokeWidth={2} />
        <line x1={sx(0)} y1={yV} x2={sx(L)} y2={yV} stroke={C.axis} strokeWidth={1.2} />
        {eV.max > 1e-9 && (
          <Val how={dVmax} x={sx(eV.xMax) + 4} y={yV - eV.max * kV - 6} fontSize={15} fill={C.orange} fontWeight={700}>
            +{fmt(eV.max)}
          </Val>
        )}
        {eV.min < -1e-9 && (
          <Val how={dVmin} x={sx(eV.xMin) - 4} y={yV - eV.min * kV + 18} textAnchor="end" fontSize={15} fill={C.orange} fontWeight={700}>
            {fmt(eV.min)}
          </Val>
        )}

        {/* 曲げモーメント(引張側に描く: 正 = 下側が引張 → 軸の下) */}
        <path d={area(r.xs, r.M, yM, (m) => yM + m * kM)} fill={C.orange} fillOpacity={0.15} stroke="none" />
        <path d={path(r.xs, r.M, (m) => yM + m * kM, 1)} fill="none" stroke={C.orange} strokeWidth={2} />
        <line x1={sx(0)} y1={yM} x2={sx(L)} y2={yM} stroke={C.axis} strokeWidth={1.2} />
        {eM.max > 1e-9 && (
          <Val how={dMmax} x={Math.min(sx(eM.xMax), SW - 60)} y={yM + eM.max * kM + 18} textAnchor="middle" fontSize={15} fill={C.orange} fontWeight={700}>
            +{fmt(eM.max)}
          </Val>
        )}
        {eM.min < -1e-9 && (
          <Val how={dMmin} x={Math.max(sx(eM.xMin) + (eM.xMin < 0.01 ? 24 : 0), 50)} y={yM + eM.min * kM - 7} textAnchor="middle" fontSize={15} fill={C.orange} fontWeight={700}>
            {fmt(eM.min)}
          </Val>
        )}
        {sup === 'fixed' && (
          <Val how={dSup} x={sx(L) - 24} y={yM + MB * kM - 7} textAnchor="middle" fontSize={15} fill={C.orange} fontWeight={700}>
            {fmt(MB)}
          </Val>
        )}
        <circle cx={xcPx} cy={yV - cut.V * kV} r={4.5} fill={C.violet} />
        <circle cx={xcPx} cy={yM + cut.M * kM} r={4.5} fill={C.violet} />
        {/* つかんで動かす: 切る線(縦の全体と、下の取っ手) */}
        <DragX
          svg={svg}
          hit={{ x: xcPx - 16, y: 0, w: 32, h: yM + 92 }}
          onX={(px) => moveCut(toBeam(px, 0.1, 0.1, 5.9))}
          onStep={(d) => moveCut(xc + d * 0.1)}
          label="切る位置(左端から)"
          valueText={`${xc} m`}
        >
          <Grip x={xcPx} y={yM + 74} color={C.violet} />
          <text x={xcPx + (xc > 4.4 ? -18 : 18)} y={yM + 79} textAnchor={xc > 4.4 ? 'end' : 'start'} fontSize={15} fill={C.violet} fontWeight={700} style={halo}>
            切る位置 {num(xc)} m
          </text>
        </DragX>
        {kind === 'point' && (
          <DragX
            svg={svg}
            hit={{ x: sx(a) - 18, y: 0, w: 36, h: 76 }}
            onX={(px) => moveLoad(toBeam(px, 0.5, 0.5, 5.5))}
            onStep={(d) => moveLoad(a + d * 0.5)}
            label="集中荷重の位置(左端から)"
            valueText={`${a} m`}
          >
            <Grip x={sx(a)} y={74 - KF * P - 4} color={NAVY} r={10} />
          </DragX>
        )}
        {/* グラフの見出し: 記号を押せるように、切る線の当たり範囲より上に描く */}
        <text x={4} y={yV - 68} fontSize={16} fontWeight={700} fill={C.ink}>
          せん断力 <SymT id="s_V">V</SymT>(kN)
        </text>
        <text x={4} y={yM - 84} fontSize={16} fontWeight={700} fill={C.ink}>
          曲げモーメント <SymT id="s_M">M</SymT>(kN·m)
          <tspan fontSize={13} fontWeight={400} fill={C.dim} dx={8}>
            引張になる側に描く
          </tspan>
        </text>
      </svg>
      <CutNote RA={r.RA} MA={MA} cut={cut} xc={xc} a={a} kind={kind} sup={sup} />
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg bg-studio-800 px-3 py-2 text-sm sm:grid-cols-4">
        <span>
          反力の合計 <ValB how={dSup}>{fmt(r.RA + r.RB)} kN</ValB>
        </span>
        <span>
          正の最大曲げ {eM.max > 1e-9 ? <ValB how={dMmax}>{fmt(eM.max)} kN·m</ValB> : <b>なし</b>}
        </span>
        <span>
          負の最大曲げ {eM.min < -1e-9 ? <ValB how={dMmin}>{fmt(eM.min)} kN·m</ValB> : <b>なし</b>}
        </span>
        <span>
          最大たわみ <ValB how={defl.how}>{fmt(defl.value * 1000, 1)} mm</ValB>
        </span>
      </div>
    </Fig>
  );
}

/** 式の中の数(負の数は、足し算の途中ではかっこに入れる) */
const tn = (v: number, paren = false) => {
  const t = String(Number(Math.abs(v).toFixed(2)));
  return v < -1e-9 ? (paren ? `(-${t})` : `-${t}`) : t;
};
const OR = (t: string) => `\\textcolor{${C.orange}}{${t}}`;

/** 切り口より左の力の足し算を、式で見せる(記号は押すと説明が出る) */
function CutNote({ RA, MA, cut, xc, a, kind, sup }: { RA: number; MA: number; cut: ReturnType<typeof cutAt>; xc: number; a: number; kind: 'udl' | 'point'; sup: Support }) {
  const onLoad = kind === 'point' && Math.abs(xc - a) < 1e-9;
  const left =
    kind === 'udl'
      ? String.raw`(\text{左の荷重}) = w\,x = ${W} \times ${tn(xc)} = ${tn(cut.F)}\ \text{kN}`
      : cut.F > 0
        ? String.raw`(\text{左の荷重}) = P = ${P}\ \text{kN}`
        : String.raw`(\text{左の荷重}) = 0`;
  const dist = kind === 'udl' ? String.raw`x/2` : String.raw`x - a`;
  const head = sup === 'simple' ? '' : 'M_A + ';
  const mGen = String.raw`M = ${head}R_A\,x - (\text{左の荷重}) \times (${dist})`;
  const mNum =
    String.raw`= ${sup === 'simple' ? '' : `${tn(MA)} + `}${tn(RA)} \times ${tn(xc)}` +
    (cut.F > 0 ? String.raw` - ${tn(cut.F)} \times ${tn(cut.e)}` : '') +
    String.raw` = ${OR(String.raw`${tn(cut.M)}\ \text{kN·m}`)}`;
  return (
    <div className="mt-2 rounded-lg border border-studio-600 px-3 py-2 text-sm leading-relaxed">
      <p className="text-ink-dim">
        切り口より左の部分だけで、力を足す(上向きが正)。{kind === 'point' ? '集中荷重の位置 a = ' + num(a) + ' m。' : ''}
        {onLoad && '荷重の真下で切ったので、荷重のすぐ左の値を示す(すぐ右では V が 60 kN 小さい)。'}
      </p>
      <div className="mt-1 space-y-0.5 text-[15px]">
        <FitTex>{String.raw`R_A = ${tn(RA)}\ \text{kN}\ (\text{上向き}),\quad ${left}\ (\text{下向き})`}</FitTex>
        <FitTex>{String.raw`V = R_A - (\text{左の荷重}) = ${tn(RA)} - ${tn(cut.F)} = ${OR(String.raw`${tn(cut.V)}\ \text{kN}`)}`}</FitTex>
        <FitTex>{mGen}</FitTex>
        <FitTex className="pl-4">{mNum}</FitTex>
      </div>
      <p className="mt-1 text-[13px] text-ink-dim">
        切り口のオレンジの矢印は、右側の部分が左側を支える力。左側の上下の合計を打ち消す向きに働き、大きさが V。曲げモーメントは、左側の力に切り口までの距離を掛けて足したもの{sup === 'simple' ? '' : '(固定端の曲げ MA も足す)'}。
      </p>
    </div>
  );
}
