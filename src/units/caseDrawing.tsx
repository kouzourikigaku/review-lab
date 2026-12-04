// 通しの案件の図面(一般図の断面、図面の枠と表題欄つき)。図が渡す「いま見ている所」(荷重・強調・注記)と、
// 押した数字(param)の場所を重ねて描く。3D の模型の横・下に置いて、数字を読むための図として使う。
import { C } from "../doc/ui.tsx";
import { Val } from "../ui/derive.tsx";
import {
  BOX,
  HGT,
  RECEIVED,
  SEC,
  SITE,
  SPAN,
  barLines,
  boxFrame,
} from "./boxcase.ts";
import type { BarFace } from "./boxcase.ts";
import { MDiagram, SOIL, SOIL_LINE, mPoints } from "./boxKit.tsx";
import { caseDerivs, f1, f3, pressureAt } from "./caseDerive.ts";
import { AT_BOTTOM, COLUMN_PARAMS } from "./caseParams.ts";
import type { ParamId } from "./caseParams.ts";
import { NAVY, halo } from "./figKit.tsx";
import type { Focus, Layers, Part } from "./structTypes.ts";

const W0 = 620; // 断面の部分の幅
const WS = 920; // 図面の枠の幅(右に設計条件の表)
const H = 492;
const K = 52; // 1 m の px
const GLY = 66; // 地表の y
const CX = 350; // 断面の中心の x
const X = (x: number) => CX + (x - SEC.cx) * K;
const Y = (y: number) => GLY + (SEC.gl - y) * K;
const PS = 0.9; // 圧力の矢印: 1 kN/m² あたりの px(図の中で共通)
const MS = 0.0145; // 曲げの図: 1 kN·m あたりの m
const VS = 0.0095; // せん断力図: 1 kN あたりの m
const VI = "#6d28d9";
const WATER = "#2563eb";
const TAG_COL = {
  red: "#e11d48",
  amber: "#b45309",
  navy: NAVY,
  teal: "#0f766e",
  blue: "#2563eb",
  violet: VI,
} as const;

