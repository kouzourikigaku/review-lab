// 図面(第 2 回の提出): S-01 一般図、S-02 構造図、S-11 配筋図。図枠・表題欄つき。
// 配筋図の底版の内側の主鉄筋は、計算書の @125 を @250 と写し違えている(場面 6)。
import type { ReactNode } from "react";
import { BOX, HGT, SEC, SITE, barLines } from "../../units/boxcase.ts";
import type { BarFace } from "../../units/boxcase.ts";
import { f1, f2 } from "../../units/caseDerive.ts";
import { BAR_TBL, OPEN, barCount } from "../../units/boxmore.ts";
import { HiBox, projectName } from "./core.tsx";
import type { Book, BookPage } from "./core.tsx";
import { BAR_LEN } from "./calcBook.tsx";

const W = 1000;
const H = 707;
const INK = "#0f172a";
const DIM = "#475569";
const RB = "#b91c1c";
/** 配筋図に描く鉄筋(底版の内側だけ、計算書と違う) */
export const DWG_BARS: Record<BarFace, { d: number; s: number }> = { ...SITE.bars, botIn: { d: SITE.bars.botIn.d, s: 250 } };

function T({ x, y, children, size = 13, anchor = "start", fill = INK, weight }: { x: number; y: number; children: ReactNode; size?: number; anchor?: "start" | "middle" | "end"; fill?: string; weight?: number }) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} fill={fill} fontWeight={weight}>
      {children}
    </text>
  );
}
/** 寸法線(水平 h / 垂直 v)。端は斜めの短い線 */
function Dm({ a, b, at, text, v = false }: { a: number; b: number; at: number; text: string; v?: boolean }) {
  const tick = (p: number) => (v ? <line x1={at - 4} x2={at + 4} y1={p + 4} y2={p - 4} stroke={DIM} /> : <line x1={p - 4} x2={p + 4} y1={at + 4} y2={at - 4} stroke={DIM} />);
  return (
    <g>
      {v ? <line x1={at} x2={at} y1={a} y2={b} stroke={DIM} /> : <line x1={a} x2={b} y1={at} y2={at} stroke={DIM} />}
      {tick(a)}
      {tick(b)}
      {v ? (
        <text x={at - 5} y={(a + b) / 2} fontSize={12} fill={DIM} textAnchor="middle" transform={`rotate(-90 ${at - 5} ${(a + b) / 2})`}>
          {text}
        </text>
      ) : (
        <text x={(a + b) / 2} y={at - 4} fontSize={12} fill={DIM} textAnchor="middle">
          {text}
        </text>
      )}
    </g>
  );
}
function SheetFrame({ no, name, scale, sub = "第 2 回の提出・○○設計(架空)", children }: { no: string; name: string; scale: string; sub?: string; children: ReactNode }) {
  const tx = W - 400;
  const ty = H - 78;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${no} ${name}`}>
      <rect x={0} y={0} width={W} height={H} fill="white" />
      <rect x={10} y={10} width={W - 20} height={H - 20} fill="none" stroke={INK} strokeWidth={2} />
      {children}
      {/* 表題欄 */}
      <g fontSize={11} fill={INK}>
        <rect x={tx} y={ty} width={390} height={68} fill="white" stroke={INK} strokeWidth={1.5} />
        <line x1={tx} x2={tx + 390} y1={ty + 22} y2={ty + 22} stroke={INK} />
        <line x1={tx} x2={tx + 390} y1={ty + 45} y2={ty + 45} stroke={INK} />
        <line x1={tx + 70} x2={tx + 70} y1={ty} y2={ty + 68} stroke={INK} />
        <line x1={tx + 250} x2={tx + 250} y1={ty + 22} y2={ty + 68} stroke={INK} />
        <line x1={tx + 300} x2={tx + 300} y1={ty + 22} y2={ty + 68} stroke={INK} />
        <text x={tx + 6} y={ty + 15}>工事名</text>
        <text x={tx + 76} y={ty + 15} fontWeight={700}>
          {projectName}(架空)
        </text>
        <text x={tx + 6} y={ty + 38}>図名</text>
        <text x={tx + 76} y={ty + 38} fontSize={13} fontWeight={700}>
          {name}
        </text>
        <text x={tx + 256} y={ty + 38}>縮尺</text>
        <text x={tx + 306} y={ty + 38}>{scale}</text>
        <text x={tx + 6} y={ty + 61}>提出</text>
        <text x={tx + 76} y={ty + 61}>{sub}</text>
        <text x={tx + 256} y={ty + 61}>図番</text>
        <text x={tx + 306} y={ty + 61} fontSize={13} fontWeight={700}>
          {no}
        </text>
      </g>
      <text x={20} y={H - 16} fontSize={10.5} fill="#64748b">
        学習のための架空の案件の図面。寸法は mm(標高・深さは m)。値は説明のための例。
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------- 断面の外形(骨組の座標 → 図の座標)
function Section({ K, ox, oy, hatch = false }: { K: number; ox: number; oy: number; hatch?: boolean }) {
  const X = (x: number) => ox + (x - SEC.xL) * K;
  const Y = (y: number) => oy + (SEC.yT - y) * K;
  const h = SITE.haunch;
  const inner = [
    [SEC.xiL + h, SEC.yiB],
    [SEC.xiR - h, SEC.yiB],
    [SEC.xiR, SEC.yiB + h],
    [SEC.xiR, SEC.yiT - h],
    [SEC.xiR - h, SEC.yiT],
    [SEC.xiL + h, SEC.yiT],
    [SEC.xiL, SEC.yiT - h],
    [SEC.xiL, SEC.yiB + h],
  ]
    .map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`)
    .join(" ");
  return (
    <g>
      <rect x={X(SEC.xL)} y={Y(SEC.yT)} width={(SEC.xR - SEC.xL) * K} height={(SEC.yT - SEC.yB) * K} fill={hatch ? "#e2e8f0" : "white"} stroke={INK} strokeWidth={2} />
      <polygon points={inner} fill="white" stroke={INK} strokeWidth={2} />
    </g>
  );
}

