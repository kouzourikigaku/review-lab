// 通しの案件(ボックスカルバート)の図で共通に使う部品: 断面の絵、計算書のページの見た目、曲げモーメント図
import type { ReactNode } from 'react';
import { C } from '../doc/ui.tsx';
import { BOX, HGT, SPAN, memberPeaks } from './boxcase.ts';
import type { MemberResult } from './boxcase.ts';

export const SOIL = '#e9dcc3';
export const SOIL_LINE = '#b89b6a';
export const CONC = '#cfd6df';
export const PAPER_MARK = '#fde68a';

/** 断面の絵(コンクリートの実際の厚さ)。原点 = 骨組の左下の節点、k = 1 m あたりの px */
export function BoxConcrete({ ox, oy, k, tBot = BOX.tBot }: { ox: number; oy: number; k: number; tBot?: number }) {
  const X = (x: number) => ox + x * k;
  const Y = (y: number) => oy - y * k;
  const hw = BOX.tWall / 2;
  const outer = { x0: -hw, x1: SPAN + hw, y0: -tBot / 2, y1: HGT + BOX.tTop / 2 };
  const inner = { x0: hw, x1: SPAN - hw, y0: tBot / 2, y1: HGT - BOX.tTop / 2 };
  return (
    <path
      d={`M${X(outer.x0)},${Y(outer.y0)}H${X(outer.x1)}V${Y(outer.y1)}H${X(outer.x0)}Z M${X(inner.x0)},${Y(inner.y0)}V${Y(inner.y1)}H${X(inner.x1)}V${Y(inner.y0)}Z`}
      fill={CONC}
      fillRule="evenodd"
      stroke="#8a96a8"
      pointerEvents="none"
    />
  );
}

/** 骨組の線(部材の中心線) */
export function FrameLine({ ox, oy, k, dash = false, color = '#475569' }: { ox: number; oy: number; k: number; dash?: boolean; color?: string }) {
  return <rect x={ox} y={oy - HGT * k} width={SPAN * k} height={HGT * k} fill="none" stroke={color} strokeWidth={dash ? 1.2 : 2.5} strokeDasharray={dash ? '5 4' : undefined} pointerEvents="none" />;
}

/** 部材の始点・終点の座標(骨組の節点 0 = 左下、反時計回り) */
const ENDS: [number, number, number, number][] = [
  [0, 0, SPAN, 0],
  [SPAN, 0, SPAN, HGT],
  [SPAN, HGT, 0, HGT],
  [0, HGT, 0, 0],
];

/** 曲げモーメント図(引張の側に描く。内側引張 = 内側、外側引張 = 外側) */
/** 断面力図(kind = M: 曲げ、内側引張を正で内側へ / V: せん断、正を内側へ) */
export function MDiagram({ members, ox, oy, k, s, color = C.teal, kind = 'M' }: { members: MemberResult[]; ox: number; oy: number; k: number; s: number; color?: string; kind?: 'M' | 'V' }) {
  return (
    <g pointerEvents="none">
      {members.map((m, n) => {
        const [x0, y0, x1, y1] = ENDS[n];
        const L = m.len;
        const c = (x1 - x0) / L;
        const sn = (y1 - y0) / L;
        const nx = -sn; // 内側の向き(局所の y)
        const ny = c;
        const pts: string[] = [];
        const N = 40;
        for (let i = 0; i <= N; i++) {
          const x = (L * i) / N;
          const M = m.at(x)[kind];
          const px = x0 + c * x + nx * M * s;
          const py = y0 + sn * x + ny * M * s;
          pts.push(`${ox + px * k},${oy - py * k}`);
        }
        const a = `${ox + x0 * k},${oy - y0 * k}`;
        const b = `${ox + x1 * k},${oy - y1 * k}`;
        return <polygon key={n} points={[a, ...pts, b].join(' ')} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.6} />;
      })}
    </g>
  );
}

/** 曲げの代表の値(隅と、版の中の最大)の位置と値 */
export function mPoints(members: MemberResult[]) {
  const [bot, right, top] = members;
  const pb = memberPeaks(bot);
  const pt = memberPeaks(top);
  return {
    bl: bot.at(0).M, // 左下の隅
    br: bot.at(bot.len).M, // 右下の隅
    tr: top.at(0).M, // 右上の隅
    tl: top.at(top.len).M, // 左上の隅
    botMax: pb.max,
    botX: pb.xMax,
    topMax: pt.max,
    topX: SPAN - pt.xMax, // 頂版は右から左へ測っているので、左端からの位置に直す
    wallR: memberPeaks(right).max,
  };
}

/** 計算書のページの見た目(紙・見出し・ページ番号) */
export function DocPage({ chap, title, page, children }: { chap: string; title: string; page: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-slate-300 bg-white shadow-[0_2px_6px_rgba(15,23,42,0.12)]">
      <div className="flex items-baseline gap-2 border-b border-slate-300 px-3 py-1.5 text-[11px] text-slate-500">
        <span>設計計算書 {BOX.name.replace('(架空の案件)', '')}</span>
        <span className="ml-auto">p. {page}</span>
      </div>
      <div className="px-3 pb-3 pt-2">
        <p className="text-[13px] font-bold text-slate-800">
          {chap} {title}
        </p>
        {children}
      </div>
    </div>
  );
}

/** 計算書の表(等幅の数字)。mark の行は、見る所として黄色の印を付ける */
export function DocTable({ head, rows, mark = [], bad = [] }: { head: string[]; rows: ReactNode[][]; mark?: number[]; bad?: number[] }) {
  return (
    <table className="mt-1.5 w-full border-collapse font-mono text-[12px] tabular-nums text-slate-800">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} className="border-b border-slate-400 px-1 py-0.5 text-left font-sans text-[11px] font-bold text-slate-600">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={bad.includes(i) ? 'bg-rose-100 outline outline-2 -outline-offset-2 outline-rose-500' : mark.includes(i) ? 'bg-amber-100' : ''}>
            {r.map((c, j) => (
              <td key={j} className={`border-b border-slate-200 px-1 py-0.5 ${j === 0 ? "whitespace-nowrap" : ""}`}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 丸囲みの番号(見る所の印) */
export function Mark({ n, tone = 'amber' }: { n: number | string; tone?: 'amber' | 'red' | 'green' }) {
  const cls = tone === 'red' ? 'bg-rose-600' : tone === 'green' ? 'bg-emerald-600' : 'bg-amber-500';
  return <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 align-[1px] text-[11px] font-bold text-white ${cls}`}>{n}</span>;
}
