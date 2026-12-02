// A3-2 建築の構造計算体系(図と本文の例はここから出す)。建物の重さなどは説明用の例。

// ----------------------------------------------------------------------
/** 図3.2-1: RC 造の高さと条件から、使える計算のルート */
export const ROUTE_H = { r1: 20, r2: 31, r3: 60 };
export const RS_MIN = 0.6;
export const RE_MAX = 0.15;
export function routesRC(H: number, wallOK: boolean, rsreOK: boolean) {
  const th = true; // 時刻歴応答解析(大臣認定)はどの高さでも使える
  const r3 = H <= ROUTE_H.r3;
  const r2 = H <= ROUTE_H.r2 && rsreOK;
  const r1 = H <= ROUTE_H.r1 && wallOK;
  return { r1, r2, r3, lim: r3, th };
}

// ----------------------------------------------------------------------
/** 図3.2-2: 地震層せん断力係数 Ci = Z Rt Ai C0 の高さ方向の分布 */
export const QUAKE = { Z: 1.0, C0: 0.2, W: 7000 }; // 地域係数、標準せん断力係数、各階の重量(kN、例の値)
export const TC = { 1: 0.4, 2: 0.6, 3: 0.8 } as const; // 地盤の種別ごとの Tc(s)
export type Soil = 1 | 2 | 3;
export type Kind = 'RC' | 'S';
/** 設計用一次固有周期 T = h (0.02 + 0.01 α)(α は S 造の部分の高さの割合) */
export const periodT = (h: number, kind: Kind) => h * (0.02 + 0.01 * (kind === 'S' ? 1 : 0));
/** 振動特性係数 Rt */
export function rt(T: number, Tc: number) {
  if (T < Tc) return 1;
  if (T < 2 * Tc) return 1 - 0.2 * (T / Tc - 1) ** 2;
  return (1.6 * Tc) / T;
}
/** 階数の目安(階高 4 m) */
export const floorsOf = (h: number) => Math.min(15, Math.max(2, Math.round(h / 4)));
export function quake(h: number, kind: Kind, soil: Soil) {
  const { Z, C0, W } = QUAKE;
  const n = floorsOf(h);
  const T = periodT(h, kind);
  const Tc = TC[soil];
  const Rt = rt(T, Tc);
  const fl = Array.from({ length: n }, (_, k) => {
    const i = k + 1; // 1 階から
    const sumW = W * (n - i + 1);
    const alpha = (n - i + 1) / n;
    const Ai = 1 + (1 / Math.sqrt(alpha) - alpha) * ((2 * T) / (1 + 3 * T));
    const Ci = Z * Rt * Ai * C0;
    return { i, sumW, alpha, Ai, Ci, Q: Ci * sumW };
  });
  return { n, T, Tc, Rt, fl };
}
