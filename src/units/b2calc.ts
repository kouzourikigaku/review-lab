// B2 シリーズ(計算書の照査)の図と本文の例は、ここから出す。値は説明用の例。

// ======================================================================
// B2-1 設計条件・荷重・材料定数の照査
/** 図B2.1-1: 壁の土圧と水圧(例題: 深さ 4 m、K0 0.5、飽和 19、水 9.8)。hw = 地表から地下水面までの深さ */
export const WALL = { H: 4, K0: 0.5, gt: 18, gsat: 19, gw: 9.8 };
export function wallP(hw: number, c = WALL) {
  const below = c.H - hw;
  const gsub = c.gsat - c.gw;
  const soilOk = c.K0 * (c.gt * hw + gsub * below);
  const water = c.gw * below;
  const soilNg = c.K0 * (c.gt * hw + c.gsat * below);
  const ok = soilOk + water;
  const ng = soilNg + water;
  return { below, gsub, soilOk, soilNg, water, ok, ng, ratio: ng / ok };
}

/** 図B2.1-2: 地中の水槽の浮き上がりと地盤の反力。照査ごとに支配的な水位が違う(幅 1 m あたり) */
export const BOX = { B: 6, D: 5, W: 330, Wc: 196, gw: 9.8, FsReq: 1.2, qa: 80, HWL: 0.3, LWL: 4.5 };
export function boxCheck(hw: number, c = BOX) {
  const hs = Math.max(0, c.D - hw);
  const U = c.gw * c.B * hs;
  const Fs = U > 0 ? c.W / U : Infinity;
  const q = (c.W + c.Wc - U) / c.B;
  return { hs, U, Fs, upOk: Fs >= c.FsReq - 1e-9, q, qOk: q <= c.qa + 1e-9 };
}

// ======================================================================
// B2-2 手計算・概算による確認
/** 図B2.2-2: 支間 20 m・40 kN/m の中間の径間の中央の曲げを、上限・下限で挟む */
export const SPAN = { L: 20, w: 40, Mcalc: 1250 };
export function bounds(c = SPAN) {
  return { upper: (c.w * c.L ** 2) / 8, lower: (c.w * c.L ** 2) / 24 };
}
/** 等しい 3 径間の連続桁(三連モーメントの式)。w1・w2・w3 は径間ごとの等分布荷重。支点の曲げは負(上側が引張) */
export function threeSpan(w1: number, w2: number, w3: number, L = SPAN.L) {
  const a = (-(w1 + w2) * L * L) / 4;
  const b = (-(w2 + w3) * L * L) / 4;
  // 4MB + MC = a、MB + 4MC = b
  const MB = (4 * a - b) / 15;
  const MC = (4 * b - a) / 15;
  const mid = (w2 * L * L) / 8 + (MB + MC) / 2;
  return { MB, MC, mid };
}
export type Pattern = 'mid' | 'all';
export function pattern(p: Pattern, c = SPAN) {
  return p === 'mid' ? threeSpan(0, c.w, 0, c.L) : threeSpan(c.w, c.w, c.w, c.L);
}

/** 図B2.2-1: 負担面積で柱の軸力を概算する(3 × 2 スパン、4 層) */
export const GRID = { Lx: 6, Ly: 5, nx: 3, ny: 2, q: 12, n: 4 };
export type ColType = 'corner' | 'edgeX' | 'edgeY' | 'inner';
export const COL_NAME: Record<ColType, string> = { corner: '隅の柱', edgeX: '長辺の側の柱', edgeY: '短辺の側の柱', inner: '内側の柱' };
/** 計算書の値(架空の例。短辺の側の柱だけ、荷重の経路の誤りで半分になっている) */
export const COL_CALC: Record<ColType, number> = { corner: 395, edgeX: 742, edgeY: 360, inner: 1520 };
export function colType(i: number, j: number, g = GRID): ColType {
  const ex = i === 0 || i === g.nx;
  const ey = j === 0 || j === g.ny;
  return ex && ey ? 'corner' : ey ? 'edgeX' : ex ? 'edgeY' : 'inner';
}
export function trib(i: number, j: number, g = GRID) {
  const ax = i === 0 || i === g.nx ? g.Lx / 2 : g.Lx;
  const ay = j === 0 || j === g.ny ? g.Ly / 2 : g.Ly;
  const A = ax * ay;
  const N = g.q * A * g.n;
  const t = colType(i, j, g);
  return { ax, ay, A, N, type: t, calc: COL_CALC[t], ratio: COL_CALC[t] / N };
}

