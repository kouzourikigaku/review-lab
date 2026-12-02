// 1本の梁の反力・せん断力・曲げモーメント・たわみ(A1-1 の図で使う)。
//
// 約束
//  - x は左端からの距離(m)。荷重は下向きを正。反力は上向きを正。
//  - 曲げモーメント M は、下側が引張になる向き(サギング)を正。端の固定モーメントは M(0)・M(L) の値で表す。
//  - せん断力 V は dM/dx = V となる向き。
//  - たわみ v は下向きを正(表示用)。曲率は y'' = M/EI(y は上向き)から求める。
//  - 支え方: simple = 左ピン・右ローラー、cantilever = 左端固定・右端自由、fixed = 両端固定。

export type Support = 'simple' | 'cantilever' | 'fixed';
export type Load = { kind: 'udl'; w: number } | { kind: 'point'; P: number; a: number };

export interface BeamResult {
  xs: number[];
  V: number[];
  M: number[];
  /** たわみ(下向きを正) */
  v: number[];
  /** 左端・右端の鉛直反力(上向きを正)。片持梁の右端は 0 */
  RA: number;
  RB: number;
}

/** 断面力を式で求める(どの支え方も、つり合いと端の条件から決まる閉じた式) */
function forces(support: Support, load: Load, L: number) {
  if (load.kind === 'udl') {
    const w = load.w;
    if (support === 'simple') {
      return { RA: (w * L) / 2, RB: (w * L) / 2, M: (x: number) => (w * x * (L - x)) / 2, V: (x: number) => w * (L / 2 - x) };
    }
    if (support === 'cantilever') {
      return { RA: w * L, RB: 0, M: (x: number) => (-w * (L - x) ** 2) / 2, V: (x: number) => w * (L - x) };
    }
    const MA = (-w * L * L) / 12;
    return { RA: (w * L) / 2, RB: (w * L) / 2, M: (x: number) => MA + (w * L * x) / 2 - (w * x * x) / 2, V: (x: number) => (w * L) / 2 - w * x };
  }
  const { P, a } = load;
  const b = L - a;
  if (support === 'simple') {
    const RA = (P * b) / L;
    return { RA, RB: P - RA, M: (x: number) => RA * x - (x > a ? P * (x - a) : 0), V: (x: number) => RA - (x > a ? P : 0) };
  }
  if (support === 'cantilever') {
    return { RA: P, RB: 0, M: (x: number) => (x < a ? -P * (a - x) : 0), V: (x: number) => (x < a ? P : 0) };
  }
  const MA = (-P * a * b * b) / (L * L);
  const RA = (P * b * b * (3 * a + b)) / L ** 3;
  return { RA, RB: P - RA, M: (x: number) => MA + RA * x - (x > a ? P * (x - a) : 0), V: (x: number) => RA - (x > a ? P : 0) };
}

/** EI は kN·m²。n は分割数 */
export function solveBeam(support: Support, load: Load, L: number, EI: number, n = 240): BeamResult {
  const f = forces(support, load, L);
  const dx = L / n;
  const xs: number[] = [];
  const V: number[] = [];
  const M: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = i * dx;
    xs.push(x);
    V.push(f.V(x));
    M.push(f.M(x));
  }
  // y'' = M/EI を左端から2回積分する(台形則)。左端は y = 0、傾き 0 で始める
  const th = [0];
  const y = [0];
  for (let i = 1; i <= n; i++) {
    th.push(th[i - 1] + ((M[i - 1] + M[i]) / 2 / EI) * dx);
    y.push(y[i - 1] + ((th[i - 1] + th[i]) / 2) * dx);
  }
  // 単純梁は左端の傾きが 0 ではないので、右端で y = 0 になるよう傾きを足す(直線を引く)
  if (support === 'simple') {
    const yL = y[n];
    for (let i = 0; i <= n; i++) y[i] -= (yL * xs[i]) / L;
  }
  return { xs, V, M, v: y.map((t) => -t), RA: f.RA, RB: f.RB };
}

/** 配列の最大値・最小値とその位置 */
export function extremes(xs: number[], ys: number[]) {
  let iMax = 0;
  let iMin = 0;
  ys.forEach((y, i) => {
    if (y > ys[iMax]) iMax = i;
    if (y < ys[iMin]) iMin = i;
  });
  return { max: ys[iMax], xMax: xs[iMax], min: ys[iMin], xMin: xs[iMin] };
}

/**
 * 2本の柱で水平力を分け合う(図4)。剛性の比 r = k1/k2(柱1 の方が硬い)、どちらの柱も耐力 Q。
 * 弾性の間は剛性の比で分け合うので、硬い柱1 が先に耐力に届く。粘りがあれば、その後の荷重は柱2 が受け持つ。
 */
export function sharePair(r: number, Q: number) {
  const s1 = r / (1 + r);
  return {
    /** 柱1 が受け持つ割合(弾性) */
    s1,
    /** 柱1 が耐力に届くときの全体の荷重 */
    Hy: Q / s1,
    /** 両方が耐力に届くときの全体の荷重(粘りがある場合) */
    Hu: 2 * Q,
  };
}

/**
 * 位置 x で切ったとき、切り口より左の部分のつり合いから断面力を求める(図1-2 の「切る位置」)。
 * 左端の反力 RA(上向き正)と固定端の曲げ MA(下側が引張で正)、x より左の荷重だけを使う。
 * 荷重の合計 F は下向き正、e は F の作用点から切り口までの距離。
 */
export function cutAt(RA: number, MA: number, load: Load, x: number) {
  const F = load.kind === 'udl' ? load.w * x : load.a < x ? load.P : 0;
  const e = load.kind === 'udl' ? x / 2 : load.a < x ? x - load.a : 0;
  return { F, e, V: RA - F, M: MA + RA * x - F * e };
}
