// 計算書の図: 骨組のモデル・荷重の入力・曲げモーメント図・せん断力図(骨組の解析から描く)。
// 図の中の数字は、押すと求め方が出る。
import type { ReactNode } from "react";
import { HGT, SPAN, boxFrame } from "../../units/boxcase.ts";
import type { BoxOpt } from "../../units/boxcase.ts";
import { f2 } from "../../units/caseDerive.ts";
import { Val } from "../../ui/derive.tsx";
import { corner, slabMid } from "../der.ts";
import { dv } from "../kit.tsx";
import { HiBox } from "./core.tsx";

const FK = 64; // 1 m の px
const PX = 120;
const PY = 70;
const WW = PX * 2 + SPAN * FK;
const HH = PY * 2 + HGT * FK;
const X = (x: number) => PX + x * FK;
const Y = (y: number) => PY + (HGT - y) * FK;
type P = [number, number];
/** 部材 k の始点・向き・内向きの法線(骨組の座標、y は上向き) */
const MEM: { s: P; u: P; n: P }[] = [
  { s: [0, 0], u: [1, 0], n: [0, 1] },
  { s: [SPAN, 0], u: [0, 1], n: [-1, 0] },
  { s: [SPAN, HGT], u: [-1, 0], n: [0, -1] },
  { s: [0, HGT], u: [0, -1], n: [1, 0] },
];
const at = (k: number, x: number, off = 0): P => {
  const m = MEM[k];
  return [m.s[0] + m.u[0] * x + m.n[0] * off, m.s[1] + m.u[1] * x + m.n[1] * off];
};
const sv = (p: P) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`;

function Frame({ thin = false }: { thin?: boolean }) {
  return (
    <rect x={X(0)} y={Y(HGT)} width={SPAN * FK} height={HGT * FK} fill="none" stroke="#0f172a" strokeWidth={thin ? 1.4 : 2.4} />
  );
}
function Svg({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${WW.toFixed(0)} ${HH.toFixed(0)}`} className="mx-auto mt-2 block w-full max-w-[460px]" role="img" aria-label={label}>
      {children}
    </svg>
  );
}
const NODE = ["①", "②", "③", "④"];
const NODE_AT: P[] = [
  [0, 0],
  [SPAN, 0],
  [SPAN, HGT],
  [0, HGT],
];

/** 3.1 骨組のモデル: 節点・部材・仮の支点・寸法 */
export function ModelFig() {
  return (
    <Svg label="骨組のモデル">
      <Frame />
      {NODE_AT.map((p, i) => (
        <g key={i}>
          <circle cx={X(p[0])} cy={Y(p[1])} r={4} fill="#0f172a" />
          <text x={X(p[0]) + (p[0] === 0 ? -10 : 10)} y={Y(p[1]) + (p[1] === 0 ? 16 : -8)} textAnchor={p[0] === 0 ? "end" : "start"} fontSize={14} fill="#0f172a">
            {NODE[i]}
          </text>
        </g>
      ))}
      {[0, 1, 2, 3].map((k) => {
        const p = at(k, k % 2 === 0 ? SPAN / 2 : HGT / 2, 0.28);
        return (
          <g key={k}>
            <rect x={X(p[0]) - 10} y={Y(p[1]) - 10} width={20} height={20} fill="white" stroke="#334155" />
            <text x={X(p[0])} y={Y(p[1]) + 5} textAnchor="middle" fontSize={12} fill="#334155">
              {k + 1}
            </text>
          </g>
        );
      })}
      {/* 仮の支点: 節点 ① はピン、② はローラー */}
      <path d={`M${X(0)},${Y(0)} l-9,15 h18 z`} fill="none" stroke="#475569" strokeWidth={1.4} />
      <path d={`M${X(SPAN)},${Y(0)} l-9,13 h18 z`} fill="none" stroke="#475569" strokeWidth={1.4} />
      <circle cx={X(SPAN) - 5} cy={Y(0) + 17} r={3} fill="none" stroke="#475569" />
      <circle cx={X(SPAN) + 5} cy={Y(0) + 17} r={3} fill="none" stroke="#475569" />
      {/* 寸法 */}
      <line x1={X(0)} x2={X(SPAN)} y1={Y(0) + 34} y2={Y(0) + 34} stroke="#64748b" />
      <text x={X(SPAN / 2)} y={Y(0) + 48} textAnchor="middle" fontSize={12} fill="#334155">
        L = {f2(SPAN)} m(側壁の中心の間)
      </text>
      <line x1={X(SPAN) + 40} x2={X(SPAN) + 40} y1={Y(0)} y2={Y(HGT)} stroke="#64748b" />
      <text x={X(SPAN) + 46} y={Y(HGT / 2)} fontSize={12} fill="#334155">
        H = {HGT.toFixed(3)}
      </text>
      <text x={X(SPAN) + 46} y={Y(HGT / 2) + 15} fontSize={11} fill="#64748b">
        m
      </text>
    </Svg>
  );
}

