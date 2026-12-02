// A3-5 既存建築物の耐震診断・改修(図と本文の例はここから出す)。RC 造の二次診断の考え方を簡単にした例。

export const IS0 = 0.6; // 構造耐震判定指標(二次・三次診断の例)
export const CTUSD_MIN = 0.3; // CTU·SD の目安
export const SDT = { SD: 0.9, T: 0.95 }; // 形状指標・経年指標(例の値)

/**
 * 構造耐震指標 Is = E0 SD T。E0 = (n + 1)/(n + i) × C × F(強度と靱性を 1 つの組で代表させた簡単な形)。
 * C は強度指標、F は靱性指標、n は階数、i は調べる階。
 */
export function isIndex(C: number, F: number, n = 1, i = 1, SD = SDT.SD, T = SDT.T) {
  const phi = (n + 1) / (n + i);
  const E0 = phi * C * F;
  const Is = E0 * SD * T;
  const ctusd = C * SD;
  return { phi, E0, Is, ctusd, okIs: Is >= IS0, okC: ctusd >= CTUSD_MIN, ok: Is >= IS0 && ctusd >= CTUSD_MIN };
}
/** Is = Is0 になる C(図3.5-1 の曲線) */
export const cForIs0 = (F: number, SD = SDT.SD, T = SDT.T) => IS0 / (F * SD * T);

/** 図3.5-1 の靱性指標の選択肢(RC 造の柱の例) */
export const F_OPTS = [
  { id: 'shear', F: 1.0, what: 'せん断で壊れる柱' },
  { id: 'mid', F: 2.0, what: '曲げで壊れるが、粘りがやや小さい柱' },
  { id: 'flex', F: 3.0, what: '曲げで壊れ、粘りの大きい柱' },
] as const;

// ----------------------------------------------------------------------
/** 図3.5-2: 4 階建ての各階の Is と、耐震壁の増設(1 枚で C が 0.1 増える例) */
export const BLD = { n: 4, C: [0.4, 0.6, 0.85, 1.1], F: 1.0, dC: 0.1 };
export function storyIs(walls: number[]) {
  return BLD.C.map((c0, k) => {
    const C = c0 + BLD.dC * walls[k];
    return { i: k + 1, C, ...isIndex(C, BLD.F, BLD.n, k + 1) };
  });
}
/** 全部の階で Is ≧ Is0 にするのに要る、各階の最小の壁の枚数 */
export function wallsNeeded() {
  return BLD.C.map((c0, k) => {
    let w = 0;
    while (isIndex(c0 + BLD.dC * w, BLD.F, BLD.n, k + 1).Is < IS0 - 1e-12) w++;
    return w;
  });
}
