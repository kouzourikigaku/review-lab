// B2-3 の学習項目 3 以降の図: 案件の計算書のページ(モデル図・入力・断面力図・変形図・照査位置の断面力・計算のログ)を開いて確かめる
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { C, Fig } from "../doc/ui.tsx";
import {
  BOX,
  HGT,
  RECEIVED,
  SITE,
  SPAN,
  boxFrame,
  deformShape,
} from "./boxcase.ts";
import type { MemberResult } from "./boxcase.ts";
import { DocPage, DocTable, Mark } from "./boxKit.tsx";
import { f1, f2, f3 } from "./caseDerive.ts";
import { useLinkFocus } from "./structure.tsx";
import type { Focus } from "./structTypes.ts";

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

/** 受け取った計算書・直した計算書の切り替え */
function CalcSeg({ v, set }: { v: Calc; set: (c: Calc) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5 text-[13px]">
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

/** 確かめる項目(問い → 押すと答え) */
function Checks({ items }: { items: { q: ReactNode; a: ReactNode }[] }) {
  const [open, setOpen] = useState<boolean[]>(items.map(() => false));
  return (
    <ol className="mt-2 space-y-1.5">
      {items.map((it, i) => (
        <li
          key={i}
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[14px] leading-relaxed"
        >
          <p>
            <Mark n={i + 1} /> {it.q}
          </p>
          {open[i] ? (
            <p
              className="mt-1 rounded-md border border-rose-200 bg-white px-2 py-1.5"
              aria-live="polite"
            >
              {it.a}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(open.map((v, k) => (k === i ? true : v)))}
              className="mt-1 min-h-[30px] rounded-md border border-rose-400 bg-white px-2.5 text-[13px] font-bold text-rose-700"
            >
              答え合わせ
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------- 計算書の図: 骨組・支点・番号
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
}: {
  calc: Calc;
  kind: Kind;
  marks?: [number, number][];
}) {
  const r = boxFrame(optOf(calc));
  const col = calc === "recv" ? C.red : C.teal;
  const lab = (
    x: number,
    y: number,
    v: string,
    anchor: "start" | "end" | "middle" = "middle",
  ) => (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={11.5}
      fontWeight={700}
      fill={col}
      style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}
    >
      {v}
    </text>
  );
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
                {lab(px, py + 4, (v > 0 ? "+" : "") + f1(v))}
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
            r={6}
            fill="none"
            stroke="#7c3aed"
            strokeWidth={2}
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
/** 図B2.3-3: 入力データとモデル図(計算書 3.1・3.2) */
export function InputFig() {
  const [calc, setCalc] = useState<Calc>("recv");
  const ref = useRef<HTMLDivElement>(null);
  const focus: Focus = {
    key: `input-${calc}`,
    caption: `図B2.3-3 モデル図と入力(${calc === "recv" ? "受け取った" : "直した"}計算書)`,
    view: "front",
    layers: {
      soil: "ghost",
      concrete: "ghost",
      rebar: false,
      water: false,
      surcharge: false,
    },
    loads: { frame: true },
    hi: calc === "recv" ? ["bottom"] : undefined,
    tags: NODES.map(([x, y, n]) => ({
      at: [x + (x > 0 ? 0.35 : -0.35), y + (y > 0 ? 0.3 : -0.3), 0.1],
      text: `節点 ${n}`,
      tone: "navy",
    })),
  };
  useLinkFocus(ref, focus);
  const tb = calc === "recv" ? 0.35 : BOX.tBot;
  const ts = [tb, BOX.tWall, BOX.tTop, BOX.tWall];
  const I = (t: number) => sci(t ** 3 / 12, 3);
  return (
    <Fig
      n="B2.3-3"
      title="モデル図と入力: 番号の付いた骨組を、図面と 1 つずつ照合する"
      caption="案件の架空の計算書 3.1・3.2。奥行き 1 m あたり。節点・部材の番号と、仮の支点・荷重の入れ方は、電算の骨組解析でよく使う形の例。"
    >
      <div ref={ref}>
        <CalcSeg v={calc} set={setCalc} />
        <div className="mt-2 grid gap-2 rounded-lg bg-slate-100 p-2">
          <DocPage chap="3.1" title="解析モデル" page="3-1">
            <div className="mx-auto max-w-[480px]">
              <ModelDiagram calc={calc} />
            </div>
            <p className="mt-1 text-[11.5px] leading-snug text-slate-600">
              部材の中心線で骨組を作る。底版の下の地盤反力は等分布の荷重として入れ、骨組が動かないよう、節点
              1(ピン)・節点 2(ローラー)に仮の支点を置く。
            </p>
          </DocPage>
          <DocPage chap="3.2" title="節点・部材・断面" page="3-2">
            <DocTable
              head={["節点", "X (m)", "Y (m)", "支点"]}
              rows={[
                ["1", "0.000", "0.000", "ピン(仮)"],
                ["2", f3(SPAN), "0.000", "ローラー(仮)"],
                ["3", f3(SPAN), f3(HGT), "—"],
                ["4", "0.000", f3(HGT), "—"],
              ]}
            />
            <DocTable
              head={["部材", "節点", "t (m)", "A (m²)", "I (m⁴)"]}
              rows={["底版", "右側壁", "頂版", "左側壁"].map((n, i) => [
                `${i + 1} ${n}`,
                ["1-2", "2-3", "3-4", "4-1"][i],
                f3(ts[i]),
                f3(ts[i]),
                I(ts[i]),
              ])}
              mark={[0]}
              bad={calc === "recv" ? [0] : []}
            />
            <p className="mt-1 text-[11.5px] text-slate-600">
              E = {sci(BOX.Ec, 2)} kN/m²。A = t × 1.0、I = t³ / 12(奥行き 1 m)。
            </p>
          </DocPage>
        </div>
        <Checks
          items={[
            {
              q: (
                <>
                  節点の座標から骨組の寸法を読み、一般図と合うか(幅 = 内空 +
                  側壁の厚さ、高さ = 内空 + 頂版・底版の厚さの半分ずつ)。
                </>
              ),
              a: (
                <>
                  合う。{f3(SPAN)} = 3.000 + 0.350、{f3(HGT)} = 2.500 + 0.175 +
                  0.200(底版 400 mm
                  で計算した高さ)。座標の表だけを見ていると、ここで「合っている」と止まりやすい。
                </>
              ),
            },
            {
              q: (
                <>
                  部材の表の厚さ・断面二次モーメントを、一般図の断面から再計算して照合する。
                </>
              ),
              a: (
                <>
                  {calc === "recv" ? (
                    <>
                      <b>部材 1(底版)が t = 0.350</b>。一般図は 400 mm で、I は
                      0.4³/12 = 5.333E-03 のはずが 3.573E-03(0.67 倍)。座標(高さ
                      2.875)は 400 で作ってあるので、断面の表だけの入力の誤り。
                    </>
                  ) : (
                    <>
                      直した計算書では全部が一般図と合う(底版 0.400、I =
                      5.333E-03)。
                    </>
                  )}
                </>
              ),
            },
            {
              q: <>支点の条件が、構造の実際と計算の考え方に合っているか。</>,
              a: (
                <>
                  この骨組は、地盤反力を荷重として入れ、仮の支点は骨組が動かないよう止めているだけ。
                  <b>荷重が釣り合っていれば仮の支点の反力は 0</b>
                  になる(図B2.3-2 の手順 3)。地盤をばねで支える計算もある(
                  <a href="#B3-3" className="font-bold text-comp underline">
                    B3-3
                  </a>
                  )。どちらの考え方かを、モデル図と説明で確かめる。
                </>
              ),
            },
          ]}
        />
      </div>
    </Fig>
  );
}

// ======================================================================
/** 図B2.3-4: 断面力図と変形図(計算書 3.6・3.7) */
export function ForceFig() {
  const [calc, setCalc] = useState<Calc>("recv");
  const [kind, setKind] = useState<Kind>("M");
  const ref = useRef<HTMLDivElement>(null);
  const focus: Focus = {
    key: `force-${calc}-${kind}`,
    caption: `図B2.3-4 ${KIND_NAME[kind]}(${calc === "recv" ? "受け取った" : "直した"}計算書)`,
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
        ? { moment: calc === "recv" ? "both" : "good" }
        : { frame: true },
  };
  useLinkFocus(ref, focus);
  const r = boxFrame(optOf(calc));
  const ld = r.ld;
  return (
    <Fig
      n="B2.3-4"
      title="断面力図と変形図: 4 つの図の形と値を、手で予想できる値と比べる"
      caption="案件の架空の計算書 3.6・3.7。断面力は骨組の解析の結果(奥行き 1 m あたり)。"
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
              <ForceDiagram calc={calc} kind={kind} />
            </div>
          </DocPage>
        </div>
        <Checks
          items={[
            {
              q: (
                <>
                  曲げモーメント図:
                  左右対称か。隅は負(外側引張)・版の中央は正か。頂版の「隅の大きさ
                  + 中央」は wL²/8 になるか。
                </>
              ),
              a: (
                <>
                  直した計算書は対称で、頂版は 41.7 + 35.6 = 77.3 = 55.08 ×
                  3.35² /
                  8。受け取った計算書は左右で違い、右上・左下以外の隅で符号が逆になる所がある(図B2.3-2
                  の手順 4)。
                </>
              ),
            },
            {
              q: (
                <>
                  軸力図: 側壁の軸力の上端は、頂版の荷重の半分(w × L /
                  2)と合うか。頂版の軸力は、側壁の上の方の土圧を受け持つ大きさか。
                </>
              ),
              a: (
                <>
                  直した計算書では側壁の上端{" "}
                  {f1(boxFrame().members[1].at(boxFrame().members[1].len).N)} kN
                  = {f2(boxFrame().ld.top)} × {SPAN} / 2 ={" "}
                  {f1((boxFrame().ld.top * SPAN) / 2)}。
                  {calc === "recv" && (
                    <>
                      受け取った計算書は、左の側壁の上端{" "}
                      {f1(r.members[3].at(0).N)}、右{" "}
                      {f1(r.members[1].at(r.members[1].len).N)} kN
                      で、左右で違う(頂版の荷重 {f2(ld.top)} × {SPAN} / 2 ={" "}
                      {f1((ld.top * SPAN) / 2)} とも合わない)。頂版の軸力は{" "}
                      {f1(r.members[2].at(1).N)}{" "}
                      kN(引張)で、土に横から押されている頂版が引っ張られるのは不自然。
                    </>
                  )}
                </>
              ),
            },
            {
              q: (
                <>
                  変形図:
                  左右対称の荷重なのに、横に寄っていないか。頂版は下へ、底版は上へ(内側へ)たわんでいるか。
                </>
              ),
              a: (
                <>
                  {calc === "recv" ? (
                    <>
                      <b>
                        頂版の節点 3・4 が右へ約 {f1(r.u[6] * 1000)} mm
                        寄っている
                      </b>
                      。左右の土圧が打ち消し合っていない(右の側壁の土圧の向きが逆)ので、骨組全体が横に押され、仮の支点がそれを止めている。値は小さくても、形で分かる。
                    </>
                  ) : (
                    <>
                      直した計算書は左右対称で、横には寄らない。頂版の中央は下へ約
                      0.39 mm、底版は上へ約 0.34 mm(内側へ)。
                    </>
                  )}
                </>
              ),
            },
          ]}
        />
      </div>
    </Fig>
  );
}

// ======================================================================
/** 図B2.3-5: 照査に用いる断面力(計算書 4.1): 照査の位置と最大値の位置 */
export function PeakFig() {
  const [calc, setCalc] = useState<Calc>("recv");
  const ref = useRef<HTMLDivElement>(null);
  const r = boxFrame(optOf(calc));
  const [bot, right, top, left] = r.members;
  const face = BOX.tWall / 2 + SITE.haunch; // 照査の位置: 版のハンチの端(節点から)
  const fTop = BOX.tTop / 2 + SITE.haunch; // 側壁の上のハンチの端
  const fBot = BOX.tBot / 2 + SITE.haunch; // 側壁の下のハンチの端
  const peak = (m: MemberResult) => {
    let best = 0;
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
  const rows: [string, string, MemberResult, number, number, number][] = [
    // 名前, 位置, 部材, 部材の x, 部材の番号, 表に出す x(左端・下端から)
    ["頂版", "左のハンチの端", top, SPAN - face, 2, face],
    ["頂版", "正の最大", top, xTop, 2, SPAN - xTop],
    ["頂版", "右のハンチの端", top, face, 2, SPAN - face],
    ["底版", "左のハンチの端", bot, face, 0, face],
    ["底版", "正の最大", bot, xBot, 0, xBot],
    ["底版", "右のハンチの端", bot, SPAN - face, 0, SPAN - face],
    ["左の側壁", "上のハンチの端", left, fTop, 3, HGT - fTop],
    ["左の側壁", "下のハンチの端", left, HGT - fBot, 3, fBot],
    ["右の側壁", "上のハンチの端", right, HGT - fTop, 1, HGT - fTop],
    ["右の側壁", "下のハンチの端", right, fBot, 1, fBot],
  ];
  const focus: Focus = {
    key: `peak-${calc}`,
    caption: `図B2.3-5 照査の位置と断面力(${calc === "recv" ? "受け取った" : "直した"}計算書)`,
    view: "front",
    layers: {
      soil: "ghost",
      concrete: "solid",
      rebar: false,
      water: false,
      surcharge: false,
    },
    loads: { moment: calc === "recv" ? "bad" : "good" },
    hi: ["cornerTL", "cornerTR", "cornerBL", "cornerBR"],
    hiTone: "amber",
  };
  useLinkFocus(ref, focus);
  return (
    <Fig
      n="B2.3-5"
      title="照査に用いる断面力: どの位置の値を、どの出力から取ったか"
      caption="案件の架空の計算書 4.1。照査の位置は、部材の端はハンチ(150 mm)の端(節点から、版は 0.325 m、側壁は上 0.325・下 0.350 m)、版の中は正の曲げの最大の位置。"
    >
      <div ref={ref}>
        <CalcSeg v={calc} set={setCalc} />
        <div className="mt-2 grid gap-2 rounded-lg bg-slate-100 p-2">
          <DocPage chap="4.1" title="照査の位置(紫の丸)" page="4-1">
            <div className="mx-auto max-w-[480px]">
              <ForceDiagram
                calc={calc}
                kind="M"
                marks={rows.map(([, , , x, k]) => [k, x])}
              />
            </div>
          </DocPage>
          <DocPage chap="4.1" title="照査に用いる断面力" page="4-1">
            <DocTable
              head={["部材", "位置", "x (m)", "M", "S", "N"]}
              rows={rows.map(([n, p, m, x, , xs]) => [
                n,
                p,
                f3(xs),
                f1(m.at(x).M),
                f1(Math.abs(m.at(x).V)),
                f1(m.at(x).N),
              ])}
              mark={[1, 4]}
              bad={calc === "recv" ? [1, 4] : []}
            />
            <p className="mt-1 text-[11.5px] text-slate-600">
              x = 版は左端、側壁は下端からの距離。M は内側引張を正(kN·m)、S・N
              は kN。
            </p>
          </DocPage>
        </div>
        <Checks
          items={[
            {
              q: (
                <>
                  版の正の曲げの最大は、どの位置に出ているか。左右対称の構造と荷重なら、どこに出るはずか。
                </>
              ),
              a: (
                <>
                  中央(x = {f3(SPAN / 2)})に出るはず。
                  {calc === "recv" ? (
                    <>
                      受け取った計算書は頂版 x = {f3(SPAN - xTop)}、底版 x ={" "}
                      {f3(xBot)} で、中央からずれている。
                      <b>
                        最大の位置がずれていること自体が、荷重か支点の入力の誤りの印
                      </b>
                      。
                    </>
                  ) : (
                    <>直した計算書は両方とも中央。</>
                  )}
                </>
              ),
            },
            {
              q: (
                <>
                  左右・上下の同じ位置の値が、同じ大きさになっているか(左のハンチの端と右のハンチの端)。
                </>
              ),
              a: (
                <>
                  {calc === "recv" ? (
                    <>
                      頂版の左 {f1(top.at(SPAN - face).M)}・右{" "}
                      {f1(top.at(face).M)}、底版の左 {f1(bot.at(face).M)}・右{" "}
                      {f1(bot.at(SPAN - face).M)}
                      で、大きさも符号も違う。符号が正の所では、照査が内側の鉄筋になり、外側の鉄筋の照査が抜ける(
                      <a href="#B2-4" className="font-bold text-comp underline">
                        B2-4
                      </a>
                      )。
                    </>
                  ) : (
                    <>直した計算書では左右で同じ。</>
                  )}
                </>
              ),
            },
            {
              q: (
                <>
                  照査の位置を節点(部材の中心線の交点)でなく、ハンチの端で取った理由が書かれているか。
                </>
              ),
              a: (
                <>
                  部材の端は、節点の曲げより、部材の面・ハンチの端の曲げの方が小さい。どの位置で照査するかは、適用する基準と設計の考え方で決まるので、計算書に位置と理由を書かせる。
                </>
              ),
            },
          ]}
        />
      </div>
    </Fig>
  );
}

// ======================================================================
/** 図B2.3-6: 計算のログ(エラー・警告・荷重と反力の総和) */
export function LogFig() {
  const [calc, setCalc] = useState<Calc>("recv");
  const ref = useRef<HTMLDivElement>(null);
  const r = boxFrame(optOf(calc));
  const focus: Focus = {
    key: `log-${calc}`,
    caption: `図B2.3-6 計算のログ(${calc === "recv" ? "受け取った" : "直した"}計算書)`,
    view: "front",
    layers: {
      soil: "ghost",
      concrete: "solid",
      rebar: false,
      water: false,
      surcharge: false,
    },
    loads: { frame: true, earth: calc === "recv" ? "reversed" : "on" },
  };
  useLinkFocus(ref, focus);
  const n = (v: number) => (v + 0).toFixed(3).padStart(10);
  const sumPx = -r.R.H0;
  const sumPy = -(r.R.V0 + r.R.V1);
  const warn = Math.abs(r.R.H0) > 0.01 || Math.abs(r.R.V0 + r.R.V1) > 0.01;
  const lines: [string, "n" | "w" | "h"][] = [
    ["*** FRAME-2D  骨組解析(架空のプログラム)  ***", "h"],
    ["入力の確認", "h"],
    ["  節点数   4    部材数   4    拘束の自由度   3    荷重ケース  1", "n"],
    [`  材料 1   E = ${sci(BOX.Ec, 3)} kN/m2`, "n"],
    ["", "n"],
    ["荷重の総和(ケース 1 常時)", "h"],
    [`  ΣPx = ${n(sumPx)} kN     ΣPy = ${n(sumPy)} kN`, warn ? "w" : "n"],
    ["反力の総和", "h"],
    [
      `  ΣRx = ${n(r.R.H0)} kN     ΣRy = ${n(r.R.V0 + r.R.V1)} kN`,
      warn ? "w" : "n",
    ],
    ["", "n"],
    ...(warn
      ? ([
          [
            "*** WARNING W-105: 拘束点に反力が生じた。荷重が釣り合っていない",
            "w",
          ],
          ["    可能性がある(節点 1・2)。", "w"],
          [
            `*** WARNING W-221: 最大の水平変位 節点 3  DX = ${f3(r.u[6] * 1000)} mm`,
            "w",
          ],
        ] as [string, "w"][])
      : ([["  警告なし", "n"]] as [string, "n"][])),
    ["", "n"],
    ["計算終了(正常終了)", "h"],
  ];
  return (
    <Fig
      n="B2.3-6"
      title="計算のログ: 「正常終了」は、答えが正しいという意味ではない"
      caption="架空の骨組解析のプログラムのログ(出力の書式は説明のための例)。値は案件の計算から出している。"
    >
      <div ref={ref}>
        <CalcSeg v={calc} set={setCalc} />
        <div className="mt-2 rounded-lg bg-slate-100 p-2">
          <DocPage chap="付録 A" title="計算のログ(出力の抜き出し)" page="A-1">
            <pre className="mt-1 overflow-x-auto rounded bg-slate-900 px-3 py-2 font-mono text-[12px] leading-[1.55] text-slate-200">
              {lines.map(([t, k], i) => (
                <div
                  key={i}
                  className={
                    k === "w"
                      ? "text-amber-300"
                      : k === "h"
                        ? "text-sky-300"
                        : ""
                  }
                >
                  {t || " "}
                </div>
              ))}
            </pre>
          </DocPage>
        </div>
        <Checks
          items={[
            {
              q: (
                <>
                  荷重の総和と反力の総和は、いくらになるはずか(この骨組は、地盤反力も荷重として入れている)。
                </>
              ),
              a: (
                <>
                  両方とも 0 になるはず。
                  {calc === "recv" && (
                    <>
                      受け取った計算書は ΣPx = {f1(sumPx)}(片側の土圧の合力の 2
                      倍 = 右の側壁の土圧の向きが逆)、ΣPy = {f1(sumPy)}(活荷重
                      10 × 3.35 = 33.5 = 頂版の活荷重の入れ忘れ)。図B2.3-2
                      の手順 3 と同じ値が、ログにも出ている。
                    </>
                  )}
                </>
              ),
            },
            {
              q: (
                <>
                  計算書の本文に、このログ(警告の一覧)と、その扱いが載っているか。
                </>
              ),
              a: (
                <>
                  受け取った計算書の本文には、ログが載っていなかった(この図は、求めて出させた付録)。
                  <b>
                    警告が出たら、全部を一覧にし、無害と判断した理由か、直した内容を書かせる
                  </b>
                  。ログのページを省いていないか、出力の全体のページ数でも確かめる。
                </>
              ),
            },
            {
              q: <>最後の「計算終了(正常終了)」から、何が言えるか。</>,
              a: (
                <>
                  計算が最後まで進んだことだけ。剛性が特異で解けない・入力の形式が違う、といった異常が無いという意味で、入力の値や荷重の向きが正しいことは保証しない。
                </>
              ),
            },
          ]}
        />
      </div>
    </Fig>
  );
}
