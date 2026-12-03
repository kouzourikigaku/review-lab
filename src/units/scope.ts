// B1-1 要求性能・設計目的・成果物の範囲(図と本文の例はここから出す)。値はすべて説明用の例。

// ----------------------------------------------------------------------
/** 図B1.1-1: 性能の水準と、照査の指標(変位)・制限値。既設の橋脚の水平力と変位の関係(バイリニアの模式) */
export const CAP = { Py: 800, dy: 25, du: 150 }; // 降伏の水平力(kN)・降伏変位(mm)・終局変位(mm)
export type Level = 1 | 2 | 3;
/** 水準 2・3 の安全係数 α(例の値) */
export const ALPHA = { 2: 2.5, 3: 1.2 } as const;
export const LEVEL_NAME: Record<Level, string> = { 1: '水準 1(損傷させない)', 2: '水準 2(損傷を限定し、速やかに修復できる)', 3: '水準 3(致命的な損傷を防ぐ)' };

/** 水準ごとの変位の制限値 δlim(mm)。水準 1 は降伏変位、水準 2・3 は δy + (δu − δy)/α */
export function limitOf(lv: Level, c = CAP) {
  return lv === 1 ? c.dy : c.dy + (c.du - c.dy) / ALPHA[lv];
}
/** 水平力(kN)。降伏までは直線、降伏の後は一定(終局変位まで) */
export function force(d: number, c = CAP) {
  return d <= c.dy ? (c.Py * d) / c.dy : c.Py;
}
/** 応答の変位 δ が、要求の水準を満たすか */
export function verify(d: number, lv: Level) {
  const lim = limitOf(lv);
  return { lim, ratio: d / lim, ok: d <= lim };
}
/** 応答の変位 δ で満たせる、いちばん高い水準(どれも満たさなければ 0) */
export function bestLevel(d: number): Level | 0 {
  for (const lv of [1, 2, 3] as Level[]) if (d <= limitOf(lv)) return lv;
  return 0;
}
/** 設計の状況と、求める水準(道路橋などの考え方に似せた例) */
export type Case = 'L1' | 'L2hi' | 'L2st';
export const CASES: { id: Case; name: string; lv: Level }[] = [
  { id: 'L1', name: 'L1 地震動(よく起きる)', lv: 1 },
  { id: 'L2hi', name: 'L2 地震動・重要度が高い', lv: 2 },
  { id: 'L2st', name: 'L2 地震動・標準', lv: 3 },
];

// ----------------------------------------------------------------------
/** 図B1.1-2: 制約条件(止められる日数・予算)で、取れる案が絞られる(架空の例の値) */
export interface Option {
  id: string;
  name: string;
  /** 施設の供用を止める日数(日) */
  days: number;
  /** 概算工費(億円) */
  cost: number;
}
export const OPTIONS: Option[] = [
  { id: 'A', name: '鋼板巻立て', days: 30, cost: 1.2 },
  { id: 'B', name: 'RC 巻立て', days: 60, cost: 0.9 },
  { id: 'C', name: '繊維シート巻立て', days: 15, cost: 1.6 },
  { id: 'D', name: '部材の取り替え', days: 90, cost: 2.2 },
  { id: 'E', name: '全体の造り替え', days: 140, cost: 3.5 },
];
export function feasible(Dmax: number, Cmax: number, opts = OPTIONS) {
  const rows = opts.map((o) => ({ ...o, dayOk: o.days <= Dmax, costOk: o.cost <= Cmax + 1e-9 }));
  const ok = rows.filter((r) => r.dayOk && r.costOk);
  return { rows, ok, n: ok.length };
}

// ----------------------------------------------------------------------
/** 図B1.1-3: レビューの項目表(要求事項 → 成果物 → 状態)。状態: 照査した / しない(理由あり) / 抜け(記載なし) */
export type St = 'done' | 'reason' | 'miss';
export interface ReqRow {
  req: string;
  out: string;
  /** 最初の状態(例) */
  st: St;
  /** 「しない」とするときの理由の例 */
  why: string;
}
export const REQS: ReqRow[] = [
  { req: 'L1 地震動で水準 1', out: '計算書の照査一覧', st: 'done', why: '' },
  { req: 'L2 地震動で水準 2', out: '計算書の照査一覧', st: 'done', why: '' },
  { req: '既設の現況(寸法・材料・劣化)の反映', out: '調査報告・計算書の入力', st: 'miss', why: '図面の値を使い、劣化は軽微とした(調査の範囲と結果を添える)' },
  { req: '支承・落橋防止の照査', out: '計算書', st: 'miss', why: '別の業務で照査済み(その報告の名前と日付を示す)' },
  { req: '基礎の照査', out: '計算書', st: 'reason', why: '基礎は仕様書で対象外(発注者と協議した記録を示す)' },
  { req: '補強案と補強後の再照査', out: '補強設計・概算工費', st: 'done', why: '' },
];
export function coverage(sts: St[]) {
  const n = sts.length;
  const done = sts.filter((s) => s === 'done').length;
  const reason = sts.filter((s) => s === 'reason').length;
  const miss = n - done - reason;
  return { n, done, reason, miss, ratio: (done + reason) / n };
}

// ----------------------------------------------------------------------
/** 図B1.1-4: 設計の目的(供用継続・補修補強・更新)と、性能の比 r の経年(例の値) */
export type Purpose = 'keep' | 'repair' | 'renew';
export const LIFE = { tnow: 40, rmin: 0.7 }; // いまの経年(年)・要求される最小の性能の比
export interface Curve {
  /** 性能が 1 に戻る時(年。既設のままなら 0) */
  start: number;
  /** 劣化が始まる時(年) */
  t0: number;
  /** 劣化の速さ(1/年) */
  c: number;
}
export const CURVES: Record<Purpose, Curve> = {
  keep: { start: 0, t0: 20, c: 0.008 },
  repair: { start: 40, t0: 50, c: 0.006 },
  renew: { start: 40, t0: 70, c: 0.004 },
};
export const PURPOSE_NAME: Record<Purpose, string> = { keep: '供用継続(手を加えない)', repair: '補修・補強(改修)', renew: '更新(造り替え)' };

/** 性能の比 r(t)。劣化が始まるまでは 1、その後は直線で下がる(0 で打ち切る) */
export function rOf(t: number, cv: Curve) {
  return t <= cv.t0 ? 1 : Math.max(0, 1 - cv.c * (t - cv.t0));
}
/** 目的ごとの性能の比(いまより前は既設のまま) */
export function perf(t: number, p: Purpose) {
  return t < LIFE.tnow ? rOf(t, CURVES.keep) : rOf(t, CURVES[p]);
}
/** 要求を下回る時 tlim = t0 + (1 − rmin)/c */
export function tlimOf(p: Purpose, rmin = LIFE.rmin) {
  const cv = CURVES[p];
  return cv.t0 + (1 - rmin) / cv.c;
}
/** 供用を終える予定の年 te までに、要求を下回らないか */
export function lifeCheck(te: number, p: Purpose) {
  const tlim = tlimOf(p);
  return { tlim, ok: te <= tlim + 1e-9, rEnd: perf(te, p), margin: tlim - te, rest: tlim - LIFE.tnow };
}