/** 3.2・3.3 荷重の入力の図(右の側壁の向きは、入力の符号のとおり) */
export function LoadFig({ o, case: cs }: { o: BoxOpt; case: 1 | 2 }) {
  const f = boxFrame(o);
  const L = f.ld;
  const s = 0.42; // 1 kN/m² の px
  const xs = Array.from({ length: 9 }, (_, i) => (SPAN * (i + 0.5)) / 9);
  const hs = Array.from({ length: 7 }, (_, i) => (HGT * (i + 0.5)) / 7);
  const pAt = (y: number) => L.pBot + ((L.pTop - L.pBot) * y) / HGT;
  const rev = L.pRight < 0;
  return (
    <Svg label={`荷重の入力(ケース ${cs})`}>
      <defs>
        <marker id={`ah${cs}`} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={6} markerHeight={6} orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="#b45309" />
        </marker>
        <marker id={`ar${cs}`} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={6} markerHeight={6} orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="#be123c" />
        </marker>
      </defs>
      <Frame thin />
      {/* 頂版: 下向き */}
      {xs.map((x) => (
        <line key={x} x1={X(x)} x2={X(x)} y1={Y(HGT) - L.top * s - 2} y2={Y(HGT) - 2} stroke="#b45309" markerEnd={`url(#ah${cs})`} />
      ))}
      <text x={X(SPAN / 2)} y={Y(HGT) - L.top * s - 8} textAnchor="middle" fontSize={12.5} fill="#92400e">
        {f2(L.top)} kN/m²
      </text>
      {/* 底版: 地盤の反力 − 底版の自重(上向き) */}
      {xs.map((x) => (
        <line key={x} x1={X(x)} x2={X(x)} y1={Y(0) + L.bot * s * 0.6 + 2} y2={Y(0) + 2} stroke="#b45309" markerEnd={`url(#ah${cs})`} />
      ))}
      <text x={X(SPAN / 2)} y={Y(0) + L.bot * s * 0.6 + 16} textAnchor="middle" fontSize={12.5} fill="#92400e">
        {f2(L.bot)} kN/m²
      </text>
      {/* 左の側壁: 右向き(内向き) */}
      {hs.map((y) => (
        <line key={y} x1={X(0) - pAt(y) * s - 2} x2={X(0) - 2} y1={Y(y)} y2={Y(y)} stroke="#b45309" markerEnd={`url(#ah${cs})`} />
      ))}
      <text x={X(0) - L.pTop * s - 6} y={Y(HGT) + 4} textAnchor="end" fontSize={12} fill="#92400e">
        {f2(L.pTop)}
      </text>
      <text x={X(0) - L.pBot * s - 6} y={Y(0)} textAnchor="end" fontSize={12} fill="#92400e">
        {f2(L.pBot)}
      </text>
      {/* 右の側壁: 入力の向きのとおり */}
      {hs.map((y) =>
        rev ? (
          <line key={y} x1={X(SPAN) - pAt(y) * s - 2} x2={X(SPAN) - 2} y1={Y(y)} y2={Y(y)} stroke="#be123c" markerEnd={`url(#ar${cs})`} />
        ) : (
          <line key={y} x1={X(SPAN) + pAt(y) * s + 2} x2={X(SPAN) + 2} y1={Y(y)} y2={Y(y)} stroke="#b45309" markerEnd={`url(#ah${cs})`} />
        ),
      )}
      <text x={rev ? X(SPAN) - L.pTop * s - 6 : X(SPAN) + L.pTop * s + 6} y={Y(HGT) + 4} textAnchor={rev ? "end" : "start"} fontSize={12} fill={rev ? "#9f1239" : "#92400e"}>
        {f2(rev ? -L.pTop : L.pTop)}
      </text>
      <text x={rev ? X(SPAN) - L.pBot * s - 6 : X(SPAN) + L.pBot * s + 6} y={Y(0)} textAnchor={rev ? "end" : "start"} fontSize={12} fill={rev ? "#9f1239" : "#92400e"}>
        {f2(rev ? -L.pBot : L.pBot)}
      </text>
      <HiBox id="right" x={X(SPAN) - L.pBot * s - 52} y={Y(HGT) - 12} w={L.pBot * s * 2 + 104} h={HGT * FK + 26} />
      <text x={6} y={HH - 6} fontSize={10.5} fill="#64748b">
        単位 kN/m²。矢印の長さは値に比例。
      </text>
    </Svg>
  );
}