// ======================================================================
// B2-3 電算の計算書・出力の照査
/** 図B2.3-7: 入力した荷重の一覧と、出力の反力(例題: 4,000 kN と 3,640 kN) */
export const LOAD_ITEMS = [
  { name: '自重(主桁)', v: 2400 },
  { name: '自重(床版・舗装)', v: 800 },
  { name: '積載(区画 1)', v: 440 },
  { name: '積載(区画 2)', v: 360 },
];
export const REACTIONS = [1010, 1620, 1010];
export function balance(on: boolean[]) {
  const load = LOAD_ITEMS.reduce((a, x, i) => a + (on[i] ? x.v : 0), 0);
  const react = REACTIONS.reduce((a, b) => a + b, 0);
  return { load, react, diff: load - react, ratio: react / load };
}

/** 図B2.3-8: 一端固定・他端ピンの梁と、支点の条件を誤った単純梁(等分布荷重) */
export const PC = { L: 10, w: 20, EI: 2.0e5 }; // m・kN/m・kN·m²
export type Support = 'fixpin' | 'pinpin';
export function beamAt(x: number, s: Support, c = PC) {
  const { L, w, EI } = c;
  if (s === 'fixpin') {
    const M = (-w * L * L) / 8 + ((5 * w * L) / 8) * x - (w * x * x) / 2;
    const v = (w * x * x * (3 * L * L - 5 * L * x + 2 * x * x)) / (48 * EI);
    return { M, v };
  }
  const M = (w * x * (L - x)) / 2;
  const v = (w * x * (L ** 3 - 2 * L * x * x + x ** 3)) / (24 * EI);
  return { M, v };
}
export function beamMax(s: Support, c = PC) {
  let vmax = 0;
  let xv = 0;
  for (let i = 0; i <= 2000; i++) {
    const x = (c.L * i) / 2000;
    const v = beamAt(x, s, c).v;
    if (v > vmax) {
      vmax = v;
      xv = x;
    }
  }
  if (s === 'fixpin') return { Mneg: (-c.w * c.L ** 2) / 8, Mpos: (9 * c.w * c.L ** 2) / 128, xMpos: (5 * c.L) / 8, x0: c.L / 4, vmax, xv };
  return { Mneg: 0, Mpos: (c.w * c.L ** 2) / 8, xMpos: c.L / 2, x0: 0, vmax, xv };
}

// ======================================================================
// B2-4 照査式・判定基準・照査漏れの確認
/** 図B2.4-1: 照査マトリクス(部材ごとの壊れ方と、計算書の状態の例) */
export type Cov = 'done' | 'part' | 'miss' | 'na';
export interface ModeRow {
  mode: string;
  check: string;
  st: Cov;
}
export type Member = 'col' | 'wall';
export const MATRIX: Record<Member, ModeRow[]> = {
  col: [
    { mode: '全体座屈(強軸・弱軸)', check: '軸力と曲げの組合せ', st: 'done' },
    { mode: '局部座屈', check: '幅厚比', st: 'done' },
    { mode: '横ねじれ座屈', check: '曲げの許容値(固定点の間隔)', st: 'miss' },
    { mode: 'せん断', check: 'ウェブのせん断', st: 'done' },
    { mode: '柱脚・接合部', check: 'ボルト・溶接・ベースプレート', st: 'part' },
    { mode: '疲労', check: '繰り返しの荷重がある場合', st: 'na' },
    { mode: '使用性', check: '水平変位・振動', st: 'miss' },
  ],
  wall: [
    { mode: '曲げ(たて壁・底版)', check: '断面の曲げ耐力・応力度', st: 'done' },
    { mode: 'せん断', check: '付け根の断面のせん断', st: 'done' },
    { mode: '転倒', check: '合力の作用位置', st: 'done' },
    { mode: '滑動', check: '滑動の安全率', st: 'done' },
    { mode: '支持力', check: '底面の地盤の反力', st: 'part' },
    { mode: '沈下・全体の安定', check: '円弧すべり(軟らかい地盤)', st: 'miss' },
    { mode: '使用性・耐久性', check: 'ひび割れ幅・かぶり', st: 'miss' },
  ],
};
export function covCount(sts: Cov[]) {
  const c = { done: 0, part: 0, miss: 0, na: 0 };
  for (const s of sts) c[s]++;
  return { ...c, n: sts.length };
}