// ---------------------------------------------------------------- S-01 一般図
function S01() {
  // 平面図 1:200(K = 22 px/m)。箱の軸は縦、道路は横
  const K = 22;
  const px = 170;
  const pz = 90;
  const bw = SEC.xR - SEC.xL;
  const XP = (x: number) => px + x * K; // x: 箱の左の外面から
  const ZP = (z: number) => pz + -z * K; // z: 0 〜 −12
  // 縦断図 1:200
  const lx = 520;
  const ly = 120;
  const LZ = (z: number) => lx + -z * K;
  const LY = (d: number) => ly + d * K; // d = 地表からの深さ
  const dTop = BOX.cover;
  const dBot = BOX.cover + BOX.tTop + BOX.hIn + BOX.tBot;
  // 標準断面 1:100(K2 = 40)
  const K2 = 40;
  return (
    <SheetFrame no="S-01" name="一般図" scale="1:200・1:100">
      <T x={40} y={46} size={16} weight={700}>
        平面図 1:200
      </T>
      {/* 道路 */}
      <rect x={XP(-4)} y={ZP(0)} width={(bw + 8) * K} height={SITE.length * K} fill="#f1f5f9" />
      <rect x={XP(-4)} y={ZP(SITE.road.z1)} width={(bw + 8) * K} height={(SITE.road.z1 - SITE.road.z0) * K} fill="#e2e8f0" />
      <line x1={XP(-4)} x2={XP(bw + 4)} y1={ZP((SITE.road.z0 + SITE.road.z1) / 2)} y2={ZP((SITE.road.z0 + SITE.road.z1) / 2)} stroke="#ca8a04" strokeDasharray="10 6" />
      <T x={XP(bw + 4) + 6} y={ZP(-1) + 4} size={12} fill={DIM}>
        歩道 2.0 m
      </T>
      <T x={XP(bw + 4) + 6} y={ZP(-6) + 4} size={12} fill={DIM}>
        車道 8.0 m
      </T>
      <T x={XP(bw + 4) + 6} y={ZP(-11) + 4} size={12} fill={DIM}>
        歩道 2.0 m
      </T>
      {/* 箱(破線 = 地中) */}
      <rect x={XP(0)} y={ZP(0)} width={bw * K} height={SITE.length * K} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="8 4" />
      <rect x={XP(BOX.tWall)} y={ZP(0)} width={BOX.bIn * K} height={SITE.length * K} fill="none" stroke={INK} strokeDasharray="4 4" />
      <line x1={XP(bw / 2)} x2={XP(bw / 2)} y1={ZP(0) - 14} y2={ZP(-SITE.length) + 14} stroke="#64748b" strokeDasharray="14 4 3 4" />
      {/* 管 */}
      <line x1={XP(bw - 0.1)} x2={XP(bw + 4)} y1={ZP(SITE.pipe.z)} y2={ZP(SITE.pipe.z)} stroke="#2563eb" strokeWidth={4} />
      <T x={XP(bw + 4) + 6} y={ZP(SITE.pipe.z) + 16} size={12} fill="#1d4ed8">
        管 φ{SITE.pipe.dia * 1000}(右の側壁を貫通)
      </T>
      <Dm a={ZP(0)} b={ZP(-SITE.length)} at={XP(-4) - 14} text={`延長 ${(SITE.length * 1000).toLocaleString()}`} v />
      <Dm a={XP(0)} b={XP(bw)} at={ZP(-SITE.length) + 22} text={(bw * 1000).toLocaleString()} />
      <T x={XP(bw / 2)} y={ZP(0) - 20} size={12} anchor="middle" fill={DIM}>
        箱の中心線(道路と直角に交差)
      </T>
      <HiBox id="plan" x={XP(-4) - 8} y={ZP(0) - 30} w={(bw + 8) * K + 120} h={SITE.length * K + 60} />

      {/* 縦断図(箱の軸に沿った断面) */}
      <T x={lx} y={46} size={16} weight={700}>
        縦断図(箱の中心線)1:200
      </T>
      <line x1={LZ(1.5)} x2={LZ(-SITE.length) + 12} y1={LY(0)} y2={LY(0)} stroke={INK} strokeWidth={2} />
      <T x={LZ(-SITE.length) + 12} y={LY(0) - 6} size={12} anchor="end" fill={DIM}>
        路面(GL)
      </T>
      <line x1={LZ(1.5)} x2={LZ(-SITE.length) + 12} y1={LY(BOX.gwl)} y2={LY(BOX.gwl)} stroke="#2563eb" strokeDasharray="8 5" />
      <T x={LZ(1.5)} y={LY(BOX.gwl) - 5} size={12} fill="#1d4ed8">
        地下水位 GL−{f1(BOX.gwl)}(柱状図 No.1)
      </T>
      <rect x={LZ(0)} y={LY(dTop)} width={SITE.length * K} height={(dBot - dTop) * K} fill="#e2e8f0" stroke={INK} strokeWidth={2} />
      <rect x={LZ(0)} y={LY(dTop + BOX.tTop)} width={SITE.length * K} height={BOX.hIn * K} fill="white" stroke={INK} />
      <Dm a={LY(0)} b={LY(dTop)} at={LZ(-SITE.length) + 30} text={(BOX.cover * 1000).toLocaleString()} v />
      <Dm a={LY(dTop)} b={LY(dBot)} at={LZ(-SITE.length) + 30} text={`${((dBot - dTop) * 1000).toLocaleString()}`} v />
      <Dm a={LZ(0)} b={LZ(-SITE.length)} at={LY(dBot) + 22} text={(SITE.length * 1000).toLocaleString()} />
      <T x={LZ(-SITE.length / 2)} y={LY(dTop + BOX.tTop + BOX.hIn / 2) + 4} size={12} anchor="middle" fill={DIM}>
        内空 {BOX.hIn * 1000}
      </T>
      <T x={LZ(0)} y={LY(dBot) + 48} size={12} fill={DIM}>
        底版の下面 GL−{f2(dBot)}。目地なし(1 ブロック)。
      </T>

      {/* 標準断面 1:100 */}
      <T x={lx} y={LY(dBot) + 92} size={16} weight={700}>
        標準断面 1:100
      </T>
      <g>
        <Section K={K2} ox={lx + 40} oy={LY(dBot) + 120} hatch />
        <T x={lx + 40 + ((SEC.xR - SEC.xL) * K2) / 2} y={LY(dBot) + 120 + ((SEC.yT - SEC.yB) * K2) / 2 + 4} size={12} anchor="middle">
          内空 {BOX.bIn * 1000} × {BOX.hIn * 1000}
        </T>
        <T x={lx + 40 + (SEC.xR - SEC.xL) * K2 + 16} y={LY(dBot) + 136} size={12} fill={DIM}>
          頂版 {BOX.tTop * 1000}・側壁 {BOX.tWall * 1000}・底版 {BOX.tBot * 1000}
        </T>
        <T x={lx + 40 + (SEC.xR - SEC.xL) * K2 + 16} y={LY(dBot) + 154} size={12} fill={DIM}>
          ハンチ {SITE.haunch * 1000} × {SITE.haunch * 1000}
        </T>
        <T x={lx + 40 + (SEC.xR - SEC.xL) * K2 + 16} y={LY(dBot) + 172} size={12} fill={DIM}>
          詳細は S-02、配筋は S-11
        </T>
      </g>
    </SheetFrame>
  );
}