const memDv = (o: BoxOpt, k: number, x: number, what: string, kind: "M" | "V", label: string) => {
  const r = boxFrame(o).members[k].at(x);
  return dv(`${what}の${kind === "M" ? "曲げ" : "せん断力"}(${label})`, [String.raw`\text{骨組の解析}\quad ${f2(kind === "M" ? r.M : r.V)}\ \text{${kind === "M" ? "kN·m" : "kN"}}`], kind === "M" ? "正 = 内側が引っ張られる、負 = 外側が引っ張られる。奥行き 1 m あたり。" : "部材の内向きを正とした、部材の中のせん断力。奥行き 1 m あたり。");
};

/** 4 章の断面力の図(曲げは引っ張られる側に描く) */
export function ForceFig({ o, kind, label }: { o: BoxOpt; kind: "M" | "V"; label: string }) {
  const f = boxFrame(o);
  const val = (k: number, x: number) => (kind === "M" ? f.members[k].at(x).M : f.members[k].at(x).V);
  let mx = 1;
  for (let k = 0; k < 4; k++) for (let i = 0; i <= 40; i++) mx = Math.max(mx, Math.abs(val(k, (f.members[k].len * i) / 40)));
  const sc = 0.5 / mx; // 最大で 0.5 m
  const col = kind === "M" ? "#1d4ed8" : "#0f766e";
  const polys = [0, 1, 2, 3].map((k) => {
    const len = f.members[k].len;
    const pts: P[] = [];
    for (let i = 0; i <= 48; i++) {
      const x = (len * i) / 48;
      pts.push(at(k, x, val(k, x) * sc));
    }
    return [at(k, 0), ...pts, at(k, len)].map(sv).join(" ");
  });
  const unit = kind === "M" ? "kN·m" : "kN";
  // 曲げ: 4 つの隅と各部材の中央。せん断: 各部材の両端
  const labels: { p: P; v: ReactNode; anchor: "start" | "end" | "middle" }[] = [];
  if (kind === "M") {
    // 隅の値は、図の外の斜めの位置に引出し線で出す(図と重ならない)
    const c = [
      { k: 0, x: 0, w: "BL" as const, p: [-0.62, -0.66] as P, a: "end" as const },
      { k: 0, x: SPAN, w: "BR" as const, p: [SPAN + 0.62, -0.66] as P, a: "start" as const },
      { k: 2, x: 0, w: "TR" as const, p: [SPAN + 0.62, HGT + 0.6] as P, a: "start" as const },
      { k: 2, x: SPAN, w: "TL" as const, p: [-0.62, HGT + 0.6] as P, a: "end" as const },
    ];
    c.forEach((q) =>
      labels.push({
        p: q.p,
        anchor: q.a,
        v: (
          <Val how={corner(o, q.w, label)} fontSize={12.5} fill={col} fontWeight={700}>
            {f2(val(q.k, q.x))}
          </Val>
        ),
      }),
    );
    labels.push({ p: [SPAN / 2, 0.62], anchor: "middle", v: <Val how={slabMid(o, 0, label)} fontSize={12.5} fill={col}>{f2(val(0, SPAN / 2))}</Val> });
    labels.push({ p: [SPAN / 2, HGT - 0.72], anchor: "middle", v: <Val how={slabMid(o, 2, label)} fontSize={12.5} fill={col}>{f2(val(2, SPAN / 2))}</Val> });
    labels.push({ p: [0.62, HGT / 2], anchor: "start", v: <Val how={memDv(o, 3, HGT / 2, "左の側壁の中央", "M", label)} fontSize={12.5} fill={col}>{f2(val(3, HGT / 2))}</Val> });
    labels.push({ p: [SPAN - 0.62, HGT / 2], anchor: "end", v: <Val how={memDv(o, 1, HGT / 2, "右の側壁の中央", "M", label)} fontSize={12.5} fill={col}>{f2(val(1, HGT / 2))}</Val> });
  } else {
    const NAME = ["底版", "右の側壁", "頂版", "左の側壁"];
    const ENDS = [
      ["左の端", "右の端"],
      ["下の端", "上の端"],
      ["右の端", "左の端"],
      ["上の端", "下の端"],
    ];
    for (let k = 0; k < 4; k++) {
      const len = f.members[k].len;
      [0.32, len - 0.32].forEach((x, e) => {
        const v = val(k, e === 0 ? 0 : len);
        // 図が出る側の反対に置く(図と重ならない)
        const inside = v < 0;
        labels.push({
          p: at(k, x, inside ? 0.3 : -0.3),
          anchor: k === 1 ? (inside ? "end" : "start") : k === 3 ? (inside ? "start" : "end") : "middle",
          v: (
            <Val how={memDv(o, k, e === 0 ? 0 : len, `${NAME[k]}の${ENDS[k][e]}`, "V", label)} fontSize={12} fill={col}>
              {f2(v)}
            </Val>
          ),
        });
      });
    }
  }
  return (
    <Svg label={`${kind === "M" ? "曲げモーメント図" : "せん断力図"}(${label})`}>
      {polys.map((pp, k) => (
        <polygon key={k} points={pp} fill={col} fillOpacity={0.14} stroke={col} strokeWidth={1.6} pointerEvents="none" />
      ))}
      <Frame />
      {kind === "M" && (
        <>
          {[
            [0, 0, -0.6, -0.6],
            [SPAN, 0, SPAN + 0.6, -0.6],
            [SPAN, HGT, SPAN + 0.6, HGT + 0.56],
            [0, HGT, -0.6, HGT + 0.56],
          ].map(([a, b, c2, d], i) => (
            <line key={i} x1={X(a)} y1={Y(b)} x2={X(c2)} y2={Y(d)} stroke="#94a3b8" strokeDasharray="3 3" />
          ))}
          <HiBox id="BL" x={X(-0.62) - 66} y={Y(-0.66) - 14} w={72} h={24} />
          <HiBox id="BR" x={X(SPAN + 0.62) - 6} y={Y(-0.66) - 14} w={72} h={24} />
        </>
      )}
      {labels.map((l, i) => {
        const [x, y] = l.p;
        return (
          <g key={i} transform={`translate(${X(x).toFixed(1)},${(Y(y) + 4).toFixed(1)})`} textAnchor={l.anchor}>
            {l.v}
          </g>
        );
      })}
      <text x={6} y={HH - 6} fontSize={10.5} fill="#64748b">
        単位 {unit}(奥行き 1 m)。{kind === "M" ? "引っ張られる側に描く。" : "部材の内向きを正。"}
      </text>
    </Svg>
  );
}
