// 成果品の棚: 書類の一覧と、場面が指す所(書類 × ページ × 行)。場面と棚の両方から使う。
import { pageNos } from "./core.tsx";
import type { Book, Target } from "./core.tsx";
import { T4, T5, T14 } from "../calc.ts";
import { calcBook } from "./calcBook.tsx";
import { drawings2, drawingsAdd } from "./drawings.tsx";
import { planBook } from "./plan.tsx";
import { femBook, quakeBook, soilBook } from "./reports.tsx";
import { specBook } from "./spec.tsx";

/** 書類の一覧(出た順) */
export const BOOKS: Book[] = [
  soilBook(),
  calcBook(1),
  calcBook(2),
  drawings2(),
  specBook(),
  femBook(1),
  femBook(2),
  drawingsAdd(),
  quakeBook(),
  planBook(1),
  planBook(2),
  planBook(3),
  calcBook(3),
];
export const bookById: Record<string, Book> = Object.fromEntries(BOOKS.map((b) => [b.id, b]));

/** 指す所のページの番号(計算書・仕様書は p.N の N、図面は図番) */
export function pageNo(t: Target): string {
  const b = bookById[t.doc];
  const i = b.pages.findIndex((p) => p.key === t.page);
  if (i < 0) throw new Error(`no page ${t.doc}/${t.page}`);
  return b.kind === "dwg" ? b.pages[i].key : pageNos(b)[i];
}

/** 場面が指す所(名前で使う。棚では、ページごとに「このページを使う場面」として出す) */
export const LOOK = {
  // 場面 2: 目次から、先に開く所を決める
  t2Toc: { doc: "calc1", page: "toc" },
  t2Cond: { doc: "calc1", page: "1.3", ln: "gwl" },
  t2Load: { doc: "calc1", page: "2.1", ln: "c1-sum" },
  t2Moment: { doc: "calc1", page: "4.1" },
  t2Summary: { doc: "calc1", page: "5.5" },
  // 場面 3: 頂版の荷重
  t3Load: { doc: "calc1", page: "2.1", ln: "c1-sum" },
  t3Cond: { doc: "calc1", page: "1.3", ln: "live" },
  t3React: { doc: "calc1", page: "2.3", ln: "c1-total" },
  // 場面 4: 左右で違う曲げ
  t4Moment: { doc: "calc1", page: "4.1", ln: "BL" },
  t4Input: { doc: "calc1", page: "3.2", ln: "m2" },
  t4Summary: { doc: "calc1", page: "5.5", ln: T4.recvNg.map((i) => `r${i}`).join("+") },
  // 場面 5: 全部 OK の照査
  t5Summary: { doc: "calc2", page: "5.5", ln: `r${T5.w.tau.i}` },
  t5Allow: { doc: "calc2", page: "1.4", ln: "ta" },
  // 場面 6: 配筋図の間隔
  t6Calc: { doc: "calc2", page: "6.1", ln: "bot" },
  t6Dwg: { doc: "dwg2", page: "S-11", ln: "botIn" },
  t6Spec: { doc: "spec", page: "3", ln: "space" },
  // 場面 1: 設計条件の地下水位
  t1Gwl: { doc: "soil", page: "付1", ln: "gwl" },
  // 場面 7: 底版を止めた FEM
  t7Bc: { doc: "fem1", page: "2.4", ln: "bc" },
  t7Bot: { doc: "fem1", page: "4.3", ln: "end+mid" },
  t7Prop: { doc: "fem1", page: "5.1", ln: "mid+prop" },
  t7Soil: { doc: "soil", page: "3.2", ln: "n+e0" },
  // 場面 8: 開口の隅
  t8Size: { doc: "fem2", page: "2.2", ln: "size" },
  t8Peak: { doc: "fem2", page: "5.1", ln: "peak+judge" },
  t8Dwg: { doc: "dwg12", page: "S-12", ln: "open+none" },
  // 場面 9: 地震の柱状図
  t9Strata: { doc: "quake", page: "2.1", ln: "strata+why" },
  t9Soil: { doc: "soil", page: "2", ln: "base1+base2" },
  // 場面 10: 土留めと側壁の離れ
  t10Gap: { doc: "plan1", page: "3.1", ln: "gap+width" },
  t10Step: { doc: "plan1", page: "4", ln: "s5" },
  // 場面 11: 切梁
  t11Eig: { doc: "plan2", page: "5.2", ln: "eig+judge" },
  t11Old: { doc: "plan1", page: "5.2", ln: "check" },
  // 場面 12: 排水を止める時期
  t12Stop: { doc: "plan2", page: "6.2", ln: "stop+fs" },
  t12Calc: { doc: "calc2", page: "7.1", ln: "scope+fs" },
  // 場面 13: 水位が高かった
  t13Gwl: { doc: "calc2", page: "1.3", ln: "gwl" },
  t13Stop: { doc: "plan3", page: "6.2", ln: "stop" },
  // 場面 14: 変更の計算書
  t14Chg: { doc: "calc3", page: "chg", ln: "c1+c2+c3+c4" },
  t14Case: { doc: "calc3", page: "1.5", ln: "one+drop" },
  t14Load: { doc: "calc3", page: "2.1", ln: "c1-sum" },
  t14Sum: { doc: "calc3", page: "5.5", ln: `r${T14.iMid}` },
  t14Fs: { doc: "calc3", page: "7.1", ln: "fs" },
  t14Up: { doc: "calc3", page: "7.2", ln: "stop" },
} satisfies Record<string, Target>;

