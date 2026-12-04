// B3 シリーズ(解析・FEM の照査)の図と本文の例は、ここから出す。値は説明用の例。
import { column } from './steel.ts';
import { flexure } from './rc.ts';

// ======================================================================
// B3-1 解析の目的と FEM を使う妥当性
/** 図B3.1-3: 切り出した境界の乱れが、見たい点に残る割合の目安(帯板のサン・ブナンの減衰を安全側に丸めた形) */
export const CUT = { h: 2.0 }; // 桁高(m、例の値)
export const decay = (x: number, h = CUT.h) => Math.exp((-Math.PI * x) / h);
/** 残る割合を tol 以下にする切り出しの長さ(m) */
export const cutNeed = (tol: number, h = CUT.h) => (h * Math.log(1 / tol)) / Math.PI;

// ======================================================================
// B3-2 要素・メッシュ・モデル化
/** 例題の 3 種類のメッシュ(説明用の仮の数値) */
export const MESH = { h: [100, 50, 25], u: [4.62, 4.81, 4.86], s: [180, 245, 330] };
/** 要素の寸法を半分ずつにした 3 つの結果から、収束の次数 p と、寸法 0 の外挿値を出す(リチャードソンの外挿) */
export function richardson(v: number[]) {
  const [a, b, c] = v;
  const p = Math.log2((b - a) / (c - b));
  const inf = c + (c - b) / (2 ** p - 1);
  return { p, inf, err: Math.abs(inf - c) / Math.abs(inf) };
}
/** 変位の当てはめ u(h) = u∞ − C hᵖ */
export function uFit(h: number) {
  const r = richardson(MESH.u);
  const C = (r.inf - MESH.u[2]) / MESH.h[2] ** r.p;
  return r.inf - C * h ** r.p;
}
/** 隅の応力の当てはめ σ(h) = σ25 (25/h)^q(細かくするほど増え続ける) */
export function sFit(h: number) {
  const q = Math.log2(MESH.s[2] / MESH.s[1]);
  return { q, s: MESH.s[2] * (MESH.h[2] / h) ** q };
}

/** 図B3.2-3: 合成桁(鋼桁と床版)のオフセット。床版の断面はヤング係数比 7 で鋼に換算した値 */
export const COMP = { Ag: 20000, Ig: 4.0e9, Ac: (2500 * 250) / 7, Ic: (2500 * 250 ** 3) / 12 / 7, e: 825 };
export function offset(e: number, c = COMP) {
  const share = (c.Ag * c.Ac) / (c.Ag + c.Ac);
  const I = c.Ig + c.Ic + share * e * e;
  const Ifull = c.Ig + c.Ic + share * c.e * c.e;
  return { share, I, Ifull, ratio: Ifull / I };
}

// ======================================================================
// B3-3 境界条件・接触・荷重入力
/** 図B3.3-2: 両端に回転ばね k(kN·m/rad)がある梁の等分布荷重(例題の 6 m・10 kN/m) */
export const SPR = { L: 6, w: 10, EI: 2.0e4 };
export function rotSpring(k: number, c = SPR) {
  const MF = (c.w * c.L ** 2) / 12;
  const Me = Number.isFinite(k) ? (MF * k * c.L) / (k * c.L + 2 * c.EI) : MF;
  const Mmid = (c.w * c.L ** 2) / 8 - Me;
  return { MF, Me, Mmid, fix: Me / MF };
}
/** 図B3.3-3: 温度で伸びる梁の、支点の水平ばね K(kN/m、両端)による軸力 */
export const THERM = { L: 20, EA: 2.0e6, A: 10000, alpha: 1.2e-5 }; // m・kN・mm²・1/℃
export function thermal(dT: number, K: number, c = THERM) {
  const d0 = c.alpha * dT * c.L; // m
  const N = Number.isFinite(K) ? d0 / (c.L / c.EA + 2 / K) : (c.EA * d0) / c.L;
  return { d0, N, sig: (N * 1000) / c.A };
}

