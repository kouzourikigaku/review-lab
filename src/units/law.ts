// A1-9 法令・技術基準の体系の計算(図と本文の例はここから出す)。基準の名前・版・年は説明用の架空の例。

// ----------------------------------------------------------------------
/** 図9-2: ある技術基準の版と経過措置(年は 10 進。2017.25 = 2017 年 4 月) */
export interface Edition {
  name: string;
  /** 施行の時期 */
  from: number;
  /** 施行の後、前の版も使ってよい期間(年) */
  trans: number;
}
export const EDITIONS: Edition[] = [
  { name: '2012年版', from: 2012.25, trans: 0 },
  { name: '2017年版', from: 2017.25, trans: 1 },
  { name: '2024年版', from: 2024.25, trans: 1 },
];
export const T_MIN = 2012.25;
export const T_MAX = 2027;

/** 時期 t に使える版(先頭が、原則の版) */
export function usable(t: number): string[] {
  let i = -1;
  EDITIONS.forEach((e, j) => {
    if (e.from <= t) i = j;
  });
  if (i < 0) return [];
  const e = EDITIONS[i];
  const out = [e.name];
  if (i > 0 && t < e.from + e.trans) out.push(EDITIONS[i - 1].name);
  return out;
}

/** 10 進の年を「2017年4月」に */
export function ym(t: number) {
  const m = Math.round((t - Math.floor(t)) * 12);
  const y = Math.floor(t) + (m === 12 ? 1 : 0);
  return `${y}年${(m % 12) + 1}月`;
}

// ----------------------------------------------------------------------
/** 図9-3: 二つの基準を混ぜたときの、必要な強さの倍率(A1-2 と同じ係数の例の値) */
export const FACT = { Fs: 1.5, gD: 1.1, gL: 1.3, gm: 1.3 };
/** r = L/(D+L) のときの、必要な強さ R ÷ (D + L) */
export function need(r: number) {
  const { Fs, gD, gL, gm } = FACT;
  const load = gD * (1 - r) + gL * r; // 荷重係数を掛けた荷重 ÷ (D + L)
  return {
    asd: Fs, // 許容応力度設計法だけ
    lsd: gm * load, // 限界状態設計法だけ
    double: Fs * load, // 荷重係数を掛けた荷重を、許容応力度で照査(二重に見込む)
    short: gm, // 荷重係数を掛けない荷重を、材料係数だけで照査(足りない)
    load,
  };
}
