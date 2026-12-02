// A2-1 土木の法令・技術基準の計算(図と本文の例はここから出す)。

// ----------------------------------------------------------------------
/** 図2.1-2: 計画高水流量に応じた余裕高(河川管理施設等構造令の堤防の余裕高の表の形。原典での確認はまだ) */
export const FREEBOARD: { below: number; dh: number; label: string }[] = [
  { below: 200, dh: 0.6, label: '200 m³/s 未満' },
  { below: 500, dh: 0.8, label: '200 以上 500 m³/s 未満' },
  { below: 2000, dh: 1.0, label: '500 以上 2,000 m³/s 未満' },
  { below: 5000, dh: 1.2, label: '2,000 以上 5,000 m³/s 未満' },
  { below: 10000, dh: 1.5, label: '5,000 以上 10,000 m³/s 未満' },
  { below: Infinity, dh: 2.0, label: '10,000 m³/s 以上' },
];
export function freeboard(Q: number) {
  return FREEBOARD.find((r) => Q < r.below) ?? FREEBOARD[FREEBOARD.length - 1];
}
/** 図2.1-2 の例: 計画高水位(川底から、m)。説明用の値 */
export const HWL = 4.0;
/** 橋の桁下の高さの照査: 必要な高さと、余り(正なら満たす) */
export function clearance(Q: number, Hb: number) {
  const f = freeboard(Q);
  const need = HWL + f.dh;
  return { dh: f.dh, label: f.label, need, margin: Hb - need };
}

// ----------------------------------------------------------------------
/** 図2.1-3: 二つの文書の決まりを両方満たす(説明用の架空の値) */
export const COVER_REQ = [
  { who: '学会の示方書', v: 35, note: '環境の区分から求めた、かぶりの最小値(架空の値)' },
  { who: '発注者の設計要領', v: 50, note: '維持管理の考え方から、発注者が上乗せした値(架空の値)' },
];
export function coverCheck(c: number) {
  const gov = Math.max(...COVER_REQ.map((r) => r.v));
  return { gov, each: COVER_REQ.map((r) => ({ ...r, ok: c >= r.v })), ok: c >= gov };
}
