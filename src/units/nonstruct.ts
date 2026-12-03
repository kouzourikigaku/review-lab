// A3-6 非構造部材・設備・工場建屋(図と本文の例はここから出す)。重さ・寸法・係数は説明用の例。

// ----------------------------------------------------------------------
/** 図3.6-1: 機器のアンカーボルト(鉛直震度は無視) */
export const EQUIP = { W: 20, h: 1.0, l: 1.2, nSide: 2, n: 4 }; // kN, m, m, 片側の本数, 全部の本数
export function anchor(KH: number) {
  const { W, h, l, nSide, n } = EQUIP;
  const Mo = KH * W * h; // 転倒モーメント
  const Mr = (W * l) / 2; // 自重による抵抗モーメント
  const T = Math.max(0, (Mo - Mr) / l); // 片側の引抜き(合計)
  const Q = KH * W; // 水平力(合計)
  const e = Mo / W; // アンカーがないときの、鉛直の反力の中心からのずれ
  return { Mo, Mr, T, Tb: T / nSide, Q, Qb: Q / n, e, uplift: Mo > Mr, R: W + T, KHtip: l / (2 * h) };
}

// ----------------------------------------------------------------------
/** 図3.6-2: 防振(振動の伝達率)。機械の回転の振動数 f、防振架台の固有振動数 fn */
export const MACH = { f: 25, h: 0.05 }; // Hz(1,500 rpm)、減衰定数
export const transmissibility = (r: number, h = MACH.h) => Math.sqrt(1 + (2 * h * r) ** 2) / Math.sqrt((1 - r * r) ** 2 + (2 * h * r) ** 2);
export function isolation(fn: number) {
  const r = MACH.f / fn;
  const TR = transmissibility(r);
  const dst = (9.81 / (2 * Math.PI * fn) ** 2) * 1000; // 自重による静的なたわみ mm
  return { r, TR, dst, ok: r > Math.SQRT2 };
}

// ----------------------------------------------------------------------
/** 図3.6-3: クレーンの走行梁(単純梁。車輪 2 つ、間隔 a、静的な車輪荷重 P、衝撃の係数 imp) */
export const CRANE = { L: 8, a: 3, P: 100, imp: 1.1 };
export function craneAt(x: number) {
  const { L, a, P, imp } = CRANE;
  const loads = [x, x + a].filter((s) => s >= 0 && s <= L).map((s) => ({ s, P: P * imp }));
  const RB = loads.reduce((acc, w) => acc + (w.P * w.s) / L, 0);
  const RA = loads.reduce((acc, w) => acc + w.P, 0) - RB;
  const M = (s: number) => RA * s - loads.reduce((acc, w) => acc + (s > w.s ? w.P * (s - w.s) : 0), 0);
  // 曲げの最大は車輪の真下
  const under = loads.map((w) => ({ s: w.s, M: M(w.s) }));
  const Mmax = under.reduce((m, u) => Math.max(m, u.M), 0);
  return { loads, RA, RB, M, under, Mmax };
}
/** 車輪 2 つが動くときの、曲げの絶対最大(a < 0.586 L のとき)。合力と一方の車輪の中点を、梁の中央に置く */
export function craneAbsMax() {
  const { L, a, P, imp } = CRANE;
  const x = L / 2 - a / 4 - a / 2; // 1 つめの車輪の位置(2 つめの車輪の真下で最大)
  return { x, M: ((P * imp) * (L - a / 2) ** 2) / (2 * L) };
}
