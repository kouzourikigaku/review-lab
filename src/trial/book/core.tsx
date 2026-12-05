// 成果品(設計計算書・図面・特記仕様書)の共通の部品: ページの型、行の目印、ページの体裁、表。
// 場面からは「書類 × ページ × 行」で指す(Target)。指された行は、開いた時に色が付く。
import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { BOX } from "../../units/boxcase.ts";

export type DocKind = "calc" | "dwg" | "spec" | "rep";
export type BookPage = {
  /** ページの名前(場面から指す時に使う。章の番号など) */
  key: string;
  /** 目次・見出しの章の番号 */
  chap?: string;
  title: string;
  /** 計算機が書いた数字の一覧(付録) */
  machine?: boolean;
  /** 前付け(表紙・目次)。ページの番号はローマ数字 */
  front?: boolean;
  body: () => ReactNode;
};
export type Book = {
  id: string;
  kind: DocKind;
  /** 書類の名前(設計計算書・配筋図など) */
  name: string;
  /** 提出の回(第 1 回の提出など) */
  ed: string;
  /** 提出した人 */
  from: string;
  pages: BookPage[];
};
export type Target = { doc: string; page: string; ln?: string };

const ROMAN = ["i", "ii", "iii", "iv", "v"];
/** ページの番号(前付けはローマ数字、本文から 1、2、…) */
export function pageNos(b: Book): string[] {
  let f = 0;
  let n = 0;
  return b.pages.map((p) => (p.front ? ROMAN[f++] : String(++n)));
}
export const projectName = BOX.name.replace("(架空の案件)", "");

// ---------------------------------------------------------------- 指された行
type Hi = { page: string; ln?: string } | null;
export const HiCtx = createContext<Hi>(null);
export const PageCtx = createContext<string>("");
export const HI_CLS = "rounded-sm bg-amber-200 outline outline-2 outline-amber-500";
/** 指された行か(ln は "r7+r9" のように + で複数を指せる) */
function isOn(hi: Hi, pg: string, id: string | undefined) {
  return Boolean(id && hi && hi.page === pg && hi.ln && hi.ln.split("+").includes(id));
}
function useOn(id: string) {
  const hi = useContext(HiCtx);
  const pg = useContext(PageCtx);
  return { on: isOn(hi, pg, id), mark: `${pg}:${id}` };
}
/** 文の中の行の目印(場面から ln = id で指す) */
export function Ln({ id, children }: { id: string; children: ReactNode }) {
  const { on, mark } = useOn(id);
  return (
    <span data-ln={mark} className={on ? HI_CLS : undefined}>
      {children}
    </span>
  );
}
/** 1 行の段落の目印 */
export function LnP({ id, children, className = "" }: { id?: string; children: ReactNode; className?: string }) {
  const { on, mark } = useOn(id ?? "");
  return (
    <p data-ln={id ? mark : undefined} className={`mt-1 text-[12.5px] leading-relaxed ${id && on ? HI_CLS : ""} ${className}`}>
      {children}
    </p>
  );
}
/** 図面の中の目印(指されたら、その範囲を枠で囲む) */
export function HiBox({ id, x, y, w, h }: { id: string; x: number; y: number; w: number; h: number }) {
  const { on, mark } = useOn(id);
  return (
    <rect
      data-ln={mark}
      x={x}
      y={y}
      width={w}
      height={h}
      rx={4}
      fill={on ? "#fde68a" : "none"}
      fillOpacity={0.35}
      stroke={on ? "#f59e0b" : "none"}
      strokeWidth={3}
      pointerEvents="none"
    />
  );
}

// ---------------------------------------------------------------- ページの中の体裁
export function H({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-[13px] font-bold text-slate-800 first:mt-0">{children}</p>;
}
export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-[11.5px] leading-snug text-slate-600">{children}</p>;
}
/** 計算書の表(行の目印は rowIds、数字は右寄せ) */
export function Tbl({
  head,
  rows,
  ids = [],
  num = [],
  min = 0,
  small = false,
}: {
  head: ReactNode[];
  rows: ReactNode[][];
  /** 行ごとの目印(省くと目印なし) */
  ids?: (string | undefined)[];
  /** 右寄せにする列 */
  num?: number[];
  /** 表の最小の幅(px)。狭い画面では横に送る */
  min?: number;
  small?: boolean;
}) {
  const hi = useContext(HiCtx);
  const pg = useContext(PageCtx);
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table
        className={`mt-1.5 w-full border-collapse tabular-nums text-slate-800 ${small ? "font-mono text-[11px]" : "text-[12px]"}`}
        style={min ? { minWidth: min } : undefined}
      >
        <thead>
          <tr>
            {head.map((h, j) => (
              <th
                key={j}
                className={`border-y border-slate-400 bg-slate-50 px-1 py-0.5 font-sans text-[11px] font-bold whitespace-nowrap text-slate-600 ${num.includes(j) ? "text-right" : "text-left"}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const id = ids[i];
            const on = isOn(hi, pg, id);
            return (
              <tr key={i} data-ln={id ? `${pg}:${id}` : undefined} className={on ? "bg-amber-200 outline outline-2 -outline-offset-2 outline-amber-500" : ""}>
                {r.map((c, j) => (
                  <td key={j} className={`border-b border-slate-200 px-1 py-0.5 ${num.includes(j) ? "text-right" : ""} ${j === 0 ? "whitespace-nowrap" : ""}`}>
                    {c}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
/** 式の行(計算書の手書きの計算の書き方) */
export function Eq({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <LnP id={id} className="pl-3 font-mono text-[12px]">
      {children}
    </LnP>
  );
}