const REFS: { scene: string; label: string; t: Target }[] = [
  ...(["t2Toc", "t2Cond", "t2Load", "t2Moment", "t2Summary"] as const).map((k) => ({ scene: "T2", label: "場面 2 どこから読むか", t: LOOK[k] })),
  ...(["t3Load", "t3Cond", "t3React"] as const).map((k) => ({ scene: "T3", label: "場面 3 頂版の荷重", t: LOOK[k] })),
  ...(["t4Moment", "t4Input", "t4Summary"] as const).map((k) => ({ scene: "T4", label: "場面 4 左右で違う曲げ", t: LOOK[k] })),
  ...(["t5Summary", "t5Allow"] as const).map((k) => ({ scene: "T5", label: "場面 5 全部 OK の照査", t: LOOK[k] })),
  ...(["t6Calc", "t6Dwg", "t6Spec"] as const).map((k) => ({ scene: "T6", label: "場面 6 配筋図の間隔", t: LOOK[k] })),
  { scene: "T1", label: "場面 1 地下水", t: LOOK.t1Gwl },
  ...(["t7Bc", "t7Bot", "t7Prop", "t7Soil"] as const).map((k) => ({ scene: "T7", label: "場面 7 底版を止めた FEM", t: LOOK[k] })),
  ...(["t8Size", "t8Peak", "t8Dwg"] as const).map((k) => ({ scene: "T8", label: "場面 8 開口の隅の応力", t: LOOK[k] })),
  ...(["t9Strata", "t9Soil"] as const).map((k) => ({ scene: "T9", label: "場面 9 地震の柱状図", t: LOOK[k] })),
  ...(["t10Gap", "t10Step"] as const).map((k) => ({ scene: "T10", label: "場面 10 壁の外の隙間", t: LOOK[k] })),
  ...(["t11Eig", "t11Old"] as const).map((k) => ({ scene: "T11", label: "場面 11 切梁の強さ", t: LOOK[k] })),
  ...(["t12Stop", "t12Calc"] as const).map((k) => ({ scene: "T12", label: "場面 12 排水を止める時期", t: LOOK[k] })),
  ...(["t13Gwl", "t13Stop"] as const).map((k) => ({ scene: "T13", label: "場面 13 水位が高かった", t: LOOK[k] })),
  ...(["t14Chg", "t14Case", "t14Load", "t14Sum", "t14Fs", "t14Up"] as const).map((k) => ({ scene: "T14", label: "場面 14 変更の計算書", t: LOOK[k] })),
];

/** このページを指す場面(同じ場面は 1 回) */
export function refsTo(doc: string, page: string) {
  const seen = new Set<string>();
  return REFS.filter((r) => r.t.doc === doc && r.t.page === page && !seen.has(r.scene) && seen.add(r.scene));
}
