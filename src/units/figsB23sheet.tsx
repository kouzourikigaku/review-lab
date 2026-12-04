// B2-3 の学習項目 3 以降の図: 案件の計算書のページ(モデル図・入力・断面力図・変形図・照査位置の断面力・計算のログ)を開いて確かめる
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { C, Fig } from "../doc/ui.tsx";
import {
  BOX,
  HGT,
  RECEIVED,
  SEC,
  SITE,
  SPAN,
  boxFrame,
  deformShape,
} from "./boxcase.ts";
import type { MemberResult } from "./boxcase.ts";
import { DocPage, DocTable, Mark } from "./boxKit.tsx";
import { f1, f2, f3 } from "./caseDerive.ts";
import type { ParamId } from "./caseParams.ts";
import {
  LocTok,
  ParamCardFor,
  ParamTok,
  useLinkFocus,
  useStructure,
} from "./structure.tsx";
import type { Focus, Part } from "./structTypes.ts";

const INK = "#1f2937";
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const K = 62;
const OX = 78;
const OY = 250;
const X = (x: number) => OX + x * K;
const Y = (y: number) => OY - y * K;
/** 部材の始点・終点(節点 1 = 左下、反時計回り) */
const ENDS: [number, number, number, number][] = [
  [0, 0, SPAN, 0],
  [SPAN, 0, SPAN, HGT],
  [SPAN, HGT, 0, HGT],
  [0, HGT, 0, 0],
];
const NODES: [number, number, string, number, number][] = [
  [0, 0, "1", -22, 6],
  [SPAN, 0, "2", 22, 6],
  [SPAN, HGT, "3", 14, -10],
  [0, HGT, "4", -14, -10],
];

type Calc = "recv" | "fixed";
/** 計算書の書式の指数表記(2.50E+07) */
const sci = (v: number, d: number) => {
  const [m, e] = v.toExponential(d).split("e");
  return `${m}E${+e < 0 ? "-" : "+"}${String(Math.abs(+e)).padStart(2, "0")}`;
};
const optOf = (c: Calc) => (c === "recv" ? RECEIVED : {});
/** 受け取った計算書・直した計算書の切り替え(ページの表示だけを替える。確かめる項目の答えは両方を並べて出す) */
function CalcSeg({ v, set }: { v: Calc; set: (c: Calc) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
      <span className="text-[12.5px] font-bold text-ink-dim">
        ページの表示:
      </span>
      {(["recv", "fixed"] as Calc[]).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => set(c)}
          aria-pressed={v === c}
          className={`min-h-[32px] rounded-full border px-2.5 font-bold ${v === c ? (c === "fixed" ? "border-emerald-600 bg-emerald-600 text-white" : "border-rose-600 bg-rose-600 text-white") : "border-studio-600 bg-white text-ink-dim"}`}
        >
          {c === "fixed" ? "直した計算書" : "受け取った計算書"}
        </button>
      ))}
    </div>
  );
}

type Verdict = "ok" | "ng" | "note";
/** 確かめる項目: 問い・見る所(模型と図面で示す場所)・受け取った計算書と直した計算書の判定 */
export type CheckItem = {
  q: ReactNode;
  look: ReactNode;
  loc?: Partial<Focus>;
  recv: [Verdict, ReactNode];
  fixed: [Verdict, ReactNode];
};
const VERD: Record<Verdict, [string, string]> = {
  ok: ["OK", "bg-emerald-600"],
  ng: ["NG", "bg-rose-600"],
  note: ["要確認", "bg-amber-500"],
};

/** いま「見る所」を示している項目の番号(押した場所の札から読む) */
function useLook(owner: string) {
  const st = useStructure();
  const id = st?.pin?.owner === owner ? st.pin.id : "";
  return id.startsWith("chk") ? Number(id.slice(3)) : null;
}
/** いま押している、表の数字の札の名前 */
function usePinId(owner: string) {
  const st = useStructure();
  return st?.pin?.owner === owner ? st.pin.id : null;
}