// ======================================================================
// B3-4 応力・変形・反力の読み方
/** 平面応力のモールの円・主応力・ミーゼス応力(N/mm²) */
export function mohr(sx: number, sy: number, txy: number) {
  const c = (sx + sy) / 2;
  const R = Math.hypot((sx - sy) / 2, txy);
  const vm = Math.sqrt(sx * sx - sx * sy + sy * sy + 3 * txy * txy);
  const th = (0.5 * Math.atan2(2 * txy, sx - sy) * 180) / Math.PI;
  return { c, R, s1: c + R, s2: c - R, vm, th };
}
/** 図B3.4-3: 円孔のある板(一様な引張 σ0)の、孔の横の断面の応力(キルシュの解) */
export const HOLE = { a: 50, s0: 100 }; // 孔の半径(mm)・遠くの応力(N/mm²)
export const kirsch = (rho: number) => 1 + 1 / (2 * rho * rho) + 3 / (2 * rho ** 4);
/** 孔の縁から長さ e の要素で平均した応力の比 */
export function kirschAvg(e: number, a = HOLE.a) {
  const t = e / a;
  return 1 + (0.5 * (1 - 1 / (1 + t)) + 0.5 * (1 - (1 + t) ** -3)) / t;
}

// ======================================================================
// B3-5 材料と形の非線形
/** 図B3.5-2: 鉄筋コンクリートの梁の荷重-変位(3 本の直線。ひび割れ・降伏) */
export const TRI = { Pc: 30, uc: 0.75, Py: 150, uy: 9, K3: 1 }; // kN・mm
export function resist(u: number, c = TRI) {
  if (u <= c.uc) return (c.Pc / c.uc) * u;
  if (u <= c.uy) return c.Pc + ((c.Py - c.Pc) / (c.uy - c.uc)) * (u - c.uc);
  return c.Py + c.K3 * (u - c.uy);
}
export function tangent(u: number, c = TRI) {
  return u < c.uc - 1e-12 ? c.Pc / c.uc : u < c.uy - 1e-12 ? (c.Py - c.Pc) / (c.uy - c.uc) : c.K3;
}
export function uOf(P: number, c = TRI) {
  if (P <= c.Pc) return (P * c.uc) / c.Pc;
  if (P <= c.Py) return c.uc + ((P - c.Pc) * (c.uy - c.uc)) / (c.Py - c.Pc);
  return c.uy + (P - c.Py) / c.K3;
}
/** 荷重増分 dP で Pmax まで。iterate = false なら各段の初めの接線剛性で 1 回だけ進む(反復なし) */
export function incremental(dP: number, Pmax: number, iterate: boolean) {
  const pts: { P: number; u: number; R: number }[] = [{ P: 0, u: 0, R: 0 }];
  let u = 0;
  for (let P = dP; P <= Pmax + 1e-9; P += dP) {
    u = iterate ? uOf(P) : u + dP / tangent(u);
    pts.push({ P, u, R: P - resist(u) });
  }
  return pts;
}
/** 図B3.5-3: 材料係数を掛ける位置(A1-3 の断面。As 1,520、fy 345、f'c 24) */
export function factorPlace(gc: number) {
  const base = flexure(1520);
  const a = flexure(1520, 400, 600, 24 / gc);
  return { base: base.Mu, inMat: a.Mu, aMat: a.a, onCap: base.Mu / gc };
}

// ======================================================================
// B3-6 座屈解析・初期不整
/** 図B3.6-2: 細長比を変えたときの、固有値(オイラー)と設計曲線(A1-4 と同じ r = 75 mm) */
export const COL = { r: 75, sd: 120, sy: 235 };
export function colAt(lam: number) {
  const c = column(lam * COL.r, COL.r);
  return { ...c, fEig: c.se / COL.sd, fCurve: c.scr / COL.sd };
}
/** 図B3.6-3: 初期のたわみ e0 を入れた弾塑性の耐力の目安(エアトン・ペリーの式)。cr = 縁までの距離 / 断面二次半径 */
export const PERRY = { L: 6000, r: 75, cr: 1.5 };
export function perry(e0: number, p = PERRY, sy = COL.sy) {
  const se = column(p.L, p.r).se;
  const eta = (e0 / p.r) * p.cr;
  const B = sy + se * (1 + eta);
  const su = (B - Math.sqrt(B * B - 4 * sy * se)) / 2;
  return { se, eta, su };
}

