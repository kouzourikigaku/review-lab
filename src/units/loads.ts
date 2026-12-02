// A1-2 荷重・荷重組合せと設計法 の計算。図の値と本文の例はここから出す。
// 係数の値(荷重係数・材料係数・安全率・割増し)は、どれも説明用の仮の値。実際の値は基準ごとに決まる。

/** 水の単位体積重量(kN/m³) */
export const GW = 9.8;
/** 土の単位体積重量(kN/m³、例の値) */
export const GS = 18;

const rad = (deg: number) => (deg * Math.PI) / 180;
/** ランキンの主働土圧係数 */
export const ka = (phiDeg: number) => (1 - Math.sin(rad(phiDeg))) / (1 + Math.sin(rad(phiDeg)));
/** ランキンの受働土圧係数 */
export const kp = (phiDeg: number) => (1 + Math.sin(rad(phiDeg))) / (1 - Math.sin(rad(phiDeg)));
/** 静止土圧係数(ヤーキーの式、正規圧密の土) */
export const k0 = (phiDeg: number) => 1 - Math.sin(rad(phiDeg));

/**
 * 壁の動きと土圧係数の関係(模式。形を見せるための式で、設計には使わない)。
 * u: −1〜1。正 = 壁が土から離れる(主働の側)、負 = 壁を土へ押し込む(受働の側)。
 * 動きの量 Δ/H は、主働の側で u × 0.5%、受働の側で |u| × 6%(縮尺が違う)。
 * 主働は 0.1〜0.4% 程度、受働は数% 以上の動きで限界に近づく、という目安に合わせた形。
 */
export const WALL_SHIFT = { active: 0.005, passive: 0.06 };
export function kOfMove(u: number, phiDeg = 30) {
  const Ka = ka(phiDeg);
  const K0 = k0(phiDeg);
  const Kp = kp(phiDeg);
  if (u >= 0) {
    const d = u * WALL_SHIFT.active;
    const m = 1 - Math.exp(-d / 0.0007);
    return { d, K: K0 - (K0 - Ka) * m, m };
  }
  const d = -u * WALL_SHIFT.passive;
  const m = 1 - Math.exp(-d / 0.012);
  return { d, K: K0 + (Kp - K0) * m, m };
}

/**
 * 深さに比例する圧力(静水圧・土圧)を、高さ h の壁が受ける(奥行き 1 m あたり)。
 * k = 深さ 1 m あたりの圧力の増え方(水なら γw、土なら Kγ)。
 * p = 底の圧力(kPa)、P = 合力(kN/m)、z = 合力の高さ(底から、m)、M = 壁の根元の曲げ(kN·m/m)
 */
export function triPressure(k: number, h: number) {
  const p = k * h;
  const P = (k * h * h) / 2;
  const z = h / 3;
  return { p, P, z, M: P * z };
}

/** コンクリートの単位体積重量(kN/m³、例の値) */
export const GC = 24.5;

/**
 * 箱形の構造物(地下の水槽など)の、空のときの重さ(奥行き 1 m あたり)。
 * B = 外の幅、H = 外の高さ、t = 壁・底版・頂版の厚さ(m)。
 * Ac = 外の四角 − 中の空いた四角(m²)、W = γc Ac(kN/m)
 */
export function boxWeight(B: number, H: number, t: number, gc = GC) {
  const Ac = B * H - (B - 2 * t) * (H - 2 * t);
  return { Ac, W: gc * Ac };
}

/**
 * 揚圧力と浮き上がり(奥行き 1 m あたり)。
 * B = 底面の幅(m)、hw = 底面から地下水面までの高さ(m)、W = 構造物の重さ(kN/m)
 */
export function uplift(B: number, hw: number, W: number) {
  const u = GW * hw;
  const U = u * B;
  return { u, U, ratio: W / U };
}

export interface Combo {
  name: string;
  /** 足す荷重(D・L・W・E の効果。kN·m) */
  parts: [string, number][];
  /** 荷重の効果の合計 */
  S: number;
  /** 許容値(常時の許容値 × 割増し) */
  allow: number;
  /** 使用割合 = S / 許容値 */
  ratio: number;
}

/**
 * 許容応力度設計法での組合せ(柱の根元の曲げで比べる例)。
 * Ma = 常時の許容曲げ(kN·m)、inc = 一時的な状態(暴風時・地震時)の割増し
 */
export function combos(D: number, L: number, W: number, E: number, Ma = 80, inc = 1.5): Combo[] {
  const mk = (name: string, parts: [string, number][], k: number): Combo => {
    const S = parts.reduce((a, [, v]) => a + v, 0);
    return { name, parts, S, allow: Ma * k, ratio: S / (Ma * k) };
  };
  return [
    mk('常時', [['D', D], ['L', L]], 1),
    mk('暴風時', [['D', D], ['L', L], ['W', W]], inc),
    mk('地震時', [['D', D], ['L', L], ['E', E]], inc),
  ];
}

/**
 * 同じ軸力(固定 D・活 L)に対して、2つの設計法が求める「強さ」を比べる。
 * 許容応力度設計法: 強さ ≧ Fs × (D + L)
 * 限界状態設計法: 強さ ÷ γm ≧ γD·D + γL·L → 強さ ≧ γm(γD·D + γL·L)
 */
export function needStrength(D: number, L: number, Fs = 1.5, gD = 1.1, gL = 1.3, gm = 1.3) {
  const asd = Fs * (D + L);
  const Sd = gD * D + gL * L;
  return { asd, Sd, lsd: gm * Sd };
}
