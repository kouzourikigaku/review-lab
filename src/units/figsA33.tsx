import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { DRIFT_LIM, DS_RC, PLAN, QUD, capacity, eccentric, stiffRatio } from './seisb.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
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
  return <defs>{[m('n', NAVY), m('v', VIOLET), m('o', ORANGE)]}</defs>;
}

// ======================================================================
/** 図3.3-1: 層間変形角と剛性率(各階の棒の端をつかんで動かす) */
export function DriftFig() {
  const [rs, setRs] = useState([400, 300, 150]);
  const svg = useRef<SVGSVGElement>(null);
  const r = stiffRatio(rs);
  const mean = r[0].mean;
  const yg = 280;
  const sh = 70; // 階の高さ(px)
  const amp = 25; // 変形の拡大
  const fx0 = 24;
  const fw = 64;
  const bx = 210;
  const kr = 0.38; // rs 1 あたり
  const RMAX = 600;
  const setOne = (k: number, v: number) => setRs(rs.map((x, j) => (j === k ? Math.min(RMAX, Math.max(100, Math.round(v / 10) * 10)) : x)));
  // 各階の頭の水平の変位(累積)
  const dx = [0];
  rs.forEach((x, k) => dx.push(dx[k] + (sh * amp) / x));
  const worst = r.reduce((a, c, k) => (c.Rs < r[a].Rs ? k : a), 0);
  const dMean: Derivation = { title: `rs の平均 = ${t0(mean)}`, lines: [String.raw`\bar{r}_s = \frac{${rs.join(' + ')}}{${rs.length}} = ${tn(mean, 1)}`], note: 'rs は各階の層間変形角の逆数(大きいほど硬い)。全部の階の平均をとる。' };
  const dLim = given('層間変形角の制限 1/200', String.raw`\frac{\delta}{h} \le \frac{1}{200}\ \ (r_s \ge 200)`, '一次設計の地震力での、各階の層間変形角の制限(原則。仕上げ材などが追従できる場合は 1/120 まで緩められる)。');
  const d06 = given(`剛性率 0.6 の線 = ${t0(0.6 * mean)}`, String.raw`0.6\,\bar{r}_s = 0.6 \times ${tn(mean, 1)} = ${tn(0.6 * mean, 1)}`, 'rs がこれより小さい階は、剛性率 Rs が 0.6 を下回る(柔らかい階)。');
  return (
    <Fig n="3.3-1" title="層間変形角と剛性率: 1 つの階だけが柔らかいと、被害がその階に集まる" caption="3 階建ての建物の、一次設計の地震力での層間変形角の例(例題と同じ)。左の変形は誇張している。棒の長さは rs(層間変形角の逆数)に比例。">
      <p className="text-[13px] text-ink-dim">右の棒の端の ○ をつかんで左右に動かすと、その階の硬さ(rs)が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 290" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="層間変形角と剛性率">
        <rect x={10} y={yg} width={460} height={6} fill="#e7e0d4" pointerEvents="none" />
        {/* 変形した骨組 */}
        {rs.map((_, k) => {
          const yb = yg - sh * k;
          const yt = yb - sh;
          const bad = !r[k].okRs || !r[k].okDrift;
          return (
            <g key={k}>
              <line x1={fx0 + dx[k]} y1={yb} x2={fx0 + dx[k + 1]} y2={yt} stroke={bad ? C.red : GRAY} strokeWidth={3} />
              <line x1={fx0 + fw + dx[k]} y1={yb} x2={fx0 + fw + dx[k + 1]} y2={yt} stroke={bad ? C.red : GRAY} strokeWidth={3} />
              <line x1={fx0 + dx[k + 1]} y1={yt} x2={fx0 + fw + dx[k + 1]} y2={yt} stroke={GRAY} strokeWidth={4} />
              <line x1={fx0} y1={yt} x2={fx0 + fw} y2={yt} stroke={GRAY} strokeDasharray="2 3" strokeWidth={0.8} />
            </g>
          );
        })}
        {/* 基準の線 */}
        <line x1={bx + kr * mean} y1={52} x2={bx + kr * mean} y2={yg} stroke={NAVY} strokeDasharray="4 3" pointerEvents="none" />
        <line x1={bx + kr * 0.6 * mean} y1={52} x2={bx + kr * 0.6 * mean} y2={yg} stroke={C.red} strokeDasharray="4 3" pointerEvents="none" />
        <line x1={bx + kr * DRIFT_LIM} y1={60} x2={bx + kr * DRIFT_LIM} y2={yg} stroke={GRAY} strokeDasharray="2 3" pointerEvents="none" />
        <Val how={dMean} x={bx + kr * mean > 380 ? bx + kr * mean - 4 : bx + kr * mean + 4} y={48} textAnchor={bx + kr * mean > 380 ? 'end' : 'start'} fontSize={10.5} fontWeight={700} fill={NAVY} style={halo}>
          平均 <tspan fontStyle="italic"><SymT id="s_rsbar">r̄</SymT></tspan><tspan fontSize="0.72em" dy={3}><SymT id="s_rsbar">s</SymT></tspan><tspan dy={-3}> </tspan>= {t0(mean)}
        </Val>
        <Val how={d06} x={bx + kr * 0.6 * mean - 4} y={48} textAnchor="end" fontSize={10.5} fontWeight={700} fill={C.red} style={halo}>
          0.6 倍
        </Val>
        <Val how={dLim} x={bx + kr * DRIFT_LIM} y={yg + 16} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={GRAY} style={halo}>
          1/200
        </Val>
        <line x1={bx} y1={52} x2={bx} y2={yg} stroke={GRAY} />
        {rs.map((x, k) => {
          const ym = yg - sh * (k + 0.5);
          const f = r[k];
          const dRs: Derivation = { title: `${k + 1} 階の剛性率 Rs = ${tn(f.Rs)}`, lines: [String.raw`R_s = \frac{r_s}{\bar{r}_s} = \frac{${x}}{${tn(mean, 1)}} = ${tn(f.Rs)}`], note: f.okRs ? '0.6 以上。' : `0.6 を下回る。形状係数 Fs = 2.0 − Rs/0.6 = ${tn(f.Fs)} で、必要保有水平耐力を割り増す(図3.3-3)。` };
          const dr = given(`${k + 1} 階の層間変形角 1/${x}`, String.raw`\frac{\delta}{h} = \frac{1}{${x}}\ \ (r_s = ${x},\ \text{つかんで動かした値})`, f.okDrift ? '1/200 以内。' : '1/200 を超える(原則の制限を満たさない)。');
          return (
            <g key={k}>
              <rect x={bx} y={ym - 9} width={kr * x} height={18} fill={f.okRs ? ORANGE : C.red} fillOpacity={0.55} />
              <Val how={dr} x={bx - 8} y={ym - 2} textAnchor="end" fontSize={11.5} fontWeight={700} fill={f.okDrift ? C.ink : C.red} style={halo}>
                {k + 1} 階 1/{x}
              </Val>
              <Val how={dRs} x={bx - 8} y={ym + 14} textAnchor="end" fontSize={11} fontWeight={700} fill={f.okRs ? C.dim : C.red} style={halo}>
                <Is id="s_Rs" m="R" s="s" />= {tn(f.Rs)}
              </Val>
              <DragX svg={svg} hit={{ x: bx + kr * x - 22, y: ym - 22, w: 44, h: 44 }} onX={(px) => setOne(k, (px - bx) / kr)} onStep={(dd) => setOne(k, x + dd * 10)} label={`${k + 1} 階の rs`} valueText={`${x}`}>
                <Grip x={bx + kr * x} y={ym} color={VIOLET} r={9} />
              </DragX>
            </g>
          );
        })}
        <Val
          how={{ title: `いちばん柔らかい ${worst + 1} 階の Fs = ${tn(r[worst].Fs)}`, lines: [r[worst].okRs ? String.raw`R_s = ${tn(r[worst].Rs)} \ge 0.6\ \Rightarrow\ F_s = 1.0` : String.raw`F_s = 2.0 - \frac{R_s}{0.6} = 2.0 - \frac{${tn(r[worst].Rs)}}{0.6} = ${tn(r[worst].Fs)}`], note: '形状係数 Fs は、剛性率が 0.6 を下回る階の必要保有水平耐力を割り増す係数。Rs = 0.6 で 1.0、Rs が小さいほど大きい(Rs = 0.3 で 1.5)。' }}
          x={bx}
          y={yg + 34}
          fontSize={12}
          fontWeight={700}
          fill={r[worst].okRs ? C.ink : C.red}
        >
          いちばん柔らかい {worst + 1} 階: <Is id="s_Fsh" m="F" s="s" />= {tn(r[worst].Fs)}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>左が、地震の力で変形した骨組(誇張)。右の棒が各階の rs(層間変形角の逆数。長いほど硬い)。紺の点線が平均、赤の点線が平均の 0.6 倍、灰の点線が 1/200。</>,
          <>棒が赤の点線より短い階は、剛性率 Rs が 0.6 を下回り、変形と損傷がその階に集中しやすい(ピロティの階など)。</>,
          <>計算書の層間変形角・剛性率の表で、全部の階・両方向の値があるか、条件を満たさない階の扱い(ルートの変更、Fs の割り増し)が示されているかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.3-2: 偏心率(耐震壁をつかんで左右に動かす) */
export function EccFig() {
  const [xw, setXw] = useState(4);
  const svg = useRef<SVGSVGElement>(null);
  const r = eccentric(xw);
  const { Lx, Ly, framesY, framesX, Dfy, Dwall, Dfx } = PLAN;
  const k = 16;
  const px0 = 48;
  const py0 = 64;
  const PX = (x: number) => px0 + k * x;
  const PY = (y: number) => py0 + k * y;
  const setTo = (v: number) => setXw(Math.min(Lx, Math.max(0, Math.round(v * 2) / 2)));
  const ye = PY(Ly) + 26;
  const dxw = given(`耐震壁の位置 x = ${tn(xw, 1)} m`, String.raw`x_w = ${tn(xw, 1)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, `左の端から耐震壁までの距離。耐震壁の水平剛性 ${Dwall} kN/mm、Y 方向の架構は 1 つ ${Dfy} kN/mm、X 方向の架構は 1 つ ${Dfx} kN/mm(例の値)。`);
  const dxr: Derivation = { title: `剛心の位置 xr = ${tn(r.xr, 2)} m`, lines: [String.raw`x_r = \frac{\sum D\,x}{\sum D} = \frac{${Dfy} \times (${framesY.join(' + ')}) + ${Dwall} \times ${tn(xw, 1)}}{${r.sumD}} = ${tn(r.xr, 2)}\ \mathrm{m}`], note: '水平剛性 D で重みをつけた、Y 方向の架構・壁の位置の平均。' };
  const de: Derivation = { title: `偏心距離 e = ${tn(r.e, 2)} m`, lines: [String.raw`e = |x_r - x_g| = |${tn(r.xr, 2)} - ${r.xg}| = ${tn(r.e, 2)}\ \mathrm{m}`], note: '重心 xg は、質量が一様として平面の中央。' };
  const dre: Derivation = {
    title: `弾力半径 re = ${tn(r.re, 2)} m`,
    lines: [String.raw`K_R = \sum D_x (y - y_r)^2 + \sum D_y (x - x_r)^2 = ${t0(r.KR)}`, String.raw`r_e = \sqrt{\frac{K_R}{\sum D}} = \sqrt{\frac{${t0(r.KR)}}{${r.sumD}}} = ${tn(r.re, 2)}\ \mathrm{m}`],
    note: 'KR はねじれへの抵抗(剛心まわりのねじり剛性)。外周に硬い架構・壁があるほど大きい。',
  };
  const dRe: Derivation = { title: `偏心率 Re = ${tn(r.Re, 3)}`, lines: [String.raw`R_e = \frac{e}{r_e} = \frac{${tn(r.e, 2)}}{${tn(r.re, 2)}} = ${tn(r.Re, 3)}`], note: `0.15 以下が目安(ルート 2 の条件)。形状係数 Fe = ${tn(r.Fe)}(0.15 以下で 1.0、0.3 以上で 1.5、その間は直線)。` };
  return (
    <Fig n="3.3-2" title="偏心率: 硬い耐震壁が片側に寄ると、剛心が重心からずれて、建物がねじれる" caption={`平面 ${Lx} m × ${Ly} m の建物の、Y 方向の地震での偏心の模式図。架構・壁の水平剛性は例の値。質量は一様とした。`}>
      <p className="text-[13px] text-ink-dim">紺の耐震壁の ○ をつかんで左右に動かすと、壁の位置が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 330" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="耐震壁の位置と偏心率">
        <Markers id="a33e" />
        <rect x={PX(0)} y={PY(0)} width={k * Lx} height={k * Ly} fill="#f1f5f9" stroke={GRAY} />
        {framesX.map((y) => (
          <line key={`x${y}`} x1={PX(0)} y1={PY(y)} x2={PX(Lx)} y2={PY(y)} stroke={GRAY} strokeWidth={1.5} />
        ))}
        {framesY.map((x) => (
          <line key={`y${x}`} x1={PX(x)} y1={PY(0)} x2={PX(x)} y2={PY(Ly)} stroke={GRAY} strokeWidth={2.5} />
        ))}
        {/* 地震の向き */}
        <line x1={PX(Lx) + 22} y1={PY(Ly) - 10} x2={PX(Lx) + 22} y2={PY(0) + 10} stroke={NAVY} strokeWidth={3} markerEnd="url(#a33en)" />
        <text x={PX(Lx) + 22} y={PY(Ly) + 14} textAnchor="middle" fontSize={10.5} fill={NAVY} fontWeight={700}>
          地震(Y)
        </text>
        {/* 耐震壁 */}
        <rect x={PX(xw) - 4} y={PY(2)} width={8} height={k * 8} fill={NAVY} />
        <DragX svg={svg} hit={{ x: PX(xw) - 22, y: PY(2) - 22, w: 44, h: 44 }} onX={(px) => setTo((px - px0) / k)} onStep={(dd) => setTo(xw + dd * 0.5)} label="耐震壁の位置" valueText={`${tn(xw, 1)} m`}>
          <Grip x={PX(xw)} y={PY(2)} color={VIOLET} r={9} />
        </DragX>
        {/* 重心と剛心 */}
        <circle cx={PX(r.xg)} cy={PY(Ly / 2)} r={6} fill="#fff" stroke={NAVY} strokeWidth={2} />
        <text x={PX(r.xg)} y={PY(Ly / 2) - 10} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={NAVY} style={halo}>
          重心
        </text>
        <path d={`M${PX(r.xr)},${PY(Ly / 2) - 7}L${PX(r.xr) + 7},${PY(Ly / 2)}L${PX(r.xr)},${PY(Ly / 2) + 7}L${PX(r.xr) - 7},${PY(Ly / 2)}Z`} fill={ORANGE} />
        <text x={PX(r.xr)} y={PY(Ly / 2) + 20} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={ORANGE} style={halo}>
          剛心
        </text>
        {/* 偏心距離 */}
        <line x1={PX(r.xg)} y1={PY(Ly)} x2={PX(r.xg)} y2={ye} stroke={VIOLET} strokeDasharray="2 2" pointerEvents="none" />
        <line x1={PX(r.xr)} y1={PY(Ly)} x2={PX(r.xr)} y2={ye} stroke={VIOLET} strokeDasharray="2 2" pointerEvents="none" />
        {r.e > 0.05 && <line x1={PX(Math.min(r.xr, r.xg))} y1={ye} x2={PX(Math.max(r.xr, r.xg))} y2={ye} stroke={VIOLET} markerStart="url(#a33ev)" markerEnd="url(#a33ev)" />}
        <Val how={de} x={PX((r.xr + r.xg) / 2)} y={ye + 16} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_eecc">e</I> = {tn(r.e, 2)} m
        </Val>
        <Val how={dxw} x={xw > 20 ? PX(xw) + 10 : xw < 4 ? PX(xw) - 10 : PX(xw)} y={PY(0) - 30} textAnchor={xw > 20 ? "end" : xw < 4 ? "start" : "middle"} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          耐震壁 <Is id="s_xwall" m="x" s="w" />= {tn(xw, 1)} m
        </Val>
        <Val how={dxr} x={30} y={ye + 44} fontSize={11.5} fontWeight={700} fill={ORANGE}>
          剛心 <Is id="s_xrig" m="x" s="r" />= {tn(r.xr, 2)} m
        </Val>
        <Val how={dre} x={180} y={ye + 44} fontSize={11.5} fontWeight={700} fill={C.ink}>
          弾力半径 <Is id="s_reel" m="r" s="e" />= {tn(r.re, 2)} m
        </Val>
        <Val how={dRe} x={340} y={ye + 44} fontSize={12.5} fontWeight={700} fill={r.ok ? C.ink : C.red}>
          <Is id="s_Re" m="R" s="e" />= {tn(r.Re, 3)}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>平面の模式図。灰の線が架構、紺の太い線が耐震壁(とても硬い)。白い丸が重心、橙のひし形が剛心(硬さの中心)。</>,
          <>地震の力は重心に働き、建物は剛心のまわりにねじれる。壁が片側に寄ると剛心がずれ、反対側の架構が大きく揺れる。偏心率 Re = e/re が 0.15 を超えると赤。</>,
          <>計算書の偏心率の表で、各階・両方向の値と、重心・剛心の位置の根拠(重量の分布・壁の剛性)を確かめる。図面の壁の位置・開口と、計算のモデルの壁が一致しているかも見る。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.3-3: 保有水平耐力の確かめ(Qu の棒の端をつかんで動かす) */
export function CapacityBFig() {
  const [Qu, setQu] = useState(12000);
  const [ds, setDs] = useState<(typeof DS_RC)[number]['id']>('FA');
  const [Fes, setFes] = useState(1.0);
  const svg = useRef<SVGSVGElement>(null);
  const D = DS_RC.find((x) => x.id === ds) ?? DS_RC[0];
  const r = capacity(Qu, D.Ds, Fes);
  const x0 = 110;
  const kq = 340 / 26000;
  const setTo = (v: number) => setQu(Math.min(26000, Math.max(4000, Math.round(v / 500) * 500)));
  const dQu = given(`保有水平耐力 Qu = ${t0(Qu)} kN`, String.raw`Q_u = ${Qu}\ \mathrm{kN}\ \ (\text{つかんで動かした値})`, '1 階が崩壊形に達したときの水平の耐力。実際は荷重増分解析で求める。');
  const dQud = given(`Qud = ${t0(QUD)} kN`, String.raw`Q_{ud} = C_i \sum W_i\ \ (C_0 = 1.0) = ${QUD}\ \mathrm{kN}`, 'A3-2 の例の建物(RC 造 5 階・高さ 20 m・各階 7,000 kN)の 1 階で、C0 = 1.0 として求めた地震層せん断力。');
  const dQun: Derivation = { title: `必要保有水平耐力 Qun = ${t0(r.Qun)} kN`, lines: [String.raw`Q_{un} = D_s\,F_{es}\,Q_{ud} = ${D.Ds} \times ${Fes} \times ${QUD} = ${t0(r.Qun)}\ \mathrm{kN}`], note: `Ds = ${D.Ds}(部材の種別 ${D.id}: ${D.what}、RC 造のラーメンの例)。Fes は形状係数(図3.3-1・3.3-2 の Fs × Fe)。` };
  const dRatio: Derivation = { title: `Qu / Qun = ${tn(r.ratio)}`, lines: [String.raw`\frac{Q_u}{Q_{un}} = \frac{${t0(Qu)}}{${t0(r.Qun)}} = ${tn(r.ratio)}`], note: r.ok ? '1 以上で、必要な耐力がある。' : '1 を下回る。耐力を上げる(壁・柱の追加)か、粘りを高めて Ds を下げる(部材の種別を良くする)。' };
  return (
    <Fig n="3.3-3" title="保有水平耐力: 粘りが小さく(Ds 大)、バランスが悪い(Fes 大)ほど、大きな耐力が要る" caption={`RC 造の建物の 1 階の例。Qud = ${t0(QUD)} kN は A3-2 の例の建物(C0 = 1.0)。Ds は RC 造のラーメンの例の値で、実際は部材の種別から告示で決める(原典での確認はまだ)。棒の長さは力に比例。`}>
      <p className="text-[13px] text-ink-dim">Qu の棒の端の ○ をつかんで左右に動かすと、耐力が変わる。部材の種別(Ds)と形状係数(Fes)も選べる。</p>
      <Seg value={ds} options={DS_RC.map((x) => [x.id, `${x.id}(Ds ${x.Ds})`] as [typeof ds, string])} onChange={setDs} />
      <Seg
        value={Fes}
        options={[
          [1.0, 'Fes 1.0'],
          [1.25, 'Fes 1.25'],
          [1.5, 'Fes 1.5'],
        ]}
        onChange={setFes}
      />
      <svg ref={svg} viewBox="0 20 480 210" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="保有水平耐力と必要保有水平耐力">
        <line x1={x0} y1={40} x2={x0} y2={170} stroke={GRAY} />
        <text x={x0 - 8} y={74} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.ink}>
          必要
        </text>
        <rect x={x0} y={60} width={kq * r.Qun} height={20} fill={ORANGE} fillOpacity={0.7} />
        <Val how={dQun} x={kq * r.Qun > 220 ? x0 + kq * r.Qun : x0 + kq * r.Qun + 6} y={kq * r.Qun > 220 ? 54 : 75} textAnchor={kq * r.Qun > 220 ? "end" : "start"} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          <Is id="s_Qun" m="Q" s="un" />= {t0(r.Qun)} kN
        </Val>
        <line x1={x0 + kq * r.Qun} y1={52} x2={x0 + kq * r.Qun} y2={150} stroke={ORANGE} strokeDasharray="3 3" pointerEvents="none" />
        <text x={x0 - 8} y={130} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.ink}>
          保有
        </text>
        <rect x={x0} y={116} width={kq * Qu} height={20} fill={r.ok ? NAVY : C.red} fillOpacity={0.7} />
        <DragX svg={svg} hit={{ x: x0 + kq * Qu - 22, y: 104, w: 44, h: 44 }} onX={(px) => setTo((px - x0) / kq)} onStep={(dd) => setTo(Qu + dd * 500)} label="保有水平耐力" valueText={`${Qu} kN`}>
          <Grip x={x0 + kq * Qu} y={126} color={VIOLET} r={9} />
        </DragX>
        <Val how={dQu} x={x0 + kq * Qu > 330 ? x0 + kq * Qu - 26 : x0 + kq * Qu + 26} y={131} textAnchor={x0 + kq * Qu > 330 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={r.ok ? NAVY : C.red} style={halo}>
          <Is id="s_Qubld" m="Q" s="u" />= {t0(Qu)} kN
        </Val>
        <Val how={dQud} x={x0} y={188} fontSize={11} fontWeight={700} fill={C.dim}>
          <Is id="s_Qud" m="Q" s="ud" />= {t0(QUD)} kN(C0 = 1.0)
        </Val>
        <Val how={dRatio} x={300} y={188} fontSize={12.5} fontWeight={700} fill={r.ok ? C.ink : C.red}>
          Qu / Qun = {tn(r.ratio)}{r.ok ? '' : '(不足)'}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>橙の棒が必要保有水平耐力 Qun = Ds Fes Qud、紺の棒(足りなければ赤)が建物の保有水平耐力 Qu。</>,
          <>Ds は粘りが大きいほど小さい。同じ建物でも、壊れ方が粘り強い形(梁が先に曲がって降伏する形)なら、小さな耐力で済む。粘りのない壊れ方(柱のせん断破壊など)なら、大きな耐力が要る。</>,
          <>計算書の Qu/Qun の表が各階・両方向にあり、Ds の根拠(部材の種別の判定)と、想定した崩壊形が、柱梁の耐力の関係と合っているかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}
