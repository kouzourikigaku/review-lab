import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { ALPHA, CAP, CASES, CURVES, LEVEL_NAME, LIFE, PURPOSE_NAME, REQS, bestLevel, coverage, feasible, force, lifeCheck, limitOf, perf, verify } from './scope.ts';
import type { Case, Level, Purpose, St } from './scope.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const GREEN = '#16a34a';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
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

// ======================================================================
/** 図B1.1-1: 要求の水準 → 照査の指標(変位)と制限値。応答の点をつかんで動かす */
export function PerfLevelFig() {
  const [d, setD] = useState(60);
  const [cs, setCs] = useState<Case>('L2hi');
  const svg = useRef<SVGSVGElement>(null);
  const lv = (CASES.find((c) => c.id === cs) ?? CASES[0]).lv;
  const v = verify(d, lv);
  const best = bestLevel(d);
  const x0 = 60;
  const x1 = 450;
  const y0 = 250;
  const DMAX = 180;
  const X = (mm: number) => x0 + ((x1 - x0) * mm) / DMAX;
  const Y = (kN: number) => y0 - (kN * 180) / 1000;
  const inv = (px: number) => ((px - x0) * DMAX) / (x1 - x0);
  const setTo = (mm: number) => setD(Math.round(Math.min(148, Math.max(2, mm))));
  const col = v.ok ? GREEN : C.yld;
  const limD = (l: Level): Derivation =>
    l === 1
      ? { title: `水準 1 の制限値 δlim = ${CAP.dy} mm`, lines: [String.raw`\delta_{\lim} = \delta_y = ${CAP.dy}\ \mathrm{mm}`], note: '水準 1(損傷させない)は、降伏しないこと(弾性の範囲)を求める。制限値は降伏変位。' }
      : {
          title: `水準 ${l} の制限値 δlim = ${tn(limitOf(l), 1)} mm`,
          lines: [String.raw`\delta_{\lim} = \delta_y + \frac{\delta_u - \delta_y}{\alpha}`, String.raw`= ${CAP.dy} + \frac{${CAP.du} - ${CAP.dy}}{${ALPHA[l]}} = ${tn(limitOf(l), 1)}\ \mathrm{mm}`],
          note: `降伏の後の変形の余裕(δu − δy)を、安全係数 α = ${ALPHA[l]}(例の値)で割り引く。α が大きいほど、損傷を小さく抑える(水準が高い)。`,
        };
  const dD = given(`応答の変位 δ = ${d} mm`, String.raw`\delta = ${d}\ \mathrm{mm}\ \ (\text{つかんで動かした値})`, '解析で求めた、地震のときの最大の水平変位(例)。');
  const dPy = given(`降伏の水平力 = ${CAP.Py} kN`, String.raw`${CAP.Py}\ \mathrm{kN}\ \ (\text{与えた値})`, '既設の橋脚が降伏するときの水平力(例の値)。');
  const dDy = given(`降伏変位 δy = ${CAP.dy} mm`, String.raw`\delta_y = ${CAP.dy}\ \mathrm{mm}\ \ (\text{与えた値})`, '既設の橋脚が降伏するときの水平変位(例の値)。');
  const dDu = given(`終局変位 δu = ${CAP.du} mm`, String.raw`\delta_u = ${CAP.du}\ \mathrm{mm}\ \ (\text{与えた値})`, '耐力が落ち始めるときの水平変位(例の値)。');
  const dRatio: Derivation = {
    title: `δ/δlim = ${tn(v.ratio)}`,
    lines: [String.raw`\frac{\delta}{\delta_{\lim}} = \frac{${d}}{${tn(v.lim, 1)}} = ${tn(v.ratio)}\ ${v.ok ? String.raw`\le 1` : '> 1'}`],
    note: `求める水準は${LEVEL_NAME[lv]}。${v.ok ? '制限値以内なので、満たす。' : '制限値を超えるので、満たさない(補強などが要る)。'}`,
  };
  const pts = `${X(0)},${Y(0)} ${X(CAP.dy)},${Y(CAP.Py)} ${X(CAP.du)},${Y(CAP.Py)}`;
  return (
    <Fig n="B1.1-1" title="要求の水準を、照査の指標(変位)と制限値に直してから比べる" caption="既設の橋脚の水平力と水平変位の関係(バイリニアの模式)。降伏の水平力・降伏変位・終局変位・安全係数は説明用の例の値で、水準の決め方は道路橋などの考え方に似せた例。実際の指標と制限値は、適用する基準で確かめること。">
      <p className="text-[13px] text-ink-dim">曲線の上の ○ をつかんで左右に動かすと、応答の変位が変わる。設計の状況を選ぶと、求める水準(赤い線)が変わる。</p>
      <Seg value={cs} options={CASES.map((c) => [c.id, c.name] as [Case, string])} onChange={setCs} />
      <svg ref={svg} viewBox="0 30 480 270" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="要求の水準と応答の変位">
        {/* 満たす範囲 */}
        <rect x={x0} y={70} width={X(v.lim) - x0} height={y0 - 70} fill={GREEN} fillOpacity={0.07} pointerEvents="none" />
        {/* 軸 */}
        <line x1={x0} y1={y0} x2={x1} y2={y0} stroke={C.axis} />
        <line x1={x0} y1={y0} x2={x0} y2={70} stroke={C.axis} />
        {[0, 50, 100].map((m) => (
          <text key={m} x={X(m)} y={y0 + 14} textAnchor="middle" fontSize={10} fill={C.dim}>
            {m}
          </text>
        ))}
        <text x={x1} y={y0 + 14} textAnchor="end" fontSize={10} fill={C.dim}>
          変位(mm)
        </text>
        <text x={x0 - 6} y={Y(0) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
          0
        </text>
        <Val how={dPy} x={x0 - 6} y={Y(CAP.Py) + 4} textAnchor="end" fontSize={10} fontWeight={700} fill={NAVY}>
          {CAP.Py}
        </Val>
        <text x={x0 + 4} y={78} fontSize={10} fill={C.dim}>
          水平力(kN)
        </text>
        {/* 水準ごとの制限値 */}
        {([1, 2, 3] as Level[]).map((l) => {
          const on = l === lv;
          const c = on ? C.yld : GRAY;
          return (
            <g key={l}>
              <line x1={X(limitOf(l))} y1={70} x2={X(limitOf(l))} y2={y0} stroke={c} strokeWidth={on ? 2 : 1} strokeDasharray={on ? undefined : '4 3'} pointerEvents="none" />
              <text x={X(limitOf(l))} y={46} textAnchor="middle" fontSize={11} fontWeight={on ? 700 : 400} fill={c}>
                水準 {l}
              </text>
              <Val how={limD(l)} x={X(limitOf(l))} y={61} textAnchor="middle" fontSize={11} fontWeight={on ? 700 : 400} fill={c} style={halo}>
                <Is id="s_dlim" m="δ" s="lim" />= {tn(limitOf(l), 0)}
              </Val>
            </g>
          );
        })}
        {/* 水平力と変位の関係 */}
        <polyline points={pts} fill="none" stroke={NAVY} strokeWidth={2.5} pointerEvents="none" />
        <path d={`M${X(CAP.du) - 5},${Y(CAP.Py) - 5}l10,10m0,-10l-10,10`} stroke={NAVY} strokeWidth={2} pointerEvents="none" />
        {/* 応答の点 */}
        <line x1={X(d)} y1={Y(force(d))} x2={X(d)} y2={y0} stroke={C.teal} strokeDasharray="3 3" pointerEvents="none" />
        <Val how={dDy} x={X(CAP.dy)} y={y0 + 30} textAnchor="middle" fontSize={10.5} fill={NAVY} style={halo}>
          <Is id="s_dy" m="δ" s="y" />= {CAP.dy}
        </Val>
        <Val how={dDu} x={X(CAP.du)} y={y0 + 30} textAnchor="middle" fontSize={10.5} fill={NAVY} style={halo}>
          <Is id="s_du" m="δ" s="u" />= {CAP.du}
        </Val>
        <DragX svg={svg} hit={{ x: X(d) - 22, y: Y(force(d)) - 22, w: 44, h: 44 }} onX={(px) => setTo(inv(px))} onStep={(k) => setTo(d + k * 2)} label="応答の変位" valueText={`${d} mm`}>
          <Grip x={X(d)} y={Y(force(d))} color={C.teal} r={9} />
        </DragX>
        <Val how={dD} x={Math.min(Math.max(X(d), 100), 400)} y={y0 + 46} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.teal} style={halo}>
          応答 <I id="s_dresp">δ</I> = {d} mm
        </Val>
        <Val how={dRatio} x={x1} y={y0 - 70} textAnchor="end" fontSize={12} fontWeight={700} fill={col} style={halo}>
          <I id="s_dresp">δ</I>/<Is id="s_dlim" m="δ" s="lim" />= {tn(v.ratio)} {v.ok ? '満たす' : '満たさない'}
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        求める水準: <b>{LEVEL_NAME[lv]}</b>。応答 {d} mm で満たせるのは{best === 0 ? '、どの水準でもない(終局に近い)' : <b>水準 {best} まで</b>}。
        {v.ok ? '計算書の「OK」が、この水準の制限値で判定したものかを確かめる。' : '求める水準の制限値を超えている。別の水準の制限値で「OK」としていないかを確かめる。'}
      </div>
      <HowToRead
        items={[
          <>紺の線が橋脚の水平力と変位の関係、× が終局(耐力が落ち始める点)。青緑の ○ が地震のときの応答。</>,
          <>縦の線が水準ごとの変位の制限値。赤が、いま選んでいる設計の状況で求める水準。緑の帯の中に応答があれば満たす。</>,
          <>同じ応答でも、求める水準で合否が変わる。「耐震性能を満たす」と書くだけでは足りず、どの水準を、どの指標と制限値で確かめたかを成果物に書かせる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B1.1-2: 制約条件(止められる日数・予算)で、取れる案が絞られる。2 本の線をつかんで動かす */
export function ConstraintFig() {
  const [Dmax, setDmax] = useState(45);
  const [Cmax, setCmax] = useState(1.5);
  const svg = useRef<SVGSVGElement>(null);
  const f = feasible(Dmax, Cmax);
  const x0 = 60;
  const x1 = 450;
  const y0 = 250;
  const yt = 60;
  const X = (dd: number) => x0 + ((x1 - x0) * dd) / 160;
  const Y = (c: number) => y0 - ((y0 - yt) * c) / 4;
  const setD = (v: number) => setDmax(Math.round(Math.min(160, Math.max(5, v)) / 5) * 5);
  const setC = (v: number) => setCmax(Math.round(Math.min(4, Math.max(0.5, v)) * 10) / 10);
  const dDmax = given(`止められる日数 = ${Dmax} 日`, String.raw`${Dmax}\ \text{日}\ \ (\text{つかんで動かした値})`, '施設の供用を止めてよい日数の上限(制約条件の例)。');
  const dCmax = given(`予算 = ${tn(Cmax, 1)} 億円`, String.raw`${tn(Cmax, 1)}\ \text{億円}\ \ (\text{つかんで動かした値})`, '工費の上限(制約条件の例)。');
  const dN: Derivation = {
    title: `取れる案 = ${f.n} 案`,
    lines: f.rows.map((r) => String.raw`\text{${r.id}}:\ ${r.days} ${r.dayOk ? String.raw`\le` : '>'} ${Dmax}\ \text{日},\ \ ${tn(r.cost, 1)} ${r.costOk ? String.raw`\le` : '>'} ${tn(Cmax, 1)}\ \text{億円}\ \ ${r.dayOk && r.costOk ? String.raw`\text{(取れる)}` : String.raw`\text{(取れない)}`}`),
    note: '日数と工費の両方の条件を満たす案を数えた。案の日数と工費は架空の例の値。',
  };
  return (
    <Fig n="B1.1-2" title="制約条件で、取れる案が絞られる" caption="既設の構造物の補強・更新の案の比較(日数と工費は架空の例の値。どの案も要求性能は満たすとした)。実際の比較では、維持管理のしやすさ・耐久性・施工の危険も比べる。">
      <p className="text-[13px] text-ink-dim">紫の 2 本の線の ○ をつかんで動かすと、止められる日数(縦の線)と予算(横の線)が変わる。案の名前を押すと、条件との比べ方が出る。</p>
      <svg ref={svg} viewBox="0 30 480 272" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="制約条件と取れる案">
        <rect x={x0} y={Y(Cmax)} width={X(Dmax) - x0} height={y0 - Y(Cmax)} fill={GREEN} fillOpacity={0.1} pointerEvents="none" />
        <line x1={x0} y1={y0} x2={x1} y2={y0} stroke={C.axis} />
        <line x1={x0} y1={y0} x2={x0} y2={yt} stroke={C.axis} />
        {[0, 50, 100, 150].map((m) => (
          <text key={m} x={X(m)} y={y0 + 14} textAnchor="middle" fontSize={10} fill={C.dim}>
            {m}
          </text>
        ))}
        <text x={x1} y={y0 + 28} textAnchor="end" fontSize={10} fill={C.dim}>
          供用を止める日数(日)
        </text>
        {[0, 1, 2, 3, 4].map((c) => (
          <text key={c} x={x0 - 6} y={Y(c) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {c}
          </text>
        ))}
        <text x={x0 + 4} y={yt - 4} fontSize={10} fill={C.dim}>
          概算工費(億円)
        </text>
        {/* 制約の線 */}
        <line x1={X(Dmax)} y1={yt} x2={X(Dmax)} y2={y0} stroke={VIOLET} strokeWidth={1.8} pointerEvents="none" />
        <line x1={x0} y1={Y(Cmax)} x2={x1} y2={Y(Cmax)} stroke={VIOLET} strokeWidth={1.8} pointerEvents="none" />
        {/* 案 */}
        {f.rows.map((r) => {
          const ok = r.dayOk && r.costOk;
          const c = ok ? GREEN : GRAY;
          const right = r.days < 120;
          const dd: Derivation = {
            title: `案 ${r.id} ${r.name}: ${r.days} 日・${tn(r.cost, 1)} 億円`,
            lines: [String.raw`\text{日数}: ${r.days} ${r.dayOk ? String.raw`\le` : '>'} ${Dmax}\ \text{日}`, String.raw`\text{工費}: ${tn(r.cost, 1)} ${r.costOk ? String.raw`\le` : '>'} ${tn(Cmax, 1)}\ \text{億円}`],
            note: `日数と工費は与えた値(架空の例)。${ok ? '両方の条件を満たすので、取れる案。' : '条件を満たさないので、この制約のもとでは取れない。落とした理由として成果物に書かれているかを確かめる。'}`,
          };
          return (
            <g key={r.id}>
              <circle cx={X(r.days)} cy={Y(r.cost)} r={6} fill={ok ? GREEN : '#fff'} stroke={c} strokeWidth={2} pointerEvents="none" />
              <Val how={dd} x={X(r.days) + (right ? 10 : -10)} y={Y(r.cost) + 4} textAnchor={right ? 'start' : 'end'} fontSize={11.5} fontWeight={ok ? 700 : 400} fill={ok ? GREEN : C.dim} style={halo}>
                {r.id} {r.name}
              </Val>
            </g>
          );
        })}
        <Val how={dDmax} x={Math.min(Math.max(X(Dmax), 90), 400)} y={y0 + 46} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          止められる {Dmax} 日
        </Val>
        <Val how={dCmax} x={476} y={Y(Cmax) - 6} textAnchor="end" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          予算 {tn(Cmax, 1)} 億円
        </Val>
        <DragX svg={svg} hit={{ x: X(Dmax) - 22, y: y0 - 22, w: 44, h: 44 }} onX={(px) => setD(((px - x0) * 160) / (x1 - x0))} onStep={(k) => setD(Dmax + k * 5)} label="止められる日数" valueText={`${Dmax} 日`}>
          <Grip x={X(Dmax)} y={y0} color={VIOLET} r={9} />
        </DragX>
        <DragX svg={svg} axis="y" hit={{ x: x0 - 22, y: Y(Cmax) - 22, w: 44, h: 44 }} onX={(py) => setC(((y0 - py) * 4) / (y0 - yt))} onStep={(k) => setC(Cmax + k * 0.1)} label="予算" valueText={`${tn(Cmax, 1)} 億円`}>
          <Grip x={x0} y={Y(Cmax)} color={VIOLET} r={9} dir="y" />
        </DragX>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        取れる案: <ValB how={dN}>{f.n} 案</ValB>
        {f.n ? `(${f.ok.map((o) => o.id).join('・')})` : ''}。
        {f.n === 0
          ? '条件を満たす案がない。制約条件(止められる日数・予算)を緩めるか、求める性能の水準を見直すかは、発注者が決めること。設計者に案を無理に作らせない。'
          : f.n === 1
            ? '1 案に絞られる。比べた案と、落とした理由(どの制約に当たったか)が成果物に書かれているかを確かめる。'
            : '複数の案が残る。比べる観点(工費・日数・維持管理・耐久性)と、選んだ理由を確かめる。'}
      </div>
      <HowToRead
        items={[
          <>点が案(横が供用を止める日数、縦が概算工費)。紫の線が制約条件で、緑の範囲に入る案(塗りつぶした点)が取れる。</>,
          <>制約条件が仕様書・設計条件書に書かれていないと、設計者は自分で仮定して案を落とす。仮定した制約と、その出どころを確かめる。</>,
          <>制約を少し緩めるだけで、取れる案が大きく変わることがある(日数を 60 日にすると B が入る)。制約の値は、根拠とともに発注者が決める。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B1.1-3: レビューの項目表。要求事項ごとに、成果物のどこで確かめたかの状態を押して切り替える */
const ST_NAME: Record<St, string> = { done: '照査した', reason: 'しない(理由あり)', miss: '抜け(記載なし)' };
const ST_NEXT: Record<St, St> = { done: 'reason', reason: 'miss', miss: 'done' };
const ST_CLS: Record<St, string> = {
  done: 'border-[#16a34a] bg-[#ecfdf3] text-[#166534]',
  reason: 'border-[#ca8a04] bg-[#fefce8] text-[#854d0e]',
  miss: 'border-[#e11d48] bg-[#fff1f2] text-[#9f1239]',
};
export function ReviewTableFig() {
  const [sts, setSts] = useState<St[]>(REQS.map((r) => r.st));
  const cv = coverage(sts);
  const dRatio: Derivation = {
    title: `説明がつく割合 = ${tn(cv.ratio * 100, 1)} %`,
    lines: [String.raw`\frac{\text{照査した} + \text{しない(理由あり)}}{\text{要求事項の数}}`, String.raw`= \frac{${cv.done} + ${cv.reason}}{${cv.n}} = ${tn(cv.ratio, 3)}`],
    note: '「しない」も、理由と根拠(仕様書・協議の記録)が書かれていれば説明がつく。抜け(記載なし)が 0 になるまで指摘する。',
  };
  const cnt = (k: St, n: number): Derivation => ({ title: `${ST_NAME[k]} = ${n} 項目`, lines: [String.raw`${n}\ \text{項目}\ \ (\text{表の状態を数えた値})`], note: `${REQS.filter((_, i) => sts[i] === k).map((r) => r.req).join('、') || 'なし'}。` });
  return (
    <Fig n="B1.1-3" title="レビューの項目表: 要求事項ごとに、成果物のどこで確かめたかを埋める" caption="既設の橋梁の耐震照査の業務の例(例題と同じ)。項目と状態は説明用の例。">
      <p className="text-[13px] text-ink-dim">状態のボタンを押すと、照査した → しない(理由あり)→ 抜け、と切り替わる。下の数を押すと、数え方が出る。</p>
      <div className="tablewrap mt-1">
        <table>
          <thead>
            <tr>
              <th>要求事項</th>
              <th>確かめる成果物</th>
              <th>状態</th>
            </tr>
          </thead>
          <tbody>
            {REQS.map((r, i) => (
              <tr key={r.req}>
                <td>{r.req}</td>
                <td>{r.out}</td>
                <td>
                  <button type="button" className={`rounded-md border px-2 py-0.5 text-[12.5px] font-bold ${ST_CLS[sts[i]]}`} onClick={() => setSts(sts.map((s, j) => (j === i ? ST_NEXT[s] : s)))} aria-label={`${r.req}の状態: ${ST_NAME[sts[i]]}(押すと切り替え)`}>
                    {ST_NAME[sts[i]]}
                  </button>
                  {sts[i] === 'reason' && <span className="mt-0.5 block text-[12px] text-ink-dim">理由の例: {r.why || '仕様書で対象外(根拠を示す)'}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        照査した <ValB how={cnt('done', cv.done)}>{cv.done}</ValB>・しない(理由あり)<ValB how={cnt('reason', cv.reason)}>{cv.reason}</ValB>・抜け <ValB how={cnt('miss', cv.miss)}>{cv.miss}</ValB>(全 {cv.n} 項目)。説明がつく割合 <ValB how={dRatio}>{tn(cv.ratio * 100, 1)} %</ValB>。
        {cv.miss ? ' 抜けの項目を指摘する: 照査するか、しない理由と根拠を書くか、を求める。' : ' 抜けはない。「しない」の理由が、仕様書・協議の記録と合っているかを確かめる。'}
      </div>
      <HowToRead
        items={[
          <>左が仕様書の要求事項、中が確かめる成果物、右がレビューで見た状態。緑は照査した、黄はしない(理由あり)、赤は抜け。</>,
          <>「しない」こと自体は誤りではない。理由と根拠が書かれていない「抜け」を指摘する。</>,
          <>項目表は、業務の初めに仕様書から作り、成果物を受け取るたびに埋める。最後に作ると、抜けに気づくのが遅れる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B1.1-4: 設計の目的で、確かめる期間と性能が変わる。供用を終える予定の年をつかんで動かす */
export function PurposeFig() {
  const [p, setP] = useState<Purpose>('keep');
  const [te, setTe] = useState(70);
  const svg = useRef<SVGSVGElement>(null);
  const lc = lifeCheck(te, p);
  const cvp = CURVES[p];
  const x0 = 60;
  const x1 = 450;
  const y0 = 250;
  const TMAX = 150;
  const RLO = 0.5;
  const X = (t: number) => x0 + ((x1 - x0) * t) / TMAX;
  const Y = (r: number) => y0 - ((r - RLO) * 180) / 0.55;
  const setT = (t: number) => setTe(Math.round(Math.min(TMAX, Math.max(LIFE.tnow + 1, t))));
  const path = (from: number, to: number, f: (t: number) => number) => {
    const out: string[] = [];
    for (let t = from; t <= to + 1e-9; t += 0.5) {
      const r = f(t);
      if (r < RLO) break;
      out.push(`${out.length ? 'L' : 'M'}${X(t).toFixed(1)},${Y(r).toFixed(1)}`);
    }
    return out.join('');
  };
  const col = lc.ok ? GREEN : C.yld;
  const rEndShown = Math.max(lc.rEnd, RLO);
  const dTe = given(`供用を終える予定 te = ${te} 年`, String.raw`t_e = ${te}\ \text{年}\ \ (\text{つかんで動かした値})`, '建設からの経年で表した、供用を終える予定の時。発注者が施設の計画から決める。');
  const dNow = given(`いま = ${LIFE.tnow} 年`, String.raw`${LIFE.tnow}\ \text{年}\ \ (\text{与えた値})`, '既設の構造物の、建設からの経年(例の値)。');
  const dRmin = given(`要求される最小の性能の比 rmin = ${LIFE.rmin}`, String.raw`r_{\min} = ${LIFE.rmin}\ \ (\text{与えた値})`, '要求性能を満たす最小の性能を、当初の性能に対する比で表した値(例の値)。');
  const dTlim: Derivation = {
    title: `要求を下回る時 tlim = ${tn(lc.tlim, 1)} 年`,
    lines: [String.raw`t_{\lim} = t_0 + \frac{1 - r_{\min}}{c}`, String.raw`= ${cvp.t0} + \frac{1 - ${LIFE.rmin}}{${cvp.c}} = ${tn(lc.tlim, 1)}\ \text{年}`],
    note: `${PURPOSE_NAME[p]}の場合。劣化が始まる時 t0 と速さ c は例の値${p === 'keep' ? '' : `(いまの ${LIFE.tnow} 年に性能を 1 に戻すとした)`}。`,
  };
  const dEnd: Derivation = {
    title: `te での性能の比 r = ${tn(lc.rEnd)}`,
    lines:
      te <= cvp.t0
        ? [String.raw`t_e = ${te} \le t_0 = ${cvp.t0}\ \text{年}\ \ (\text{劣化が始まる前})`, String.raw`r(t_e) = 1 \ge r_{\min} = ${LIFE.rmin}`]
        : [String.raw`r(t_e) = 1 - c\,(t_e - t_0)`, String.raw`= 1 - ${cvp.c} \times (${te} - ${cvp.t0}) ${lc.rEnd > 0 ? '' : String.raw`\to 0`} = ${tn(lc.rEnd)}\ ${lc.ok ? String.raw`\ge` : '<'}\ r_{\min} = ${LIFE.rmin}`],
    note: lc.ok ? '供用を終える予定の時まで、要求を下回らない。' : '供用を終える予定の時より前に、要求を下回る。',
  };
  return (
    <Fig n="B1.1-4" title="設計の目的で、確かめる期間と性能が変わる" caption="既設の構造物の性能の比(当初の性能を 1 とする)の経年の模式。劣化の始まる時・速さ・要求される最小の比はすべて例の値で、劣化を直線とした。実際の推定は、調査の結果と劣化の予測(A1-8)による。">
      <p className="text-[13px] text-ink-dim">目的を選び、下の軸の ○ をつかんで左右に動かすと、供用を終える予定の年が変わる。</p>
      <Seg value={p} options={(['keep', 'repair', 'renew'] as Purpose[]).map((k) => [k, PURPOSE_NAME[k]] as [Purpose, string])} onChange={setP} />
      <svg ref={svg} viewBox="0 30 480 275" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="設計の目的と性能の経年">
        {/* 供用する予定の期間 */}
        <rect x={X(LIFE.tnow)} y={60} width={X(te) - X(LIFE.tnow)} height={y0 - 60} fill={col} fillOpacity={0.07} pointerEvents="none" />
        <line x1={x0} y1={y0} x2={x1} y2={y0} stroke={C.axis} />
        <line x1={x0} y1={y0} x2={x0} y2={60} stroke={C.axis} />
        {[0, 50, 100, 150].map((m) => (
          <text key={m} x={X(m)} y={y0 + 14} textAnchor="middle" fontSize={10} fill={C.dim}>
            {m}
          </text>
        ))}
        <text x={x1} y={y0 + 28} textAnchor="end" fontSize={10} fill={C.dim}>
          建設からの経年(年)
        </text>
        {[0.5, 1].map((r) => (
          <text key={r} x={x0 - 6} y={Y(r) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {r.toFixed(1)}
          </text>
        ))}
        <text x={x0 + 4} y={56} fontSize={10} fill={C.dim}>
          性能の比 <I id="s_rperf">r</I>
        </text>
        {/* 要求 */}
        <line x1={x0} y1={Y(LIFE.rmin)} x2={x1} y2={Y(LIFE.rmin)} stroke={C.yld} strokeDasharray="5 3" pointerEvents="none" />
        <Val how={dRmin} x={x0 + 6} y={Y(LIFE.rmin) + 16} fontSize={11} fontWeight={700} fill={C.yld} style={halo}>
          要求 <Is id="s_rmin" m="r" s="min" />= {LIFE.rmin}
        </Val>
        {/* いま */}
        <line x1={X(LIFE.tnow)} y1={60} x2={X(LIFE.tnow)} y2={y0} stroke={VIOLET} strokeDasharray="3 3" pointerEvents="none" />
        <Val how={dNow} x={X(LIFE.tnow)} y={50} textAnchor="middle" fontSize={11} fontWeight={700} fill={VIOLET} style={halo}>
          いま {LIFE.tnow} 年
        </Val>
        {/* 性能の経年 */}
        <path d={path(0, LIFE.tnow, (t) => perf(t, 'keep'))} fill="none" stroke={NAVY} strokeWidth={2.5} pointerEvents="none" />
        {p !== 'keep' && <path d={path(LIFE.tnow, TMAX, (t) => perf(t, 'keep'))} fill="none" stroke={GRAY} strokeWidth={1.5} strokeDasharray="4 3" pointerEvents="none" />}
        {p !== 'keep' && <line x1={X(LIFE.tnow)} y1={Y(perf(LIFE.tnow - 0.01, 'keep'))} x2={X(LIFE.tnow)} y2={Y(1)} stroke={C.teal} strokeWidth={2.5} pointerEvents="none" />}
        <path d={path(LIFE.tnow, TMAX, (t) => perf(t, p))} fill="none" stroke={C.teal} strokeWidth={2.5} pointerEvents="none" />
        {/* 要求を下回る時 */}
        {lc.tlim <= TMAX && (
          <g>
            <circle cx={X(lc.tlim)} cy={Y(LIFE.rmin)} r={4.5} fill={C.yld} pointerEvents="none" />
            <Val how={dTlim} x={Math.min(X(lc.tlim) + 6, 470)} y={Y(LIFE.rmin) - 8} textAnchor={X(lc.tlim) > 380 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={C.yld} style={halo}>
              <Is id="s_tlim" m="t" s="lim" />= {tn(lc.tlim, 1)} 年
            </Val>
          </g>
        )}
        {/* 供用を終える予定 */}
        <line x1={X(te)} y1={60} x2={X(te)} y2={y0} stroke={col} strokeWidth={1.8} pointerEvents="none" />
        <circle cx={X(te)} cy={Y(rEndShown)} r={4} fill={col} pointerEvents="none" />
        <Val how={dEnd} x={X(te) + (X(te) > 380 ? -6 : 6)} y={Math.min(Y(rEndShown) + 18, y0 - 30)} textAnchor={X(te) > 380 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={col} style={halo}>
          <I id="s_rperf">r</I> = {tn(lc.rEnd)}
        </Val>
        <DragX svg={svg} hit={{ x: X(te) - 22, y: y0 - 22, w: 44, h: 44 }} onX={(px) => setT(((px - x0) * TMAX) / (x1 - x0))} onStep={(k) => setT(te + k)} label="供用を終える予定の年" valueText={`${te} 年`}>
          <Grip x={X(te)} y={y0} color={col} r={9} />
        </DragX>
        <Val how={dTe} x={Math.min(Math.max(X(te), 110), 380)} y={y0 + 46} textAnchor="middle" fontSize={12} fontWeight={700} fill={col} style={halo}>
          終える予定 <Is id="s_te" m="t" s="e" />= {te} 年
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        <b>{PURPOSE_NAME[p]}</b>: 要求を下回るのは <ValB how={dTlim}>{tn(lc.tlim, 1)} 年</ValB>(いまから {tn(lc.rest, 1)} 年)。
        {lc.ok ? `供用を終える予定の ${te} 年まで、要求を満たす。` : `供用を終える予定の ${te} 年より前に、要求を下回る。`}
        {p === 'keep'
          ? ' 供用継続の判断では、いまの性能と、残りの期間の劣化の予測を確かめる。点検の間隔と、下回る前に手を打つ時期も示させる。'
          : p === 'repair'
            ? ' 補修・補強では、補強した後の性能と、その後の劣化(補修材の耐久性)を確かめる。補強しない部分の性能も残る。'
            : ' 更新では、新しい構造物の設計供用期間を決め、その期間の劣化を見込んで設計する(耐久性の照査)。'}
      </div>
      <HowToRead
        items={[
          <>紺の線がいままでの性能、青緑の線が選んだ目的のこれから(灰の点線は手を加えない場合)。赤い点線が要求される最小の性能の比。</>,
          <>色の帯が、いまから供用を終える予定の年までの期間。この期間の終わりまで、線が赤い点線より上にあれば要求を満たす。</>,
          <>供用を終える予定の年(<SymB id="s_te">t<sub>e</sub></SymB>)が決まっていないと、どの目的でも照査ができない。設計の目的とともに、発注者が示す。</>,
        ]}
      />
    </Fig>
  );
}