export function CaseDrawing({
  layers,
  focus,
  param,
  paramDry = false,
  sheet = true,
}: {
  layers: Layers;
  focus: Focus | null;
  param?: ParamId | null;
  /** 押した数字が、地下水を考えない計算(受け取った計算書)の式の数字か */
  paramDry?: boolean;
  sheet?: boolean;
}) {
  const { xL, xR, yB, yT, xiL, xiR, yiB, yiT, gl } = SEC;
  const h = SITE.haunch;
  const gwlY = Y(gl - SITE.gwlDepth);
  const hi = new Set<Part>(focus?.hi ?? []);
  const tone = focus?.hiTone === "amber" ? "#d97706" : "#e11d48";
  const ld = focus?.loads;
  const water =
    layers.water ||
    ld?.earth === "on" ||
    (param != null && COLUMN_PARAMS.has(param));
  const memb: Record<string, [number, number, number, number]> = {
    top: [xL, xR, yiT, yT],
    bottom: [xL, xR, yB, yiB],
    left: [xL, xiL, yB, yT],
    right: [xiR, xR, yB, yT],
  };
  const pHi = (p: ParamId) => param === p;
  const dimCol = (on: boolean) => (on ? VI : "#334155");
  const W = sheet ? WS : W0;
  return (
    <svg
      viewBox={`0 0 ${W} ${sheet ? H : H - 44}`}
      className="h-full w-full select-none"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="一般図の断面"
      style={{ touchAction: "pinch-zoom" }}
    >
      <rect x={0} y={0} width={W} height={H} fill="#fff" pointerEvents="none" />
      {/* 土・道路(先に描き、押せる物の邪魔をしない) */}
      <rect
        x={8}
        y={GLY}
        width={W0 - 16}
        height={Y(yB) + 82 - GLY}
        fill={SOIL}
        fillOpacity={0.55}
        pointerEvents="none"
      />
      {water && (
        <rect
          x={8}
          y={gwlY}
          width={W0 - 16}
          height={Y(yB) + 82 - gwlY}
          fill="#93c5fd"
          fillOpacity={0.18}
          pointerEvents="none"
        />
      )}
      <line
        x1={8}
        y1={GLY}
        x2={W0 - 8}
        y2={GLY}
        stroke={SOIL_LINE}
        strokeWidth={1.2}
        pointerEvents="none"
      />
      <rect
        x={8}
        y={GLY - 5}
        width={W0 - 16}
        height={5}
        fill="#44474d"
        pointerEvents="none"
      />
      <text
        x={W0 - 14}
        y={GLY - 10}
        fontSize={14}
        fill="#334155"
        textAnchor="end"
      >
        GL(道路)
      </text>
      {/* 活荷重 */}
      {(layers.surcharge || pHi("q")) &&
        Array.from({ length: 9 }, (_, i) => CX - 180 + i * 45).map((x) => (
          <path
            key={x}
            d={`M${x},${GLY - 32}V${GLY - 8}m-3.5,-6l3.5,6l3.5,-6`}
            fill="none"
            stroke={pHi("q") ? VI : "#d97706"}
            strokeWidth={pHi("q") ? 2.4 : 1.5}
            pointerEvents="none"
          />
        ))}
      {(layers.surcharge || pHi("q")) && (
        <text
          x={CX}
          y={GLY - 38}
          textAnchor="middle"
          fontSize={14}
          fontWeight={pHi("q") ? 700 : 400}
          fill={pHi("q") ? VI : "#b45309"}
          style={halo}
        >
          活荷重 q = {BOX.live} kN/m²
        </text>
      )}
      {/* 地下水位 */}
      {water && (
        <g pointerEvents="none">
          <line
            x1={8}
            y1={gwlY}
            x2={W0 - 8}
            y2={gwlY}
            stroke={WATER}
            strokeDasharray="7 4"
            strokeWidth={pHi("gwl") ? 2.6 : 1.3}
          />
          <path
            d={`M${W0 - 70},${gwlY - 10}h12l-6,9z`}
            fill="none"
            stroke={WATER}
            strokeWidth={1.3}
          />
          <text
            x={W0 - 76}
            y={gwlY - 4}
            fontSize={14}
            fontWeight={pHi("gwl") ? 700 : 400}
            fill={WATER}
            textAnchor="end"
            style={halo}
          >
            地下水位 GL−{SITE.gwlDepth.toFixed(1)}
          </text>
        </g>
      )}
      {/* 本体 */}
      <path
        d={`M${X(xL)},${Y(yB)}H${X(xR)}V${Y(yT)}H${X(xL)}Z M${X(xiL + h)},${Y(yiB)}L${X(xiL)},${Y(yiB + h)}V${Y(yiT - h)}L${X(xiL + h)},${Y(yiT)}H${X(xiR - h)}L${X(xiR)},${Y(yiT - h)}V${Y(yiB + h)}L${X(xiR - h)},${Y(yiB)}Z`}
        fill={ld?.self ? "#f2c46d" : layers.rebar ? "#f1f5f9" : "#dfe4ea"}
        fillRule="evenodd"
        stroke="#1f2937"
        strokeWidth={1.4}
        pointerEvents="none"
      />
      {Object.entries(memb).map(([p, [x0, x1, y0, y1]]) => {
        const on =
          hi.has(p as Part) ||
          (p === "top" && pHi("tTop")) ||
          (p === "bottom" && pHi("tBot")) ||
          ((p === "left" || p === "right") && pHi("tWall"));
        if (!on) return null;
        const c = hi.has(p as Part) ? tone : VI;
        return (
          <rect
            key={p}
            x={X(x0)}
            y={Y(y1)}
            width={(x1 - x0) * K}
            height={(y1 - y0) * K}
            fill={c}
            fillOpacity={0.3}
            stroke={c}
            strokeWidth={1.5}
            pointerEvents="none"
          />
        );
      })}
      {(["cornerTL", "cornerTR", "cornerBL", "cornerBR"] as Part[]).map((p) => {
        if (!hi.has(p)) return null;
        const cx = p.endsWith("L") ? X(xL) : X(xR);
        const cy = p.includes("T") ? Y(yT) : Y(yB);
        return (
          <circle
            key={p}
            cx={cx}
            cy={cy}
            r={15}
            fill={tone}
            fillOpacity={0.3}
            stroke={tone}
            strokeWidth={1.5}
            pointerEvents="none"
          />
        );
      })}
      {hi.has("soilTop") && (
        <rect
          x={X(xL)}
          y={GLY}
          width={(xR - xL) * K}
          height={Y(yT) - GLY}
          fill="#f59e0b"
          fillOpacity={0.18}
          stroke="#f59e0b"
          strokeDasharray="5 3"
          pointerEvents="none"
        />
      )}
      {layers.rebar && <Rebar />}
      <text
        x={X(SEC.cx)}
        y={Y((yiB + yiT) / 2) + 4}
        textAnchor="middle"
        fontSize={14}
        fill="#334155"
        pointerEvents="none"
      >
        内空 {(BOX.bIn * 1000).toLocaleString()} ×{" "}
        {(BOX.hIn * 1000).toLocaleString()}
      </text>
      <Dims hiCover={pHi("cover")} dimCol={dimCol} pHi={pHi} />
      {ld && (
        <Loads
          focus={focus!}
          quiet={param != null && COLUMN_PARAMS.has(param)}
        />
      )}
      {param && COLUMN_PARAMS.has(param) && (
        <SoilColumn param={param} dry={paramDry} />
      )}
      {(param === "span" || param === "hgt") && <FrameDims which={param} />}
      {focus?.tags?.map((t, i) => (
        <text
          key={i}
          x={X(t.at[0])}
          y={Y(t.at[1]) + 4}
          textAnchor="middle"
          fontSize={14.5}
          fontWeight={700}
          fill={TAG_COL[t.tone ?? "navy"]}
          style={halo}
        >
          {t.text}
        </text>
      ))}
      {focus?.points?.map((p, i) => (
        <g key={i} pointerEvents="none">
          <circle
            cx={X(p.at[0])}
            cy={Y(p.at[1])}
            r={11}
            fill="none"
            stroke={VI}
            strokeWidth={3}
          />
          <circle cx={X(p.at[0])} cy={Y(p.at[1])} r={3.5} fill={VI} />
          {p.text && (
            <text
              x={X(p.at[0])}
              y={Y(p.at[1]) - 17}
              textAnchor="middle"
              fontSize={14.5}
              fontWeight={700}
              fill={VI}
              style={halo}
            >
              {p.text}
            </text>
          )}
        </g>
      ))}
      {sheet && <CondTable param={param ?? null} />}
      {sheet && <TitleBlock />}
    </svg>
  );
}

