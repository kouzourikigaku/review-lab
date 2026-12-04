// B1-4 施工性・維持管理性の確認(図と本文の例はここから出す)。値は説明用の例。

// ----------------------------------------------------------------------
/** 図B1.4-2: クレーンの定格総荷重(作業半径で決まる)と、吊る荷重。性能は架空の例の値(実際は機種・ブームの長さ・アウトリガーの張り出しで決まる) */
export type CraneId = 'A' | 'B';
export interface Crane {
  id: CraneId;
  name: string;
  /** 最大の定格総荷重(t) */
  cap: number;
  /** 転倒で決まる範囲の「荷重 × 作業半径」(t·m) */
  mom: number;
}
export const CRANES: Record<CraneId, Crane> = {
  A: { id: 'A', name: 'クレーン A(予定の機種)', cap: 50, mom: 200 },
  B: { id: 'B', name: 'クレーン B(大きい機種)', cap: 100, mom: 400 },
};
export const LIFT = { member: 12, rig: 0.6 }; // 部材の質量(t)・フックと吊り具の質量(t)
export function rated(R: number, c: Crane) {
  return Math.min(c.cap, c.mom / R);
}
export function liftCheck(R: number, c: Crane, l = LIFT) {
  const load = l.member + l.rig;
  const cap = rated(R, c);
  return { load, cap, ok: load <= cap + 1e-9, ratio: load / cap, Rmax: c.mom / load };
}

// ----------------------------------------------------------------------
/** 図B1.4-3: 水の中の工事を、水を止められる期間(非出水期の例)に収める。月は 4 月の初めを 0 とする */
export const WINDOW = { from: 7, to: 12 }; // 11 月の初め 〜 翌年 3 月の終わり(例)
export interface Stage {
  name: string;
  dur: number;
  /** 水を止められる期間の中で行う段か */
  wet: boolean;
}
export type BodyCase = 'plan' | 'big';
export function stages(body: BodyCase): Stage[] {
  return [
    { name: '準備・搬入', dur: 1, wet: false },
    { name: '仮締切', dur: 1, wet: true },
    { name: '本体(水の中)', dur: body === 'plan' ? 2.5 : 4.5, wet: true },
    { name: '仮締切の撤去', dur: 0.5, wet: true },
    { name: '片付け', dur: 0.5, wet: false },
  ];
}
export function schedule(start: number, body: BodyCase, w = WINDOW) {
  const st = stages(body);
  let t = start;
  const bars = st.map((s) => {
    const b = { ...s, s: t, e: t + s.dur };
    t += s.dur;
    return b;
  });
  const wet = bars.filter((b) => b.wet);
  const wetS = wet[0].s;
  const wetE = wet[wet.length - 1].e;
  const wetDur = wetE - wetS;
  const fitsAny = wetDur <= w.to - w.from + 1e-9;
  const ok = wetS >= w.from - 1e-9 && wetE <= w.to + 1e-9;
  return { bars, wetS, wetE, wetDur, ok, fitsAny, slack: w.to - w.from - wetDur };
}
/** 月の位置(4 月の初め = 0)を、「11 月の初め」のような言葉にする */
export function monthName(m: number) {
  const k = Math.floor(m + 1e-9);
  const mon = ((k + 3) % 12) + 1;
  const half = m - k > 0.25;
  return `${k >= 9 ? '翌年 ' : ''}${mon} 月の${half ? '中ごろ' : '初め'}`;
}
/** 期間の終わりの月の言葉(4 月の初めを 0。ちょうど月の境目なら「前の月の終わり」) */
export function monthEnd(m: number) {
  const k = Math.round(m);
  if (Math.abs(m - k) < 1e-9 && k > 0) {
    const mon = ((k - 1 + 3) % 12) + 1;
    return `${k - 1 >= 9 ? '翌年 ' : ''}${mon} 月の終わり`;
  }
  return monthName(m);
}
