// A2-2 土木構造物の耐震設計の計算(図と本文の例はここから出す)。
// 道路橋示方書 V 耐震設計編(平成 24 年版)の考え方の形。平成 29 年版からは部分係数の形に変わっている。値は説明用の例。

// ----------------------------------------------------------------------
/** 図2.2-2: 震度法(橋脚の基部の水平力と曲げ) */
export const PIER = {
  W: 5000, // 上部構造の重量(kN)
  hg: 8, // 上部構造の慣性力の作用位置(基部から、m)
  B: 2.2, // 柱の幅(正方形、m)
  hp: 7, // 柱の高さ(m)
  gc: 24.5, // 鉄筋コンクリートの単位体積重量(kN/m³)
};
export const Wp = PIER.B * PIER.B * PIER.hp * PIER.gc; // 柱の重量 ≈ 830 kN
export function seismicStatic(kh: number) {
  const Hs = kh * PIER.W;
  const Hp = kh * Wp;
  const Ms = Hs * PIER.hg;
  const Mp = Hp * (PIER.hp / 2);
  return { Hs, Hp, H: Hs + Hp, Ms, Mp, M: Ms + Mp };
}

// ----------------------------------------------------------------------
/** 図2.2-3: 地震時保有水平耐力法(エネルギー一定則で、塑性化を許す照査) */
export const CAP = {
  Pa: 2000, // 保有水平耐力(kN)
  dy: 40, // 降伏変位(mm)
  du: 200, // 終局変位(mm)
  alpha: 1.5, // 許容塑性率の安全係数(例の値)
  cP: 0.5, // 柱の重量のうち、慣性力に含める割合(曲げで壊れる場合)
  cR: 0.6, // 残留変位の補正係数
  h: 8, // 残留変位の許容値を決める高さ(m)
};
export const Weq = PIER.W + CAP.cP * Wp;
export const mua = 1 + (CAP.du - CAP.dy) / (CAP.alpha * CAP.dy);
export const dRa = (CAP.h * 1000) / 100; // 橋脚の高さの 1/100(mm)
export function capacity(khc: number) {
  const khe = khc / Math.sqrt(2 * mua - 1);
  const Fe = khc * Weq; // 弾性のままなら受ける力
  const ratio = Fe / CAP.Pa;
  const elastic = ratio <= 1;
  // エネルギー一定則: 弾性の三角形の面積 = 弾塑性の台形の面積 → μ = (ratio² + 1)/2
  const muR = elastic ? ratio : (ratio * ratio + 1) / 2;
  const dmax = muR * CAP.dy;
  const de = ratio * CAP.dy; // 弾性のままの変位
  const dR = elastic ? 0 : CAP.cR * (muR - 1) * CAP.dy;
  return { khe, Fe, ratio, elastic, muR, dmax, de, dR, okP: khe * Weq <= CAP.Pa + 1e-9, okD: dR <= dRa + 1e-9, okMu: muR <= mua + 1e-9 };
}

// ----------------------------------------------------------------------
/** 図2.2-4: 耐震設計上の地盤種別(特性値 TG) */
export interface Layer {
  name: string;
  soil: 'sand' | 'clay';
  N: number;
  H: number;
}
export const vs = (soil: 'sand' | 'clay', N: number) => (soil === 'clay' ? 100 : 80) * Math.cbrt(N);
export function siteClass(layers: Layer[]) {
  const rows = layers.filter((l) => l.H > 0).map((l) => ({ ...l, Vs: vs(l.soil, l.N), t: l.H / vs(l.soil, l.N) }));
  const TG = 4 * rows.reduce((a, r) => a + r.t, 0);
  const cls = TG < 0.2 ? 'I種' : TG < 0.6 ? 'II種' : 'III種';
  return { rows, TG, cls };
}
export const soilColumn = (Hc: number): Layer[] => [
  { name: '砂', soil: 'sand', N: 10, H: 3 },
  { name: '粘土', soil: 'clay', N: 2, H: Hc },
  { name: '砂礫', soil: 'sand', N: 30, H: 4 },
];