function Rebar() {
  const bars = barLines();
  const dots: [number, number][] = [];
  (Object.keys(bars) as BarFace[]).forEach((f) => {
    const [x0, y0, x1, y1] = bars[f];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const off = (SITE.bars[f].d + SITE.dist.d) / 2000;
    const n = {
      topOut: [0, -1],
      botOut: [0, 1],
      leftOut: [1, 0],
      rightOut: [-1, 0],
      topIn: [0, 1],
      botIn: [0, -1],
      leftIn: [-1, 0],
      rightIn: [1, 0],
    }[f];
    for (let t = 0.1; t <= len - 0.05; t += SITE.dist.s / 1000)
      dots.push([
        x0 + ((x1 - x0) * t) / len + n[0] * off,
        y0 + ((y1 - y0) * t) / len + n[1] * off,
      ]);
  });
  return (
    <g pointerEvents="none">
      {(Object.keys(bars) as BarFace[]).map((f) => {
        const [x0, y0, x1, y1] = bars[f];
        return (
          <line
            key={f}
            x1={X(x0)}
            y1={Y(y0)}
            x2={X(x1)}
            y2={Y(y1)}
            stroke="#b4530f"
            strokeWidth={SITE.bars[f].d >= 19 ? 1.9 : 1.3}
          />
        );
      })}
      {dots.map(([x, y], i) => (
        <circle key={i} cx={X(x)} cy={Y(y)} r={1.3} fill="#7a4a22" />
      ))}
      <g fontSize={13} fill="#7c2d12" textAnchor="end">
        <text x={X(SEC.xL) - 8} y={Y(SEC.yT) + 9}>
          頂版 外D{SITE.bars.topOut.d}@{SITE.bars.topOut.s} 内D
          {SITE.bars.topIn.d}@{SITE.bars.topIn.s}
        </text>
        <text x={X(SEC.xL) - 8} y={Y(HGT / 2) + 4}>
          側壁 外D{SITE.bars.rightOut.d}@{SITE.bars.rightOut.s} 内D
          {SITE.bars.rightIn.d}@{SITE.bars.rightIn.s}
        </text>
        <text x={X(SEC.xL) - 8} y={Y(SEC.yB) - 1}>
          底版 D{SITE.bars.botIn.d}@{SITE.bars.botIn.s} 配力 D{SITE.dist.d}@
          {SITE.dist.s}
        </text>
      </g>
    </g>
  );
}

/** 一般図の寸法(右に縦の寸法の列、下に横の寸法) */
function Dims({
  hiCover,
  dimCol,
  pHi,
}: {
  hiCover: boolean;
  dimCol: (on: boolean) => string;
  pHi: (p: ParamId) => boolean;
}) {
  const { xL, xR, yB, yT, xiL, xiR, yiB, yiT, gl } = SEC;
  const x = X(xR) + 112;
  const seg = (y0: number, y1: number, text: string, on: boolean) => (
    <g
      key={text + y0}
      stroke={dimCol(on)}
      fill={dimCol(on)}
      pointerEvents="none"
    >
      <path
        d={`M${x},${Y(y0)}V${Y(y1)}M${x - 4},${Y(y0)}h8M${x - 4},${Y(y1)}h8`}
        fill="none"
        strokeWidth={on ? 2 : 1}
      />
      <text
        x={x + 7}
        y={(Y(y0) + Y(y1)) / 2 + 4}
        fontSize={14}
        fontWeight={on ? 700 : 400}
        stroke="none"
      >
        {text}
      </text>
    </g>
  );
  const yb = Y(yB) + 96;
  return (
    <>
      {seg(yT, gl, "2,000", hiCover)}
      {seg(yiT, yT, "350", pHi("tTop"))}
      {seg(yiB, yiT, "2,500", false)}
      {seg(yB, yiB, "400", pHi("tBot"))}
      <g stroke="#334155" fill="#334155" pointerEvents="none">
        <path
          d={`M${X(xL)},${yb}H${X(xR)}M${X(xL)},${yb - 4}v8M${X(xiL)},${yb - 4}v8M${X(xiR)},${yb - 4}v8M${X(xR)},${yb - 4}v8`}
          fill="none"
        />
        <text
          x={X(SEC.cx)}
          y={yb + 14}
          textAnchor="middle"
          fontSize={14}
          stroke="none"
        >
          3,000
        </text>
        <text
          x={(X(xL) + X(xiL)) / 2}
          y={yb + 14}
          textAnchor="middle"
          fontSize={13.5}
          stroke="none"
          fill={dimCol(pHi("tWall"))}
          fontWeight={pHi("tWall") ? 700 : 400}
        >
          350
        </text>
        <text
          x={(X(xR) + X(xiR)) / 2}
          y={yb + 14}
          textAnchor="middle"
          fontSize={13.5}
          stroke="none"
        >
          350
        </text>
      </g>
    </>
  );
}