// ---------------------------------------------------------------- S-02 構造図
function S02() {
  const K = 104;
  const ox = 90;
  const oy = 90;
  const X = (x: number) => ox + (x - SEC.xL) * K;
  const Y = (y: number) => oy + (SEC.yT - y) * K;
  const h = SITE.haunch;
  // 右の側壁の展開図(内側から見る)1:100
  const K2 = 28;
  const ex = 590;
  const ey = 380;
  const wallH = SEC.yT - SEC.yB;
  const opZ = -SITE.pipe.z; // 端からの距離
  const opY = SITE.pipe.y - SEC.yB; // 底版の下面からの高さ
  return (
    <SheetFrame no="S-02" name="構造図(断面・右の側壁)" scale="1:30・1:100">
      <T x={40} y={46} size={16} weight={700}>
        断面図 1:30
      </T>
      <Section K={K} ox={ox} oy={oy} hatch />
      <T x={X(SEC.cx)} y={Y(HGT / 2) + 5} size={14} anchor="middle">
        内空
      </T>
      {/* 寸法 */}
      <Dm a={X(SEC.xL)} b={X(SEC.xR)} at={Y(SEC.yT) - 30} text={((SEC.xR - SEC.xL) * 1000).toLocaleString()} />
      <Dm a={X(SEC.xL)} b={X(SEC.xiL)} at={Y(SEC.yB) + 28} text={`${BOX.tWall * 1000}`} />
      <Dm a={X(SEC.xiL)} b={X(SEC.xiR)} at={Y(SEC.yB) + 28} text={(BOX.bIn * 1000).toLocaleString()} />
      <Dm a={X(SEC.xiR)} b={X(SEC.xR)} at={Y(SEC.yB) + 28} text={`${BOX.tWall * 1000}`} />
      <Dm a={Y(SEC.yT)} b={Y(SEC.yiT)} at={X(SEC.xR) + 34} text={`${BOX.tTop * 1000}`} v />
      <Dm a={Y(SEC.yiT)} b={Y(SEC.yiB)} at={X(SEC.xR) + 34} text={(BOX.hIn * 1000).toLocaleString()} v />
      <Dm a={Y(SEC.yiB)} b={Y(SEC.yB)} at={X(SEC.xR) + 34} text={`${BOX.tBot * 1000}`} v />
      <Dm a={Y(SEC.yT)} b={Y(SEC.yB)} at={X(SEC.xR) + 66} text={((SEC.yT - SEC.yB) * 1000).toLocaleString()} v />
      <T x={X(SEC.xiL + h) + 6} y={Y(SEC.yiT - h) + 18} size={12} fill={DIM}>
        ハンチ {h * 1000} × {h * 1000}(4 隅)
      </T>
      <HiBox id="section" x={X(SEC.xL) - 10} y={Y(SEC.yT) - 50} w={(SEC.xR - SEC.xL) * K + 90} h={(SEC.yT - SEC.yB) * K + 90} />
      {/* 注記 */}
      <g>
        <T x={590} y={60} size={14} weight={700}>
          注記
        </T>
        {[
          `1. コンクリート f'ck = ${BOX.fck} N/mm²、鉄筋 SD345。`,
          `2. かぶり(鉄筋の表面まで): 土に接する面 ${SITE.coverOut * 1000}、内空の面 ${SITE.coverIn * 1000}。`,
          "3. 打継目: 底版の上面からハンチの上 150 の位置(水平)。",
          `4. 土被り ${(BOX.cover * 1000).toLocaleString()}(路面から頂版の上面まで)。`,
          "5. 均しコンクリート t = 100、基礎砕石 t = 200。",
          "6. 配筋は S-11 による。",
        ].map((s, i) => (
          <T key={i} x={590} y={88 + i * 22} size={12.5}>
            {s}
          </T>
        ))}
      </g>
      {/* 右の側壁の展開図 */}
      <T x={ex} y={ey - 30} size={16} weight={700}>
        右の側壁 展開図(内側から)1:100
      </T>
      <rect x={ex} y={ey} width={SITE.length * K2} height={wallH * K2} fill="#e2e8f0" stroke={INK} strokeWidth={1.6} />
      <rect x={ex + (opZ - OPEN.w / 2) * K2} y={ey + (wallH - opY - OPEN.h / 2) * K2} width={OPEN.w * K2} height={OPEN.h * K2} fill="white" stroke={INK} strokeWidth={1.6} />
      <line x1={ex + (opZ - OPEN.w / 2) * K2} x2={ex + (opZ + OPEN.w / 2) * K2} y1={ey + (wallH - opY - OPEN.h / 2) * K2} y2={ey + (wallH - opY + OPEN.h / 2) * K2} stroke={INK} />
      <line x1={ex + (opZ + OPEN.w / 2) * K2} x2={ex + (opZ - OPEN.w / 2) * K2} y1={ey + (wallH - opY - OPEN.h / 2) * K2} y2={ey + (wallH - opY + OPEN.h / 2) * K2} stroke={INK} />
      <T x={ex + opZ * K2} y={ey - 6} size={12} anchor="middle" fill={DIM}>
        箱抜き {OPEN.w * 1000} × {OPEN.h * 1000}(管 φ{SITE.pipe.dia * 1000})
      </T>
      <Dm a={ex} b={ex + (opZ - OPEN.w / 2) * K2} at={ey + wallH * K2 + 24} text={((opZ - OPEN.w / 2) * 1000).toLocaleString()} />
      <Dm a={ex} b={ex + SITE.length * K2} at={ey + wallH * K2 + 48} text={`延長 ${(SITE.length * 1000).toLocaleString()}`} />
      <HiBox id="opening" x={ex + (opZ - OPEN.w / 2) * K2 - 30} y={ey - 22} w={OPEN.w * K2 + 60} h={wallH * K2 + 30} />
    </SheetFrame>
  );
}

