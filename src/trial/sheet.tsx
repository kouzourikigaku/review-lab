// 試作「決める練習」の、計算書の照査の総括表(行の数字は押すと求め方、部材・位置は押すと模型と図面にその場所が出る)
import type { ReactNode } from "react";
import { HGT, SPAN } from "../units/boxcase.ts";
import { Loc } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import type { Focus, Part } from "../units/structTypes.ts";
import { ALLOW } from "./calc.ts";
import type { CheckRow } from "./calc.ts";
import { rowM, rowSc, rowSs, rowTau } from "./der.ts";
import { V } from "./kit.tsx";

const PART: Part[] = ["bottom", "right", "top", "left"];
/** 照査の位置の、骨組の座標(m) */
export function rowAt(r: CheckRow): [number, number] {
  if (r.k === 0) return [r.x, 0];
  if (r.k === 1) return [SPAN, r.x];
  if (r.k === 2) return [SPAN - r.x, HGT];
  return [0, HGT - r.x];
}
/** 行の場所を模型・図面に出す焦点の足し物 */
export const rowLoc = (r: CheckRow, base: Partial<Focus>): Partial<Focus> => ({
  ...base,
  hi: [PART[r.k]],
  points: [{ at: rowAt(r) }],
});

export function CheckSheet({
  rows,
  O,
  base,
  label = "",
  mark = [],
  note,
}: {
  rows: CheckRow[];
  /** 場所の札の持ち主(節の焦点の key) */
  O: string;
  /** 場所を出す時の模型・図面 */
  base: Partial<Focus>;
  label?: string;
  mark?: number[];
  note?: ReactNode;
}) {
  const ng = (r: CheckRow) => r.ss > ALLOW.ssa || r.tau > ALLOW.ta || r.sc > ALLOW.sca;
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="mt-1.5 w-full min-w-[580px] border-collapse font-mono text-[12px] tabular-nums text-slate-800">
        <thead>
          <tr>
            {["部材・位置", "引張側", "M kN·m", "鉄筋", `σc ≤ ${ALLOW.sca}`, `σs ≤ ${ALLOW.ssa}`, `τ ≤ ${ALLOW.ta}`, "判定"].map((h) => (
              <th key={h} className="border-b border-slate-400 px-1 py-0.5 text-left font-sans text-[11px] font-bold whitespace-nowrap text-slate-600">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className={ng(r) ? "bg-rose-100 outline outline-2 -outline-offset-2 outline-rose-500" : mark.includes(i) ? "bg-amber-100" : ""}
            >
              <td className="border-b border-slate-200 px-1 py-0.5 font-sans whitespace-nowrap">
                <Loc O={O} id={`row${i}`} v={`${r.name} ${r.pos}`} loc={rowLoc(r, base)} />
              </td>
              <td className="border-b border-slate-200 px-1 py-0.5 font-sans">{r.side}</td>
              <td className="border-b border-slate-200 px-1 py-0.5">
                <V how={rowM(r, label)}>{f2(r.M)}</V>
              </td>
              <td className="border-b border-slate-200 px-1 py-0.5 whitespace-nowrap">
                D{r.bar.d}@{r.bar.s}
              </td>
              <td className="border-b border-slate-200 px-1 py-0.5">
                <V how={rowSc(r)}>{f2(r.sc)}</V>
              </td>
              <td className="border-b border-slate-200 px-1 py-0.5">
                <V how={rowSs(r, label)}>{f1(r.ss)}</V>
              </td>
              <td className="border-b border-slate-200 px-1 py-0.5">
                <V how={rowTau(r, label)}>{r.tau.toFixed(3)}</V>
              </td>
              <td className={`border-b border-slate-200 px-1 py-0.5 font-sans font-bold ${ng(r) ? "text-rose-700" : ""}`}>{ng(r) ? "NG" : "OK"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="mt-1 text-[11.5px] leading-snug text-slate-600">{note}</p>}
    </div>
  );
}
