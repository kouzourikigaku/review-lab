// A2-6 施工・仮設の計算(図と本文の例はここから出す)。寸法・荷重・許容の値は説明用の例。

// ----------------------------------------------------------------------
/** 図2.6-1: 張出し架設の途中(片持ち)と、完成時(単純桁)の曲げ */
export const ERECT = { w: 50, L: 40 }; // 桁の死荷重(kN/m)、完成時の支間(m)
export function erect(a: number) {
  const { w, L } = ERECT;
  const Mc = (w * a * a) / 2; // 張出し a の片持ちの根元の曲げ
  const Mf = (w * L * L) / 8; // 完成時の単純桁の支間の中央の曲げ
  return { Mc, Mf, ratio: Mc / Mf, aEq: L / 2 };
}

// ----------------------------------------------------------------------
/** 図2.6-2: 自立式の土留め(掘削の深さ H、水圧・上載荷重なし) */
export const SHEET = { Ka: 1 / 3, gamma: 18, Ma: 50 }; // Ma は土留め壁の許容の曲げ(kN·m/m、例の値)
export function sheet(H: number) {
  const { Ka, gamma, Ma } = SHEET;
  const pb = Ka * gamma * H; // 掘削の底の高さの土圧の強さ
  const Pa = 0.5 * pb * H; // 土圧の合力
  const M = (Pa * H) / 3; // 掘削の底の高さの曲げ
  const Hlim = Math.cbrt((6 * Ma) / (Ka * gamma)); // 曲げが許容に届く深さ
  return { pb, Pa, M, ok: M <= Ma, Hlim };
}

// ----------------------------------------------------------------------
/** 図2.6-3: 移動式クレーンのアウトリガーの反力(吊り荷の作業半径 R) */
export const CRANE = {
  Wc: 400, // クレーン本体の重量(kN)
  xc: -0.5, // 本体の重心の位置(m、旋回の中心から後ろへ)
  W: 60, // 吊り荷とフックの重量(kN)
  B: 6, // 前後のアウトリガーの間隔(m)
  Apad: 2, // アウトリガー 1 つの下の敷板の面積(m²)
  qa: 80, // 地盤の許容の支持力度(kN/m²、例の値)
};
export function crane(R: number) {
  const { Wc, xc, W, B, Apad, qa } = CRANE;
  const half = B / 2;
  const Rb = (Wc * (half - xc) + W * (half - R)) / B; // 後ろの 2 つの合計(前の支点まわりの釣合い)
  const Rf = Wc + W - Rb; // 前の 2 つの合計
  const per = Rf / 2; // 前のアウトリガー 1 つ
  const q = per / Apad; // 敷板の下の地盤の反力
  const Rtip = half + (Wc * (half - xc)) / W; // 後ろの反力が 0 になる作業半径(転倒の限界)
  const Rq = (2 * Apad * qa * B - Wc * (half + xc) - W * half) / W; // 地盤の反力が許容に届く作業半径
  return { Rb, Rf, per, q, ok: q <= qa, tip: Rb <= 0, Rtip, Rq };
}

// ----------------------------------------------------------------------
/** 図2.6-4: 近接施工の影響範囲の目安(主働すべり面の線の内側か) */
export const NEAR = { H: 6, phi: 30, Df: 1.5 }; // 掘削の深さ(m)、土の内部摩擦角(°)、既設の基礎の深さ(m)
export function nearZone(d: number) {
  const { H, phi, Df } = NEAR;
  const zone = H * Math.tan(((45 - phi / 2) * Math.PI) / 180); // 地表での影響範囲の幅
  const zoneDf = zone * (1 - Df / H); // 基礎の底の深さでの幅
  return { zone, zoneDf, inZone: d < zoneDf };
}