// ---------------------------------------------------------------- S-11 配筋図
const MARK: [BarFace | "dist", string][] = [
  ["topIn", "A1"],
  ["topOut", "A2"],
  ["botIn", "B1"],
  ["botOut", "B2"],
  ["leftIn", "C1"],
  ["leftOut", "C2"],
  ["dist", "D1"],
];
function S11() {
  const K = 96;
  const ox = 150;
  const oy = 110;
  const X = (x: number) => ox + (x - SEC.xL) * K;
  const Y = (y: number) => oy + (SEC.yT - y) * K;
  const L = barLines();
  const col = (f: BarFace) => (f.endsWith("Out") ? "#1e3a8a" : RB);
  // 引出し線と札
  const tag = (f: BarFace, at: [number, number], to: [number, number], anchor: "start" | "end" = "start") => {
    const m = MARK.find((x) => x[0] === f)?.[1] ?? (f.startsWith("right") ? MARK.find((x) => x[0] === f.replace("right", "left"))?.[1] : "");
    const b = DWG_BARS[f];
    return (
      <g key={f}>
        <line x1={X(at[0])} y1={Y(at[1])} x2={to[0]} y2={to[1]} stroke={DIM} />
        <circle cx={X(at[0])} cy={Y(at[1])} r={2.5} fill={DIM} />
        <text x={to[0] + (anchor === "start" ? 4 : -4)} y={to[1] + 4} fontSize={13} textAnchor={anchor} fill={INK} fontWeight={700}>
          {m} D{b.d}@{b.s}
        </text>
      </g>
    );
  };
  // 配力筋の点(各面、@250 を縮めずに描く)
  const dots: [number, number][] = [];
  (Object.keys(L) as BarFace[]).forEach((f) => {
    const [x0, y0, x1, y1] = L[f];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.floor(len / (SITE.dist.s / 1000));
    for (let i = 0; i <= n; i++) {
      const t = (i + 0.5) / (n + 1);
      const off = f.endsWith("Out") ? -1 : 1;
      const nx = y1 === y0 ? 0 : (f.startsWith("left") ? 1 : -1) * off * 0.025;
      const ny = y1 === y0 ? (f.startsWith("top") ? -1 : 1) * off * 0.025 : 0;
      dots.push([x0 + (x1 - x0) * t + nx, y0 + (y1 - y0) * t + ny]);
    }
  });
  // 鉄筋表
  const tx = 545;
  const ty = 92;
  const rows = MARK.map(([f, m]) => {
    if (f === "dist") {
      const n = (Object.keys(L) as BarFace[]).reduce((a, g) => a + barCount(BAR_LEN[g] - 0.1, SITE.dist.s), 0);
      return { m, name: "配力筋(各面)", d: SITE.dist.d, s: SITE.dist.s, one: SITE.length - 0.1, n, id: "dist" };
    }
    const b = DWG_BARS[f];
    const both = f.startsWith("left");
    const n = barCount(SITE.length - 0.1, b.s) * (both ? 2 : 1);
    const name = { topIn: "頂版 内側", topOut: "頂版 外側", botIn: "底版 内側", botOut: "底版 外側", leftIn: "側壁 内側(左右)", leftOut: "側壁 外側(左右)" }[f as string]!;
    return { m, name, d: b.d, s: b.s, one: BAR_LEN[f], n, id: f };
  });
  const rh = 24;
  return (
    <SheetFrame no="S-11" name="配筋図(断面・鉄筋表)" scale="1:30">
      <T x={40} y={46} size={16} weight={700}>
        断面配筋図 1:30
      </T>
      <Section K={K} ox={ox} oy={oy} />
      {(Object.keys(L) as BarFace[]).map((f) => {
        const [x0, y0, x1, y1] = L[f];
        return <line key={f} x1={X(x0)} y1={Y(y0)} x2={X(x1)} y2={Y(y1)} stroke={col(f)} strokeWidth={2.2} />;
      })}
      {dots.map(([x, y], i) => (
        <circle key={i} cx={X(x)} cy={Y(y)} r={2.2} fill="#334155" />
      ))}
      {tag("topOut", [SEC.cx - 0.6, L.topOut[1]], [X(SEC.cx) - 140, Y(SEC.yT) - 34], "end")}
      {tag("topIn", [SEC.cx + 0.5, L.topIn[1]], [X(SEC.cx) + 60, Y(SEC.yiT) + 48])}
      {tag("botIn", [SEC.cx + 0.5, L.botIn[1]], [X(SEC.cx) + 60, Y(SEC.yiB) - 46])}
      {tag("botOut", [SEC.cx - 0.6, L.botOut[1]], [X(SEC.cx) - 140, Y(SEC.yB) + 36], "end")}
      {tag("leftIn", [L.leftIn[0], HGT / 2 + 0.3], [X(SEC.xiL) + 70, Y(HGT / 2 + 0.55)])}
      {tag("leftOut", [L.leftOut[0], HGT / 2 - 0.3], [X(SEC.xL) - 4, Y(HGT / 2 - 1.05)], "end")}
      <HiBox id="botIn" x={X(SEC.cx) + 40} y={Y(SEC.yiB) - 68} w={180} h={86} />
      <T x={X(SEC.cx)} y={Y(SEC.yB) + 70} size={12} anchor="middle" fill={DIM}>
        配力筋 D1 D{SITE.dist.d}@{SITE.dist.s}(各面、点で示す)。右の側壁は左と同じ(C1・C2)。
      </T>
      {/* 鉄筋表 */}
      <T x={tx} y={ty - 22} size={16} weight={700}>
        鉄筋表(延長 {SITE.length} m)
      </T>
      {["記号", "位置", "径・間隔", "1 本 m", "本数", "質量 kg"].map((h, j) => (
        <T key={h} x={tx + [0, 40, 160, 300, 360, 430][j]} y={ty + 16} size={12} weight={700} anchor={j >= 3 ? "end" : "start"}>
          {h}
        </T>
      ))}
      <line x1={tx} x2={tx + 432} y1={ty + 22} y2={ty + 22} stroke={INK} />
      {rows.map((r, i) => {
        const y = ty + 22 + (i + 1) * rh;
        return (
          <g key={r.m}>
            <HiBox id={`row-${r.id}`} x={tx - 4} y={y - rh + 4} w={440} h={rh} />
            <T x={tx} y={y - 4} size={12.5}>
              {r.m}
            </T>
            <T x={tx + 40} y={y - 4} size={12.5}>
              {r.name}
            </T>
            <T x={tx + 160} y={y - 4} size={12.5}>
              D{r.d}@{r.s}
            </T>
            <T x={tx + 300} y={y - 4} size={12.5} anchor="end">
              {f2(r.one)}
            </T>
            <T x={tx + 360} y={y - 4} size={12.5} anchor="end">
              {r.n}
            </T>
            <T x={tx + 430} y={y - 4} size={12.5} anchor="end">
              {f1(r.n * r.one * BAR_TBL[r.d].w)}
            </T>
            <line x1={tx} x2={tx + 432} y1={y + 2} y2={y + 2} stroke="#cbd5e1" />
          </g>
        );
      })}
      <T x={tx} y={ty + 22 + (rows.length + 1) * rh + 6} size={11.5} fill={DIM}>
        継手・フックの長さは含まない。
      </T>
      <T x={tx} y={ty + 22 + (rows.length + 1) * rh + 22} size={11.5} fill={DIM}>
        本数は、延長 {SITE.length} m の両端 50 mm を除いて数えた。
      </T>
      <g>
        <T x={tx} y={430} size={14} weight={700}>
          注記
        </T>
        {[
          `1. かぶり(鉄筋の表面まで): 土に接する面 ${SITE.coverOut * 1000}、内空の面 ${SITE.coverIn * 1000}。`,
          "2. 主鉄筋の継手は重ね継手とし、同じ断面に集めない。",
          "3. 箱抜きの周りの補強は、開口の周りの解析の結果による(別図)。",
        ].map((s, i) => (
          <T key={i} x={tx} y={456 + i * 22} size={12.5}>
            {s}
          </T>
        ))}
      </g>
    </SheetFrame>
  );
}

