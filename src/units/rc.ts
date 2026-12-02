// A1-3 鉄筋コンクリート工学 の計算。図の値と本文の例はここから出す。
// 材料の値・係数は例の値。等価応力ブロックの係数(0.85・0.8)、引張強度・せん断の式の係数は基準ごとに少し違う。
// 安全係数(材料係数・部材係数)は掛けない(強さそのものを見る)。

/** コンクリートの圧縮強度 f'c(N/mm²) */
export const FC = 24;
/** 鉄筋の降伏強度 fy(N/mm²、SD345) */
export const FY = 345;
/** 鉄筋のヤング係数 Es(N/mm²) */
export const ES = 200000;
/** コンクリートの終局ひずみ εcu */
export const ECU = 0.0035;
/** 等価応力ブロックの応力の係数 k1(応力 = k1 f'c) */
export const K1 = 0.85;
/** 等価応力ブロックの深さの係数 β(a = β x) */
export const BETA = 0.8;
/** 異形鉄筋の公称の断面積(mm²)と公称の直径(mm) */
export const BAR = {
  D10: { A: 71.33, phi: 9.53 },
  D13: { A: 126.7, phi: 12.7 },
  D25: { A: 506.7, phi: 25.4 },
};

/** 例の断面: 幅 b、全高 h、有効高さ d(mm) */
export const SEC = { b: 400, h: 670, d: 600 };

/** 鉄筋の降伏ひずみ εy = fy / Es */
export const EY = FY / ES;

/**
 * 矩形断面の曲げ耐力(単鉄筋、等価応力ブロック)。As は引張鉄筋の断面積(mm²)。
 * 鉄筋が降伏するなら T = As fy。降伏しない(鉄筋が多すぎる)なら、ひずみの直線分布とつり合いから中立軸 x を解く。
 * 返す値: x・a(mm)、εs、σs(N/mm²)、T(kN)、Mu(kN·m)、yield = 鉄筋が先に降伏するか
 */
export function flexure(As: number, b = SEC.b, d = SEC.d, fc = FC, fy = FY) {
  if (As <= 0) return { x: 0, a: 0, es: 0, ss: 0, T: 0, Mu: 0, z: d, yield: true };
  let a = (As * fy) / (K1 * fc * b);
  let x = a / BETA;
  let es = (ECU * (d - x)) / x;
  let ss = fy;
  let yieldFirst = es >= fy / ES;
  if (!yieldFirst) {
    // K1 fc b β x² + As Es εcu x − As Es εcu d = 0
    const A = K1 * fc * b * BETA;
    const B = As * ES * ECU;
    x = (-B + Math.sqrt(B * B + 4 * A * B * d)) / (2 * A);
    a = BETA * x;
    es = (ECU * (d - x)) / x;
    ss = ES * es;
    yieldFirst = false;
  }
  const T = (As * ss) / 1000;
  const z = d - a / 2;
  return { x, a, es, ss, T, Mu: (T * z) / 1000, z, yield: yieldFirst };
}

/** 釣合い鉄筋量(鉄筋の降伏とコンクリートの圧壊が同時になる鉄筋の量、mm²) */
export function balancedAs(b = SEC.b, d = SEC.d, fc = FC, fy = FY) {
  const xb = (ECU / (ECU + fy / ES)) * d;
  return { xb, As: (K1 * fc * b * BETA * xb) / fy };
}

/** コンクリートの引張強度(土木学会示方書の特性値の形 0.23 f'c^(2/3)、N/mm²) */
export const ft = (fc = FC) => 0.23 * fc ** (2 / 3);

/** ひび割れの曲げモーメント Mcr = ft Z(Z = b h²/6、鉄筋は無視、kN·m) */
export function crackMoment(b = SEC.b, h = SEC.h, fc = FC) {
  const Z = (b * h * h) / 6;
  return { ft: ft(fc), Z, Mcr: (ft(fc) * Z) / 1e6 };
}

/** ひび割れた後、鉄筋が降伏する前の鉄筋の応力の概算 σs = M / (As z)、z ≈ 7d/8(N/mm²) */
export const steelStress = (M: number, As: number, d = SEC.d) => (M * 1e6) / (As * ((7 * d) / 8));

/**
 * せん断耐力(安全係数なし)。土木学会コンクリート標準示方書の形:
 * Vc = βd βp fvc b d、fvc = 0.20 f'c^(1/3)、βd = (1000/d)^(1/4)、βp = (100 As/(b d))^(1/3)(βn = 1、上限の確かめは省く)
 * Vs = Aw fwy z / s、z = d/1.15(スターラップは鉛直)
 */
export function shear(s: number, As = 1520, Aw = 2 * BAR.D13.A, fwy = FY, b = SEC.b, d = SEC.d, fc = FC) {
  const fvc = 0.2 * fc ** (1 / 3);
  const bd = (1000 / d) ** 0.25;
  const pw = As / (b * d);
  const bp = (100 * pw) ** (1 / 3);
  const Vc = (bd * bp * fvc * b * d) / 1000;
  const z = d / 1.15;
  const Vs = (Aw * fwy * z) / s / 1000;
  return { fvc, bd, pw, bp, Vc, z, Vs, V: Vc + Vs };
}

/** 中性化の深さ x = k √t(mm)、かぶり c に届く年数 t = (c/k)² */
export const carbYears = (c: number, k: number) => (c / k) ** 2;

/** 有効高さ d = h − かぶり − スターラップの径 − 主鉄筋の径/2 */
export const effDepth = (h: number, c: number, phiS = BAR.D13.phi, phi = BAR.D25.phi) => h - c - phiS - phi / 2;

/**
 * 定着: 鉄筋を長さ l だけ埋め込んだとき、付着で抜けずに持てる力 = τ π φ l(kN)。
 * 鉄筋の降伏の力 As fy と比べる。必要な長さ ld = As fy / (τ π φ) = φ fy / (4τ)(丸鋼の断面積 π φ²/4 で書いた形)
 */
export function anchorage(l: number, tau: number, bar = BAR.D25, fy = FY) {
  const Ty = (bar.A * fy) / 1000;
  const Tb = (tau * Math.PI * bar.phi * l) / 1000;
  const ld = (bar.A * fy) / (tau * Math.PI * bar.phi);
  return { Ty, Tb, ld };
}
