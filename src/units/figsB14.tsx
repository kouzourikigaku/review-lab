import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { CRANES, LIFT, WINDOW, liftCheck, monthEnd, monthName, rated, schedule } from './buildable.ts';
import type { BodyCase, CraneId } from './buildable.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const GREEN = '#16a34a';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });

// ======================================================================
/** 図B1.4-2: クレーンの作業半径と定格総荷重(吊り荷をつかんで左右に動かす) */
export function CraneFig() {
  const [R, setR] = useState(20);
  const [cid, setCid] = useState<CraneId>('A');
  const svg = useRef<SVGSVGElement>(null);
  const cr = CRANES[cid];
  const other = CRANES[cid === 'A' ? 'B' : 'A'];
  const lc = liftCheck(R, cr);
  const x0 = 60;
  const x1 = 450;
  const RMAX = 32;
  const X = (r: number) => x0 + ((x1 - x0) * r) / RMAX;
  const yb = 360; // グラフの 0 t
  const yt = 200; // グラフの 50 t
  const Y = (t: number) => yb - ((yb - yt) * t) / 50;
  const setTo = (r: number) => setR(Math.round(Math.min(30, Math.max(3, r)) * 2) / 2);
  const curve = (c: typeof cr) => {
    const pts: string[] = [];
    for (let r = 2; r <= RMAX + 1e-9; r += 0.25) pts.push(`${pts.length ? 'L' : 'M'}${X(r).toFixed(1)},${Y(Math.min(rated(r, c), 52)).toFixed(1)}`);
    return pts.join('');
  };
  const col = lc.ok ? GREEN : C.yld;
  const yg = 150; // 地面
  const dR = given(`作業半径 = ${tn(R, 1)} m`, String.raw`${tn(R, 1)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, 'クレーンの旋回の中心から、吊り荷の重心までの水平の距離。');
  const dLoad: Derivation = {
    title: `吊る荷重 = ${tn(lc.load, 1)} t`,
    lines: [String.raw`\text{部材} + \text{フック・吊り具} = ${LIFT.member} + ${LIFT.rig} = ${tn(lc.load, 1)}\ \mathrm{t}`],
    note: '定格総荷重は、フックと吊り具の質量を含む値。部材の質量だけと比べない(フック・吊り具の質量は例の値)。',
  };
  const dCap: Derivation = {
    title: `定格総荷重 = ${tn(lc.cap, 1)} t(作業半径 ${tn(R, 1)} m)`,
    lines: [String.raw`\min\!\left(${cr.cap},\ \frac{${cr.mom}}{${tn(R, 1)}}\right) = ${tn(lc.cap, 1)}\ \mathrm{t}`],
    note: `${cr.name}の性能の例(架空の値。最大 ${cr.cap} t、遠くでは「荷重 × 作業半径」がおよそ ${cr.mom} t·m で頭打ち)。実際は機種ごとの定格総荷重表で、ブームの長さ・アウトリガーの張り出しごとに読む。`,
  };
  const dRmax: Derivation = {
    title: `吊れる作業半径の上限 = ${tn(lc.Rmax, 1)} m`,
    lines: [String.raw`\frac{${cr.mom}}{${tn(lc.load, 1)}} = ${tn(lc.Rmax, 1)}\ \mathrm{m}`],
    note: '定格総荷重が、吊る荷重と等しくなる作業半径。これより遠くには吊れない。',
  };
  const dRatio: Derivation = {
    title: `荷重 ÷ 定格総荷重 = ${tn(lc.ratio)}`,
    lines: [String.raw`\frac{${tn(lc.load, 1)}}{${tn(lc.cap, 1)}} = ${tn(lc.ratio)}\ ${lc.ok ? String.raw`\le 1` : '> 1'}`],
    note: lc.ok ? '定格総荷重の中に収まる。' : '定格総荷重を超える。この計画では吊れない。',
  };
  return (
    <Fig n="B1.4-2" title="吊れるかどうかは、作業半径で決まる" caption="クレーンの性能は架空の例の値(作業半径 20 m で 10 t は例題に合わせた)。上の側面の図は模式で、ブームは長さを変えて描いている。下のグラフは 50 t より上を省略。">
      <p className="text-[13px] text-ink-dim">吊り荷の ○ をつかんで左右に動かすと、作業半径が変わる。クレーンの機種も選べる。</p>
      <Seg value={cid} options={(['A', 'B'] as CraneId[]).map((k) => [k, CRANES[k].name] as [CraneId, string])} onChange={setCid} />
      <svg ref={svg} viewBox="0 10 480 385" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="作業半径と定格総荷重">
        <defs>
          <clipPath id="b14clip">
            <rect x={x0} y={yt - 4} width={x1 - x0 + 2} height={yb - yt + 4} />
          </clipPath>
        </defs>
        <text x={8} y={28} fontSize={11} fontWeight={700} fill={C.ink}>
          ① 側面(模式)
        </text>
        {/* 側面 */}
        <rect x={10} y={yg} width={460} height={6} fill="#cbd5e1" pointerEvents="none" />
        <rect x={x0 - 34} y={yg - 22} width={68} height={16} rx={3} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <rect x={x0 - 12} y={yg - 38} width={26} height={16} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <circle cx={x0 - 22} cy={yg - 4} r={5} fill={GRAY} pointerEvents="none" />
        <circle cx={x0 + 22} cy={yg - 4} r={5} fill={GRAY} pointerEvents="none" />
        <line x1={x0} y1={yg - 34} x2={X(R)} y2={44} stroke={NAVY} strokeWidth={4} strokeLinecap="round" pointerEvents="none" />
        <line x1={X(R)} y1={44} x2={X(R)} y2={yg - 40} stroke={NAVY} strokeWidth={1.2} pointerEvents="none" />
        <rect x={X(R) - 20} y={yg - 40} width={40} height={12} fill={col} fillOpacity={0.35} stroke={col} pointerEvents="none" />
        <line x1={x0} y1={yg + 14} x2={X(R)} y2={yg + 14} stroke={VIOLET} pointerEvents="none" />
        <line x1={x0} y1={yg + 8} x2={x0} y2={yg + 20} stroke={VIOLET} pointerEvents="none" />
        <line x1={X(R)} y1={yg + 8} x2={X(R)} y2={yg + 20} stroke={VIOLET} pointerEvents="none" />
        <Val how={dR} x={Math.max((x0 + X(R)) / 2, 100)} y={yg + 32} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          作業半径 {tn(R, 1)} m
        </Val>
        <DragX svg={svg} hit={{ x: X(R) - 22, y: yg - 56, w: 44, h: 44 }} onX={(px) => setTo(((px - x0) * RMAX) / (x1 - x0))} onStep={(k) => setTo(R + k * 0.5)} label="作業半径" valueText={`${R} m`}>
          <Grip x={X(R)} y={yg - 34} color={col} r={9} />
        </DragX>
        {/* グラフ */}
        <text x={8} y={yt - 14} fontSize={11} fontWeight={700} fill={C.ink}>
          ② 定格総荷重
        </text>
        <line x1={x0} y1={yb} x2={x1} y2={yb} stroke={C.axis} />
        <line x1={x0} y1={yb} x2={x0} y2={yt} stroke={C.axis} />
        {[0, 10, 20, 30].map((m) => (
          <text key={m} x={X(m)} y={yb + 14} textAnchor="middle" fontSize={10} fill={C.dim}>
            {m}
          </text>
        ))}
        <text x={x1} y={yb + 28} textAnchor="end" fontSize={10} fill={C.dim}>
          作業半径(m)
        </text>
        {[0, 10, 20, 30, 40, 50].map((t) => (
          <text key={t} x={x0 - 6} y={Y(t) + 4} textAnchor="end" fontSize={10} fill={C.dim}>
            {t}
          </text>
        ))}
        <text x={x0 + 4} y={yt - 2} fontSize={10} fill={C.dim}>
          t
        </text>
        <g clipPath="url(#b14clip)">
          <path d={curve(other)} fill="none" stroke={GRAY} strokeWidth={1.3} strokeDasharray="4 3" pointerEvents="none" />
          <path d={curve(cr)} fill="none" stroke={C.yld} strokeWidth={2.5} pointerEvents="none" />
        </g>
        <line x1={x0} y1={Y(lc.load)} x2={x1} y2={Y(lc.load)} stroke={NAVY} strokeWidth={1.8} pointerEvents="none" />
        <Val how={dLoad} x={x1} y={Y(lc.load) - 6} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          吊る荷重 {tn(lc.load, 1)} t
        </Val>
        {lc.Rmax <= RMAX && (
          <g>
            <circle cx={X(lc.Rmax)} cy={Y(lc.load)} r={4} fill={C.yld} pointerEvents="none" />
            <Val how={dRmax} x={X(lc.Rmax)} y={Y(lc.load) + 18} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.yld} style={halo}>
              上限 {tn(lc.Rmax, 1)} m
            </Val>
          </g>
        )}
        <line x1={X(R)} y1={yg + 20} x2={X(R)} y2={yb} stroke={col} strokeDasharray="3 3" pointerEvents="none" />
        <circle cx={X(R)} cy={Y(Math.min(lc.cap, 50))} r={5} fill={col} pointerEvents="none" />
        <Val how={dCap} x={x0 + 8} y={yt + 20} textAnchor="start" fontSize={11.5} fontWeight={700} fill={col} style={halo}>
          作業半径 {tn(R, 1)} m の定格総荷重 {tn(lc.cap, 1)} t
        </Val>
        <Val how={dRatio} x={x1} y={yt + 20} textAnchor="end" fontSize={12} fontWeight={700} fill={col} style={halo}>
          {lc.ok ? '吊れる' : '吊れない'}({tn(lc.ratio)})
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        {lc.ok
          ? `${cr.name}で、作業半径 ${tn(R, 1)} m なら吊れる。据える位置(作業半径 ${tn(lc.Rmax, 1)} m 以内)が、地盤・用地・架空線の条件で取れるかも確かめる(A2-6)。`
          : `作業半径 ${tn(R, 1)} m では定格総荷重 ${tn(lc.cap, 1)} t が足りない。近くに据える(${tn(lc.Rmax, 1)} m 以内)、大きい機種に変える、部材を分ける、のどれかの見直しが要る。設計の段階で考えていないと、施工の段階で設計変更になる。`}
      </div>
      <HowToRead
        items={[
          <>① は側面の模式で、② は作業半径と定格総荷重のグラフ。赤い線が選んだクレーンの定格総荷重、灰の点線がもう一つの機種、紺の横線が吊る荷重。</>,
          <>赤い線が紺の線より上にある作業半径なら吊れる。遠くへ吊るほど、吊れる荷重は小さい。</>,
          <>吊る荷重は、部材の質量にフック・吊り具の質量を足す。部材の質量は、設計図の数量から確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B1.4-3: 水の中の工事を、水を止められる期間に収める(工程の始まりをつかんで左右に動かす) */
const MONTHS = ['4', '5', '6', '7', '8', '9', '10', '11', '12', '1', '2', '3'];
export function ScheduleFig() {
  const [start, setStart] = useState(6);
  const [body, setBody] = useState<BodyCase>('plan');
  const svg = useRef<SVGSVGElement>(null);
  const total = schedule(0, body).bars.reduce((a, b) => a + b.dur, 0);
  const st0 = Math.min(start, 12 - total); // 本体の工期を切り替えても、年度の中に収める
  const sc = schedule(st0, body);
  const x0 = 84;
  const x1 = 444;
  const X = (m: number) => x0 + ((x1 - x0) * m) / 12;
  const setTo = (m: number) => setStart(Math.round(Math.min(12 - total, Math.max(0, m)) * 2) / 2);
  const rowY = (i: number) => 66 + i * 30;
  const dWin = given(`水を止められる期間 = ${monthName(WINDOW.from)}〜${monthEnd(WINDOW.to)}`, String.raw`${WINDOW.to - WINDOW.from}\ \text{か月}\ \ (\text{与えた値})`, '河川の非出水期など、施設の運用で水を止められる期間(例の値)。期間と条件は、施設の管理者との協議で決まる。');
  const dWet: Derivation = {
    title: `水の中の工事の期間 = ${tn(sc.wetDur, 1)} か月`,
    lines: [String.raw`${sc.bars.filter((b) => b.wet).map((b) => tn(b.dur, 1)).join(' + ')} = ${tn(sc.wetDur, 1)}\ \text{か月}\ ${sc.fitsAny ? String.raw`\le` : '>'}\ ${WINDOW.to - WINDOW.from}\ \text{か月}`],
    note: sc.fitsAny ? `水を止められる期間に収まる長さ(余裕 ${tn(sc.slack, 1)} か月)。` : '水を止められる期間より長い。1 期では収まらないので、2 期に分けるなどの工程の見直しが要る。',
  };
  return (
    <Fig n="B1.4-3" title="供用中の施設: 水の中の工事を、水を止められる期間に収める" caption="河川・水路の中の工事の工程の模式。段の期間と、水を止められる期間(11 月〜翌年 3 月)は例の値。">
      <p className="text-[13px] text-ink-dim">一番上の段の左の ○ をつかんで左右に動かすと、工事を始める時期が変わる。本体の工期も選べる。</p>
      <Seg
        value={body}
        options={[
          ['plan', '本体 2.5 か月(計画)'],
          ['big', '本体 4.5 か月(工事が大きい)'],
        ]}
        onChange={setBody}
      />
      <svg ref={svg} viewBox="0 20 480 225" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="工程と水を止められる期間">
        <rect x={X(WINDOW.from)} y={48} width={X(WINDOW.to) - X(WINDOW.from)} height={160} fill={C.blue} fillOpacity={0.1} pointerEvents="none" />
        {MONTHS.map((m, i) => (
          <g key={m}>
            <line x1={X(i)} y1={48} x2={X(i)} y2={208} stroke={C.grid} pointerEvents="none" />
            <text x={X(i + 0.5)} y={42} textAnchor="middle" fontSize={10} fill={C.dim}>
              {m}月
            </text>
          </g>
        ))}
        {sc.bars.map((b, i) => {
          const bad = b.wet && (b.s < WINDOW.from - 1e-9 || b.e > WINDOW.to + 1e-9);
          const c = !b.wet ? GRAY : bad ? C.yld : C.teal;
          return (
            <g key={b.name}>
              <text x={x0 - 6} y={rowY(i) + 4} textAnchor="end" fontSize={10.5} fill={C.ink}>
                {b.name}
              </text>
              <rect x={X(b.s)} y={rowY(i) - 7} width={X(b.e) - X(b.s)} height={14} rx={2} fill={c} fillOpacity={b.wet ? 0.75 : 0.4} pointerEvents="none" />
              <Val how={given(`${b.name}の期間 = ${tn(b.dur, 1)} か月`, String.raw`${tn(b.dur, 1)}\ \text{か月}\ \ (\text{与えた値})`, `${b.wet ? '水を止めて行う段' : '水を止めなくてよい段'}(例の値)。${monthName(b.s)}から${monthEnd(b.e)}まで。`)} x={X(b.e) + 4} y={rowY(i) + 4} fontSize={10.5} fill={c === GRAY ? NAVY : c} fontWeight={700} style={halo}>
                {tn(b.dur, 1)}
              </Val>
            </g>
          );
        })}
        <DragX svg={svg} hit={{ x: X(st0) - 22, y: rowY(0) - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - x0) * 12) / (x1 - x0))} onStep={(k) => setTo(st0 + k * 0.5)} label="工事を始める時期" valueText={monthName(st0)}>
          <Grip x={X(st0)} y={rowY(0)} color={VIOLET} r={9} />
        </DragX>
        <Val how={dWin} x={(X(WINDOW.from) + X(WINDOW.to)) / 2} y={226} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.blue} style={halo}>
          水を止められる期間(例)
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        水の中の工事: {monthName(sc.wetS)}〜{monthEnd(sc.wetE)}(<ValB how={dWet}>{tn(sc.wetDur, 1)} か月</ValB>)。
        {!sc.fitsAny
          ? ' 水を止められる期間より長く、どこに置いても収まらない。2 期(2 年)に分ける、仮締切の方式を変えて水を止めずに施工する、などの見直しを設計に求める。'
          : sc.ok
            ? ' 水を止められる期間に収まる。天候などで遅れたときの余裕と、収まらないときの手順(仮締切の撤去を先にするなど)も示されているかを確かめる。'
            : ' 水を止められる期間からはみ出す(赤い段)。始める時期を見直す。'}
      </div>
      <HowToRead
        items={[
          <>青の帯が水を止められる期間。青緑の段は水を止めて行う段で、帯からはみ出すと赤になる。灰の段は、いつ行ってもよい段。</>,
          <>段の右の数は期間(か月)。押すと、始まりと終わりの月が出る。</>,
          <>供用中の施設では、止められる期間と方法が工程を決める。設計の成果物に、施工の段階の図と、各段階で構造が成り立つことの確かめ(仮締切・既設の部分)があるかを見る。</>,
        ]}
      />
    </Fig>
  );
}