// ---------------------------------------------------------------- S-12 側壁の開口の周り(解き直しの解析報告書とともに提出)
function S12() {
  const K = 150;
  const ox = 70;
  const oy = 92;
  const wH = SEC.yT - SEC.yB;
  const opZ = -SITE.pipe.z;
  const z0 = opZ - 1.5; // 図の左の端(壁の端からの距離)
  const wW = 3.0;
  const opY = SITE.pipe.y - SEC.yB;
  const X = (z: number) => ox + (z - z0) * K;
  const Y = (y: number) => oy + (wH - y) * K;
  const c = SITE.coverOut;
  const o = { z0: opZ - OPEN.w / 2, z1: opZ + OPEN.w / 2, y0: opY - OPEN.h / 2, y1: opY + OPEN.h / 2 };
  const main = SITE.bars.rightOut;
  const dist = SITE.dist;
  // 主鉄筋(縦)の位置: 壁の端から間隔ごと。図の範囲の中だけ
  const vz: number[] = [];
  for (let z = Math.ceil(z0 / (main.s / 1000)) * (main.s / 1000); z <= z0 + wW + 1e-9; z += main.s / 1000) vz.push(z);
  const hy: number[] = [];
  for (let y = c; y <= wH - c + 1e-9; y += dist.s / 1000) hy.push(y);
  const inOpenZ = (z: number) => z > o.z0 - c && z < o.z1 + c;
  const inOpenY = (y: number) => y > o.y0 - c && y < o.y1 + c;
  return (
    <SheetFrame no="S-12" name="配筋図(右の側壁の開口の周り)" scale="1:20" sub="解析の後の提出・○○設計(架空)">
      <T x={40} y={46} size={16} weight={700}>
        右の側壁 開口の周り 外側から見る 1:20
      </T>
      <rect x={X(z0)} y={Y(wH)} width={wW * K} height={wH * K} fill="#f1f5f9" stroke={INK} strokeWidth={1.6} />
      <g stroke={RB} strokeWidth={1.6} pointerEvents="none">
        {vz.map((z) =>
          inOpenZ(z) ? (
            <g key={`v${z}`}>
              <line x1={X(z)} x2={X(z)} y1={Y(wH - c)} y2={Y(o.y1 + c)} />
              <line x1={X(z)} x2={X(z)} y1={Y(o.y0 - c)} y2={Y(c)} />
            </g>
          ) : (
            <line key={`v${z}`} x1={X(z)} x2={X(z)} y1={Y(wH - c)} y2={Y(c)} />
          ),
        )}
      </g>
      <g stroke={RB} strokeWidth={1} strokeDasharray="6 3" pointerEvents="none">
        {hy.map((y) =>
          inOpenY(y) ? (
            <g key={`h${y}`}>
              <line x1={X(z0)} x2={X(o.z0 - c)} y1={Y(y)} y2={Y(y)} />
              <line x1={X(o.z1 + c)} x2={X(z0 + wW)} y1={Y(y)} y2={Y(y)} />
            </g>
          ) : (
            <line key={`h${y}`} x1={X(z0)} x2={X(z0 + wW)} y1={Y(y)} y2={Y(y)} />
          ),
        )}
      </g>
      <rect x={X(o.z0)} y={Y(o.y1)} width={OPEN.w * K} height={OPEN.h * K} fill="white" stroke={INK} strokeWidth={1.8} />
      <line x1={X(o.z0)} x2={X(o.z1)} y1={Y(o.y1)} y2={Y(o.y0)} stroke={INK} />
      <line x1={X(o.z1)} x2={X(o.z0)} y1={Y(o.y1)} y2={Y(o.y0)} stroke={INK} />
      <rect x={X(opZ) - 112} y={Y(o.y1) - 24} width={224} height={20} fill="white" />
      <T x={X(opZ)} y={Y(o.y1) - 9} size={12} anchor="middle" fill={DIM}>
        箱抜き {OPEN.w * 1000} × {OPEN.h * 1000}(管 φ{SITE.pipe.dia * 1000})
      </T>
      <Dm a={X(o.z0)} b={X(o.z1)} at={Y(0) + 26} text={`${OPEN.w * 1000}`} />
      <Dm a={Y(o.y0)} b={Y(0)} at={X(z0) - 22} text={`${Math.round(o.y0 * 1000)}`} v />
      <Dm a={Y(o.y1)} b={Y(o.y0)} at={X(z0) - 22} text={`${OPEN.h * 1000}`} v />
      <HiBox id="open" x={X(o.z0) - 40} y={Y(o.y1) - 40} w={OPEN.w * K + 80} h={OPEN.h * K + 80} />
      {/* 凡例と注記 */}
      <g>
        <line x1={600} x2={640} y1={70} y2={70} stroke={RB} strokeWidth={1.6} />
        <T x={648} y={74} size={12.5}>
          C2 外側の主鉄筋 D{main.d}@{main.s}(縦)
        </T>
        <line x1={600} x2={640} y1={94} y2={94} stroke={RB} strokeWidth={1} strokeDasharray="6 3" />
        <T x={648} y={98} size={12.5}>
          D1 配力筋 D{dist.d}@{dist.s}(横)
        </T>
        <T x={600} y={140} size={14} weight={700}>
          注記
        </T>
        {[
          `1. 開口で切れる鉄筋は、箱抜きの縁から ${c * 1000} の位置で切る。`,
          `2. 内側の鉄筋(C1 D${SITE.bars.rightIn.d}@${SITE.bars.rightIn.s})も同じ。`,
          "3. 開口の周りの補強の鉄筋: なし。",
          "  (解析報告書 開口の周りの FEM 第 2 版 5.1 による)",
          "4. 箱抜きの位置は S-02 による。",
        ].map((t, i) => (
          <T key={i} x={600} y={166 + i * 22} size={12.5}>
            {t}
          </T>
        ))}
        <HiBox id="none" x={592} y={192} w={390} h={50} />
      </g>
    </SheetFrame>
  );
}

/** 図面の追加(解き直しの解析報告書とともに出た、開口の周りの配筋図) */
export function drawingsAdd(): Book {
  return { id: "dwg12", kind: "dwg", name: "図面(追加)", ed: "解析の後の提出", from: "受注者(設計)", pages: [{ key: "S-12", title: "配筋図(右の側壁の開口の周り)", body: () => <S12 /> }] };
}

export function drawings2(): Book {
  const pages: BookPage[] = [
    { key: "S-01", title: "一般図(平面・縦断・標準断面)", body: () => <S01 /> },
    { key: "S-02", title: "構造図(断面・右の側壁)", body: () => <S02 /> },
    { key: "S-11", title: "配筋図(断面・鉄筋表)", body: () => <S11 /> },
  ];
  return { id: "dwg2", kind: "dwg", name: "図面", ed: "第 2 回の提出", from: "受注者(設計)", pages };
}
