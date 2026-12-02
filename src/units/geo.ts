// A1-5 土質力学・基礎工学 の計算。図の値と本文の例はここから出す。
// 土の値(単位体積重量・強度定数・圧密の係数・周面摩擦など)は、どれも説明用の例の値。

import { GW } from './loads.ts';

export { GW };
const rad = (deg: number) => (deg * Math.PI) / 180;
const log10 = Math.log10;

// ---------- 有効応力 ----------

/** 地下水位より上の湿潤単位体積重量 γt、下の飽和単位体積重量 γsat(kN/m³、例の値。単元の例題と同じ) */
export const GT = 18;
export const GSAT = 19;

/**
 * 深さ z(m)の鉛直の全応力 σv・間隙水圧 u・有効応力 σ'v(kPa)。
 * zw = 地下水位の深さ(GL − zw m)。水位より上は γt、下は γsat。
 */
export function effStress(z: number, zw: number, gt = GT, gsat = GSAT) {
  const above = Math.min(z, zw);
  const below = Math.max(0, z - zw);
  const sv = gt * above + gsat * below;
  const u = GW * below;
  return { above, below, sv, u, s: sv - u };
}

// ---------- 柱状図と設計の地層 ----------

/** 柱状図の例(深さ 1 m ごとの N 値と土質)。説明用の仮の地盤 */
export const BORING: { z: number; N: number; soil: SoilKind }[] = [
  { z: 1, N: 3, soil: 'fill' },
  { z: 2, N: 4, soil: 'fill' },
  { z: 3, N: 8, soil: 'sand' },
  { z: 4, N: 11, soil: 'sand' },
  { z: 5, N: 13, soil: 'sand' },
  { z: 6, N: 5, soil: 'sand' },
  { z: 7, N: 14, soil: 'sand' },
  { z: 8, N: 15, soil: 'sand' },
  { z: 9, N: 2, soil: 'clay' },
  { z: 10, N: 3, soil: 'clay' },
  { z: 11, N: 2, soil: 'clay' },
  { z: 12, N: 3, soil: 'clay' },
  { z: 13, N: 32, soil: 'gravel' },
  { z: 14, N: 50, soil: 'gravel' },
];
export type SoilKind = 'fill' | 'sand' | 'clay' | 'gravel';
export const SOIL_NAME: Record<SoilKind, string> = { fill: '埋土', sand: '砂', clay: '粘土', gravel: '砂礫' };
/** 柱状図の、砂と粘土の境界の深さ(m) */
export const SAND_CLAY = 8.5;
/** 変形係数の目安 E0 = 2800 N(kN/m²)の係数 */
export const E0_PER_N = 2800;

/** 深さ top〜bottom(m)の間にある N 値の平均 */
export function meanN(top: number, bottom: number) {
  const pts = BORING.filter((b) => b.z > top && b.z < bottom);
  const sum = pts.reduce((a, b) => a + b.N, 0);
  return { pts, sum, mean: pts.length ? sum / pts.length : 0 };
}

// ---------- 支持力(帯状の基礎) ----------

/** 支持力係数(プラントル・ライスナーの Nc・Nq と、ヴェシックの Nγ) */
export function bearingFactors(phiDeg: number) {
  if (phiDeg === 0) return { Nq: 1, Nc: Math.PI + 2, Ng: 0 };
  const t = Math.tan(rad(phiDeg));
  const Nq = Math.exp(Math.PI * t) * Math.tan(rad(45 + phiDeg / 2)) ** 2;
  return { Nq, Nc: (Nq - 1) / t, Ng: 2 * (Nq + 1) * t };
}

export interface Ground {
  name: string;
  phi: number;
  c: number;
  g: number;
}
/** 支持力の図の地盤(例の値) */
export const SAND: Ground = { name: '砂', phi: 30, c: 0, g: 18 };
export const CLAY: Ground = { name: '粘土', phi: 0, c: 40, g: 17 };

/**
 * 帯状の基礎(奥行き方向に長い)の極限支持力(テルツァギの形、形の係数・傾きの係数などは省く)。
 * B = 基礎の幅(m)、Df = 根入れの深さ(m)。地下水は深いとする。
 * qu(kPa)、Qu = qu × B(奥行き 1 m あたり、kN/m)
 */
export function bearing(gr: Ground, B: number, Df = 1) {
  const f = bearingFactors(gr.phi);
  const q = gr.g * Df;
  const tc = gr.c * f.Nc;
  const tq = q * f.Nq;
  const tg = 0.5 * gr.g * B * f.Ng;
  const qu = tc + tq + tg;
  return { ...f, q, tc, tq, tg, qu, Qu: qu * B };
}

/**
 * 支持力の図に描くすべり面(プラントルの形)。基礎の右の端を原点、下向きを負とした m の点列(右半分)。
 * 基礎の下のくさび(水平と 45° + φ/2)→ 対数らせん → 受働のくさび(45° − φ/2)。
 */
