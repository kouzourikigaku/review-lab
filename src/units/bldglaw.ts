// A3-1 建築法令・確認申請(図と本文の例はここから出す)。規模は説明用の例。

// ----------------------------------------------------------------------
/** 図3.1-1: 構造計算の方法と、法 20 条の号・手続き(RC 造の例) */
export type Method = 'spec' | 'r1' | 'r2' | 'r3' | 'th';
export interface MethodInfo {
  id: Method;
  name: string;
  /** 主に使う号(RC 造の例) */
  go: string;
  /** 構造計算適合性判定 */
  tekihan: 'none' | 'need' | 'cond';
  /** 大臣認定 */
  nintei: boolean;
}
export const METHODS: MethodInfo[] = [
  { id: 'spec', name: '仕様規定だけ', go: '4 号(小規模)', tekihan: 'none', nintei: false },
  { id: 'r1', name: 'ルート 1(許容応力度計算)', go: '3 号', tekihan: 'none', nintei: false },
  { id: 'r2', name: 'ルート 2(許容応力度等計算)', go: '2 号', tekihan: 'cond', nintei: false },
  { id: 'r3', name: 'ルート 3(保有水平耐力計算)・限界耐力計算', go: '2 号', tekihan: 'need', nintei: false },
  { id: 'th', name: '時刻歴応答解析', go: '1 号', tekihan: 'none', nintei: true },
];

/** RC 造の高さ H(m)から、法 20 条 1 項の号の目安(階数 2 以上・延べ 200 m² 超とする) */
export function rcGo(H: number) {
  if (H > 60) return 1;
  if (H > 20) return 2;
  return 3;
}

// ----------------------------------------------------------------------
/** 図3.1-2: 既存不適格の建物への増築の規模の区分(令 137 条の 2 の要点) */
export const EXIST = { A0: 2000 }; // 既存の延べ面積(m²、例の値)
export type Joint = 'one' | 'exp';
export function expansion(Aadd: number, A0 = EXIST.A0) {
  const small = Math.min(50, A0 / 20); // 1/20 以下かつ 50 m² 以下
  const half = A0 / 2;
  const cls: 'small' | 'mid' | 'large' = Aadd <= small ? 'small' : Aadd <= half ? 'mid' : 'large';
  return { small, half, cls, ratio: Aadd / A0 };
}