/** 図B2.4-2: H 形鋼 H-400×200×8×13 の横ねじれ座屈(弾性)と降伏モーメント */
export const HB = { h: 400, b: 200, tw: 8, tf: 13, E: 2.0e5, G: 7.7e4, sy: 235, Md: 200 };
export function hProps(c = HB) {
  const hw = c.h - 2 * c.tf;
  const Ix = (c.b * c.h ** 3 - (c.b - c.tw) * hw ** 3) / 12;
  const Zx = Ix / (c.h / 2);
  const Iy = (2 * c.tf * c.b ** 3) / 12 + (hw * c.tw ** 3) / 12;
  const J = (2 * c.b * c.tf ** 3) / 3 + (hw * c.tw ** 3) / 3;
  const h0 = c.h - c.tf;
  const Iw = (((c.tf * c.b ** 3) / 12) * h0 * h0) / 2;
  const My = (c.sy * Zx) / 1e6; // kN·m
  return { Ix, Zx, Iy, J, Iw, h0, My };
}
/** 弾性の横ねじれ座屈モーメント(kN·m)。Lb は固定点の間隔(m)。両端単純支持・等曲げ */
export function mcr(Lb: number, c = HB) {
  const p = hProps(c);
  const L = Lb * 1000;
  const a = c.E * p.Iy * c.G * p.J;
  const b = ((Math.PI * c.E) / L) ** 2 * p.Iy * p.Iw;
  return ((Math.PI / L) * Math.sqrt(a + b)) / 1e6;
}
export function ltb(Lb: number, c = HB) {
  const My = hProps(c).My;
  const Mcr = mcr(Lb, c);
  const Mu = Math.min(My, Mcr);
  return { My, Mcr, Mu, over: My / Mu, okNo: c.Md <= My, okLtb: c.Md <= Mu };
}

// ======================================================================
// B2-5 図面・計算書・数量の整合確認
/** 異形棒鋼の公称断面積(mm²)と単位質量(kg/m) */
export const REBAR = {
  D19: { a: 286.5, m: 2.25 },
  D22: { a: 387.1, m: 3.04 },
  D25: { a: 506.7, m: 3.98 },
} as const;
export type BarName = keyof typeof REBAR;
/** 壁 1 m あたりの鉄筋量(mm²/m) */
export const asPerM = (bar: BarName, s: number) => (REBAR[bar].a * 1000) / s;
/** 計算書の配筋・必要な鉄筋量(例題の D22@150。必要量は例の値) */
export const CALC = { bar: 'D22' as BarName, s: 150, Areq: 2200 };
/** 図B2.5-2: 壁の主鉄筋の数量(長さ 12 m、1 本の長さ 4.9 m は例の値) */
export const QWALL = { L: 12, len: 4.9, sheet: 909 };
export function rebarQty(bar: BarName, s: number, q = QWALL) {
  const n = Math.floor((q.L * 1000) / s + 1e-9) + 1;
  const mass = n * q.len * REBAR[bar].m;
  return { n, mass };
}