export function slipSurface(phiDeg: number, B: number) {
  const b = B / 2;
  const al = rad(45 + phiDeg / 2);
  const t = Math.tan(rad(phiDeg));
  const r0 = b / Math.cos(al);
  const th0 = Math.PI + al;
  const pts: [number, number][] = [[-b, -b * Math.tan(al)]];
  for (let i = 0; i <= 24; i++) {
    const th = th0 + (Math.PI / 2) * (i / 24);
    const r = r0 * Math.exp((th - th0) * t);
    pts.push([r * Math.cos(th), r * Math.sin(th)]);
  }
  const [dx, dy] = pts[pts.length - 1];
  pts.push([dx - dy / Math.tan(rad(45 - phiDeg / 2)), 0]);
  return pts;
}

// ---------- 圧密沈下 ----------

/** 圧密の図の粘土層(例の値)。H = 層厚(m)、e0 = 初めの間隙比、Cc・Cs = 圧縮指数・膨潤指数、p0 = 層の中央の有効応力(kPa) */
export const CONSOL = { H: 4, e0: 1.2, Cc: 0.5, Cs: 0.05, p0: 50 };

/**
 * 一次元の圧密沈下量(m)。pc = 圧密降伏応力(kPa)、dp = 増える応力(kPa)。
 * pc までは Cs、pc を超えた分は Cc で縮む。
 */
export function consolidation(dp: number, pc: number, c = CONSOL) {
  const p1 = c.p0 + dp;
  const k = c.H / (1 + c.e0);
  const pa = Math.min(p1, Math.max(pc, c.p0));
  const de1 = c.Cs * log10(pa / c.p0);
  const de2 = p1 > pc ? c.Cc * log10(p1 / Math.max(pc, c.p0)) : 0;
  return { p1, k, de1, de2, de: de1 + de2, S: k * (de1 + de2) };
}

/** 圧密の図の e–log p の線(p に対する間隙比) */
export function voidRatio(p: number, pc: number, c = CONSOL) {
  if (p <= pc) return c.e0 - c.Cs * log10(p / c.p0);
  return c.e0 - c.Cs * log10(pc / c.p0) - c.Cc * log10(p / pc);
}

// ---------- 斜面(無限長斜面) ----------

/** 斜面の土(例の値): φ = 35°、c = 0、γsat = 19 */
export const SLOPE = { phi: 35, gsat: 19 };

/**
 * 無限に長い一様な斜面の、斜面に平行なすべりの安全率(粘着力なし)。
 * wet = 地表まで飽和し、斜面に平行に水が流れる。
 */
export function infiniteSlope(betaDeg: number, wet: boolean, s = SLOPE) {
  const tb = Math.tan(rad(betaDeg));
  const tp = Math.tan(rad(s.phi));
  const gsub = s.gsat - GW;
  const k = wet ? gsub / s.gsat : 1;
  return { tb, tp, gsub, k, Fs: (k * tp) / tb };
}

// ---------- 液状化 ----------

/** 液状化の図の地盤(例の値): 地下水位 GL−1.5 m、ゆるい砂 GL−1.5〜−8 m、締まった砂 −8〜−12 m */
export const LIQ = { zw: 1.5, z1: 8, z2: 12, crrLoose: 0.15, crrDense: 0.4 };

/** 深さ z の応力の低減係数 rd(リャオとホイットマンの近似、9.15 m まで / その先) */
export function rd(z: number) {
  return z <= 9.15 ? 1 - 0.00765 * z : 1.174 - 0.0267 * z;
}

/** 深さ z で、地表の最大加速度 amax(g 単位)の地震が起こすせん断応力比 CSR(シードとイドリスの簡易法の形) */
export function csr(z: number, amax: number) {
  const e = effStress(z, LIQ.zw);
  const r = rd(z);
  return { ...e, rd: r, CSR: 0.65 * amax * (e.sv / e.s) * r };
}

/** 深さ z の液状化に抵抗する強さ CRR(例の値) */
export const crr = (z: number) => (z <= LIQ.z1 ? LIQ.crrLoose : LIQ.crrDense);

// ---------- 杭 ----------

/** 杭の図の地盤(上から、層の下端の深さ m・周面摩擦 f kPa・先端の支持 qd kPa。どれも例の値) */
export const PILE_LAYERS = [
  { name: '軟らかい粘土', bottom: 10, f: 20, qd: 300 },
  { name: '砂', bottom: 14, f: 50, qd: 3000 },
  { name: '砂礫(支持層)', bottom: 24, f: 100, qd: 7500 },
];
/** 杭の直径 D(m) */
export const PILE_D = 0.8;

/** 長さ Lp(m)の杭の極限支持力 Ru = qd A + U Σ f l(kN) */
export function pileCapacity(Lp: number, D = PILE_D) {
  const A = (Math.PI * D * D) / 4;
  const U = Math.PI * D;
  let top = 0;
  const parts: { name: string; l: number; f: number }[] = [];
  for (const ly of PILE_LAYERS) {
    const l = Math.max(0, Math.min(Lp, ly.bottom) - top);
    if (l > 0) parts.push({ name: ly.name, l, f: ly.f });
    top = ly.bottom;
  }
  const tipLayer = PILE_LAYERS.find((ly) => Lp <= ly.bottom) ?? PILE_LAYERS[PILE_LAYERS.length - 1];
  const fl = parts.reduce((a, p) => a + p.f * p.l, 0);
  const Rf = U * fl;
  const Rp = tipLayer.qd * A;
  return { A, U, parts, tipLayer, fl, Rf, Rp, Ru: Rf + Rp };
}
