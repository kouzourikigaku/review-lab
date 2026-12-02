// A3-4 建築の構造種別(図と本文の例はここから出す)。寸法・材料は説明用の例。

// ----------------------------------------------------------------------
/** 図3.4-1: 梁せいの目安(スパン L に対する比。合否の基準ではない) */
export const DEPTH_RATIO = { S: [20, 15], RC: [12, 10] } as const;
export function depthRange(L: number) {
  const mm = L * 1000;
  return {
    S: [mm / DEPTH_RATIO.S[0], mm / DEPTH_RATIO.S[1]] as const,
    RC: [mm / DEPTH_RATIO.RC[0], mm / DEPTH_RATIO.RC[1]] as const,
  };
}

// ----------------------------------------------------------------------
/** 図3.4-2: 柱脚の固定度(門形の骨組。梁は十分に硬い。柱脚に回転ばね) */
export const PORTAL = { P: 100, h: 4 }; // 水平力 kN、柱の高さ m
/**
 * β = kθ / (kθ + EI/h)(0 = ピン、1 = 固定)。
 * 柱 1 本のせん断 V = P/2。たわみ角法で、柱脚の曲げ Mb = β V h / 2、柱頭の曲げ Mt = (1 − β/2) V h。
 * 水平の剛性は 12EI/h³ の 1/(4 − 3β) 倍(固定で 12EI/h³、ピンで 3EI/h³)。
 */
export function baseFix(beta: number) {
  const { P, h } = PORTAL;
  const V = P / 2;
  const Vh = V * h;
  const Mb = (beta * Vh) / 2;
  const Mt = (1 - beta / 2) * Vh;
  const drift = 4 - 3 * beta; // 固定のときの何倍たわむか
  const cls = beta >= 0.9 ? '固定に近い' : beta <= 0.1 ? 'ピンに近い' : '半固定';
  return { V, Vh, Mb, Mt, drift, cls };
}

// ----------------------------------------------------------------------
/** 図3.4-3: 筋かいの保有耐力接合(平鋼の筋かい、ボルト 1 列。孔の位置の有効断面の破断と、軸部の降伏を比べる) */
export const BRACE = { t: 9, d0: 18, F: 235, Fu: 400, alpha: 1.2 }; // mm, mm, N/mm², N/mm², 安全率(例の値)
export function braceJoint(b: number) {
  const { t, d0, F, Fu, alpha } = BRACE;
  const A = b * t;
  const Ny = (A * F) / 1000; // 軸部の降伏耐力 kN
  const An = (b - d0) * t;
  const Nu = (An * Fu) / 1000; // 孔の位置の破断耐力 kN
  const need = alpha * Ny;
  return { A, Ny, An, Nu, need, ratio: Nu / need, ok: Nu >= need };
}
/** 条件を満たす最小の板の幅: (b − d0) Fu ≧ α b F */
export const bMin = () => BRACE.d0 / (1 - (BRACE.alpha * BRACE.F) / BRACE.Fu);
