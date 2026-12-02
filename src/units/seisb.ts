// A3-3 建築の耐震設計(図と本文の例はここから出す)。剛性・重量などは説明用の例。

// ----------------------------------------------------------------------
/** 図3.3-1: 層間変形角と剛性率(rs = 層間変形角の逆数) */
export const DRIFT_LIM = 200; // 層間変形角の制限 1/200(原則)
export const fsOf = (Rs: number) => (Rs >= 0.6 ? 1 : 2 - Rs / 0.6);
export function stiffRatio(rs: number[]) {
  const mean = rs.reduce((a, c) => a + c, 0) / rs.length;
  return rs.map((r) => {
    const Rs = r / mean;
    return { rs: r, Rs, Fs: fsOf(Rs), okRs: Rs >= 0.6, okDrift: r >= DRIFT_LIM, mean };
  });
}

// ----------------------------------------------------------------------
/** 図3.3-2: 偏心率(平面 24 m × 12 m、Y 方向の地震) */
export const PLAN = {
  Lx: 24,
  Ly: 12,
  framesY: [0, 8, 16, 24], // Y 方向の架構の x 位置
  Dfy: 20, // その水平剛性(kN/mm、例の値)
  Dwall: 120, // 動かす耐震壁(Y 方向)の水平剛性
  framesX: [0, 6, 12], // X 方向の架構の y 位置
  Dfx: 40,
};
export const feOf = (Re: number) => (Re <= 0.15 ? 1 : Re < 0.3 ? 1 + (0.5 * (Re - 0.15)) / 0.15 : 1.5);
export function eccentric(xw: number) {
  const { Lx, Ly, framesY, Dfy, Dwall, framesX, Dfx } = PLAN;
  const ys = [...framesY.map((x) => ({ x, D: Dfy })), { x: xw, D: Dwall }];
  const sumD = ys.reduce((a, c) => a + c.D, 0);
  const xr = ys.reduce((a, c) => a + c.D * c.x, 0) / sumD; // 剛心
  const xg = Lx / 2; // 重心(質量が一様)
  const yr = Ly / 2;
  const e = Math.abs(xr - xg);
  const KR = ys.reduce((a, c) => a + c.D * (c.x - xr) ** 2, 0) + framesX.reduce((a, y) => a + Dfx * (y - yr) ** 2, 0);
  const re = Math.sqrt(KR / sumD); // 弾力半径
  const Re = e / re;
  return { sumD, xr, xg, e, KR, re, Re, Fe: feOf(Re), ok: Re <= 0.15 };
}

// ----------------------------------------------------------------------
/** 図3.3-3: 保有水平耐力の確かめ(1 階、C0 = 1.0 の Qud は A3-2 の例の 5 階建て RC・高さ 20 m) */
export const QUD = 35000; // kN
export const DS_RC = [
  { id: 'FA', Ds: 0.3, what: '粘りの大きい部材(梁が先に曲げで降伏する形など)' },
  { id: 'FB', Ds: 0.35, what: '粘りが比較的大きい部材' },
  { id: 'FC', Ds: 0.4, what: '粘りがやや小さい部材' },
  { id: 'FD', Ds: 0.45, what: '粘りの小さい部材(柱がせん断で壊れる形など)' },
] as const;
export function capacity(Qu: number, Ds: number, Fes: number) {
  const Qun = Ds * Fes * QUD;
  return { Qun, ratio: Qu / Qun, ok: Qu >= Qun };
}
