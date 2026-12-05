// 成果品の棚: 書類の一覧と、場面が指す所(書類 × ページ × 行)。場面と棚の両方から使う。
import { pageNos } from "./core.tsx";
import type { Book, Target } from "./core.tsx";
import { T4, T5 } from "../calc.ts";
import { calcBook } from "./calcBook.tsx";
import { drawings2 } from "./drawings.tsx";
import { specBook } from "./spec.tsx";

export const BOOKS: Book[] = [calcBook(1), calcBook(2), drawings2(), specBook()];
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
} satisfies Record<string, Target>;

const REFS: { scene: string; label: string; t: Target }[] = [
  ...(["t2Toc", "t2Cond", "t2Load", "t2Moment", "t2Summary"] as const).map((k) => ({ scene: "T2", label: "場面 2 どこから読むか", t: LOOK[k] })),
  ...(["t3Load", "t3Cond", "t3React"] as const).map((k) => ({ scene: "T3", label: "場面 3 頂版の荷重", t: LOOK[k] })),
  ...(["t4Moment", "t4Input", "t4Summary"] as const).map((k) => ({ scene: "T4", label: "場面 4 左右で違う曲げ", t: LOOK[k] })),
  ...(["t5Summary", "t5Allow"] as const).map((k) => ({ scene: "T5", label: "場面 5 全部 OK の照査", t: LOOK[k] })),
  ...(["t6Calc", "t6Dwg", "t6Spec"] as const).map((k) => ({ scene: "T6", label: "場面 6 配筋図の間隔", t: LOOK[k] })),
];
/** このページを指す場面(同じ場面は 1 回) */
export function refsTo(doc: string, page: string) {
  const seen = new Set<string>();
  return REFS.filter((r) => r.t.doc === doc && r.t.page === page && !seen.has(r.scene) && seen.add(r.scene));
}