function FrameDims({ which }: { which: "span" | "hgt" }) {
  return (
    <g pointerEvents="none">
      <rect
        x={X(0)}
        y={Y(HGT)}
        width={SPAN * K}
        height={HGT * K}
        fill="none"
        stroke={C.red}
        strokeDasharray="6 4"
        strokeWidth={1.6}
      />
      {which === "span" ? (
        <g stroke={VI} fill={VI}>
          <path
            d={`M${X(0)},${Y(HGT / 2)}H${X(SPAN)}M${X(0)},${Y(HGT / 2) - 5}v10M${X(SPAN)},${Y(HGT / 2) - 5}v10`}
            strokeWidth={2}
          />
          <text
            x={X(SPAN / 2)}
            y={Y(HGT / 2) - 8}
            textAnchor="middle"
            fontSize={15}
            fontWeight={700}
            stroke="none"
            style={halo}
          >
            L = 3,000 + 175 × 2 = {(SPAN * 1000).toLocaleString()}
          </text>
        </g>
      ) : (
        <g stroke={VI} fill={VI}>
          <path
            d={`M${X(SPAN / 2)},${Y(0)}V${Y(HGT)}M${X(SPAN / 2) - 5},${Y(0)}h10M${X(SPAN / 2) - 5},${Y(HGT)}h10`}
            strokeWidth={2}
          />
          <text
            x={X(SPAN / 2) + 8}
            y={Y(HGT / 2) + 4}
            fontSize={15}
            fontWeight={700}
            stroke="none"
            style={halo}
          >
            H = 175 + 2,500 + 200 = {(HGT * 1000).toLocaleString()}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * 土の柱の図: 断面 1 m² の土の柱(左)の、深さ z までの重さ(+ 活荷重)を縦の重さとし、
 * K0 を掛けて横に向け直し、水圧を足すと、側壁を押す横の圧力になる。押した数字を紫で強調する。
 */
function SoilColumn({ param, dry = false }: { param: ParamId; dry?: boolean }) {
  const atBot = AT_BOTTOM.has(param);
  const z = atBot ? BOX.cover + BOX.tTop / 2 + HGT : BOX.cover + BOX.tTop / 2;
  const s = pressureAt(z);
  const x0 = 62;
  const x1 = 94;
  const yz = GLY + z * K;
  // dry = 地下水を考えない計算(受け取った計算書): 土の柱を全部 18 で数え、水圧なし
  const yw = dry ? yz : GLY + BOX.gwl * K;
  const on = (p: ParamId) => param === p;
  const col = (p: ParamId, base: string) => (on(p) ? VI : base);
  const fw = (p: ParamId) => (on(p) ? 700 : 500);
  const wallX = X(SEC.xL);
  // 横の圧力に関わる数字のときだけ、横へ向け直す矢印と水圧の矢印を描く
  const sideOn = ["K0", "gw", "gE", "h2Top", "h2Bot", "zTop", "zBot"].includes(
    param,
  );
  return (
    <g>
      <g pointerEvents="none">
        <rect
          x={x0}
          y={GLY}
          width={x1 - x0}
          height={yw - GLY}
          fill="#d9c08f"
          stroke={on("gt") ? VI : "#8a6d3b"}
          strokeWidth={on("gt") ? 2.4 : 1}
        />
        {!dry && (
          <rect
            x={x0}
            y={yw}
            width={x1 - x0}
            height={yz - yw}
            fill="#a9c4d9"
            stroke={on("gsat") || on("gE") ? VI : "#475569"}
            strokeWidth={on("gsat") || on("gE") ? 2.4 : 1}
          />
        )}
        {[x0 + 6, x0 + 15, x0 + 24].map((x) => (
          <path
            key={x}
            d={`M${x},${GLY - 20}V${GLY - 3}m-3,-5l3,5l3,-5`}
            fill="none"
            stroke={col("q", "#d97706")}
            strokeWidth={on("q") ? 2.2 : 1.4}
          />
        ))}
        {/* 深さ z の寸法 */}
        <path
          d={`M${x0 - 12},${GLY}V${yz}M${x0 - 16},${GLY}h8M${x0 - 16},${yz}h8`}
          fill="none"
          stroke={col(atBot ? "zBot" : "zTop", "#334155")}
          strokeWidth={on("zTop") || on("zBot") ? 2.2 : 1}
        />
        {/* 地下水位から下の深さ */}
        {!dry && (
          <path
            d={`M${x1 + 6},${yw}V${yz}M${x1 + 2},${yw}h8M${x1 + 2},${yz}h8`}
            fill="none"
            stroke={col(atBot ? "h2Bot" : "h2Top", WATER)}
            strokeWidth={on("h2Top") || on("h2Bot") ? 2.2 : 1}
          />
        )}
        {/* 深さ z の線(骨組の端の高さ) */}
        <line
          x1={x0 - 16}
          y1={yz}
          x2={wallX}
          y2={yz}
          stroke="#94a3b8"
          strokeDasharray="3 3"
        />
        {/* 縦の重さを横に向け直す */}
        {sideOn && (
          <path
            d={`M${(x0 + x1) / 2},${yz - 2}V${yz + 12}H${wallX - 6}m-7,-5l7,5l-7,5`}
            fill="none"
            stroke={col("K0", "#7c3aed")}
            strokeWidth={on("K0") ? 2.6 : 1.6}
          />
        )}
        {/* 水圧(向きによらず同じ) */}
        {sideOn && !dry && (
          <path
            d={`M${x1 + 6},${yz + 24}H${wallX - 6}m-7,-5l7,5l-7,5`}
            fill="none"
            stroke={col("gw", WATER)}
            strokeWidth={on("gw") ? 2.6 : 1.4}
            strokeDasharray="5 3"
          />
        )}
      </g>
      <g fontSize={14}>
        <text
          x={x0 - 18}
          y={(GLY + yz) / 2}
          textAnchor="end"
          fill={col(atBot ? "zBot" : "zTop", "#334155")}
          fontWeight={fw(atBot ? "zBot" : "zTop")}
          style={halo}
        >
          z
        </text>
        <text
          x={x0 - 18}
          y={(GLY + yz) / 2 + 15}
          textAnchor="end"
          fill={col(atBot ? "zBot" : "zTop", "#334155")}
          fontWeight={fw(atBot ? "zBot" : "zTop")}
          style={halo}
        >
          {f3(z)}
        </text>
        <text
          x={(x0 + x1) / 2}
          y={(GLY + yw) / 2 + 4}
          textAnchor="middle"
          fill={col("gt", "#5b4325")}
          fontWeight={fw("gt")}
          style={halo}
        >
          {BOX.gSoil}
        </text>
        {!dry && (
          <>
            <text
              x={(x0 + x1) / 2}
              y={(yw + yz) / 2 + 4}
              textAnchor="middle"
              fill={col(on("gsat") ? "gsat" : "gE", "#1e3a5f")}
              fontWeight={on("gsat") || on("gE") ? 700 : 500}
              style={halo}
            >
              {on("gsat") ? BOX.gSat : (BOX.gSat - BOX.gW).toFixed(1)}
            </text>
            <text
              x={x1 + 12}
              y={(yw + yz) / 2 + 4}
              fill={col(atBot ? "h2Bot" : "h2Top", WATER)}
              fontWeight={fw(atBot ? "h2Bot" : "h2Top")}
              style={halo}
            >
              {f3(z - BOX.gwl)}
            </text>
          </>
        )}
        {sideOn && (
          <>
            <text
              x={(x1 + wallX) / 2 + 4}
              y={yz + 9}
              textAnchor="middle"
              fill={col("K0", "#6d28d9")}
              fontWeight={fw("K0")}
              style={halo}
            >
              × K0 {BOX.K0}
            </text>
            {!dry && (
              <text
                x={(x1 + wallX) / 2 + 4}
                y={yz + 41}
                textAnchor="middle"
                fill={col("gw", WATER)}
                fontWeight={fw("gw")}
                style={halo}
              >
                + 水圧 {f1(s.u)}
              </text>
            )}
          </>
        )}
        <text
          x={x0 - 4}
          y={GLY - 24}
          fill={col("q", "#b45309")}
          fontWeight={fw("q")}
          textAnchor="start"
          style={halo}
        >
          q
        </text>
      </g>
      <text x={x0 - 18} y={yz + 64} fontSize={13.5} fill={C.dim} style={halo}>
        断面 1 m² の土の柱{dry ? "(地下水なしの計算)" : ""}
      </text>
    </g>
  );
}

/** 荷重の矢印・曲げの図(大きさは図の中で共通の縮尺) */
function Loads({ focus, quiet = false }: { focus: Focus; quiet?: boolean }) {
  const ld = focus.loads!;
  const dry = ld.earth === "dry" || ld.earth === "reversed";
  const dv = caseDerivs({ dry });
  const L = dv.ld;
  // 頂版の荷重: recv = 受け取った計算書の値(地下水なし・活荷重なし)
  const recvTop = ld.topLoad === "recv" || ld.topLoad === "recvMissing";
  const dvR = caseDerivs(RECEIVED);
  const topV = recvTop ? dvR.ld.top : L.top;
  const { xL, xR, yB, yT } = SEC;
  const cx = X(SEC.cx);
  const xs = Array.from({ length: 8 }, (_, i) => X((SPAN * (i + 0.5)) / 8));
  const recv = boxFrame(RECEIVED);
  const good = boxFrame();
  const mp = mPoints(good.members);
  const side = (sgn: 1 | -1, reversed = false) => {
    const xw = sgn > 0 ? X(xL) : X(xR);
    const n = 7;
    const pts = (f: (y: number) => number) => {
      const a: string[] = [];
      for (let i = 0; i <= 20; i++) {
        const y = (HGT * i) / 20;
        a.push(`${xw - sgn * f(y) * PS},${Y(y)}`);
      }
      return a;
    };
    const at = (y: number) =>
      pressureAt(BOX.cover + BOX.tTop / 2 + (HGT - y), dry);
    const peL = pts((y) => at(y).pe);
    const totL = pts((y) => at(y).p);
    const rev = reversed ? -1 : 1;
    if (reversed) {
      return (
        <g pointerEvents="none">
          {Array.from({ length: n }, (_, i) => {
            const y = ((i + 0.5) / n) * HGT;
            const len = at(y).p * PS;
            return (
              <path
                key={i}
                d={`M${xw + 3},${Y(y)}H${xw + len}m-6,-4l6,4l-6,4`}
                fill="none"
                stroke={C.red}
                strokeWidth={2}
              />
            );
          })}
        </g>
      );
    }
    return (
      <g pointerEvents="none">
        {!dry && (
          <polygon
            points={[
              `${xw},${Y(0)}`,
              ...peL,
              `${xw},${Y(HGT)}`,
              ...[...totL].reverse(),
            ].join(" ")}
            fill={WATER}
            fillOpacity={0.22}
            stroke={WATER}
            strokeWidth={1}
          />
        )}
        <polygon
          points={[`${xw},${Y(0)}`, ...peL, `${xw},${Y(HGT)}`].join(" ")}
          fill={C.brown}
          fillOpacity={0.22}
          stroke={C.brown}
          strokeWidth={1}
        />
        {Array.from({ length: n }, (_, i) => {
          const y = ((i + 0.5) / n) * HGT;
          const len = at(y).p * PS * rev;
          return (
            <path
              key={i}
              d={`M${xw - sgn * len},${Y(y)}H${xw - sgn * 3}m${-sgn * 6},-4l${sgn * 6},4l${-sgn * 6},4`}
              fill="none"
              stroke={dry ? C.brown : NAVY}
              strokeWidth={1.4}
            />
          );
        })}
      </g>
    );
  };
  return (
    <g>
      {ld.frame && (
        <rect
          x={X(0)}
          y={Y(HGT)}
          width={SPAN * K}
          height={HGT * K}
          fill="none"
          stroke={C.red}
          strokeDasharray="6 4"
          strokeWidth={1.4}
          pointerEvents="none"
        />
      )}
      {(ld.topLoad || ld.soilTop) && (
        <g>
          {ld.topLoad === "recvMissing" && (
            <g pointerEvents="none">
              <rect
                x={X(0)}
                y={Y(yT) - 3 - (topV + BOX.live) * PS}
                width={SPAN * K}
                height={BOX.live * PS}
                fill={C.red}
                fillOpacity={0.08}
                stroke={C.red}
                strokeDasharray="5 3"
              />
              <text
                x={X(SPAN) + 6}
                y={Y(yT) - 3 - (topV + BOX.live / 2) * PS + 4}
                fontSize={13}
                fontWeight={700}
                fill={C.red}
                style={halo}
              >
                活荷重 10 が無い
              </text>
            </g>
          )}
          {xs.map((x) => (
            <path
              key={x}
              d={`M${x},${Y(yT) - 3 - topV * PS}V${Y(yT) - 3}m-4,-6l4,6l4,-6`}
              fill="none"
              stroke={C.amber}
              strokeWidth={2}
              pointerEvents="none"
            />
          ))}
          <Val
            how={recvTop ? dvR.top : dv.top}
            x={cx}
            y={Y(yT) - topV * PS - 10}
            textAnchor="middle"
            fontSize={15.5}
            fontWeight={700}
            fill={NAVY}
            style={halo}
          >
            {f1(topV)} kN/m²
          </Val>
        </g>
      )}
      {ld.react && (
        <g>
          {xs.map((x) => (
            <g key={x} pointerEvents="none">
              <path
                d={`M${x},${Y(yB) + 3 + L.react * PS}V${Y(yB) + 3}m-4,6l4,-6l4,6`}
                fill="none"
                stroke={C.teal}
                strokeWidth={2}
              />
              {!dry && (
                <line
                  x1={x}
                  y1={Y(yB) + 3 + L.uBot * PS}
                  x2={x}
                  y2={Y(yB) + 9}
                  stroke={WATER}
                  strokeWidth={3.2}
                  strokeOpacity={0.55}
                />
              )}
            </g>
          ))}
          <Val
            how={dv.up}
            x={X(xR) + 8}
            y={Y(yB) + 40}
            fontSize={15.5}
            fontWeight={700}
            fill={C.teal}
            style={halo}
          >
            {f1(L.react)} kN/m²
          </Val>
        </g>
      )}
      {ld.uplift && (
        <g pointerEvents="none">
          {xs.map((x) => (
            <path
              key={x}
              d={`M${x},${Y(yB) + 3 + L.uBot * PS}V${Y(yB) + 3}m-4,6l4,-6l4,6`}
              fill="none"
              stroke={WATER}
              strokeWidth={2}
            />
          ))}
        </g>
      )}
      {ld.earth && (
        <g>
          {side(1)}
          {side(-1, ld.earth === "reversed")}
        </g>
      )}
      {ld.earth && !quiet && (
        <g>
          <Val
            how={dv.side("top")}
            x={X(xL) - L.pTop * PS - 6}
            y={Y(HGT) + 4}
            textAnchor="end"
            fontSize={15}
            fontWeight={700}
            fill={dry ? C.brown : NAVY}
            style={halo}
          >
            {f1(L.pTop)}
          </Val>
          <Val
            how={dv.side("bot")}
            x={X(xL) - L.pBot * PS - 6}
            y={Y(0) + 4}
            textAnchor="end"
            fontSize={15}
            fontWeight={700}
            fill={dry ? C.brown : NAVY}
            style={halo}
          >
            {f1(L.pBot)}
          </Val>
          <Val
            how={dv.sideSum}
            x={X(xL) - 40}
            y={Y(HGT / 2) + 4}
            textAnchor="end"
            fontSize={14}
            fill={C.dim}
            style={halo}
          >
            合力 {f1(dv.Hs)} kN
          </Val>
        </g>
      )}
      {ld.moment && (
        <g>
          {(ld.moment === "both" || ld.moment === "good") && (
            <MDiagram
              members={good.members}
              ox={X(0)}
              oy={Y(0)}
              k={K}
              s={MS}
              color={ld.moment === "both" ? "#94a3b8" : C.teal}
            />
          )}
          {(ld.moment === "both" || ld.moment === "bad") && (
            <MDiagram
              members={recv.members}
              ox={X(0)}
              oy={Y(0)}
              k={K}
              s={MS}
              color={C.red}
            />
          )}
          {ld.moment === "good" && (
            <g
              fontSize={15}
              fontWeight={700}
              fill={C.teal}
              pointerEvents="none"
              style={halo}
            >
              <text x={X(0) - 8} y={Y(HGT) - 8} textAnchor="end">
                {f1(mp.tl)}
              </text>
              <text x={X(SPAN) + 8} y={Y(HGT) - 8}>
                {f1(mp.tr)}
              </text>
              <text x={X(0) - 8} y={Y(0) + 20} textAnchor="end">
                {f1(mp.bl)}
              </text>
              <text x={X(SPAN) + 8} y={Y(0) + 20}>
                {f1(mp.br)}
              </text>
              <text
                x={X(SPAN / 2)}
                y={Y(HGT) + mp.topMax * MS * K + 16}
                textAnchor="middle"
              >
                +{f1(mp.topMax)}
              </text>
              <text
                x={X(SPAN / 2)}
                y={Y(0) - mp.botMax * MS * K - 7}
                textAnchor="middle"
              >
                +{f1(mp.botMax)}
              </text>
            </g>
          )}
        </g>
      )}
      {ld.shear && (
        <g>
          {(ld.shear === "both" || ld.shear === "good") && (
            <MDiagram
              members={good.members}
              ox={X(0)}
              oy={Y(0)}
              k={K}
              s={VS}
              kind="V"
              color={ld.shear === "both" ? "#94a3b8" : C.teal}
            />
          )}
          {(ld.shear === "both" || ld.shear === "bad") && (
            <MDiagram
              members={recv.members}
              ox={X(0)}
              oy={Y(0)}
              k={K}
              s={VS}
              kind="V"
              color={C.red}
            />
          )}
          {(() => {
            const r = ld.shear === "good" ? good : recv;
            const [bot, , top] = r.members;
            const a = (v: number) => f1(Math.abs(v));
            return (
              <g
                fontSize={15}
                fontWeight={700}
                fill={ld.shear === "good" ? C.teal : C.red}
                pointerEvents="none"
                style={halo}
              >
                <text x={X(0) - 8} y={Y(HGT) - 8} textAnchor="end">
                  {a(top.at(top.len).V)}
                </text>
                <text x={X(SPAN) + 8} y={Y(HGT) - 8}>
                  {a(top.at(0).V)}
                </text>
                <text x={X(0) - 8} y={Y(0) + 20} textAnchor="end">
                  {a(bot.at(0).V)}
                </text>
                <text x={X(SPAN) + 8} y={Y(0) + 20}>
                  {a(bot.at(bot.len).V)}
                </text>
              </g>
            );
          })()}
        </g>
      )}
      {focus.dims?.map((d, i) => {
        const [ax, ay] = d.a;
        const [bx, by] = d.b;
        const c = TAG_COL[d.tone ?? "navy"];
        return (
          <g key={i} stroke={c} fill={c} pointerEvents="none">
            <line
              x1={X(ax)}
              y1={Y(ay)}
              x2={X(bx)}
              y2={Y(by)}
              strokeWidth={1.6}
            />
            <text
              x={(X(ax) + X(bx)) / 2 + 6}
              y={(Y(ay) + Y(by)) / 2 + 4}
              fontSize={14.5}
              fontWeight={700}
              stroke="none"
              style={halo}
            >
              {d.text}
            </text>
          </g>
        );
      })}
      {ld.earth === "on" && (
        <text
          x={14}
          y={Y(SEC.yB) + 70}
          fontSize={13.5}
          fill={C.dim}
          style={halo}
        >
          <tspan fill={C.brown}>■ 土圧</tspan>{" "}
          <tspan fill={WATER}>■ 水圧</tspan>
        </text>
      )}
      {ld.earth && ld.earth !== "on" && (
        <text
          x={14}
          y={Y(SEC.yB) + 70}
          fontSize={13.5}
          fill={C.red}
          style={halo}
        >
          地下水なしの値
        </text>
      )}
    </g>
  );
}

/** 図面の右の、設計条件の表。押した数字の行を紫で示す(その数字が図面のどこに書いてあるか) */
const COND: [label: string, value: string, ps: ParamId[]][] = [
  ["内空", "3,000 × 2,500 mm", ["span", "hgt"]],
  ["土被り", `${BOX.cover.toFixed(1)} m`, ["cover", "zTop", "zBot"]],
  [
    "部材の厚さ",
    "頂版 350・側壁 350・底版 400",
    ["tTop", "tWall", "tBot", "zTop", "zBot", "span", "hgt"],
  ],
  ["活荷重", `q = ${BOX.live} kN/m²(地表に換算)`, ["q"]],
  [
    "土の単位体積重量",
    `γt = ${BOX.gSoil}・γsat = ${BOX.gSat} kN/m³`,
    ["gt", "gsat", "gE"],
  ],
  ["静止土圧係数", `K0 = ${BOX.K0}`, ["K0"]],
  ["地下水位", `GL−${BOX.gwl.toFixed(1)} m(柱状図)`, ["gwl", "h2Top", "h2Bot"]],
  ["水の単位体積重量", `γw = ${BOX.gW} kN/m³`, ["gw", "gE"]],
  ["鉄筋コンクリート", `γc = ${BOX.gConc} kN/m³`, ["gc"]],
  ["材料", `f'ck = ${BOX.fck} N/mm²・SD345`, []],
];
function CondTable({ param }: { param: ParamId | null }) {
  const x0 = W0 + 12;
  const w = WS - x0 - 14;
  const rh = 38;
  const y0 = 46;
  return (
    <g pointerEvents="none">
      <line
        x1={W0}
        y1={4}
        x2={W0}
        y2={H - 40}
        stroke="#334155"
        strokeWidth={1.2}
      />
      <text x={x0} y={30} fontSize={16} fontWeight={700} fill="#1f2937">
        設計条件
      </text>
      {COND.map(([lab, val, ps], i) => {
        const y = y0 + i * rh;
        const on = param != null && ps.includes(param);
        return (
          <g key={lab}>
            <rect
              x={x0}
              y={y}
              width={w}
              height={rh}
              fill={on ? "#ede9fe" : i % 2 ? "#fff" : "#f8fafc"}
              stroke={on ? VI : "#cbd5e1"}
              strokeWidth={on ? 2 : 0.8}
            />
            <text
              x={x0 + 6}
              y={y + 14}
              fontSize={13.5}
              fill={on ? VI : "#64748b"}
              fontWeight={on ? 700 : 400}
            >
              {lab}
            </text>
            <text
              x={x0 + 6}
              y={y + 29}
              fontSize={15}
              fill={on ? VI : "#1f2937"}
              fontWeight={on ? 700 : 500}
            >
              {val}
            </text>
          </g>
        );
      })}
      <text x={x0} y={y0 + COND.length * rh + 16} fontSize={12} fill="#64748b">
        値は説明のための例(架空の案件)
      </text>
    </g>
  );
}

function TitleBlock() {
  const y = H - 40;
  const W = WS;
  return (
    <g pointerEvents="none" fontSize={13} fill="#334155">
      <rect
        x={4}
        y={4}
        width={W - 8}
        height={H - 8}
        fill="none"
        stroke="#334155"
        strokeWidth={1.2}
      />
      <rect
        x={4}
        y={y}
        width={W - 8}
        height={36}
        fill="#f8fafc"
        stroke="#334155"
        strokeWidth={1.2}
      />
      {[300, 520, 640, 740].map((x) => (
        <line key={x} x1={x} y1={y} x2={x} y2={y + 36} stroke="#334155" />
      ))}
      <text x={10} y={y + 13} fontSize={11} fill="#64748b">
        工事名
      </text>
      <text x={10} y={y + 29} fontWeight={700}>
        {BOX.name.replace("(架空の案件)", "")}(架空)
      </text>
      <text x={306} y={y + 13} fontSize={11} fill="#64748b">
        図名
      </text>
      <text x={306} y={y + 29} fontWeight={700}>
        一般図(断面)・設計条件
      </text>
      <text x={526} y={y + 13} fontSize={11} fill="#64748b">
        縮尺
      </text>
      <text x={526} y={y + 29}>
        1 : 50
      </text>
      <text x={646} y={y + 13} fontSize={11} fill="#64748b">
        単位
      </text>
      <text x={646} y={y + 29}>
        mm
      </text>
      <text x={746} y={y + 13} fontSize={11} fill="#64748b">
        図番
      </text>
      <text x={746} y={y + 29} fontWeight={700}>
        S-01
      </text>
    </g>
  );
}
