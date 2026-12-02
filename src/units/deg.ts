// A1-8 材料劣化・維持管理の計算(図と本文の例はここから出す)。値はどれも説明用の例の値。

// ----------------------------------------------------------------------
/** 図8-1: 中性化(√t 則)。調査で分かった深さから係数を逆算し、かぶりに届く年数を見積もる */
export const CARB = { t0: 20 /* 調査した時の供用年数 */, x0: 15 /* その時の中性化深さ mm */, cover: 40 /* 設計のかぶり mm */, coverMin: 30 /* 調べて分かった最小のかぶり mm */ };
/** 中性化の速さの係数 b(mm/√年) */
export const carbB = (t0 = CARB.t0, x0 = CARB.x0) => x0 / Math.sqrt(t0);
/** t 年の中性化深さ(mm) */
export const carbDepth = (t: number, b = carbB()) => b * Math.sqrt(Math.max(0, t));
/** 中性化が深さ c(mm)に届く年数 */
export const carbYears = (c: number, b = carbB()) => (c / b) ** 2;

// ----------------------------------------------------------------------
/** 誤差関数(Abramowitz & Stegun 7.1.26、誤差 1.5×10⁻⁷ 以下) */
export function erf(x: number) {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
/** erf の逆関数(二分法) */
export function erfinv(v: number) {
  let lo = 0;
  let hi = 6;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (erf(m) < v) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** 図8-2: 塩害(フィックの拡散の式の解)。表面の濃度一定、見かけの拡散係数 D(cm²/年) */
export const CL = { C0: 4.5 /* 表面の塩化物イオン濃度 kg/m³ */, Clim: 1.2 /* 鋼材の腐食が始まるとする濃度 kg/m³ */, cover: 50 /* mm */, Dlow: 0.2, Dhigh: 0.6 };
/** 深さ x(mm)、t 年の塩化物イオン濃度(kg/m³) */
export function chloride(x: number, t: number, D: number) {
  if (t <= 0) return x <= 0 ? CL.C0 : 0;
  return CL.C0 * (1 - erf(x / 10 / (2 * Math.sqrt(D * t))));
}
/** 深さ c(mm)の濃度が Clim に達する年数 */
export function chlorideYears(c: number, D: number) {
  const z = erfinv(1 - CL.Clim / CL.C0);
  return (c / 10 / (2 * z)) ** 2 / D;
}

// ----------------------------------------------------------------------
/** 図8-3: 疲労き裂の進展(パリス則 da/dN = C ΔK^m、ΔK = Δσ √(π a)。形の係数は 1 とした) */
export const CRACK = { C: 5.21e-13 /* mm/回、ΔK は N/mm^(3/2) */, m: 3, ai: 5 /* 見つけられる長さ mm */, ac: 50 /* 限界の長さ mm */, perDay: 2000 /* 1 日の繰り返しの回数 */ };
/** 長さ a0 から a1(mm)まで進む回数(m = 3 の閉じた形) */
export function crackCycles(ds: number, a0 = CRACK.ai, a1 = CRACK.ac) {
  const k = CRACK.C * (ds * Math.sqrt(Math.PI)) ** 3;
  return (2 / k) * (a0 ** -0.5 - a1 ** -0.5);
}
/** a0 から N 回の後のき裂の長さ(mm) */
export function crackAt(ds: number, N: number, a0 = CRACK.ai) {
  const k = CRACK.C * (ds * Math.sqrt(Math.PI)) ** 3;
  const r = a0 ** -0.5 - (N * k) / 2;
  return r <= 0 ? Infinity : r ** -2;
}
/** 回数を年数に */
export const cyclesToYears = (N: number) => N / (CRACK.perDay * 365);
/** 応力拡大係数の範囲 ΔK(N/mm^(3/2)) */
export const deltaK = (ds: number, a: number) => ds * Math.sqrt(Math.PI * a);

// ----------------------------------------------------------------------
/** 図8-4: 鉄筋の腐食による曲げ耐力の低下(A1-3 と同じ断面。付着の低下は考えない) */
export const RCB = { b: 400, d: 600, As: 1520, fy: 345, fc: 24, Mreq: 230 /* 必要な曲げ耐力 kN·m(例の値) */ };
export function rcResidual(eta: number) {
  const { b, d, As, fy, fc } = RCB;
  const As1 = As * (1 - eta);
  const a = (As1 * fy) / (0.85 * fc * b);
  const Mu = (As1 * fy * (d - a / 2)) / 1e6;
  return { As1, a, Mu, ratio: Mu / RCB.Mreq };
}
/** Mu = Mreq になる断面の減少率(二分法) */
export function etaLimit() {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (rcResidual(m).Mu > RCB.Mreq) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
