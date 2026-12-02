// A1-4 鋼構造学 の計算。図の値と本文の例はここから出す。
// 材料の値・係数は例の値。耐力の曲線は道路橋示方書(平成24年版まで)の許容応力度の基になった曲線の形で、安全率は掛けない。

/** ヤング係数 E(N/mm²) */
export const E = 200000;
/** 降伏点 σy(N/mm²、SM400 の例) */
export const SY = 235;
/** 引張強さ σu(N/mm²、SM400 の規格の下限) */
export const SU = 400;
/** ポアソン比 ν */
export const NU = 0.3;
/** 降伏ひずみ εy */
export const EPS_Y = SY / E;

// ---------- 塑性化 ----------

/**
 * 長方形の断面を曲げたときの、曲げモーメントと曲率の関係(完全弾塑性)。
 * mu = φ/φy(降伏し始めるときの曲率で割った値)。返す値: M/My と、弾性のまま残る芯の割合(全高に対する比)
 */
export function rectMoment(mu: number) {
  if (mu <= 1) return { m: mu, core: 1 };
  return { m: 1.5 - 0.5 / (mu * mu), core: 1 / mu };
}

/** H 形の断面(H × B × tw × tf、mm)の断面係数 Z・塑性断面係数 Zp・形状係数 f = Zp/Z(フィレットは無視) */
export function hShape(H = 400, B = 200, tw = 8, tf = 13) {
  const hw = H - 2 * tf;
  const I = (B * H ** 3 - (B - tw) * hw ** 3) / 12;
  const Z = I / (H / 2);
  const Zp = B * tf * (H - tf) + (tw * hw * hw) / 4;
  return { H, B, tw, tf, hw, I, Z, Zp, f: Zp / Z };
}

// ---------- 柱の座屈 ----------

/** 細長比 λ = L/r、オイラー座屈応力 σe、細長比パラメータ λ̄、基準耐荷力曲線の σcr(N/mm²) */
export function column(L: number, r: number, sy = SY) {
  const lam = L / r;
  const se = (Math.PI ** 2 * E) / (lam * lam);
  const lb = (lam / Math.PI) * Math.sqrt(sy / E);
  const ratio = columnCurve(lb);
  return { lam, se, lb, ratio, scr: ratio * sy };
}

/** 道路橋示方書(平成24年版まで)の柱の基準耐荷力曲線の形 σcr/σy(安全率なし) */
export function columnCurve(lb: number) {
  if (lb <= 0.2) return 1;
  if (lb <= 1) return 1.109 - 0.545 * lb;
  return 1 / (0.773 + lb * lb);
}

// ---------- 板の局部座屈 ----------

/** 座屈係数 k: 両縁支持板(箱の板・ウェブの圧縮)4.0、自由突出板(H 形のフランジの片側)0.43 */
export const K_PLATE = { both: 4.0, free: 0.43 } as const;
export type PlateKind = keyof typeof K_PLATE;

/** 幅厚比 b/t の板の、幅厚比パラメータ R・弾性座屈応力 σe・耐荷力 σcr(道路橋示方書 平成24年版までの曲線の形) */
export function plate(bt: number, kind: PlateKind, sy = SY) {
  const k = K_PLATE[kind];
  const c = Math.sqrt((12 * (1 - NU * NU)) / (Math.PI ** 2 * k));
  const R = bt * Math.sqrt(sy / E) * c;
  const se = (k * Math.PI ** 2 * E) / (12 * (1 - NU * NU)) / (bt * bt);
  // 0.5/R² は R = 0.7〜1/√2(≈ 0.707)でわずかに 1 を超える(R = 0.7 で 1.02)。図では 1 を上限にする
  const ratio = R <= 0.7 ? 1 : Math.min(1, 0.5 / (R * R));
  return { k, R, se, ratio, scr: ratio * sy, c };
}

/** R = 0.7(降伏まで座屈しない限界)になる幅厚比 */
export function plateLimit(kind: PlateKind, sy = SY) {
  return 0.7 / (Math.sqrt(sy / E) * Math.sqrt((12 * (1 - NU * NU)) / (Math.PI ** 2 * K_PLATE[kind])));
}

// ---------- 高力ボルト摩擦接合 ----------

/** 高力ボルト(F10T M22)の設計ボルト軸力(kN)とすべり係数(例の値) */
export const BOLT = { N: 205, mu: 0.4, d: 22 };

/** すべり耐力(安全率なし、kN): μ × N × 摩擦面の数 m × ボルトの本数 n */
export function slip(n: number, m = 2) {
  return BOLT.mu * BOLT.N * m * n;
}

// ---------- すみ肉溶接 ----------

/** すみ肉溶接: のど厚 a = s/√2、せん断応力 τ = P/(Σ a l)、せん断の降伏の強さ σy/√3 */
export function fillet(P: number, l: number, s = 6, nWeld = 2, sy = SY) {
  const a = s / Math.SQRT2;
  const area = nWeld * a * l;
  const tau = (P * 1000) / area;
  const ty = sy / Math.sqrt(3);
  const lNeed = (P * 1000) / (nWeld * a * ty);
  return { a, area, tau, ty, lNeed };
}

// ---------- 疲労 ----------

/** 継手の強度等級ごとの、200 万回の疲労強度 Δσf(N/mm²) */
export const FAT = { B: 155, D: 100, E: 80, G: 50 } as const;
export type FatClass = keyof typeof FAT;

/** 応力範囲 Δσ で、壊れるまでの回数(S-N の直線、傾き m = 3。打切り限界は考えない) */
export function fatigueLife(ds: number, cls: FatClass) {
  return 2e6 * (FAT[cls] / ds) ** 3;
}
