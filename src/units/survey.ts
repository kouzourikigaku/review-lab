// B1-3 既設の現況・調査結果の反映(図と本文の例はここから出す)。値は説明用の例。

// ----------------------------------------------------------------------
/** 図B1.3-3: コアの圧縮強度と、採用する強度 */
export const CORE = { fck: 24, f: [21.5, 23.0, 19.8] }; // 設計基準強度(N/mm²)・コアの強度(例題と同じ)
export type Rule = 'design' | 'mean' | 'meanS';
export const RULE_NAME: Record<Rule, string> = { design: '設計基準強度', mean: '平均', meanS: '平均 − 標準偏差/2' };
export function coreStats(f: number[]) {
  const n = f.length;
  const mean = f.reduce((a, b) => a + b, 0) / n;
  const ss = f.reduce((a, b) => a + (b - mean) ** 2, 0);
  const sd = Math.sqrt(ss / (n - 1)); // 不偏分散の平方根
  return { n, mean, ss, sd, meanS: mean - sd / 2, min: Math.min(...f) };
}
export function adopt(rule: Rule, f: number[], fck = CORE.fck) {
  const st = coreStats(f);
  const v = rule === 'design' ? fck : rule === 'mean' ? st.mean : st.meanS;
  return { ...st, v, unsafe: v > st.mean + 1e-9 };
}

// ----------------------------------------------------------------------
/** 図B1.3-2: 竣工図と現況の舗装の厚さの違いが、桁の死荷重の曲げに与える影響(単純桁) */
export const PAVE = { w0: 60, gp: 22.5, b: 3.0, L: 20, tDraw: 0.075 }; // 舗装以外の死荷重(kN/m)・舗装の単位体積重量(kN/m³)・受け持つ幅(m)・支間(m)・図面の厚さ(m)
export function pave(t: number, c = PAVE) {
  const wp = c.gp * t * c.b;
  const w = c.w0 + wp;
  const M = (w * c.L * c.L) / 8;
  return { wp, w, M };
}
export function paveCompare(t: number) {
  const d = pave(PAVE.tDraw);
  const m = pave(t);
  return { draw: d, now: m, ratio: m.M / d.M, dM: m.M - d.M };
}
