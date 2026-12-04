import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { C, Fig, Seg } from "../doc/ui.tsx";
import { DragX, Grip } from "../ui/drag.tsx";
import { SymB, SymT, Val, ValB } from "../ui/derive.tsx";
import type { Derivation } from "../ui/glossary.tsx";
import { HowToRead } from "./figsA21.tsx";
import { COL_NAME, GRID, SPAN, bounds, pattern, trib } from "./b2calc.ts";
import type { Pattern } from "./b2calc.ts";

const NAVY = "#1f2a44";
const GRAY = "#64748b";
const VIOLET = "#6d28d9";
const GREEN = "#16a34a";
const halo = {
  paintOrder: "stroke",
  stroke: "#fff",
  strokeWidth: 4,
  strokeLinejoin: "round",
} as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const given = (title: string, tex: string, note: string): Derivation => ({
  title,
  lines: [tex],
  note,
});
const I = ({ id, children }: { id: string; children: string }) => (
  <tspan fontStyle="italic">
    <SymT id={id}>{children}</SymT>
  </tspan>
);
const Is = ({ id, m, s }: { id: string; m: string; s: string }) => (
  <>
    <tspan fontStyle="italic">
      <SymT id={id}>{m}</SymT>
    </tspan>
    <tspan fontSize="0.72em" dy={3}>
      <SymT id={id}>{s}</SymT>
    </tspan>
    <tspan dy={-3}> </tspan>
  </>
);

const PAT_NAME: Record<Pattern, string> = {
  mid: "中の径間だけに載せる",
  all: "全部の径間に載せる",
};