// ======================================================================
// B3-7 動的・耐震解析
/** 図B3.7-2: 固有周期は √(質量/剛性) に比例。正しい入力で簡易式どおり 0.6 s とした例 */
export const PER = { T0: 0.6, h: 30 };
export const period = (mf: number, kf: number) => PER.T0 * Math.sqrt(mf / kf);
/** 図B3.7-3: 一様な片持ちの棒の、モードごとの有効質量比(せん断型は 8/((2n−1)²π²)、曲げ型は既知の値) */
export type Beam = 'shear' | 'bend';
export function effMass(kind: Beam) {
  if (kind === 'shear') return Array.from({ length: 6 }, (_, i) => 8 / ((2 * i + 1) ** 2 * Math.PI ** 2));
  return [0.613, 0.188, 0.065, 0.033, 0.02, 0.013];
}
export function periodRatio(kind: Beam) {
  if (kind === 'shear') return Array.from({ length: 6 }, (_, i) => 1 / (2 * i + 1));
  const b = [1.8751, 4.6941, 7.8548, 10.9955, 14.1372, 17.2788];
  return b.map((x) => (b[0] / x) ** 2);
}

// ======================================================================
// B3-8 地盤・水・構造の連成
/** 図B3.8-2: ウェスターガードの動水圧(例題: 水深 20 m、kh 0.2) */
export const GWAT = 9.8;
export function westergaard(H: number, kh: number, y = H) {
  const p = (7 / 8) * kh * GWAT * Math.sqrt(H * y);
  const P = (7 / 12) * kh * GWAT * H * H;
  const Ps = 0.5 * GWAT * H * H;
  return { p, P, Ps, ratio: P / Ps, ys: GWAT * y };
}
/** 図B3.8-3: 水の影響の入れ方(付加質量・荷重)。壁を剛として、慣性力 = 付加質量 × 加速度 = 動水圧の合力 */
export const DAM = { H: 20, kh: 0.2, Wst: 3000 }; // 壁の重さ(kN/m、例の値)
export function waterWays(mass: boolean, load: boolean, c = DAM) {
  const P = westergaard(c.H, c.kh).P;
  const inertia = c.kh * c.Wst;
  const total = inertia + (mass ? P : 0) + (load ? P : 0);
  return { P, inertia, total, right: inertia + P, double: mass && load, none: !mass && !load };
}

// ======================================================================
// B3-9 検証・妥当性確認・感度
/** 例題: 地盤ばねの倍率 0.5・1・2 で照査値 1.05・0.85・0.78(説明用の仮の数値)。x = log2(倍率) の 2 次式で当てはめる */
export const SENS = { k: [0.5, 1, 2], v: [1.05, 0.85, 0.78] };
export function sensFit(kf: number) {
  const [a1, c, b1] = SENS.v; // x = −1, 0, +1
  const A = (a1 + b1) / 2 - c;
  const B = (b1 - a1) / 2;
  const x = Math.log2(kf);
  return A * x * x + B * x + c;
}
/** 照査値が 1.0 になるばねの倍率(基本値より小さい側) */
export function sensLimit() {
  const [a1, c, b1] = SENS.v;
  const A = (a1 + b1) / 2 - c;
  const B = (b1 - a1) / 2;
  const x = (-B - Math.sqrt(B * B - 4 * A * (c - 1))) / (2 * A);
  return 2 ** x;
}
/** 図B3.9-3: パラメータごとの照査値の幅(低い側・高い側の値。説明用の仮の数値) */
export const TORNADO = [
  { name: '地盤ばね', lo: '0.5 倍', hi: '2 倍', vLo: 1.05, vHi: 0.78 },
  { name: 'コンクリートの強度', lo: '−15%', hi: '+15%', vLo: 0.9, vHi: 0.81 },
  { name: '支点の回転の拘束', lo: 'ピン', hi: '固定', vLo: 0.95, vHi: 0.8 },
  { name: 'メッシュ', lo: '粗い', hi: '細かい', vLo: 0.84, vHi: 0.86 },
  { name: '減衰定数', lo: '3%', hi: '7%', vLo: 0.93, vHi: 0.79 },
];
