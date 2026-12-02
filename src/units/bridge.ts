// A2-5 橋梁・下部構造の計算(図と本文の例はここから出す)。寸法・荷重は説明用の例。

// ----------------------------------------------------------------------
/** 図2.5-1: 床版から地盤へ(単純桁が橋脚の両側に載る) */
export const PATH = {
  w: 50, // 桁 1 本あたりの死荷重(kN/m)
  n: 5, // 桁の本数
  Wpier: 2000, // 橋脚の重量(kN)
  Wfoot: 3000, // フーチングとその上の土の重量(kN)
  Bf: 8, // フーチングの幅(正方形、m)
};
export function loadPath(L: number) {
  const { w, n, Wpier, Wfoot, Bf } = PATH;
  const R = (w * L) / 2; // 支承 1 つの反力
  const span = n * R; // 1 つの径間から橋脚へ
  const top = 2 * span; // 橋脚の頭(両側の径間)
  const base = top + Wpier + Wfoot;
  const q = base / (Bf * Bf);
  return { R, span, top, base, q };
}

// ----------------------------------------------------------------------
/** 図2.5-2: 支承の条件と、地震の水平力の配分(3 径間の連続桁、支点 4 つ) */
export type Bear = 'fix' | 'mov' | 'rub';
export const SUPPORTS = [
  { name: 'A1', kp: 1e6 }, // 橋台(とても硬い)
  { name: 'P1', kp: 60000 },
  { name: 'P2', kp: 30000 },
  { name: 'A2', kp: 1e6 },
];
export const KB = 20000; // ゴムの支承の水平のばね(kN/m)
export const HSUP = { W: 12000, kh: 0.2 }; // 上部構造の重量と水平震度
export function distribute(b: Bear[]) {
  const k = SUPPORTS.map((s, i) => (b[i] === 'fix' ? s.kp : b[i] === 'rub' ? 1 / (1 / s.kp + 1 / KB) : 0));
  const sum = k.reduce((a, c) => a + c, 0);
  const H = HSUP.kh * HSUP.W;
  const Hi = k.map((ki) => (sum > 0 ? (H * ki) / sum : 0));
  const disp = sum > 0 ? (H / sum) * 1000 : Infinity; // 上部構造の水平の変位(mm)
  return { k, sum, H, Hi, disp };
}

// ----------------------------------------------------------------------
/** 図2.5-3: 杭基礎の杭頭の軸力(3 列 × 3 本、列の間隔 2.5 m) */
export const PILE = { xs: [-2.5, 0, 2.5], perRow: 3, Ra: 2500, Rt: 800 }; // 押込み・引抜きの許容の値(kN、例の値)
export function pileForces(V: number, e: number) {
  const n = PILE.xs.length * PILE.perRow;
  const M = V * e;
  const sx2 = PILE.perRow * PILE.xs.reduce((a, x) => a + x * x, 0);
  const P = PILE.xs.map((x) => V / n + (M * x) / sx2);
  return { n, M, sx2, P, ok: P.every((p) => p <= PILE.Ra && p >= -PILE.Rt) };
}

// ----------------------------------------------------------------------
/** 図2.5-4: 桁かかり長(道路橋示方書 V の形。原典での確認はまだ) */
export const SEAT = { have: 1.0 }; // 図面の桁かかり長(m、例の値)
export const seatNeed = (l: number) => 0.7 + 0.005 * l;