/** 確かめる項目(見る所 → 答え合わせで、受け取った計算書・直した計算書の判定を並べる) */
function Checks({
  items,
  owner,
  calc,
  opened,
  setOpened,
  onLook,
}: {
  items: CheckItem[];
  owner: string;
  calc: Calc;
  opened: boolean[];
  setOpened: (o: boolean[]) => void;
  onLook?: (i: number) => void;
}) {
  const st = useStructure();
  const look = useLook(owner);
  return (
    <div className="mt-3">
      <p className="text-[13px] font-bold text-ink-dim">
        確かめる項目(答えは、両方の計算書の判定を並べて出す)
      </p>
      <ol className="mt-1.5 space-y-2">
        {items.map((it, i) => (
          <li
            key={i}
            className={`rounded-lg border px-3 py-2 text-[14px] leading-relaxed ${look === i ? "border-violet-500 bg-violet-50/70 ring-1 ring-violet-400" : "border-amber-300 bg-amber-50"}`}
          >
            <p>
              <Mark n={i + 1} /> {it.q}
            </p>
            <div className="mt-1 flex flex-wrap items-start gap-x-2 gap-y-1 text-[13.5px]">
              <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[12px] font-bold text-ink-dim ring-1 ring-studio-600">
                見る所
              </span>
              <span className="min-w-0 flex-1">{it.look}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {it.loc && (
                <button
                  type="button"
                  aria-pressed={look === i}
                  onClick={() => {
                    if (look === i) st?.setPin(null);
                    else {
                      st?.setPin({ owner, id: `chk${i}`, focus: it.loc! });
                      onLook?.(i);
                    }
                  }}
                  className={`min-h-[30px] rounded-md border px-2.5 text-[13px] font-bold ${look === i ? "border-violet-700 bg-violet-700 text-white" : "border-violet-400 bg-white text-violet-800"}`}
                >
                  {look === i ? "見る所を消す" : "見る所を光らせる"}
                </button>
              )}
              {!opened[i] && (
                <button
                  type="button"
                  onClick={() =>
                    setOpened(opened.map((v, k) => (k === i ? true : v)))
                  }
                  className="min-h-[30px] rounded-md border border-rose-400 bg-white px-2.5 text-[13px] font-bold text-rose-700"
                >
                  答え合わせ
                </button>
              )}
            </div>
            {opened[i] && (
              <div className="mt-1.5 grid gap-1" aria-live="polite">
                {(
                  [
                    ["recv", "受け取った計算書", it.recv],
                    ["fixed", "直した計算書", it.fixed],
                  ] as [Calc, string, [Verdict, ReactNode]][]
                ).map(([c, name, [v, a]]) => (
                  <div
                    key={c}
                    className={`rounded-md border bg-white px-2 py-1.5 text-[13.5px] ${calc === c ? "border-slate-500" : "border-studio-600"}`}
                  >
                    <span className="mr-1.5 text-[12px] font-bold text-ink-dim">
                      {name}
                      {calc === c && "(いま表示中)"}
                    </span>
                    <span
                      className={`mr-1.5 inline-block rounded px-1.5 text-[12px] font-bold text-white ${VERD[v][1]}`}
                    >
                      {VERD[v][0]}
                    </span>
                    {a}
                  </div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function FrameBase({
  nodes = true,
  members = true,
  supports = true,
  thin = false,
}: {
  nodes?: boolean;
  members?: boolean;
  supports?: boolean;
  thin?: boolean;
}) {
  const mid = [
    [SPAN / 2, 0, 0, -13],
    [SPAN, HGT / 2, -16, 4],
    [SPAN / 2, HGT, 0, 22],
    [0, HGT / 2, 16, 4],
  ];
  return (
    <g pointerEvents="none" fontFamily={MONO}>
      <rect
        x={X(0)}
        y={Y(HGT)}
        width={SPAN * K}
        height={HGT * K}
        fill="none"
        stroke={thin ? "#94a3b8" : INK}
        strokeWidth={thin ? 1.2 : 2.6}
      />
      {supports && (
        <g stroke={INK} fill="none" strokeWidth={1.2}>
          <path d={`M${X(0)},${Y(0) + 4}l-8,13h16z`} fill="#fff" />
          <path d={`M${X(0) - 13},${Y(0) + 17}h26`} />
          {[-10, -4, 2, 8].map((d) => (
            <path key={d} d={`M${X(0) + d},${Y(0) + 17}l-4,5`} />
          ))}
          <path d={`M${X(SPAN)},${Y(0) + 4}l-8,11h16z`} fill="#fff" />
          <circle cx={X(SPAN) - 4} cy={Y(0) + 18} r={2.6} fill="#fff" />
          <circle cx={X(SPAN) + 4} cy={Y(0) + 18} r={2.6} fill="#fff" />
          <path d={`M${X(SPAN) - 13},${Y(0) + 21.5}h26`} />
        </g>
      )}
      {nodes &&
        NODES.map(([x, y, n, dx, dy]) => (
          <g key={n}>
            <circle
              cx={X(x)}
              cy={Y(y)}
              r={3.5}
              fill="#fff"
              stroke={INK}
              strokeWidth={1.4}
            />
            <circle
              cx={X(x) + dx}
              cy={Y(y) + dy - 4}
              r={8}
              fill="#fff"
              stroke={INK}
              strokeWidth={1}
            />
            <text
              x={X(x) + dx}
              y={Y(y) + dy}
              textAnchor="middle"
              fontSize={11.5}
              fill={INK}
            >
              {n}
            </text>
          </g>
        ))}
      {members &&
        mid.map(([x, y, dx, dy], i) => (
          <g key={i}>
            <rect
              x={X(x) + dx - 8}
              y={Y(y) + dy - 12}
              width={16}
              height={15}
              fill="#fff"
              stroke={INK}
              strokeWidth={1}
            />
            <text
              x={X(x) + dx}
              y={Y(y) + dy}
              textAnchor="middle"
              fontSize={11.5}
              fill={INK}
            >
              {i + 1}
            </text>
          </g>
        ))}
    </g>
  );
}

const arrowD = (x0: number, y0: number, x1: number, y1: number) => {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const h = 6;
  return `M${x0},${y0}L${x1},${y1}M${x1 - h * Math.cos(a - 0.45)},${y1 - h * Math.sin(a - 0.45)}L${x1},${y1}L${x1 - h * Math.cos(a + 0.45)},${y1 - h * Math.sin(a + 0.45)}`;
};

/** 解析のモデル図(計算書 3.1): 節点・部材の番号、仮の支点、入力した荷重。react = 支点の反力も描く */
export function ModelDiagram({
  calc,
  react = false,
  loads = true,
}: {
  calc: Calc;
  react?: boolean;
  loads?: boolean;
}) {
  const r = boxFrame(optOf(calc));
  const ld = r.ld;
  const P = 0.55; // 1 kN/m² の px
  const rev = calc === "recv";
  const side = (sgn: 1 | -1, reversed: boolean) => {
    const xw = sgn > 0 ? X(0) : X(SPAN);
    return Array.from({ length: 5 }, (_, i) => {
      const y = ((i + 0.5) / 5) * HGT;
      const p = ld.pBot + ((ld.pTop - ld.pBot) * y) / HGT;
      const len = p * P;
      return reversed ? (
        <path
          key={i}
          d={arrowD(xw + 3, Y(y), xw + len, Y(y))}
          stroke={C.red}
          fill="none"
          strokeWidth={1.3}
        />
      ) : (
        <path
          key={i}
          d={arrowD(xw - sgn * len, Y(y), xw - sgn * 3, Y(y))}
          stroke={INK}
          fill="none"
          strokeWidth={1.1}
        />
      );
    });
  };
  const xs = Array.from({ length: 7 }, (_, i) => X((SPAN * (i + 0.5)) / 7));
  const rc = (v: number) => (Math.abs(v) > 0.05 ? C.red : "#64748b");
  return (
    <svg
      viewBox={react ? "-62 0 472 372" : "0 0 410 318"}
      className="w-full"
      role="img"
      aria-label="解析のモデル図"
      style={{ fontFamily: MONO }}
    >
      {loads && (
        <g pointerEvents="none" fontSize={11}>
          {xs.map((x) => (
            <path
              key={x}
              d={arrowD(x, Y(HGT) - ld.top * P, x, Y(HGT) - 3)}
              stroke={INK}
              fill="none"
              strokeWidth={1.1}
            />
          ))}
          <line
            x1={X(0)}
            y1={Y(HGT) - ld.top * P}
            x2={X(SPAN)}
            y2={Y(HGT) - ld.top * P}
            stroke={INK}
            strokeWidth={0.8}
          />
          <text
            x={X(SPAN / 2)}
            y={Y(HGT) - ld.top * P - 5}
            textAnchor="middle"
            fill={rev ? C.red : INK}
          >
            w = {f2(ld.top)} kN/m
          </text>
          {xs.map((x) => (
            <path
              key={x}
              d={arrowD(x, Y(0) + ld.bot * P * 0.55, x, Y(0) + 3)}
              stroke="#475569"
              fill="none"
              strokeWidth={1}
            />
          ))}
          <text
            x={X(SPAN / 2)}
            y={Y(0) + ld.bot * P * 0.55 + 12}
            textAnchor="middle"
            fill="#334155"
          >
            地盤反力 {f2(ld.react)} − 自重 {f2(ld.selfBot)}
          </text>
          {side(1, false)}
          {side(-1, rev)}
          <text
            x={X(0) - ld.pTop * P - 4}
            y={Y(HGT) + 12}
            textAnchor="end"
            fill={rev ? C.red : INK}
          >
            {f2(ld.pTop)}
          </text>
          <text
            x={X(0) - ld.pBot * P - 4}
            y={Y(0) - 2}
            textAnchor="end"
            fill={rev ? C.red : INK}
          >
            {f2(ld.pBot)}
          </text>
        </g>
      )}
      <FrameBase />
      <g pointerEvents="none" fontSize={10.5} fill="#475569" stroke="#475569">
        <path
          d={`M${X(0)},${Y(0) + 44}H${X(SPAN)}M${X(0)},${Y(0) + 40}v8M${X(SPAN)},${Y(0) + 40}v8`}
          fill="none"
        />
        <text x={X(SPAN / 2)} y={Y(0) + 56} textAnchor="middle" stroke="none">
          L = {f3(SPAN)}
        </text>
        <path
          d={`M${X(SPAN) + 50},${Y(0)}V${Y(HGT)}M${X(SPAN) + 46},${Y(0)}h8M${X(SPAN) + 46},${Y(HGT)}h8`}
          fill="none"
        />
        <text x={X(SPAN) + 56} y={Y(HGT / 2) + 4} stroke="none">
          H = {f3(HGT)}
        </text>
        {!react && (
          <>
            <path d={`M14,${OY + 40}h20M14,${OY + 40}v-20`} fill="none" />
            <text x={36} y={OY + 44} stroke="none">
              X
            </text>
            <text x={10} y={OY + 16} stroke="none">
              Y
            </text>
          </>
        )}
      </g>
      {react && (
        <g fontSize={11.5} fontWeight={700} pointerEvents="none">
          <path
            d={arrowD(X(0) - 52, Y(0) + 17, X(0) - 16, Y(0) + 17)}
            stroke={rc(r.R.H0)}
            fill="none"
            strokeWidth={2}
          />
          <text x={X(0) - 18} y={Y(0) + 36} textAnchor="end" fill={rc(r.R.H0)}>
            H1 = {f2(r.R.H0 + 0)}
          </text>
          {[
            [0, "V1", r.R.V0],
            [SPAN, "V2", r.R.V1],
          ].map(([x, n, v]) => (
            <g key={n as string}>
              <path
                d={arrowD(X(x as number), Y(0) + 98, X(x as number), Y(0) + 66)}
                stroke={rc(v as number)}
                fill="none"
                strokeWidth={2}
              />
              <text
                x={X(x as number)}
                y={Y(0) + 114}
                textAnchor="middle"
                fill={rc(v as number)}
              >
                {n} = {f2((v as number) + 0)}
              </text>
            </g>
          ))}
        </g>
      )}
      <text x={react ? -56 : 6} y={14} fontSize={11} fill="#64748b">
        単位 kN・m(奥行き 1 m あたり){react ? "。反力は右・上を正" : ""}
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------- 断面力図・変形図
type Kind = "M" | "V" | "N" | "D";
const KIND_NAME: Record<Kind, string> = {
  M: "曲げモーメント図",
  V: "せん断力図",
  N: "軸力図",
  D: "変形図",
};

function memberPoly(
  m: MemberResult,
  k: number,
  f: (x: number) => number,
  s: number,
) {
  const [x0, y0, x1, y1] = ENDS[k];
  const c = (x1 - x0) / m.len;
  const sn = (y1 - y0) / m.len;
  const pts: string[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const x = (m.len * i) / N;
    const v = f(x);
    pts.push(`${X(x0 + c * x) - sn * v * s},${Y(y0 + sn * x) - c * v * s}`);
  }
  return [`${X(x0)},${Y(y0)}`, ...pts, `${X(x1)},${Y(y1)}`].join(" ");
}
/** 部材の位置 x の点から、内側へ d px ずらした所 */
function at(k: number, x: number, d: number, len: number) {
  const [x0, y0, x1, y1] = ENDS[k];
  const c = (x1 - x0) / len;
  const sn = (y1 - y0) / len;
  return [X(x0 + c * x) - sn * d, Y(y0 + sn * x) - c * d] as const;
}

export function ForceDiagram({
  calc,
  kind,
  marks = [],
  hot = -1,
  owner,
}: {
  calc: Calc;
  kind: Kind;
  marks?: [number, number][];
  /** 太く描く紫の丸(marks の番号) */
  hot?: number;
  /** 数字を押せるようにするときの、札の持ち主 */
  owner?: string;
}) {
  const st = useStructure();
  const r = boxFrame(optOf(calc));
  const col = calc === "recv" ? C.red : C.teal;
  const lab = (
    x: number,
    y: number,
    v: string,
    anchor: "start" | "end" | "middle" = "middle",
    pick?: { id: string; at: [number, number]; text: string },
  ) => {
    const on = pick && st?.pin?.owner === owner && st?.pin?.id === pick.id;
    return (
      <text
        x={x}
        y={y}
        textAnchor={anchor}
        fontSize={11.5}
        fontWeight={700}
        fill={on ? "#6d28d9" : col}
        textDecoration={pick ? "underline" : undefined}
        style={{
          paintOrder: "stroke",
          stroke: on ? "#ede9fe" : "#fff",
          strokeWidth: 3,
          cursor: pick ? "pointer" : undefined,
        }}
        onClick={
          pick && owner
            ? () =>
                st?.setPin(
                  on
                    ? null
                    : {
                        owner,
                        id: pick.id,
                        focus: { points: [{ at: pick.at, text: pick.text }] },
                      },
                )
            : undefined
        }
      >
        {v}
      </text>
    );
  };
  let body: ReactNode = null;
  let note = "";
  if (kind === "D") {
    const d = deformShape(r);
    const S = 26000; // 1 m の変位を 26000 px(1 mm = 26 px)で誇張
    body = (
      <g pointerEvents="none">
        <polyline
          points={d
            .flatMap((pts) =>
              pts.map((p) => `${X(p.x0) + p.dx * S},${Y(p.y0) - p.dy * S}`),
            )
            .join(" ")}
          fill="none"
          stroke={col}
          strokeWidth={2}
        />
        {lab(X(SPAN / 2), Y(HGT) + 26, `${f3(-d[2][20].dy * 1000)} mm ↓`)}
        {lab(X(SPAN / 2), Y(0) - 18, `${f3(d[0][20].dy * 1000)} mm ↑`)}
        {lab(
          X(SPAN / 2),
          Y(HGT) - 34,
          `頂版の横の寄り(底版に対して)${f3(((r.u[6] + r.u[9] - r.u[0] - r.u[3]) / 2) * 1000)} mm →`,
        )}
      </g>
    );
    note = "変位は 1 mm を 26 px に誇張。細い灰色 = 変形前";
  } else {
    const get = (m: MemberResult, x: number) => m.at(x)[kind];
    // 受け取った・直した計算書で同じ縮尺(最大の値を 46 px)
    const peak = Math.max(
      ...[boxFrame(RECEIVED), boxFrame()].flatMap((rr) =>
        rr.members.flatMap((m) =>
          Array.from({ length: 21 }, (_, q) =>
            Math.abs(m.at((m.len * q) / 20)[kind]),
          ),
        ),
      ),
    );
    const s = 46 / peak / K;
    body = (
      <g>
        {r.members.map((m, k) => (
          <polygon
            key={k}
            points={memberPoly(m, k, (x) => get(m, x), s * K)}
            fill={col}
            fillOpacity={0.16}
            stroke={col}
            strokeWidth={1.4}
            pointerEvents="none"
          />
        ))}
        {r.members.map((m, k) => {
          const vals =
            kind === "N"
              ? [[m.len / 2, get(m, m.len / 2)]]
              : kind === "M"
                ? [
                    [0.001, get(m, 0)],
                    [m.len / 2, get(m, m.len / 2)],
                  ]
                : [
                    [0.25, get(m, 0)],
                    [m.len - 0.25, get(m, m.len)],
                  ];
          return vals.map(([x, v], q) => {
            const [px, py] = at(k, x, v * s * K + (v >= 0 ? 12 : -12), m.len);
            return (
              <g key={`${k}-${q}`}>
                {lab(
                  px,
                  py + 4,
                  (v > 0 ? "+" : "") + f1(v),
                  "middle",
                  owner
                    ? {
                        id: `f${kind}${k}-${q}`,
                        at: ptOf(k, x),
                        text: `${MNAME[k]} ${kind} = ${f1(v)}`,
                      }
                    : undefined,
                )}
              </g>
            );
          });
        })}
      </g>
    );
    note =
      kind === "M"
        ? "内側引張を正(内側に描く)"
        : kind === "V"
          ? "部材の向き(反時計回り)で、内側へ向くせん断を正"
          : "圧縮を正(内側に描く)";
  }
  return (
    <svg
      viewBox="-40 -4 440 346"
      className="w-full"
      role="img"
      aria-label={KIND_NAME[kind]}
      style={{ fontFamily: MONO }}
    >
      <FrameBase
        thin
        members={false}
        supports={kind === "D"}
        nodes={kind === "D"}
      />
      {body}
      {marks.map(([k, x], i) => {
        const [px, py] = at(k, x, 0, r.members[k].len);
        return (
          <circle
            key={i}
            cx={px}
            cy={py}
            r={i === hot ? 9 : 6}
            fill={i === hot ? "#7c3aed" : "none"}
            fillOpacity={0.25}
            stroke="#7c3aed"
            strokeWidth={i === hot ? 3.5 : 2}
            pointerEvents="none"
          />
        );
      })}
      <text x={-34} y={338} fontSize={10.5} fill="#64748b">
        単位 kN・m・mm。{note}
      </text>
    </svg>
  );
}

// ======================================================================
const NODE_XY: [number, number][] = [
  [0, 0],
  [SPAN, 0],
  [SPAN, HGT],
  [0, HGT],
];
const PARTS: Part[] = ["bottom", "right", "top", "left"];
const MNAME = ["底版", "右側壁", "頂版", "左側壁"];
/** 部材 k の位置 x(始点から、m)の骨組の座標 */
function ptOf(k: number, x: number): [number, number] {
  const [x0, y0, x1, y1] = ENDS[k];
  const L = Math.hypot(x1 - x0, y1 - y0);
  return [x0 + ((x1 - x0) * x) / L, y0 + ((y1 - y0) * x) / L];
}
/** 部材の名前の札を置く所(部材の少し内側) */
const MTAG: [number, number][] = [
  [SPAN / 2, 0.55],
  [SPAN - 0.75, HGT / 2],
  [SPAN / 2, HGT - 0.55],
  [0.75, HGT / 2],
];
const calcName = (c: Calc) =>
  c === "recv" ? "受け取った計算書" : "直した計算書";

/** 図B2.3-3: 入力データとモデル図(計算書 3.1・3.2) */
export function InputFig() {
  const O = "input";
  const [calc, setCalc] = useState<Calc>("recv");
  const [opened, setOpened] = useState([false, false, false]);
  const ref = useRef<HTMLDivElement>(null);
  const look = useLook(O);
  const focus: Focus = {
    key: `input-${calc}`,
    caption: `図B2.3-3 モデル図と入力(${calcName(calc)})`,
    view: "front",
    layers: {
      soil: "ghost",
      concrete: "ghost",
      rebar: false,
      water: false,
      surcharge: false,
    },
    loads: { frame: true },
    tags: NODE_XY.map(([x, y], i) => ({
      at: [x + (x > 0 ? 0.35 : -0.35), y + (y > 0 ? 0.3 : -0.3), 0.1],
      text: `節点 ${i + 1}`,
      tone: "navy",
    })),
  };
  useLinkFocus(ref, focus);
  const tb = calc === "recv" ? 0.35 : BOX.tBot;
  const ts = [tb, BOX.tWall, BOX.tTop, BOX.tWall];
  const tp: ParamId[] = ["tBot", "tWall", "tTop", "tWall"];
  const I = (t: number) => sci(t ** 3 / 12, 3);
  const PT = (v: string, p: ParamId) => <ParamTok v={v} p={p} owner={O} />;
  const node = (n: number) => (
    <LocTok
      v={String(n + 1)}
      id={`n${n}`}
      owner={O}
      plain
      loc={{ points: [{ at: NODE_XY[n], text: `節点 ${n + 1}` }] }}
    />
  );
  const sup = (n: 0 | 1) => (
    <LocTok
      v={n === 0 ? "ピン(仮)" : "ローラー(仮)"}
      id={`s${n}`}
      owner={O}
      plain
      loc={{
        loads: { frame: true, react: true },
        points: [
          {
            at: NODE_XY[n],
            text:
              n === 0
                ? "節点 1 ピン(仮): 水平・鉛直を止める"
                : "節点 2 ローラー(仮): 鉛直だけ止める",
          },
        ],
      }}
    />
  );
  const items: CheckItem[] = [
    {
      q: <>節点の座標(骨組の寸法)は、一般図と合うか。</>,
      look: (
        <>
          3.2 の節点の表の
          X・Y(押すと図面・模型に寸法が出る)と、一般図の内空・厚さ。骨組は部材の中心線で作るので、幅
          = 内空 + 側壁の厚さ、高さ = 内空 + 頂版と底版の厚さの半分ずつ。
        </>
      ),
      loc: {
        loads: { frame: true },
        points: NODE_XY.map((at) => ({ at })),
      },
      recv: [
        "ok",
        <>
          幅 {f3(SPAN)} = 3.000 + 0.350、高さ {f3(HGT)} = 2.500 + 0.350/2 +{" "}
          <b>0.400/2</b>。座標は、一般図どおり底版 400 mm
          で作ってある(厚さの誤りは ② で見つかる)。
        </>,
      ],
      fixed: ["ok", <>座標は受け取った計算書と同じで、一般図と合う。</>],
    },
    {
      q: <>部材の表の厚さ t・断面二次モーメント I は、一般図の断面と合うか。</>,
      look: (
        <>
          3.2 の部材の表の t と I。一般図の厚さは頂版 350・側壁 350・
          <b>底版 400</b> mm。I は奥行き 1 m あたり t³ / 12 で再計算する(t
          を押すと、一般図の値が出る)。
        </>
      ),
      loc: { hi: ["top", "bottom", "left", "right"], hiTone: "amber" },
      recv: [
        "ng",
        <>
          <b>部材 1(底版)の t が 0.350</b>。一般図は 400 で、I = 0.400³ / 12 =
          5.333E-03 のはずが 3.573E-03(曲げの剛さが 0.67 倍)。① の座標は 400
          で作ってあるのに、部材の表だけ
          350(写し間違い)。座標が合っていても、部材の表は別に照合する。
        </>,
      ],
      fixed: [
        "ok",
        <>底版 t = 0.400、I = 5.333E-03。ほかの部材も一般図と合う。</>,
      ],
    },
    {
      q: <>支点の条件(仮の支点)は、この計算の考え方に合っているか。</>,
      look: (
        <>
          3.1 のモデル図の支点(節点 1 の三角 = ピン、節点 2 の丸の付いた三角 =
          ローラー)と、底版の下の上向きの矢印(地盤反力を荷重として入れている)。3.2
          の節点の表の「支点」の列。
        </>
      ),
      loc: {
        loads: { frame: true, react: true },
        points: [
          { at: NODE_XY[0], text: "ピン(仮)" },
          { at: NODE_XY[1], text: "ローラー(仮)" },
        ],
      },
      recv: [
        "ok",
        <>
          支点の置き方は合っている。地盤反力を荷重として入れたので骨組は荷重だけで釣り合い、支点は骨組が動き出さないよう止める「仮の支点」(水平
          1 つ・鉛直 2 つで足りる)。
          <b>この考え方なら、3.5 の反力は 3 つとも 0 になるはず</b>
          。受け取った計算書は 0 にならない(荷重の入力の誤り。図B2.3-2 の手順
          3)。
        </>,
      ],
      fixed: [
        "ok",
        <>
          同じ考え方で、3.5 の反力は 3 つとも 0。地盤をばねで支える計算(
          <a href="#B3-3" className="font-bold text-comp underline">
            B3-3
          </a>
          )なら、支点はばねで、ばねの反力が地盤反力になる。どちらの考え方かを、モデル図と説明で確かめる。
        </>,
      ],
    },
  ];
  return (
    <Fig
      n="B2.3-3"
      title="モデル図と入力: 番号の付いた骨組を、図面と 1 つずつ照合する"
      caption="案件の架空の計算書 3.1・3.2(奥行き 1 m あたり)。紫の下線の数字は、押すと図面・模型で場所が出る(教材の印)。"
    >
      <div ref={ref}>
        <CalcSeg v={calc} set={setCalc} />
        <div className="mt-2 grid gap-2 rounded-lg bg-slate-100 p-2">
          <DocPage chap="3.1" title="解析モデル" page="3-1">
            <div className="mx-auto max-w-[480px]">
              <ModelDiagram calc={calc} />
            </div>
            <p className="mt-1 text-[11.5px] leading-snug text-slate-600">
              部材の中心線で骨組を作る。地盤反力は等分布の荷重として入れ、節点
              1(ピン)・節点 2(ローラー)に仮の支点を置く。○ = 節点、□ =
              部材の番号。
            </p>
          </DocPage>
          <DocPage chap="3.2" title="節点・部材・断面" page="3-2">
            <DocTable
              head={["節点", "X (m)", "Y (m)", "支点"]}
              rows={[
                [node(0), "0.000", "0.000", sup(0)],
                [node(1), PT("3.350", "span"), "0.000", sup(1)],
                [node(2), PT("3.350", "span"), PT("2.875", "hgt"), "—"],
                [node(3), "0.000", PT("2.875", "hgt"), "—"],
              ]}
              mark={look === 0 ? [0, 1, 2, 3] : look === 2 ? [0, 1] : []}
            />
            <DocTable
              head={["部材", "節点", "t (m)", "A (m²)", "I (m⁴)"]}
              rows={MNAME.map((n, i) => [
                <LocTok
                  key="m"
                  v={`${i + 1} ${n}`}
                  id={`m${i}`}
                  owner={O}
                  plain
                  loc={{
                    hi: [PARTS[i]],
                    hiTone: "amber",
                    points: [
                      {
                        at: MTAG[i],
                        text: `部材 ${i + 1} ${n}  t = ${f3(ts[i])}`,
                      },
                    ],
                  }}
                />,
                ["1-2", "2-3", "3-4", "4-1"][i],
                PT(f3(ts[i]), tp[i]),
                f3(ts[i]),
                I(ts[i]),
              ])}
              mark={look === 1 ? [0, 1, 2, 3] : []}
              bad={calc === "recv" && opened[1] ? [0] : []}
            />
            <p className="mt-1 text-[11.5px] text-slate-600">
              E = {sci(BOX.Ec, 2)} kN/m²。A = t × 1.0、I = t³ / 12(奥行き 1 m)。
            </p>
            <ParamCardFor owner={O} />
          </DocPage>
        </div>
        <Checks
          items={items}
          owner={O}
          calc={calc}
          opened={opened}
          setOpened={setOpened}
        />
      </div>
    </Fig>
  );
}

// ======================================================================
/** 図B2.3-4: 断面力図と変形図(計算書 3.6・3.7) */
export function ForceFig() {
  const O = "force";
  const [calc, setCalc] = useState<Calc>("recv");
  const [kind, setKind] = useState<Kind>("M");
  const [opened, setOpened] = useState([false, false, false, false]);
  const ref = useRef<HTMLDivElement>(null);
  const focus: Focus = {
    key: `force-${calc}-${kind}`,
    caption: `図B2.3-4 ${KIND_NAME[kind]}(${calcName(calc)})`,
    view: "front",
    layers: {
      soil: "ghost",
      concrete: "solid",
      rebar: false,
      water: false,
      surcharge: false,
    },
    loads:
      kind === "M"
        ? { moment: calc === "recv" ? "bad" : "good" }
        : { frame: true },
  };
  useLinkFocus(ref, focus);
  const rr = boxFrame(RECEIVED);
  const rf = boxFrame();
  const corners = (r: typeof rr) =>
    [
      ["左下", r.members[0].at(0).M],
      ["右下", r.members[1].at(0).M],
      ["右上", r.members[2].at(0).M],
      ["左上", r.members[3].at(0).M],
    ] as [string, number][];
  const cR = corners(rr);
  const cF = corners(rf);
  const mid = (r: typeof rr, k: number) => r.members[k].at(SPAN / 2).M;
  const wF = rf.ld.top;
  const nTop = (r: typeof rr) => [
    r.members[3].at(0).N,
    r.members[1].at(r.members[1].len).N,
  ];
  const sway = (r: typeof rr) =>
    ((r.u[6] + r.u[9] - r.u[0] - r.u[3]) / 2) * 1000;
  const dF = deformShape(rf);
  // 版の両端のせん断の大きさ(頂版 = 部材 3、底版 = 部材 1)
  const vEnds = (r: typeof rr, k: number) => [
    Math.abs(r.members[k].at(0).V),
    Math.abs(r.members[k].at(r.members[k].len).V),
  ];
  const items: CheckItem[] = [
    {
      q: (
        <>
          曲げモーメント図:
          左右対称か。隅は負(外側引張)・版の中央は正(内側引張)か。
        </>
      ),
      look: (
        <>
          4
          つの隅と、頂版・底版の中央の値(図の数字を押すと、模型・図面にも出る)。頂版は「隅の大きさ
          + 中央」が wL²/8 になるかも確かめる。
        </>
      ),
      loc: {
        points: [
          ...NODE_XY.map((at) => ({ at })),
          { at: [SPAN / 2, HGT] as [number, number] },
          { at: [SPAN / 2, 0] as [number, number] },
        ],
      },
      recv: [
        "ng",
        <>
          隅は {cR.map(([n, v]) => `${n} ${f1(v)}`).join("・")} で、左右で違う。
          {cR
            .filter(([, v]) => v > 0)
            .map(([n]) => n)
            .join("・")}
          は正で、隅なのに符号が逆(図B2.3-2 の手順 4)。
        </>,
      ],
      fixed: [
        "ok",
        <>
          対称。隅は頂版 {f1(cF[2][1])}・底版 {f1(cF[0][1])}(負)、中央は頂版 +
          {f1(mid(rf, 2))}・底版 +{f1(mid(rf, 0))}(正)。頂版は {f1(-cF[2][1])} +{" "}
          {f1(mid(rf, 2))} = {f1(-cF[2][1] + mid(rf, 2))} = {f2(wF)} × {SPAN}² /
          8 = {f1((wF * SPAN * SPAN) / 8)}。
        </>,
      ],
    },
    {
      q: (
        <>
          せん断力図: 版のせん断は、両端(隅のそば)で大きく中央で 0
          か。左右の端で同じ大きさか。
        </>
      ),
      look: (
        <>
          頂版・底版の両端の値。せん断が 0
          になる位置は、曲げが最大になる位置。端の値は、版の荷重の半分(w × L /
          2)と比べる。
        </>
      ),
      loc: {
        points: [
          { at: [0, HGT] as [number, number], text: "頂版の端" },
          { at: [SPAN, HGT] as [number, number] },
          { at: [0, 0] as [number, number], text: "底版の端" },
          { at: [SPAN, 0] as [number, number] },
        ],
      },
      recv: [
        "ng",
        <>
          頂版の両端 {f1(vEnds(rr, 2)[0])}・{f1(vEnds(rr, 2)[1])}、底版{" "}
          {f1(vEnds(rr, 0)[0])}・{f1(vEnds(rr, 0)[1])} kN で左右が違う。0
          になる位置(曲げの最大の位置)も中央からずれる(図B2.3-5 ①)。
        </>,
      ],
      fixed: [
        "ok",
        <>
          頂版は両端とも {f1(vEnds(rf, 2)[0])} = {f2(wF)} × {SPAN} / 2、底版は{" "}
          {f1(vEnds(rf, 0)[0])} = {f2(rf.ld.bot)} × {SPAN} / 2(地盤反力 −
          底版の自重)。中央で 0。
        </>,
      ],
    },
    {
      q: (
        <>
          軸力図: 側壁の上端の軸力は、頂版の荷重の半分(w × L /
          2)と合うか。頂版は圧縮か。
        </>
      ),
      look: (
        <>
          左右の側壁の上端の値と、3.1 のモデル図の頂版の荷重
          w。頂版は、側壁の上の方の土圧に押されて縮む(圧縮が正)。
        </>
      ),
      loc: {
        points: [
          { at: [0, HGT - 0.15], text: "側壁の上端の軸力" },
          { at: [SPAN, HGT - 0.15] },
          { at: [SPAN / 2, HGT], text: "頂版の軸力" },
        ],
      },
      recv: [
        "ng",
        <>
          左 {f1(nTop(rr)[0])}・右 {f1(nTop(rr)[1])} kN
          で左右が違い、頂版の荷重の半分 {f2(rr.ld.top)} × {SPAN} / 2 ={" "}
          {f1((rr.ld.top * SPAN) / 2)} とも合わない。頂版の軸力は{" "}
          {f1(rr.members[2].at(1).N)} kN(負 =
          引張)で、土に横から押されている頂版が引っ張られるのは不自然。
        </>,
      ],
      fixed: [
        "ok",
        <>
          左右とも {f1(nTop(rf)[0])} kN = {f2(wF)} × {SPAN} / 2 ={" "}
          {f1((wF * SPAN) / 2)}。頂版は {f1(rf.members[2].at(1).N)} kN の圧縮。
        </>,
      ],
    },
    {
      q: (
        <>
          変形図:
          左右対称の荷重なのに、横に寄っていないか。頂版は下へ、底版は上へ(内側へ)たわんでいるか。
        </>
      ),
      look: (
        <>
          変形図の頂版の横の寄り(底版に対して)と、頂版・底版の中央のたわみの向き。
        </>
      ),
      loc: {
        points: [
          { at: NODE_XY[2], text: "頂版の横の寄り" },
          { at: NODE_XY[3] },
        ],
      },
      recv: [
        "ng",
        <>
          <b>頂版が右へ {f2(sway(rr))} mm 寄っている</b>
          。左右の土圧が打ち消し合わない(右の側壁の土圧の向きが逆)ので骨組全体が横に押され、仮の支点が止めている。値は小さくても形で分かる。図B2.3-6
          のログの DX = {f3(rr.u[6] * 1000)} mm は節点 3
          そのものの動きで、底版の寄りを引かない分だけ違う。
        </>,
      ],
      fixed: [
        "ok",
        <>
          横の寄りは {f2(Math.abs(sway(rf)))} mm(対称)。頂版の中央は下へ{" "}
          {f2(-dF[2][20].dy * 1000)} mm、底版は上へ {f2(dF[0][20].dy * 1000)}{" "}
          mm(内側へ)。
        </>,
      ],
    },
  ];
  const kinds: Kind[] = ["M", "V", "N", "D"];
  return (
    <Fig
      n="B2.3-4"
      title="断面力図と変形図: 4 つの図の形と値を、手で予想できる値と比べる"
      caption="案件の架空の計算書 3.6・3.7(奥行き 1 m あたり)。図の数字を押すと、模型・図面でその位置が出る。"
    >
      <div ref={ref}>
        <CalcSeg v={calc} set={setCalc} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(["M", "V", "N", "D"] as Kind[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={`min-h-[32px] rounded-lg border px-2.5 text-[13px] font-bold ${kind === k ? "border-comp bg-comp text-white" : "border-studio-600 bg-white text-ink-dim"}`}
            >
              {KIND_NAME[k]}
            </button>
          ))}
        </div>
        <div className="mt-2 rounded-lg bg-slate-100 p-2">
          <DocPage
            chap={kind === "D" ? "3.7" : "3.6"}
            title={KIND_NAME[kind]}
            page={
              kind === "D" ? "3-9" : `3-${6 + ["M", "V", "N"].indexOf(kind)}`
            }
          >
            <div className="mx-auto max-w-[480px]">
              <ForceDiagram calc={calc} kind={kind} owner={O} />
            </div>
          </DocPage>
        </div>
        <Checks
          items={items}
          owner={O}
          calc={calc}
          opened={opened}
          setOpened={setOpened}
          onLook={(i) => setKind(kinds[i])}
        />
      </div>
    </Fig>
  );
}

// ======================================================================
type PeakRow = {
  name: string;
  pos: string;
  k: number;
  x: number;
  xs: number;
};
function peakRows(calc: Calc): PeakRow[] {
  const r = boxFrame(optOf(calc));
  const [bot, , top] = r.members;
  const face = BOX.tWall / 2 + SITE.haunch; // 版のハンチの端(節点から)
  const fTop = BOX.tTop / 2 + SITE.haunch; // 側壁の上のハンチの端
  const fBot = BOX.tBot / 2 + SITE.haunch; // 側壁の下のハンチの端
  const peak = (m: MemberResult) => {
    let best = -Infinity;
    let bx = 0;
    for (let i = 0; i <= 400; i++) {
      const x = (m.len * i) / 400;
      const v = m.at(x).M;
      if (v > best) {
        best = v;
        bx = x;
      }
    }
    return bx;
  };
  const xTop = peak(top);
  const xBot = peak(bot);
  return [
    { name: "頂版", pos: "左のハンチの端", k: 2, x: SPAN - face, xs: face },
    { name: "頂版", pos: "正の最大", k: 2, x: xTop, xs: SPAN - xTop },
    { name: "頂版", pos: "右のハンチの端", k: 2, x: face, xs: SPAN - face },
    { name: "底版", pos: "左のハンチの端", k: 0, x: face, xs: face },
    { name: "底版", pos: "正の最大", k: 0, x: xBot, xs: xBot },
    {
      name: "底版",
      pos: "右のハンチの端",
      k: 0,
      x: SPAN - face,
      xs: SPAN - face,
    },
    { name: "左の側壁", pos: "上のハンチの端", k: 3, x: fTop, xs: HGT - fTop },
    { name: "左の側壁", pos: "下のハンチの端", k: 3, x: HGT - fBot, xs: fBot },
    {
      name: "右の側壁",
      pos: "上のハンチの端",
      k: 1,
      x: HGT - fTop,
      xs: HGT - fTop,
    },
    { name: "右の側壁", pos: "下のハンチの端", k: 1, x: fBot, xs: fBot },
  ];
}

/** 図B2.3-5: 照査に用いる断面力(計算書 4.1): 照査の位置と最大値の位置 */
export function PeakFig() {
  const O = "peak";
  const [calc, setCalc] = useState<Calc>("recv");
  const [opened, setOpened] = useState([false, false, false]);
  const ref = useRef<HTMLDivElement>(null);
  const look = useLook(O);
  const pin = usePinId(O);
  const r = boxFrame(optOf(calc));
  const rows = peakRows(calc);
  const rowsR = peakRows("recv");
  const rowsF = peakRows("fixed");
  const rR = boxFrame(RECEIVED);
  const rF = boxFrame();
  const MR = rowsR.map((w) => rR.members[w.k].at(w.x).M);
  const MF = rowsF.map((w) => rF.members[w.k].at(w.x).M);
  const signBad = MR.map((v, i) =>
    Math.sign(v) !== Math.sign(MF[i]) ? i : -1,
  ).filter((i) => i >= 0 && rowsR[i].pos !== "正の最大");
  const focus: Focus = {
    key: `peak-${calc}`,
    caption: `図B2.3-5 照査の位置と断面力(${calcName(calc)})`,
    view: "front",
    layers: {
      soil: "ghost",
      concrete: "solid",
      rebar: false,
      water: false,
      surcharge: false,
    },
    loads: { moment: calc === "recv" ? "bad" : "good" },
    points: rows.map((w) => ({ at: ptOf(w.k, w.x) })),
  };
  useLinkFocus(ref, focus);
  const pinRow = pin?.startsWith("r") ? Number(pin.slice(1)) : -1;
  const lookRows: number[][] = [[1, 4], [0, 2, 3, 5, 6, 7, 8, 9], []];
  const bad =
    calc === "recv"
      ? [...(opened[0] ? [1, 4] : []), ...(opened[1] ? signBad : [])]
      : [];
  const items: CheckItem[] = [
    {
      q: (
        <>
          版の正の曲げの最大は、どの位置に出ているか。左右対称の構造と荷重なら、どこに出るはずか。
        </>
      ),
      look: (
        <>
          4.1 の表の「正の最大」の行の x と、図の紫の丸。中央は x ={" "}
          {f3(SPAN / 2)}。
        </>
      ),
      loc: {
        points: [
          { at: [SPAN / 2, HGT], text: "頂版の中央" },
          { at: [SPAN / 2, 0], text: "底版の中央" },
        ],
      },
      recv: [
        "ng",
        <>
          頂版 x = {f3(rowsR[1].xs)}、底版 x = {f3(rowsR[4].xs)} で、中央{" "}
          {f3(SPAN / 2)} からずれている。
          <b>最大の位置がずれていること自体が、荷重か支点の入力の誤りの印</b>。
        </>,
      ],
      fixed: ["ok", <>頂版・底版とも中央(x = {f3(SPAN / 2)})。</>],
    },
    {
      q: (
        <>
          左右・上下の同じ位置の値が、同じ大きさ・同じ符号になっているか(左のハンチの端と右のハンチの端)。
        </>
      ),
      look: (
        <>
          4.1
          の表の「ハンチの端」の行を、左と右(側壁は左の側壁と右の側壁)で見比べる。
        </>
      ),
      loc: {
        points: rows
          .filter((w) => w.pos !== "正の最大")
          .map((w) => ({ at: ptOf(w.k, w.x) })),
      },
      recv: [
        "ng",
        <>
          頂版の左 {f1(MR[0])}・右 {f1(MR[2])}、底版の左 {f1(MR[3])}・右{" "}
          {f1(MR[5])}{" "}
          で、大きさも符号も違う。符号が直した計算と逆の行(赤)は、内側の鉄筋を照査していて、外側の鉄筋の照査が抜ける(
          <a href="#B2-4" className="font-bold text-comp underline">
            B2-4
          </a>
          )。
        </>,
      ],
      fixed: [
        "ok",
        <>
          左右で同じ(頂版 {f1(MF[0])}・底版 {f1(MF[3])}・側壁の上 {f1(MF[6])}
          ・下 {f1(MF[7])})。
        </>,
      ],
    },
    {
      q: (
        <>
          照査の位置を、節点(部材の中心線の交点)でなくハンチの端で取った理由が書かれているか。
        </>
      ),
      look: <>4.1 のページの注記(表の上)と、表の x の列。</>,
      loc: {
        points: [
          {
            at: ptOf(2, SPAN - (BOX.tWall / 2 + SITE.haunch)),
            text: "ハンチの端",
          },
        ],
        hi: ["cornerTL"],
        hiTone: "amber",
      },
      recv: [
        "note",
        <>
          位置は書いてあるが、理由は無い。部材の端は、節点の曲げより、部材の面・ハンチの端の曲げの方が小さい。どの位置で照査するかは、適用する基準と設計の考え方で決まるので、理由を書かせる。
        </>,
      ],
      fixed: [
        "note",
        <>同じ(位置の取り方は、直した計算書でも変わらない)。理由を書かせる。</>,
      ],
    },
  ];
  return (
    <Fig
      n="B2.3-5"
      title="照査に用いる断面力: どの位置の値を、どの出力から取ったか"
      caption="案件の架空の計算書 4.1。照査の位置は、部材の端はハンチ(150 mm)の端(節点から、版は 0.325 m、側壁は上 0.325・下 0.350 m)、版の中は正の曲げの最大の位置。"
    >
      <div ref={ref}>
        <CalcSeg v={calc} set={setCalc} />
        <div className="mt-2 grid gap-2 rounded-lg bg-slate-100 p-2">
          <DocPage chap="4.1" title="照査の位置" page="4-1">
            <div className="mx-auto max-w-[480px]">
              <ForceDiagram
                calc={calc}
                kind="M"
                marks={rows.map((w) => [w.k, w.x])}
                hot={pinRow}
              />
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-slate-700">
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                aria-hidden="true"
              >
                <circle
                  cx="9"
                  cy="9"
                  r="6"
                  fill="none"
                  stroke="#7c3aed"
                  strokeWidth="2"
                />
              </svg>
              紫の丸 = 照査する位置(表の 1 行が 1
              つの丸)。表の「位置」を押すと、丸が太くなり模型・図面にも出る。
            </p>
          </DocPage>
          <DocPage chap="4.1" title="照査に用いる断面力" page="4-1">
            <p className="mt-0.5 text-[11.5px] text-slate-600">
              照査の位置: 部材の端 = ハンチの端、版の中 = 正の曲げの最大の位置。
            </p>
            <DocTable
              head={["部材", "位置", "x (m)", "M", "S", "N"]}
              rows={rows.map((w, i) => {
                const f = r.members[w.k].at(w.x);
                return [
                  w.name,
                  <LocTok
                    key="p"
                    v={w.pos}
                    id={`r${i}`}
                    owner={O}
                    plain
                    loc={{
                      points: [
                        {
                          at: ptOf(w.k, w.x),
                          text: `${w.name} ${w.pos} M = ${f1(f.M)}`,
                        },
                      ],
                    }}
                  />,
                  f3(w.xs),
                  f1(f.M),
                  f1(Math.abs(f.V)),
                  f1(f.N),
                ];
              })}
              mark={
                look !== null ? lookRows[look] : pinRow >= 0 ? [pinRow] : []
              }
              bad={bad}
            />
            <p className="mt-1 text-[11.5px] text-slate-600">
              x = 版は左端、側壁は下端からの距離。M は内側引張を正(kN·m)、S・N
              は kN。
            </p>
          </DocPage>
        </div>
        <Checks
          items={items}
          owner={O}
          calc={calc}
          opened={opened}
          setOpened={setOpened}
        />
      </div>
    </Fig>
  );
}

// ======================================================================
/** 図B2.3-6: 計算のログ(エラー・警告・荷重と反力の総和) */
export function LogFig() {
  const O = "log";
  const [calc, setCalc] = useState<Calc>("recv");
  const [opened, setOpened] = useState([false, false, false]);
  const ref = useRef<HTMLDivElement>(null);
  const look = useLook(O);
  const r = boxFrame(optOf(calc));
  const rR = boxFrame(RECEIVED);
  const focus: Focus = {
    key: `log-${calc}`,
    caption: `図B2.3-6 計算のログ(${calcName(calc)})`,
    view: "front",
    layers: {
      soil: "ghost",
      concrete: "solid",
      rebar: false,
      water: false,
      surcharge: false,
    },
    loads: { frame: true },
  };
  useLinkFocus(ref, focus);
  const n = (v: number) => (v + 0).toFixed(3).padStart(10);
  const sumPx = -r.R.H0;
  const sumPy = -(r.R.V0 + r.R.V1);
  const warn = Math.abs(r.R.H0) > 0.01 || Math.abs(r.R.V0 + r.R.V1) > 0.01;
  const Hs = ((rR.ld.pTop + rR.ld.pBot) / 2) * HGT;
  const locPx: Partial<Focus> = {
    loads: { frame: true, earth: calc === "recv" ? "reversed" : "on" },
    tags: [
      {
        at: [SEC.cx, SEC.yB - 0.9, 0.1],
        text:
          calc === "recv"
            ? "左右の土圧が同じ向き → 打ち消し合わない"
            : "左右の土圧が打ち消し合う",
        tone: "violet",
      },
    ],
  };
  const locPy: Partial<Focus> = {
    loads: { frame: true, topLoad: true },
    hi: ["top"],
    hiTone: "amber",
    tags: [
      {
        at: [SEC.cx, SEC.gl - 0.55, 0.1],
        text:
          calc === "recv"
            ? "頂版の荷重に活荷重 10 kN/m² が無い"
            : "頂版の荷重(活荷重を含む)",
        tone: "violet",
      },
    ],
  };
  const T = (v: string, id: string, loc: Partial<Focus>) => (
    <LocTok v={v} id={id} owner={O} plain loc={loc} />
  );
  const lines: [ReactNode, "n" | "w" | "h", string?][] = [
    ["*** FRAME-2D  骨組解析(架空のプログラム)  ***", "h"],
    ["入力の確認", "h"],
    ["  節点数   4    部材数   4    拘束の自由度   3    荷重ケース  1", "n"],
    [`  材料 1   E = ${sci(BOX.Ec, 3)} kN/m2`, "n"],
    ["", "n"],
    ["荷重の総和(ケース 1 常時)", "h", "sum"],
    [
      <>
        {"  ΣPx = "}
        {T(n(sumPx), "px", locPx)}
        {" kN     ΣPy = "}
        {T(n(sumPy), "py", locPy)}
        {" kN"}
      </>,
      warn ? "w" : "n",
      "sum",
    ],
    ["反力の総和", "h", "sum"],
    [
      <>
        {"  ΣRx = "}
        {T(n(r.R.H0), "rx", {
          loads: { frame: true, react: true },
          points: [{ at: [0, 0], text: "節点 1 の水平の反力" }],
        })}
        {" kN     ΣRy = "}
        {T(n(r.R.V0 + r.R.V1), "ry", {
          loads: { frame: true, react: true },
          points: [
            { at: [0, 0], text: "節点 1・2 の鉛直の反力" },
            { at: [SPAN, 0] },
          ],
        })}
        {" kN"}
      </>,
      warn ? "w" : "n",
      "sum",
    ],
    ["", "n"],
    ...(warn
      ? ([
          [
            "*** WARNING W-105: 拘束点に反力が生じた。荷重が釣り合っていない",
            "w",
            "warn",
          ],
          ["    可能性がある(節点 1・2)。", "w", "warn"],
          [
            <>
              {"*** WARNING W-221: 最大の水平変位 節点 3  DX = "}
              {T(`${f3(r.u[6] * 1000)} mm`, "dx", {
                points: [{ at: NODE_XY[2], text: "節点 3 が右へ動く" }],
              })}
            </>,
            "w",
            "warn",
          ],
        ] as [ReactNode, "w", string][])
      : ([["  警告なし", "n", "warn"]] as [string, "n", string][])),
    ["", "n"],
    ["計算終了(正常終了)", "h", "end"],
  ];
  const lookTag =
    look === 0 ? "sum" : look === 1 ? "warn" : look === 2 ? "end" : "";
  const items: CheckItem[] = [
    {
      q: (
        <>
          荷重の総和と反力の総和は、いくらになるはずか(地盤反力も荷重として入れている)。
        </>
      ),
      look: (
        <>
          ログの「荷重の総和」「反力の総和」の 2
          行(値を押すと、模型・図面でその荷重が出る)。2
          つはいつも同じ大きさ・逆の符号で出る(電算は必ず釣り合わせて解く)ので、比べるのは自分で数えた値(ここでは
          0)。
        </>
      ),
      loc: locPx,
      recv: [
        "ng",
        <>
          両方とも 0 になるはず。ΣPx = {f2(-rR.R.H0)} = 片側の土圧の合力{" "}
          {f2(Hs)} の 2 倍(右の側壁の土圧の向きが逆)、ΣPy ={" "}
          {f2(-(rR.R.V0 + rR.R.V1))} = 活荷重 10 × {SPAN}
          (頂版の活荷重の入れ忘れ)。図B2.3-2 の手順 3 と同じ値。
        </>,
      ],
      fixed: ["ok", <>荷重の総和・反力の総和とも 0。</>],
    },
    {
      q: <>計算書の本文に、このログ(警告の一覧)と、その扱いが載っているか。</>,
      look: (
        <>
          計算書の目次・付録と、ログの警告(WARNING)の行。出力の全体のページ数も。
        </>
      ),
      loc: {
        points: [
          { at: NODE_XY[0], text: "警告の出た支点" },
          { at: NODE_XY[1] },
        ],
      },
      recv: [
        "ng",
        <>
          本文には載っていなかった(この図は、受け取った後に求めて出させた付録)。
          <b>
            警告が出たら、全部を一覧にし、無害と判断した理由か、直した内容を書かせる
          </b>
          。
        </>,
      ],
      fixed: [
        "ok",
        <>警告は出ていない。ログを付録として付けさせ、ページ数も確かめる。</>,
      ],
    },
    {
      q: <>最後の「計算終了(正常終了)」から、何が言えるか。</>,
      look: <>ログの最後の行。</>,
      recv: [
        "note",
        <>
          計算が最後まで進んだことだけ。入力の値や荷重の向きが正しいことは保証しない(この計算書も、誤りがあるのに正常終了)。
        </>,
      ],
      fixed: [
        "note",
        <>
          同じ。正常終了は、剛性が特異で解けない・入力の形式が違う、といった異常が無いという意味だけ。
        </>,
      ],
    },
  ];
  return (
    <Fig
      n="B2.3-6"
      title="計算のログ: 「正常終了」は、答えが正しいという意味ではない"
      caption="架空の骨組解析のプログラムのログ(書式は説明のための例、値は案件の計算)。受け取った計算書には無く、後から求めて出させた付録。下線の値は、押すと模型・図面でその荷重・場所が出る。"
    >
      <div ref={ref}>
        <CalcSeg v={calc} set={setCalc} />
        <div className="mt-2 rounded-lg bg-slate-100 p-2">
          <DocPage chap="付録 A" title="計算のログ(出力の抜き出し)" page="A-1">
            <pre className="mt-1 overflow-x-auto rounded bg-slate-900 px-3 py-2 font-mono text-[12px] leading-[1.55] text-slate-200">
              {lines.map(([t, k, g], i) => (
                <div
                  key={i}
                  className={`${k === "w" ? "text-amber-300" : k === "h" ? "text-sky-300" : ""} ${g && g === lookTag ? "bg-violet-500/30" : ""}`}
                >
                  {t || " "}
                </div>
              ))}
            </pre>
          </DocPage>
        </div>
        <Checks
          items={items}
          owner={O}
          calc={calc}
          opened={opened}
          setOpened={setOpened}
        />
      </div>
    </Fig>
  );
}