// ======================================================================
/** 図B2.2-3: 連続桁の中の径間の中央の曲げを、上限・下限で挟む(計算書の値の ○ を左右に動かす) */
export function BoundFig() {
  const [pat, setPat] = useState<Pattern>("mid");
  const [Mc, setMc] = useState(SPAN.Mcalc);
  const svg = useRef<SVGSVGElement>(null);
  const bd = bounds();
  const p = pattern(pat);
  const { L, w } = SPAN;
  const wl2 = w * L * L;
  // 上: 3 径間の桁と曲げの図
  const bx0 = 60;
  const sw = 120; // 1 径間の px
  const yBeam = 84;
  const y0 = 168; // 曲げの図の基線
  const km = 0.022; // 1 kN·m あたりの px(下側が引張を下に描く)
  const loads = pat === "mid" ? [0, w, 0] : [w, w, w];
  const Ms = [0, p.MB, p.MC, 0];
  const path: string[] = [];
  for (let sp = 0; sp < 3; sp++)
    for (let k = 0; k <= 40; k++) {
      const x = (L * k) / 40;
      const M =
        (loads[sp] * x * (L - x)) / 2 +
        Ms[sp] * (1 - x / L) +
        Ms[sp + 1] * (x / L);
      path.push(
        `${path.length ? "L" : "M"}${(bx0 + sw * sp + (sw * x) / L).toFixed(1)},${(y0 + M * km).toFixed(1)}`,
      );
    }
  // 下: 数直線
  const nx0 = 40;
  const nx1 = 450;
  const MMAX = 2200;
  const X = (m: number) => nx0 + ((nx1 - nx0) * m) / MMAX;
  const yN = 262;
  const setTo = (m: number) =>
    setMc(Math.round(Math.min(MMAX, Math.max(0, m)) / 10) * 10);
  const inBand = Mc >= bd.lower - 1e-9 && Mc <= bd.upper + 1e-9;
  const dUp: Derivation = {
    title: `上限(両端ピン)= ${t0(bd.upper)} kN·m`,
    lines: [
      String.raw`\frac{w L^2}{8} = \frac{${w} \times ${L}^2}{8} = ${t0(bd.upper)}\ \mathrm{kN \cdot m}`,
    ],
    note: "中の径間を単純梁と見たときの中央の曲げ。支点の負の曲げがなければ、これより大きくはならない。",
  };
  const dLow: Derivation = {
    title: `下限の目安(両端固定)= ${t0(bd.lower)} kN·m`,
    lines: [
      String.raw`\frac{w L^2}{24} = \frac{${w} \times ${L}^2}{24} = ${t0(bd.lower)}\ \mathrm{kN \cdot m}`,
    ],
    note: "両端を固定したときの中央の曲げ。隣の径間に荷重がないなら、中の径間の中央はこれより小さくならない。隣にも荷重が載ると、支点の負の曲げが両端固定より大きくなり、下回ることがある。",
  };
  const dSup = (nm: "B" | "C", v: number): Derivation => ({
    title: `中間支点の曲げ M${nm} = ${t0(v)} kN·m`,
    lines:
      pat === "mid"
        ? [
            String.raw`M_${nm} = -\frac{w L^2}{20} = -\frac{${w} \times ${L}^2}{20} = ${t0(v)}\ \mathrm{kN \cdot m}`,
          ]
        : [
            String.raw`M_${nm} = -\frac{w L^2}{10} = -\frac{${w} \times ${L}^2}{10} = ${t0(v)}\ \mathrm{kN \cdot m}`,
          ],
    note: "等しい 3 径間の連続桁を、三連モーメントの式(支点の両側で梁の傾きが等しい条件)で解いた値。負は上側が引張。",
  });
  const dMid: Derivation = {
    title: `中の径間の中央の曲げ = ${t0(p.mid)} kN·m`,
    lines: [
      String.raw`M = \frac{w L^2}{8} + \frac{M_B + M_C}{2}`,
      String.raw`= ${t0(wl2 / 8)} + \frac{(${t0(p.MB)}) + (${t0(p.MC)})}{2} = ${t0(p.mid)}\ \mathrm{kN \cdot m}`,
    ],
    note: `${PAT_NAME[pat]}場合。単純梁の曲げに、両端の支点の曲げを直線でつないだ分を足す。`,
  };
  const dMc = given(
    `計算書の中央の曲げ = ${t0(Mc)} kN·m`,
    String.raw`M = ${t0(Mc)}\ \mathrm{kN \cdot m}\ \ (\text{つかんで動かした値})`,
    "例題の計算書の値は 1,250 kN·m。",
  );
  const dW = given(
    `等分布荷重 w = ${w} kN/m`,
    String.raw`w = ${w}\ \mathrm{kN/m}\ \ (\text{与えた値})`,
    "例題の値。",
  );
  const dL = given(
    `支間 L = ${L} m`,
    String.raw`L = ${L}\ \mathrm{m}\ \ (\text{与えた値})`,
    "例題の値。3 径間とも等しいとした。",
  );
  const pX = X(Math.max(0, p.mid));
  return (
    <Fig
      n="B2.2-3"
      title="上限・下限で挟む: 連続桁の中の径間の中央の曲げ"
      caption={`支間 ${L} m・等分布荷重 ${w} kN/m(例題の値)。上は等しい 3 径間の連続桁の曲げの図(下側が引張を下に描く)。下の数直線で、計算書の値が範囲の中にあるかを見る。`}
    >
      <p className="text-[13px] text-ink-dim">
        荷重の載せ方を切り替える。数直線の紺の ○
        をつかんで左右に動かすと、計算書の値が変わる。
      </p>
      <Seg
        value={pat}
        options={(["mid", "all"] as Pattern[]).map(
          (k) => [k, PAT_NAME[k]] as [Pattern, string],
        )}
        onChange={setPat}
      />
      <svg
        ref={svg}
        viewBox="0 36 480 290"
        className="mt-1 w-full select-none"
        style={{ touchAction: "pinch-zoom" }}
        role="group"
        aria-label="連続桁の曲げと、上限・下限"
      >
        {/* 桁と荷重 */}
        <line
          x1={bx0}
          y1={yBeam}
          x2={bx0 + 3 * sw}
          y2={yBeam}
          stroke={NAVY}
          strokeWidth={3}
          pointerEvents="none"
        />
        {[0, 1, 2, 3].map((k) => (
          <path
            key={k}
            d={`M${bx0 + sw * k},${yBeam + 2} l-7,12 h14 z`}
            fill="#fff"
            stroke={NAVY}
            pointerEvents="none"
          />
        ))}
        {loads.map((q, k) =>
          q > 0 ? (
            <rect
              key={k}
              x={bx0 + sw * k + 2}
              y={yBeam - 18}
              width={sw - 4}
              height={14}
              fill={VIOLET}
              fillOpacity={0.25}
              stroke={VIOLET}
              pointerEvents="none"
            />
          ) : null,
        )}
        <Val
          how={dW}
          x={bx0 + sw * 1.5}
          y={yBeam - 24}
          textAnchor="middle"
          fontSize={11}
          fontWeight={700}
          fill={VIOLET}
          style={halo}
        >
          <I id="s_w">w</I> = {w} kN/m
        </Val>
        <Val
          how={dL}
          x={bx0 + sw * 1.5}
          y={yBeam + 28}
          textAnchor="middle"
          fontSize={11}
          fill={NAVY}
          style={halo}
        >
          <I id="s_Lb22">L</I> = {L} m
        </Val>
        {/* 曲げの図 */}
        <line
          x1={bx0}
          y1={y0}
          x2={bx0 + 3 * sw}
          y2={y0}
          stroke={C.axis}
          pointerEvents="none"
        />
        <path
          d={`${path.join("")} L${bx0 + 3 * sw},${y0} L${bx0},${y0} Z`}
          fill={C.teal}
          fillOpacity={0.15}
          stroke={C.teal}
          strokeWidth={2}
          pointerEvents="none"
        />
        <text
          x={bx0 - 6}
          y={y0 + 4}
          textAnchor="end"
          fontSize={11}
          fill={C.dim}
        >
          <tspan fontStyle="italic">M</tspan>
        </text>
        <Val
          how={dSup("B", p.MB)}
          x={bx0 + sw - 4}
          y={y0 + p.MB * km - 6}
          textAnchor="end"
          fontSize={11}
          fill={NAVY}
          style={halo}
        >
          <Is id="s_MBc" m="M" s="B" />= {t0(p.MB)}
        </Val>
        <Val
          how={dSup("C", p.MC)}
          x={bx0 + 2 * sw + 4}
          y={y0 + p.MC * km - 6}
          fontSize={11}
          fill={NAVY}
          style={halo}
        >
          <Is id="s_MCc" m="M" s="C" />= {t0(p.MC)}
        </Val>
        <Val
          how={dMid}
          x={bx0 + sw * 1.5}
          y={y0 + p.mid * km + 16}
          textAnchor="middle"
          fontSize={11.5}
          fontWeight={700}
          fill={C.teal}
          style={halo}
        >
          中央 {t0(p.mid)}
        </Val>
        {/* 数直線 */}
        <rect
          x={X(bd.lower)}
          y={yN - 8}
          width={X(bd.upper) - X(bd.lower)}
          height={16}
          fill={GREEN}
          fillOpacity={0.15}
          pointerEvents="none"
        />
        <line
          x1={nx0}
          y1={yN}
          x2={nx1}
          y2={yN}
          stroke={C.axis}
          pointerEvents="none"
        />
        {[0, 500, 1000, 1500, 2000].map((m) => (
          <text
            key={m}
            x={X(m)}
            y={yN + 46}
            textAnchor="middle"
            fontSize={9.5}
            fill={C.dim}
          >
            {m.toLocaleString()}
          </text>
        ))}
        <text x={nx1} y={yN + 60} textAnchor="end" fontSize={9.5} fill={C.dim}>
          中央の曲げ(kN·m)
        </text>
        {[
          { v: bd.lower, how: dLow, t: "下限の目安" },
          { v: bd.upper, how: dUp, t: "上限" },
        ].map((b) => (
          <g key={b.t}>
            <line
              x1={X(b.v)}
              y1={yN - 10}
              x2={X(b.v)}
              y2={yN + 10}
              stroke={GREEN}
              strokeWidth={2}
              pointerEvents="none"
            />
            <Val
              how={b.how}
              x={X(b.v)}
              y={yN + 24}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              fill={GREEN}
              style={halo}
            >
              {b.t} {t0(b.v)}
            </Val>
          </g>
        ))}
        <path
          d={`M${pX},${yN + 9} l-5,-9 h10 z`}
          fill={C.teal}
          pointerEvents="none"
        />
        <DragX
          svg={svg}
          hit={{ x: X(Mc) - 22, y: yN - 22, w: 44, h: 44 }}
          onX={(px) => setTo(((px - nx0) / (nx1 - nx0)) * MMAX)}
          onStep={(k) => setTo(Mc + k * 10)}
          label="計算書の中央の曲げ"
          valueText={`${t0(Mc)} kN·m`}
        >
          <Grip x={X(Mc)} y={yN} color={NAVY} r={9} />
        </DragX>
        <Val
          how={dMc}
          x={nx0}
          y={yN - 30}
          fontSize={12}
          fontWeight={700}
          fill={inBand ? NAVY : C.red}
          style={halo}
        >
          計算書 <I id="s_M">M</I> = {t0(Mc)} kN·m(紺の ○)
        </Val>
        <Val
          how={dMid}
          x={nx1}
          y={yN - 30}
          textAnchor="end"
          fontSize={11}
          fill={C.teal}
          style={halo}
        >
          ▼ 3 径間の計算 {t0(p.mid)}
        </Val>
      </svg>
      <div
        className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed"
        aria-live="polite"
      >
        計算書の <SymB id="s_M">M</SymB> = {t0(Mc)} kN·m は、
        {inBand
          ? "上限と下限の目安の間にある(桁は合っている)。"
          : Mc > bd.upper
            ? "上限を超えている。荷重・支間・支え方の入力を疑う。"
            : "下限の目安を下回る。"}
        {PAT_NAME[pat]}と、中央は <ValB how={dMid}>{t0(p.mid)}</ValB> kN·m。
        {pat === "all"
          ? " 隣の径間の荷重で支点の負の曲げが大きくなり、中央は下限の目安を下回る。計算書の値が、どの載せ方の結果かを確かめる。"
          : " 中央の曲げが最大になるのは、この径間だけに載せたとき(隣を空ける)。"}
      </div>
      <HowToRead
        items={[
          <>
            上の図の青緑の線が曲げ(下に描いた所が下側の引張)。中間の支点では上側が引張(負の曲げ)。
          </>,
          <>
            下の数直線の緑の帯が、両端ピン(上限)と両端固定(下限の目安)の間。▼ が
            3 径間の連続桁で計算した中央の値。
          </>,
          <>
            挟む計算は、桁の誤り(入力の 10
            倍・1/10、支え方の誤り)を見つける道具。帯の中にあっても正しいとは言えない。載せ方(どの径間に載せたか)が計算書の説明と合っているかも確かめる。
          </>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B2.2-2: 負担面積で柱の軸力を概算し、計算書の値と比べる(柱を押して選ぶ) */
export function TribFig() {
  const [sel, setSel] = useState<[number, number]>([1, 1]);
  const g = GRID;
  const px0 = 70;
  const py0 = 72;
  const kx = 100 / g.Lx; // 1 m あたりの px
  const ky = 80 / g.Ly;
  const PX = (i: number) => px0 + i * g.Lx * kx;
  const PY = (j: number) => py0 + j * g.Ly * ky;
  const t = trib(sel[0], sel[1]);
  const [si, sj] = sel;
  const ax0 = Math.max(0, si - 0.5) * g.Lx;
  const ax1 = Math.min(g.nx, si + 0.5) * g.Lx;
  const ay0 = Math.max(0, sj - 0.5) * g.Ly;
  const ay1 = Math.min(g.ny, sj + 0.5) * g.Ly;
  const bad = t.ratio < 0.8 || t.ratio > 1.25;
  const dN: Derivation = {
    title: `${COL_NAME[t.type]}の軸力の概算 N = ${t0(t.N)} kN`,
    lines: [
      String.raw`A = ${tn(t.ax, 1)} \times ${tn(t.ay, 1)} = ${tn(t.A, 1)}\ \mathrm{m^2}`,
      String.raw`N \approx q A n = ${g.q} \times ${tn(t.A, 1)} \times ${g.n} = ${t0(t.N)}\ \mathrm{kN}`,
    ],
    note: "負担面積は、隣の柱との中間の線で区切った床の面積。梁の連続性(内側の柱が少し多めに受ける)は無視した概算。",
  };
  const dCalc = given(
    `計算書の軸力 = ${t0(t.calc)} kN`,
    String.raw`N = ${t0(t.calc)}\ \mathrm{kN}\ \ (\text{計算書の値の例})`,
    "架空の計算書の値(1 階の柱の、固定荷重と積載荷重による軸力)。",
  );
  const dRatio: Derivation = {
    title: `計算書 ÷ 概算 = ${tn(t.ratio, 2)}`,
    lines: [String.raw`\frac{${t0(t.calc)}}{${t0(t.N)}} = ${tn(t.ratio, 2)}`],
    note: "1 割前後の違いは、梁の連続性・壁・片持ちの床などで説明がつくことが多い。半分・2 倍の違いは、荷重の経路(どの柱に流したか)の誤りを疑う。",
  };
  const dQ = given(
    `床の荷重 q = ${g.q} kN/m²`,
    String.raw`q = ${g.q}\ \mathrm{kN/m^2}\ \ (\text{与えた値})`,
    "固定荷重と積載荷重の合計(例の値)。",
  );
  const dn = given(
    `層の数 n = ${g.n}`,
    String.raw`n = ${g.n}\ \ (\text{与えた値})`,
    "1 階の柱が支える床の数(例の値)。",
  );
  const dLx = given(
    `長辺の方向のスパン = ${g.Lx} m`,
    String.raw`${g.Lx}\ \mathrm{m}\ \ (\text{与えた値})`,
    "例の値。",
  );
  const dLy = given(
    `短辺の方向のスパン = ${g.Ly} m`,
    String.raw`${g.Ly}\ \mathrm{m}\ \ (\text{与えた値})`,
    "例の値。",
  );
  const pick = (i: number, j: number) => setSel([i, j]);
  const key = (e: KeyboardEvent, i: number, j: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(i, j);
    }
  };
  const cols: [number, number][] = [];
  for (let j = 0; j <= g.ny; j++)
    for (let i = 0; i <= g.nx; i++) cols.push([i, j]);
  return (
    <Fig
      n="B2.2-2"
      title="負担面積で柱の軸力を概算し、計算書と比べる"
      caption={`${g.nx} × ${g.ny} スパン・${g.n} 層の建物の平面(スパン・床の荷重・層の数は例の値)。柱の横の数字は、架空の計算書の 1 階の柱の軸力(kN)。`}
    >
      <p className="text-[13px] text-ink-dim">
        柱(■)を押すと、その柱の負担面積と、軸力の概算が出る。全部の柱を押して、計算書の値と比べる。
      </p>
      <svg
        viewBox="0 30 480 272"
        className="mt-1 w-full select-none"
        role="group"
        aria-label="柱の負担面積と軸力"
      >
        <rect
          x={PX(0)}
          y={PY(0)}
          width={PX(g.nx) - PX(0)}
          height={PY(g.ny) - PY(0)}
          fill="#f8fafc"
          stroke={GRAY}
          pointerEvents="none"
        />
        <rect
          x={px0 + ax0 * kx}
          y={py0 + ay0 * ky}
          width={(ax1 - ax0) * kx}
          height={(ay1 - ay0) * ky}
          fill={bad ? C.red : C.teal}
          fillOpacity={0.2}
          stroke={bad ? C.red : C.teal}
          strokeDasharray="5 3"
          pointerEvents="none"
        />
        {Array.from({ length: g.nx + 1 }, (_, i) => (
          <line
            key={`v${i}`}
            x1={PX(i)}
            y1={PY(0)}
            x2={PX(i)}
            y2={PY(g.ny)}
            stroke={GRAY}
            pointerEvents="none"
          />
        ))}
        {Array.from({ length: g.ny + 1 }, (_, j) => (
          <line
            key={`h${j}`}
            x1={PX(0)}
            y1={PY(j)}
            x2={PX(g.nx)}
            y2={PY(j)}
            stroke={GRAY}
            pointerEvents="none"
          />
        ))}
        <Val
          how={dLx}
          x={(PX(0) + PX(1)) / 2}
          y={PY(0) - 26}
          textAnchor="middle"
          fontSize={11}
          fill={NAVY}
          style={halo}
        >
          {g.Lx} m
        </Val>
        <Val
          how={dLy}
          x={PX(0) - 26}
          y={(PY(0) + PY(1)) / 2 + 4}
          textAnchor="end"
          fontSize={11}
          fill={NAVY}
          style={halo}
        >
          {g.Ly} m
        </Val>
        {cols.map(([i, j]) => {
          const on = i === si && j === sj;
          const tt = trib(i, j);
          return (
            <g key={`${i}-${j}`}>
              <g
                role="button"
                tabIndex={0}
                aria-label={`${COL_NAME[tt.type]}(${i + 1} 列・${j + 1} 行)を選ぶ`}
                aria-pressed={on}
                style={{ cursor: "pointer" }}
                onClick={() => pick(i, j)}
                onKeyDown={(e) => key(e, i, j)}
              >
                <rect
                  x={PX(i) - 22}
                  y={PY(j) - 22}
                  width={44}
                  height={44}
                  fill="transparent"
                />
                <rect
                  x={PX(i) - 7}
                  y={PY(j) - 7}
                  width={14}
                  height={14}
                  fill={on ? NAVY : "#fff"}
                  stroke={NAVY}
                  strokeWidth={2}
                />
              </g>
              <Val
                how={given(
                  `計算書の軸力 = ${t0(tt.calc)} kN`,
                  String.raw`N = ${t0(tt.calc)}\ \mathrm{kN}\ \ (\text{計算書の値の例})`,
                  `${COL_NAME[tt.type]}の、架空の計算書の値。`,
                )}
                x={PX(i) + 24}
                y={PY(j) - 8}
                fontSize={10}
                fill={on ? NAVY : C.dim}
                fontWeight={on ? 700 : 400}
                style={halo}
              >
                {t0(tt.calc)}
              </Val>
            </g>
          );
        })}
        <Val
          how={dQ}
          x={PX(g.nx) + 30}
          y={PY(0) + 14}
          fontSize={11}
          fill={NAVY}
          style={halo}
        >
          <I id="s_qfloor">q</I> = {g.q} kN/m²
        </Val>
        <Val
          how={dn}
          x={PX(g.nx) + 30}
          y={PY(0) + 34}
          fontSize={11}
          fill={NAVY}
          style={halo}
        >
          <I id="s_nfl">n</I> = {g.n} 層
        </Val>
        {/* 選んだ柱の結果(決まった位置に出す) */}
        <text
          x={20}
          y={PY(g.ny) + 36}
          fontSize={12}
          fontWeight={700}
          fill={NAVY}
        >
          {COL_NAME[t.type]}
        </text>
        <Val
          how={dN}
          x={110}
          y={PY(g.ny) + 36}
          fontSize={12}
          fill={NAVY}
          style={halo}
        >
          概算 <I id="s_N">N</I> = {t0(t.N)} kN(<I id="s_Atrib">A</I> ={" "}
          {tn(t.A, 1)} m²)
        </Val>
        <Val
          how={dCalc}
          x={110}
          y={PY(g.ny) + 58}
          fontSize={12}
          fill={NAVY}
          style={halo}
        >
          計算書 {t0(t.calc)} kN
        </Val>
        <Val
          how={dRatio}
          x={300}
          y={PY(g.ny) + 58}
          fontSize={12}
          fontWeight={700}
          fill={bad ? C.red : GREEN}
          style={halo}
        >
          比 {tn(t.ratio, 2)}
        </Val>
      </svg>
      <div
        className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed"
        aria-live="polite"
      >
        {COL_NAME[t.type]}: 概算 <ValB how={dN}>{t0(t.N)}</ValB> kN、計算書{" "}
        {t0(t.calc)} kN(比 <ValB how={dRatio}>{tn(t.ratio, 2)}</ValB>)。
        {bad
          ? " 計算書の値が概算の半分しかない。この柱に流れるはずの床の荷重が、別の柱か梁に流れていないか(荷重の経路)、入力を確かめる。"
          : " 概算と 1〜2 割の違い。梁の連続性などで説明できる範囲。"}
      </div>
      <HowToRead
        items={[
          <>
            点線の範囲が、選んだ柱の負担面積(隣の柱との中間の線で区切る)。内側の柱は
            1 スパン分、端の柱は半分、隅の柱は 4 分の 1。
          </>,
          <>
            概算は、床の荷重 × 負担面積 ×
            層の数。内側の柱は梁の連続性で少し多めに受けるので、計算書が 1
            割ほど大きくても不思議はない。
          </>,
          <>
            全部の柱の合計は、建物全体の荷重(12 × 18 × 10 × 4 = 8,640
            kN)と等しいはず。1
            本だけ大きく違う柱があれば、そこを重点に入力を追う。
          </>,
        ]}
      />
    </Fig>
  );
}
